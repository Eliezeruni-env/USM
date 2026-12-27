// ============================================================================
// session.service.ts - Gestión Centralizada de Sesiones, Kill Switch y Terminales
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import { Response } from 'express';
import crypto from 'crypto';
import { logger } from '../utils/logger';
import { getDbPool } from './db.service';

const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token.trim()).digest('hex');

export interface TerminalSessionInfo {
  terminalId: string;
  cashRegisterId: number | string;
  cashierName: string;
  openedAt: string;
  lastHeartbeat: string;
}

export interface RefreshTokenRecord {
  token: string;
  userId: string | number;
  companyId: number | null;
  familyId: string;
  expiresAt: number;
}

class SessionService {
  // 1. Kill Switch & Revocaciones
  private revokedTokens = new Set<string>();
  private userRevocationTimestamps = new Map<string, number>();
  private tenantRevocationTimestamps = new Map<string, number>();
  private userTenantRevocationTimestamps = new Map<string, number>();
  private userSecurityStamps = new Map<string, number>();

  // 2. Real-Time SSE Listeners
  private sseClients = new Set<{ res: Response; userId?: string; companyId?: number }>();

  // 3. Rotación de Refresh Tokens
  private refreshTokensStore = new Map<string, RefreshTokenRecord>();
  private compromisedFamilies = new Set<string>();

  // 4. Límite de Terminales Simultáneas de Caja por Empresa
  // companyId -> Map<terminalId, TerminalSessionInfo>
  private activeTerminalsByCompany = new Map<number, Map<string, TerminalSessionInfo>>();

  // --------------------------------------------------------------------------
  // KILL SWITCH & INVALIDACIÓN
  // --------------------------------------------------------------------------

  // --------------------------------------------------------------------------
  // PERSISTENCIA POSTGRESQL (HIDRATACIÓN + WRITE-THROUGH)
  // --------------------------------------------------------------------------

  async hydrateFromDb(): Promise<void> {
    try {
      const pool = await getDbPool();
      const revokedRes = await pool.query(
        'SELECT token_hash FROM usm_revoked_tokens WHERE expires_at > NOW()'
      );
      for (const row of revokedRes.rows) {
        if (row.token_hash) this.revokedTokens.add(String(row.token_hash));
      }

      const stampsRes = await pool.query('SELECT scope_key, scope_type, revoked_at_ms, security_stamp FROM usm_revocation_stamps');
      for (const row of stampsRes.rows) {
        const ts = Number(row.revoked_at_ms || 0);
        if (row.scope_type === 'user') {
          if (ts > 0) this.userRevocationTimestamps.set(String(row.scope_key), ts);
          this.userSecurityStamps.set(String(row.scope_key), Number(row.security_stamp || 1));
        } else if (row.scope_type === 'tenant' && ts > 0) {
          this.tenantRevocationTimestamps.set(String(row.scope_key), ts);
        } else if (row.scope_type === 'user_tenant' && ts > 0) {
          this.userTenantRevocationTimestamps.set(String(row.scope_key), ts);
        }
      }

      const rtRes = await pool.query(
        'SELECT token_hash, user_id, company_id, family_id, expires_at_ms, compromised FROM usm_refresh_tokens WHERE expires_at_ms > $1',
        [Date.now()]
      );
      for (const row of rtRes.rows) {
        if (row.compromised) {
          this.compromisedFamilies.add(String(row.family_id));
        } else {
          this.refreshTokensStore.set(String(row.token_hash), {
            token: String(row.token_hash),
            userId: row.user_id,
            companyId: row.company_id !== null ? Number(row.company_id) : null,
            familyId: String(row.family_id),
            expiresAt: Number(row.expires_at_ms)
          });
        }
      }
    } catch (err: any) {
      logger.warn({ err: err.message }, '[SessionService] Error hidratando sesiones desde PostgreSQL');
    }
  }

  private persistRevokedToken(tokenHash: string, ttlMs = 7 * 24 * 3600 * 1000): void {
    void getDbPool()
      .then((pool) =>
        pool.query(
          `INSERT INTO usm_revoked_tokens (token_hash, expires_at)
           VALUES ($1, TO_TIMESTAMP($2 / 1000.0))
           ON CONFLICT (token_hash) DO NOTHING`,
          [tokenHash, Date.now() + ttlMs]
        )
      )
      .catch((err: any) => logger.warn({ err: err.message }, '[SessionService] No se pudo persistir token revocado'));
  }

  private persistStamp(scopeKey: string, scopeType: 'user' | 'tenant' | 'user_tenant', revokedAtMs: number, securityStamp = 1): void {
    void getDbPool()
      .then((pool) =>
        pool.query(
          `INSERT INTO usm_revocation_stamps (scope_key, scope_type, revoked_at_ms, security_stamp, updated_at)
           VALUES ($1, $2, $3, $4, NOW())
           ON CONFLICT (scope_key) DO UPDATE
             SET revoked_at_ms = GREATEST(usm_revocation_stamps.revoked_at_ms, EXCLUDED.revoked_at_ms),
                 security_stamp = GREATEST(usm_revocation_stamps.security_stamp, EXCLUDED.security_stamp),
                 updated_at = NOW()`,
          [scopeKey, scopeType, revokedAtMs, securityStamp]
        )
      )
      .catch((err: any) => logger.warn({ err: err.message }, '[SessionService] No se pudo persistir revocation stamp'));
  }

  /**
   * Revoca un token JWT específico
   */
  revokeToken(token: string): void {
    if (token) {
      const h = hashToken(token);
      this.revokedTokens.add(token.trim());
      this.revokedTokens.add(h);
      this.persistRevokedToken(h);
    }
  }

  /**
   * Invalida todas las sesiones activas emitidas con anterioridad para un usuario
   * (p.ej. al desactivar, eliminar o cambiar rol del usuario)
   */
  invalidateUserSessions(userId: string | number): void {
    if (userId !== undefined && userId !== null) {
      const uid = String(userId);
      const timestamp = Date.now();
      this.userRevocationTimestamps.set(uid, timestamp);
      const nextStamp = this.bumpSecurityStamp(uid);
      this.persistStamp(uid, 'user', timestamp, nextStamp);
      this.broadcastRevocation({ userId: uid, timestamp, reason: 'USER_REVOKED' });
      logger.info({ userId: uid }, '[SessionService] Sesiones de usuario revocadas inmediatamente (Kill Switch)');
    }
  }

  /**
   * Invalida todas las sesiones de una empresa completa
   * (p.ej. al suspender la empresa por morosidad > 5 días)
   */
  revokeTenantSessions(companyId: number | string): void {
    if (companyId !== undefined && companyId !== null) {
      const cid = Number(companyId);
      if (cid === 1) return; // NUNCA revocar la empresa matriz de administración
      const timestamp = Date.now();
      this.tenantRevocationTimestamps.set(String(cid), timestamp);
      this.persistStamp(String(cid), 'tenant', timestamp, 1);
      this.broadcastRevocation({ companyId: cid, timestamp, reason: 'TENANT_SUSPENDED' });
      logger.info({ companyId: cid }, '[SessionService] Sesiones del Tenant revocadas inmediatamente por suspensión');
    }
  }

  /**
   * Invalida cualquier sesión previa de un usuario en un Tenant específico al revocar/desactivar membresía
   */
  invalidateUserTenantSessions(userId: string | number, companyId: number | string): void {
    if (userId !== undefined && userId !== null && companyId !== undefined && companyId !== null) {
      const uid = String(userId);
      const cid = Number(companyId);
      const key = `${uid}:${cid}`;
      const timestamp = Date.now();
      this.userTenantRevocationTimestamps.set(key, timestamp);
      this.persistStamp(key, 'user_tenant', timestamp, 1);

      // Limpiar refresh tokens en memoria asociados a este par usuario/empresa
      for (const [token, rec] of this.refreshTokensStore.entries()) {
        if (String(rec.userId) === uid && Number(rec.companyId) === cid) {
          this.revokedTokens.add(token);
          this.refreshTokensStore.delete(token);
        }
      }

      this.broadcastRevocation({ userId: uid, companyId: cid, timestamp, reason: 'MEMBERSHIP_REVOKED' });
      logger.info({ userId: uid, companyId: cid }, '[SessionService] Sesiones usuario-tenant invalidadas inmediatamente por revocación de membresía');
    }
  }

  /**
   * Obtiene o incrementa el SecurityStamp de un usuario
   */
  getSecurityStamp(userId: string | number): number {
    const uid = String(userId);
    if (!this.userSecurityStamps.has(uid)) {
      this.userSecurityStamps.set(uid, 1);
    }
    return this.userSecurityStamps.get(uid)!;
  }

  bumpSecurityStamp(userId: string | number): number {
    const uid = String(userId);
    const next = this.getSecurityStamp(uid) + 1;
    this.userSecurityStamps.set(uid, next);
    return next;
  }

  /**
   * Verifica si un token o sesión ha sido revocado
   */
  isTokenRevoked(token: string, payload?: { id?: any; sub?: any; companyId?: any; CompanyId?: any; iat?: number; tokenVersion?: number }): boolean {
    if (!token) return true;
    const trimmed = token.trim();
    if (this.revokedTokens.has(trimmed) || this.revokedTokens.has(hashToken(trimmed))) return true;

    if (payload) {
      const uid = String(payload.id ?? payload.sub ?? '');
      const cid = payload.companyId ?? payload.CompanyId;
      const issuedAtMs = (payload.iat || 0) * 1000;

      // 1. Verificar revocación a nivel de usuario
      const userRevokedAt = this.userRevocationTimestamps.get(uid);
      if (userRevokedAt && issuedAtMs <= userRevokedAt) {
        return true;
      }

      // 2. Verificar SecurityStamp / tokenVersion
      if (payload.tokenVersion !== undefined && uid) {
        const currentStamp = this.userSecurityStamps.get(uid);
        if (currentStamp && payload.tokenVersion < currentStamp) {
          return true;
        }
      }

      // 3. Verificar revocación a nivel de Tenant (Compañía suspendida)
      if (cid !== undefined && cid !== null) {
        const tenantRevokedAt = this.tenantRevocationTimestamps.get(String(cid));
        if (tenantRevokedAt && issuedAtMs <= tenantRevokedAt) {
          return true;
        }

        // 4. Verificar revocación específica de membresía usuario-tenant
        if (uid) {
          const userTenantKey = `${uid}:${Number(cid)}`;
          const utRevokedAt = this.userTenantRevocationTimestamps.get(userTenantKey);
          if (utRevokedAt && issuedAtMs <= utRevokedAt) {
            return true;
          }
        }
      }
    }

    return false;
  }

  // --------------------------------------------------------------------------
  // SERVER-SENT EVENTS (SSE) PARA NOTIFICACIÓN EN TIEMPO REAL AL CLIENTE
  // --------------------------------------------------------------------------

  addSseClient(res: Response, userId?: string, companyId?: number): void {
    const client = { res, userId, companyId };
    this.sseClients.add(client);

    // Enviar mensaje de bienvenida
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`);

    res.on('close', () => {
      this.sseClients.delete(client);
    });
  }

  /**
   * Difusión de eventos en tiempo real hacia todas las terminales (móvil y PC) vía SSE
   */
  broadcastEvent(eventType: string, data: any): void {
    const payload = { type: eventType, ...data, timestamp: Date.now() };
    const message = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.sseClients) {
      try {
        const matchCompany = !data.companyId || client.companyId === Number(data.companyId);
        const matchUser = !data.userId || client.userId === String(data.userId);
        if (matchCompany && matchUser) {
          client.res.write(message);
        }
      } catch (_) {
        this.sseClients.delete(client);
      }
    }
  }

  private broadcastRevocation(data: { userId?: string; companyId?: number; timestamp: number; reason: string }): void {
    this.broadcastEvent('SESSION_REVOKED', data);
  }

  // --------------------------------------------------------------------------
  // ROTACIÓN DE REFRESH TOKENS (SLIDING EXPIRATION & REUSE DETECTION)
  // --------------------------------------------------------------------------

  registerRefreshToken(token: string, userId: string | number, companyId: number | null, familyId?: string): string {
    const fid = familyId || `fam_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const expiresAt = Date.now() + 7 * 24 * 3600 * 1000;
    const h = hashToken(token);
    this.refreshTokensStore.set(h, {
      token: h,
      userId,
      companyId,
      familyId: fid,
      expiresAt
    });
    void getDbPool()
      .then((pool) =>
        pool.query(
          `INSERT INTO usm_refresh_tokens (token_hash, user_id, company_id, family_id, expires_at_ms)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (token_hash) DO NOTHING`,
          [h, String(userId), companyId, fid, expiresAt]
        )
      )
      .catch((err: any) => logger.warn({ err: err.message }, '[SessionService] No se pudo persistir refresh token'));
    return fid;
  }

  rotateRefreshToken(oldToken: string, newToken: string, userId: string | number, companyId: number | null): boolean {
    const oldHash = hashToken(oldToken);
    const record = this.refreshTokensStore.get(oldHash) || this.refreshTokensStore.get(oldToken);

    // Detección de reuso de refresh token (Ataque de reproducción)
    if (!record) {
      logger.warn({ userId }, '[SessionService] Intento de reuso de refresh token detectado.');
      return false;
    }

    if (this.compromisedFamilies.has(record.familyId)) {
      logger.warn({ familyId: record.familyId, userId }, '[SessionService] Intento de uso de familia de refresh tokens revocada');
      return false;
    }

    // Invalida el token anterior
    this.refreshTokensStore.delete(oldHash);
    this.refreshTokensStore.delete(oldToken);
    this.revokeToken(oldToken);
    void getDbPool()
      .then((pool) => pool.query('DELETE FROM usm_refresh_tokens WHERE token_hash = $1', [oldHash]))
      .catch(() => {});

    // Registra el nuevo dentro de la misma familia
    this.registerRefreshToken(newToken, userId, companyId, record.familyId);
    return true;
  }

  // --------------------------------------------------------------------------
  // LÍMITE DE TERMINALES / CAJAS SIMULTÁNEAS POR PLAN
  // --------------------------------------------------------------------------

  /**
   * Obtiene el límite máximo de terminales según el plan de la empresa
   */
  getPlanTerminalLimit(planName?: string): number {
    const norm = (planName || '').trim().toLowerCase();
    if (norm.includes('enterprise') || norm.includes('ilimitado') || norm.includes('corporate')) {
      return 99999;
    }
    if (norm.includes('pro') || norm.includes('business')) {
      return 3;
    }
    // Plan Básico / Estándar por defecto
    return 1;
  }

  /**
   * Intenta registrar la apertura de turno en una terminal de caja
   */
  verifyAndRegisterTerminalSession(
    companyId: number,
    terminalId: string,
    cashRegisterId: number | string,
    cashierName: string,
    planName?: string
  ): { allowed: boolean; currentCount: number; limit: number; message?: string } {
    const limit = this.getPlanTerminalLimit(planName);
    const now = new Date().toISOString();

    if (!this.activeTerminalsByCompany.has(companyId)) {
      this.activeTerminalsByCompany.set(companyId, new Map());
    }

    const companyTerminals = this.activeTerminalsByCompany.get(companyId)!;

    // Limpiar terminales inactivas o con más de 12 horas sin heartbeat
    const cutoff = Date.now() - 12 * 3600 * 1000;
    for (const [tId, info] of companyTerminals.entries()) {
      const hbTime = new Date(info.lastHeartbeat).getTime();
      if (hbTime < cutoff) {
        companyTerminals.delete(tId);
      }
    }

    // Si la terminal ya tiene sesión abierta en esta misma caja, refrescarla
    if (companyTerminals.has(terminalId)) {
      const existing = companyTerminals.get(terminalId)!;
      existing.lastHeartbeat = now;
      existing.cashRegisterId = cashRegisterId;
      existing.cashierName = cashierName;
      return { allowed: true, currentCount: companyTerminals.size, limit };
    }

    // Si ya alcanzó el límite permitido por su plan
    if (companyTerminals.size >= limit) {
      return {
        allowed: false,
        currentCount: companyTerminals.size,
        limit,
        message: `Límite de terminales simultáneas alcanzado para su plan (${companyTerminals.size}/${limit}). Cierre una caja activa o mejore su plan a Pro.`
      };
    }

    // Registrar nueva terminal activa
    companyTerminals.set(terminalId, {
      terminalId,
      cashRegisterId,
      cashierName,
      openedAt: now,
      lastHeartbeat: now
    });

    logger.info({ companyId, terminalId, cashRegisterId, active: companyTerminals.size, limit }, '[SessionService] Terminal de caja registrada exitosamente');
    return { allowed: true, currentCount: companyTerminals.size, limit };
  }

  /**
   * Libera una terminal al cerrar turno o arqueo de caja
   */
  releaseTerminalSession(companyId: number, terminalId: string): void {
    const companyTerminals = this.activeTerminalsByCompany.get(companyId);
    if (companyTerminals && companyTerminals.has(terminalId)) {
      companyTerminals.delete(terminalId);
      logger.info({ companyId, terminalId }, '[SessionService] Terminal de caja liberada.');
    }
  }

  /**
   * Refresca el heartbeat de una terminal de caja
   */
  touchTerminalHeartbeat(companyId: number, terminalId: string): boolean {
    const companyTerminals = this.activeTerminalsByCompany.get(companyId);
    if (companyTerminals && companyTerminals.has(terminalId)) {
      companyTerminals.get(terminalId)!.lastHeartbeat = new Date().toISOString();
      return true;
    }
    return false;
  }

  /**
   * Lista las terminales activas de una empresa
   */
  getActiveTerminals(companyId: number): TerminalSessionInfo[] {
    const companyTerminals = this.activeTerminalsByCompany.get(companyId);
    return companyTerminals ? Array.from(companyTerminals.values()) : [];
  }

  /**
   * Obtiene el conteo de terminales activas agrupadas por companyId
   */
  getActiveTerminalsCountByCompany(): Record<number, number> {
    const counts: Record<number, number> = {};
    for (const [cid, map] of this.activeTerminalsByCompany.entries()) {
      counts[cid] = map.size;
    }
    return counts;
  }

  /**
   * Limpia datos de prueba o memoria
   */
  clear(): void {
    this.revokedTokens.clear();
    this.userRevocationTimestamps.clear();
    this.tenantRevocationTimestamps.clear();
    this.userSecurityStamps.clear();
    this.refreshTokensStore.clear();
    this.activeTerminalsByCompany.clear();
  }
}

export const sessionService = new SessionService();
