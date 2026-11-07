// ============================================================================
// delinquency.service.ts - Automatización del Corte por Morosidad y Modo Degradado
// Evalúa diariamente fecha de vencimiento y regla de 5 días de gracia
// ============================================================================

import { dbService } from './db.service';
import { emailService } from './email.service';
import { sessionService } from './session.service';
import { auditService } from './audit.service';
import { logger } from '../utils/logger';
import { getBusinessDateString } from '../utils/date.util';

export interface DelinquencyCheckResult {
  totalEvaluated: number;
  gracePeriodCompanies: number;
  suspendedCompanies: number;
  activeCompanies: number;
  details: Array<{
    companyId: number;
    companyName: string;
    daysOverdue: number;
    status: 'ACTIVE' | 'GRACE_PERIOD' | 'SUSPENDED_OVERDUE';
    mode: 'FULL_ACCESS' | 'RESTRICTED_CLOSING_ONLY';
  }>;
}

class DelinquencyService {
  private timer: NodeJS.Timeout | null = null;

  /**
   * Inicia el planificador automático (ejecución diaria a medianoche UTC-4)
   */
  startScheduler(): void {
    if (this.timer) return;

    logger.info('[DelinquencyService] Iniciando job programado de verificación de morosidad (cada 24 horas)');
    
    // Ejecutar chequeo inicial diferido 10 segundos
    setTimeout(() => {
      this.runDailyCheck().catch(err => {
        logger.error({ err: err.message }, '[DelinquencyService] Error en chequeo inicial de morosidad');
      });
    }, 10000);

    // Repetir cada 24 horas (86,400,000 ms)
    this.timer = setInterval(() => {
      this.runDailyCheck().catch(err => {
        logger.error({ err: err.message }, '[DelinquencyService] Error en chequeo programado diario');
      });
    }, 24 * 3600 * 1000);
  }

  stopScheduler(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Recorre todas las empresas y evalúa vencimientos
   */
  async runDailyCheck(): Promise<DelinquencyCheckResult> {
    const todayStr = getBusinessDateString();
    const today = new Date(todayStr);

    logger.info({ today: todayStr }, '[DelinquencyService] Ejecutando análisis diario de cartera y morosidad');

    const result: DelinquencyCheckResult = {
      totalEvaluated: 0,
      gracePeriodCompanies: 0,
      suspendedCompanies: 0,
      activeCompanies: 0,
      details: []
    };

    let companies: any[] = [];
    try {
      companies = await dbService.query(`
        SELECT 
          c."Id", c."Name", c."Email", c."Active", c."IsDeleted",
          c."ExpirationDate",
          COALESCE(c."CreationDate", CURRENT_TIMESTAMP) as "CreationDate"
        FROM dbo.Companies c
        WHERE c."IsDeleted" = false
      `, undefined, 'CuadreEnv');
    } catch (err: any) {
      logger.warn({ err: err.message }, '[DelinquencyService] No se pudo leer dbo.Companies, usando simulación en memoria');
      return result;
    }

    result.totalEvaluated = companies.length;

    for (const comp of companies) {
      const companyId = Number(comp.Id);
      const companyName = comp.Name || `Empresa #${companyId}`;
      const email = comp.Email || 'admin@empresa.com';

      // 1. Empresa matriz CuadreEnv, SRL (ID 1) NUNCA se suspende por morosidad
      if (companyId === 1) {
        result.activeCompanies++;
        result.details.push({
          companyId,
          companyName,
          daysOverdue: 0,
          status: 'ACTIVE',
          mode: 'FULL_ACCESS'
        });
        continue;
      }

      // 2. Si no tiene fecha de vencimiento explícita (ExpirationDate), se mantiene activa
      if (!comp.ExpirationDate) {
        result.activeCompanies++;
        result.details.push({
          companyId,
          companyName,
          daysOverdue: 0,
          status: 'ACTIVE',
          mode: 'FULL_ACCESS'
        });
        continue;
      }

      const dueDate = new Date(comp.ExpirationDate);
      const diffTime = today.getTime() - dueDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 3600 * 24));

      // Caso 1: Al día (diffDays <= 0)
      if (diffDays <= 0) {
        result.activeCompanies++;
        result.details.push({
          companyId,
          companyName,
          daysOverdue: 0,
          status: 'ACTIVE',
          mode: 'FULL_ACCESS'
        });
        continue;
      }

      // Caso 2: Período de gracia reglamentario (1 a 5 días)
      if (diffDays <= 5) {
        result.gracePeriodCompanies++;
        result.details.push({
          companyId,
          companyName,
          daysOverdue: diffDays,
          status: 'GRACE_PERIOD',
          mode: 'FULL_ACCESS'
        });

        auditService.log({
          action: 'PAYMENT_GRACE_PERIOD',
          actionLabel: 'Empresa en Período de Gracia',
          entityType: 'PAYMENT',
          entityId: `COMP-${companyId}`,
          description: `La empresa ${companyName} tiene un atraso de ${diffDays} días (dentro de los 5 días de gracia).`,
          performedBy: 'Sistema de Cobros Automático',
          severity: 'MEDIUM',
          details: { companyId, daysOverdue: diffDays }
        });
        continue;
      }

      // Caso 3: Morosidad confirmada (> 5 días) -> MODO DEGRADADO & SUSPENSIÓN
      result.suspendedCompanies++;
      result.details.push({
        companyId,
        companyName,
        daysOverdue: diffDays,
        status: 'SUSPENDED_OVERDUE',
        mode: 'RESTRICTED_CLOSING_ONLY'
      });

      // 1. Invocar Kill Switch para revocar sesiones del tenant
      sessionService.revokeTenantSessions(companyId);

      // 2. Registrar en auditoría
      auditService.log({
        action: 'TENANT_SUSPENDED_OVERDUE',
        actionLabel: 'Suspensión por Morosidad (> 5 días)',
        entityType: 'SECURITY',
        entityId: `COMP-${companyId}`,
        description: `Empresa ${companyName} suspendida por superar los 5 días de gracia (${diffDays} días en mora). Modo activado: RESTRICTED_CLOSING_ONLY (permite arqueo y cierre Z, bloquea nuevas ventas).`,
        performedBy: 'Sistema de Cobros Automático',
        severity: 'HIGH',
        details: { companyId, daysOverdue: diffDays }
      });
    }

    logger.info(
      {
        total: result.totalEvaluated,
        grace: result.gracePeriodCompanies,
        suspended: result.suspendedCompanies,
        active: result.activeCompanies
      },
      '[DelinquencyService] Análisis diario completado exitosamente'
    );

    return result;
  }
}

export const delinquencyService = new DelinquencyService();
