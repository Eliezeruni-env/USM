// ============================================================================
// totp.util.ts - Generador y Validador TOTP Nativo (RFC 6238 & RFC 4226)
// Implementación 100% autónoma con crypto nativo de Node.js
// Compatible con Google Authenticator, Microsoft Authenticator, Authy, etc.
// ============================================================================

import crypto from 'crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Codifica un Buffer a Base32
 */
export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

/**
 * Decodifica una cadena Base32 a Buffer
 */
export function base32Decode(base32: string): Buffer {
  const clean = base32.replace(/[\s=-]/g, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;

    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/**
 * Genera un secreto aleatorio en Base32 (20 bytes = 160 bits, estándar RFC)
 */
export function generateTotpSecret(lengthBytes: number = 20): string {
  const randomBuffer = crypto.randomBytes(lengthBytes);
  return base32Encode(randomBuffer);
}

/**
 * Genera el URI compatible con aplicaciones de autenticación QR (otpauth://)
 */
export function generateTotpUri(
  email: string,
  secret: string,
  issuer: string = 'CuadreEnv USM'
): string {
  const cleanEmail = encodeURIComponent(email.trim());
  const cleanIssuer = encodeURIComponent(issuer.trim());
  return `otpauth://totp/${cleanIssuer}:${cleanEmail}?secret=${secret}&issuer=${cleanIssuer}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Calcula el código TOTP de 6 dígitos para un timestamp y secreto dado
 */
export function calculateTotpCode(
  secretBase32: string,
  timeMs: number = Date.now(),
  stepSeconds: number = 30
): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timeMs / 1000 / stepSeconds);

  // Crear buffer de 8 bytes para el contador (64-bit Big-Endian)
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigInt64BE(BigInt(counter));

  // HMAC-SHA1
  const hmac = crypto.createHmac('sha1', key);
  hmac.update(counterBuffer);
  const digest = hmac.digest();

  // Truncado dinámico según RFC 4226
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

/**
 * Valida un código TOTP ingresado por el usuario.
 * @param secretBase32 Clave secreta Base32 del usuario
 * @param token Código de 6 dígitos
 * @param window Pasos de tolerancia (1 = ±30 segundos de tolerancia a reloj desfasado)
 */
export function verifyTotpCode(
  secretBase32: string,
  token: string,
  window: number = 1
): boolean {
  if (!secretBase32 || !token) return false;
  const cleanToken = String(token).trim().replace(/\D/g, '');
  if (cleanToken.length !== 6) return false;

  const now = Date.now();
  const stepSeconds = 30;

  for (let step = -window; step <= window; step++) {
    const checkTime = now + step * stepSeconds * 1000;
    const expected = calculateTotpCode(secretBase32, checkTime, stepSeconds);
    if (crypto.timingSafeEqual(Buffer.from(cleanToken), Buffer.from(expected))) {
      return true;
    }
  }

  return false;
}

/**
 * Genera un conjunto de códigos de recuperación únicos (ej. 8 códigos de 8 caracteres)
 */
export function generateRecoveryCodes(count: number = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    codes.push(`${part1}-${part2}`);
  }
  return codes;
}
