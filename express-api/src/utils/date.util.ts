// ============================================================================
// date.util.ts - Centralized Date & Timezone Normalization Utilities
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

export const DEFAULT_BUSINESS_TIMEZONE = 'America/Santo_Domingo'; // UTC-4 all year (AST)

/**
 * Normaliza cualquier entrada de fecha/hora (string de SQL Server, timestamp, Date)
 * a una cadena ISO 8601 UTC inequívoca que termina en 'Z'.
 * Maneja cadenas sin timezone ("2026-10-18 03:30:00" o "2026-10-18T03:30:00.123")
 * asegurando que se interpreten correctamente sin saltos ni desfases de horas.
 */
export function normalizeSqlDateTime(value: unknown, assumeUtc = true): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value.toISOString();
  }
  const str = String(value).trim();
  if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') return null;

  // Si ya termina en 'Z' o tiene offset +HH:mm / -HH:mm
  if (/[zZ]$/.test(str) || /[+-]\d{2}:\d{2}$/.test(str)) {
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }

  // Normalizar separador de espacio a 'T'
  let normalized = str.replace(' ', 'T');

  // Si no tiene zona horaria
  if (assumeUtc) {
    normalized = normalized + 'Z';
  } else {
    // Si la base de datos almacenó en hora local (GETDATE() en AST -04:00)
    normalized = normalized + '-04:00';
  }

  const d = new Date(normalized);
  if (isNaN(d.getTime())) {
    const fallback = new Date(str);
    return isNaN(fallback.getTime()) ? null : fallback.toISOString();
  }
  return d.toISOString();
}

/**
 * Obtiene la fecha local en formato YYYY-MM-DD para la zona horaria del negocio.
 * Resuelve el fallo crítico donde `new Date().toISOString().split('T')[0]` cambiaba de día después de las 8:00 PM.
 */
export function getBusinessDateString(date: Date | string | number = new Date(), timezone = DEFAULT_BUSINESS_TIMEZONE): string {
  const d = typeof date === 'object' && date instanceof Date ? date : new Date(date);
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
  const d = typeof date === 'object' && date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return 'Fecha inválida';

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
 * Formatea de forma amigable relativo al día de negocio: "Hoy, 02:30 PM", "Ayer, 05:15 PM" o "18/10/2026, 02:30 PM".
 */
export function formatFriendlyLastLogin(dateStr: string | null | undefined, timezone = DEFAULT_BUSINESS_TIMEZONE): string {
  if (!dateStr) return 'Nunca';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Nunca';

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
