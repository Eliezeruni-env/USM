// ============================================================================
// session.service.ts - Gestión Centralizada de Sesiones e Invalidación de Tokens
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

class SessionService {
  private revokedTokens = new Set<string>();
  private userRevocationTimestamps = new Map<string, number>();

  /**
   * Revoca un token específico
   */
  revokeToken(token: string): void {
    if (token) {
      this.revokedTokens.add(token.trim());
    }
  }

  /**
   * Invalida todas las sesiones activas emitidas con anterioridad para un usuario
   * (p.ej. al cambiar de compañía, modificar rol crítico o cerrar sesión global)
   */
  invalidateUserSessions(userId: string | number): void {
    if (userId !== undefined && userId !== null) {
      this.userRevocationTimestamps.set(String(userId), Date.now());
    }
  }

  /**
   * Verifica si un token o sesión ha sido revocado
   */
  isTokenRevoked(token: string, payload?: { id?: any; sub?: any; iat?: number }): boolean {
    if (!token) return true;
    if (this.revokedTokens.has(token.trim())) return true;

    if (payload) {
      const uid = String(payload.id ?? payload.sub ?? '');
      const revokedAt = this.userRevocationTimestamps.get(uid);
      if (revokedAt && payload.iat) {
        // payload.iat está en segundos; revokedAt en milisegundos
        const issuedAtMs = payload.iat * 1000;
        if (issuedAtMs <= revokedAt) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Limpia registros de prueba o memoria
   */
  clear(): void {
    this.revokedTokens.clear();
    this.userRevocationTimestamps.clear();
  }
}

export const sessionService = new SessionService();
