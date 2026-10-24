// ============================================================================
// date.util.ts - Centralized Date & Timezone Utilities for React Frontend
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

export const DEFAULT_BUSINESS_TIMEZONE = 'America/Santo_Domingo'; // UTC-4 all year (AST)

/**
 * Normaliza cualquier entrada de fecha/hora (string de SQL Server, timestamp, Date)
 * a un objeto Date válido sin errores en navegadores.
 */
export function parseToDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') return null;

  // Si no tiene 'T' ni zona horaria, reemplazar espacio por 'T'
  let normalized = str.includes(' ') && !str.includes('T') ? str.replace(' ', 'T') : str;

  // Si no tiene indicación de zona horaria, asumir UTC para consistencia
  if (!/[zZ]$/.test(normalized) && !/[+-]\d{2}:\d{2}$/.test(normalized)) {
    normalized += 'Z';
  }

  const d = new Date(normalized);
  if (!isNaN(d.getTime())) return d;

  const fallback = new Date(str);
  return isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Obtiene la fecha local en formato YYYY-MM-DD para la zona horaria del negocio.
 * Corrige el bug donde `toISOString().split('T')[0]` cambiaba de día después de las 8:00 PM.
 */
export function getBusinessDateString(date: Date | string | number = new Date(), timezone = DEFAULT_BUSINESS_TIMEZONE): string {
  const d = typeof date === 'object' && date instanceof Date ? date : (parseToDate(date) || new Date());
  if (isNaN(d.getTime())) return new Date().toLocaleDateString('en-CA');

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

/**
 * Formatea fecha y hora completa en español para la zona horaria de negocio con 12 horas (AM/PM).
 */
export function formatBusinessDateTime(
  date: Date | string | number | null | undefined,
  timezone = DEFAULT_BUSINESS_TIMEZONE,
  includeSeconds = false
): string {
  if (!date) return 'Nunca';
  const d = parseToDate(date);
  if (!d) return 'Fecha inválida';

  return new Intl.DateTimeFormat('es-DO', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: true
  }).format(d);
}

/**
 * Formatea únicamente la fecha (DD/MM/YYYY) para la zona horaria de negocio.
 */
export function formatBusinessDate(
  date: Date | string | number | null | undefined,
  timezone = DEFAULT_BUSINESS_TIMEZONE
): string {
  if (!date) return '-';
  const d = parseToDate(date);
  if (!d) return '-';

  return new Intl.DateTimeFormat('es-DO', {
    timeZone: timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(d);
}

/**
 * Formatea únicamente la hora (hh:mm A) para la zona horaria de negocio.
 */
export function formatBusinessTime(
  date: Date | string | number | null | undefined,
  timezone = DEFAULT_BUSINESS_TIMEZONE
): string {
  if (!date) return '-';
  const d = parseToDate(date);
  if (!d) return '-';

  return new Intl.DateTimeFormat('es-DO', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(d);
}

/**
 * Formatea de forma amigable relativo al día de negocio: "Hoy, 02:30 PM", "Ayer, 05:15 PM" o "18/10/2026, 02:30 PM".
 */
export function formatFriendlyLastLogin(dateStr: string | null | undefined, timezone = DEFAULT_BUSINESS_TIMEZONE): string {
  if (!dateStr) return 'Nunca';
  const d = parseToDate(dateStr);
  if (!d) return 'Nunca';

  const todayStr = getBusinessDateString(new Date(), timezone);
  const targetDateStr = getBusinessDateString(d, timezone);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getBusinessDateString(yesterday, timezone);

  const timeStr = new Intl.DateTimeFormat('es-DO', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(d);

  if (targetDateStr === todayStr) {
    return `Hoy, ${timeStr}`;
  }
  if (targetDateStr === yesterdayStr) {
    return `Ayer, ${timeStr}`;
  }

  const dateFormatted = new Intl.DateTimeFormat('es-DO', {
    timeZone: timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(d);

  return `${dateFormatted}, ${timeStr}`;
}
