import nodemailer from 'nodemailer';
import { config } from '../config/env';
import { logger } from '../utils/logger';

const EMAIL_USER = config.smtp.user || 'peliezer51@gmail.com';
const EMAIL_PASS = config.smtp.password.replace(/^"|"$/g, '');
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

let transporter: nodemailer.Transporter | null = null;

if (EMAIL_PASS && EMAIL_PASS.trim() !== '') {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS
    }
  });
}

export interface WelcomeEmailParams {
  to: string;
  fullName: string;
  userName: string;
  email: string;
  password: string;
  role: string;
  companyName: string;
  plan?: {
    name?: string;
    price?: number;
    currency?: string;
    billingCycle?: string;
    status?: string;
  };
  projects?: any[];
}

export interface PasswordResetEmailParams {
  to: string;
  fullName: string;
  temporaryPassword: string;
}

export interface PasswordResetLinkEmailParams {
  to: string;
  fullName: string;
  resetUrl: string;
  expiresInMinutes?: number;
}

export interface InvoiceEmailParams {
  to: string;
  fullName: string;
  userName?: string;
  companyName?: string;
  invoiceNumber: string;
  projects?: Array<{
    projectName?: string;
    name?: string;
    projectId?: string;
    price?: number;
  }>;
  totalAmount: number | string;
  currency?: string;
  periodCovered?: string;
  paymentStatus?: string;
  customNotes?: string;
}

export const emailService = {
  async sendWelcomeCredentials({ to, fullName, userName, email, password, role, companyName, plan }: WelcomeEmailParams) {
    logger.info({ to, fullName, userName, role, companyName }, `[EMAIL] Enviando bienvenida y credenciales a ${to}`);

    if (!transporter) {
      return { success: true, simulated: true };
    }

    try {
      const planSection = plan ? `
        <div style="background: #EEECFD; border-radius: 10px; padding: 18px; margin: 18px 0; border: 1px solid #D2CBFB;">
          <h3 style="color: #31269B; margin: 0 0 10px; font-size: 15px;">📦 Detalles de tu Suscripción SaaS</h3>
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13.5px; color: #2B293A;">
            <span><strong>Plan Contratado:</strong></span>
            <span style="background: #4B3FDE; color: #fff; padding: 2px 8px; border-radius: 4px; font-weight: bold;">${plan.name || 'Estándar'}</span>
          </div>
          <div style="margin-bottom: 6px; font-size: 13.5px; color: #2B293A;">
            <strong>Precio mensual:</strong> $${plan.price || 0} ${plan.currency || 'USD'} / ${plan.billingCycle || 'mensual'}
          </div>
          <div style="font-size: 13.5px; color: #2B293A;">
            <strong>Estado de cuenta:</strong> <span style="color: #1D9E75; font-weight: bold;">${plan.status === 'paid' ? 'Al día (Primer período activo)' : 'Pendiente de cobro'}</span>
          </div>
        </div>
      ` : '';

      const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #E7E6EF; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <div style="background: #14131F; padding: 28px 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: -0.5px;">CuadreEnv</h1>
            <p style="color: #9A97B3; margin: 6px 0 0; font-size: 13px;">Plataforma Administrativa & Punto de Venta SaaS</p>
          </div>
          <div style="padding: 32px 28px;">
            <h2 style="color: #181722; font-size: 19px; margin-top: 0;">¡Bienvenido, ${fullName}!</h2>
            <p style="color: #615F72; font-size: 14px; line-height: 1.5;">
              Tu cuenta de acceso a <strong>CuadreEnv</strong> para <strong>${companyName}</strong> ha sido configurada y está lista para ser utilizada.
            </p>

            ${planSection}

            <div style="background: #F8FAFC; border-radius: 10px; padding: 18px; margin: 20px 0; border: 1px solid #E2E8F0;">
              <h4 style="margin: 0 0 12px; font-size: 14px; color: #1E293B;">🔑 Credenciales de Acceso</h4>
              <div style="margin-bottom: 8px; font-size: 13.5px; color: #334155;"><strong>Usuario / Email:</strong> ${userName} (${email})</div>
              <div style="margin-bottom: 8px; font-size: 13.5px; color: #334155;"><strong>Contraseña inicial:</strong> <code style="background: #EEECFD; color: #4B3FDE; padding: 3px 8px; border-radius: 6px; font-weight: bold;">${password}</code></div>
              <div style="margin-bottom: 8px; font-size: 13.5px; color: #334155;"><strong>Rol asignado:</strong> ${role}</div>
              <div style="font-size: 13.5px; color: #334155;"><strong>Empresa asignada:</strong> ${companyName}</div>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${APP_URL}" style="background: #4B3FDE; color: #ffffff; text-decoration: none; padding: 13px 30px; border-radius: 8px; font-weight: 600; font-size: 14px; display: inline-block;">
                Acceder al Panel de CuadreEnv
              </a>
            </div>

            <p style="color: #94A3B8; font-size: 12px; line-height: 1.4; margin-bottom: 0; border-top: 1px solid #F1F5F9; padding-top: 16px;">
              Si tienes preguntas sobre tu plan o facturación, puedes responder directamente a este correo o abrir un ticket desde el Centro de Soporte en tu panel.
            </p>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"CuadreEnv SaaS" <${EMAIL_USER}>`,
        to,
        subject: `Bienvenido a CuadreEnv — Acceso y Plan ${plan?.name || ''}`,
        html
      });

      return { success: true, delivered: true };
    } catch (err: any) {
      logger.error({ err: err.message }, '[Email Error] Error al enviar credenciales');
      return { success: false, error: err.message };
    }
  },

  async sendPasswordReset({ to, fullName, temporaryPassword }: PasswordResetEmailParams) {
    logger.info({ to, fullName }, `[EMAIL] Enviando reseteo de contraseña a ${to}`);

    if (!transporter) {
      return { success: true, simulated: true };
    }

    try {
      const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #E7E6EF; padding: 30px;">
          <h2 style="color: #181722; font-size: 18px;">Restablecimiento de Contraseña</h2>
          <p style="color: #615F72; font-size: 14px;">Hola, ${fullName}. Tu nueva contraseña temporal es:</p>
          <div style="background: #F3F3F8; padding: 14px; border-radius: 8px; text-align: center; font-size: 18px; font-family: monospace; font-weight: bold; color: #4B3FDE;">
            ${temporaryPassword}
          </div>
          <p style="color: #9694A8; font-size: 12px; margin-top: 18px;">
            Ingresa a <a href="${APP_URL}">${APP_URL}</a> con esta contraseña temporal y renuévala.
          </p>
        </div>
      `;

      await transporter.sendMail({
        from: `"CuadreEnv Soporte" <${EMAIL_USER}>`,
        to,
        subject: 'Restablecimiento de contraseña — CuadreEnv',
        html
      });
      return { success: true, delivered: true };
    } catch (err: any) {
      logger.error({ err: err.message }, '[Email Reset Error] Error al enviar reseteo');
      return { success: false, error: err.message };
    }
  },

  async sendPasswordResetLink({ to, fullName, resetUrl, expiresInMinutes = 15 }: PasswordResetLinkEmailParams) {
    logger.info({ to, fullName }, `[EMAIL] Enviando enlace de recuperación de contraseña (15 min) a ${to}`);

    if (!transporter) {
      return { success: true, simulated: true, resetUrl };
    }

    try {
      const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,0.06);">
          <div style="background: #14131F; padding: 26px 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 22px; letter-spacing: -0.5px;">CuadreEnv USM</h1>
            <p style="color: #94A3B8; margin: 4px 0 0; font-size: 13px;">Seguridad & Control de Acceso</p>
          </div>
          <div style="padding: 32px 28px;">
            <h2 style="color: #0F172A; font-size: 18px; margin-top: 0;">Recuperación de Contraseña</h2>
            <p style="color: #475569; font-size: 14.5px; line-height: 1.6;">
              Hola, <strong>${fullName}</strong>. Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en la plataforma CuadreEnv.
            </p>
            <div style="text-align: center; margin: 28px 0;">
              <a href="${resetUrl}" style="background: #4B3FDE; color: #ffffff; text-decoration: none; padding: 13px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block; box-shadow: 0 2px 8px rgba(75, 63, 222, 0.35);">
                Restablecer mi Contraseña
              </a>
            </div>
            <div style="background: #FEF3C7; border: 1px solid #FCD34D; border-radius: 8px; padding: 14px 16px; margin-bottom: 22px;">
              <p style="color: #92400E; margin: 0; font-size: 13px; font-weight: 500;">
                ⚠️ <strong>Aviso de seguridad:</strong> Este enlace expirará en <strong>${expiresInMinutes} minutos</strong> por protección de tu cuenta.
              </p>
            </div>
            <p style="color: #64748B; font-size: 13px; line-height: 1.5;">
              Si el botón anterior no funciona, copia y pega el siguiente enlace en tu navegador web:<br/>
              <a href="${resetUrl}" style="color: #4B3FDE; word-break: break-all; font-size: 12px;">${resetUrl}</a>
            </p>
            <hr style="border: 0; border-top: 1px solid #E2E8F0; margin: 24px 0;" />
            <p style="color: #94A3B8; font-size: 12px; margin: 0;">
              Si tú no solicitaste este cambio, puedes ignorar este correo; tu contraseña actual se mantendrá segura y sin modificaciones.
            </p>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"Seguridad CuadreEnv" <${EMAIL_USER}>`,
        to,
        subject: 'Recuperación de contraseña — CuadreEnv',
        html,
      });
      return { success: true, delivered: true };
    } catch (err: any) {
      logger.error({ err: err.message }, '[Email Reset Link Error] Error al enviar enlace');
      return { success: false, error: err.message };
    }
  },

  async sendInvoiceEmail({
    to,
    fullName,
    userName,
    companyName,
    invoiceNumber,
    projects = [],
    totalAmount,
    currency = 'USD',
    periodCovered = 'Mensualidad Corriente',
    paymentStatus = 'pending',
    customNotes
  }: InvoiceEmailParams) {
    logger.info({ to, invoiceNumber, totalAmount }, `[EMAIL] Despachando factura ${invoiceNumber} a ${to}`);

    if (!transporter) {
      return { success: true, simulated: true, invoiceNumber };
    }

    try {
      const isPaid = paymentStatus === 'paid';
      const statusColor = isPaid ? '#10B981' : '#F59E0B';
      const statusBg = isPaid ? '#ECFDF5' : '#FFFBEB';
      const statusText = isPaid ? 'PAGADA' : 'PENDIENTE DE PAGO';

      const projectRowsHtml = projects.map(p => {
        const pName = p.projectName || p.name || p.projectId || 'Servicio SaaS';
        const pPrice = Number(p.price || 0);
        return `
          <tr style="border-bottom: 1px solid #F1F5F9;">
            <td style="padding: 12px 8px; font-size: 13.5px; color: #1E293B; font-weight: 600;">
              ${pName}
            </td>
            <td style="padding: 12px 8px; font-size: 13px; color: #64748B;">
              Alquiler mensual de plataforma / licencia de uso
            </td>
            <td style="padding: 12px 8px; font-size: 13.5px; color: #1E293B; font-weight: 700; text-align: right;">
              $${pPrice.toFixed(2)} ${currency}
            </td>
          </tr>
        `;
      }).join('');

      const customNotesHtml = customNotes ? `
        <div style="margin-top: 20px; background: #F8FAFC; border-left: 4px solid #4B3FDE; padding: 14px 16px; border-radius: 0 8px 8px 0;">
          <strong style="color: #1E293B; font-size: 13px; display: block; margin-bottom: 4px;">Nota del Administrador:</strong>
          <span style="color: #475569; font-size: 13px; line-height: 1.4;">${customNotes}</span>
        </div>
      ` : '';

      const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,0.06);">
          <div style="background: #14131F; padding: 28px 26px; color: #ffffff;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td>
                  <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: #FFFFFF;">CuadreEnv</h1>
                  <p style="margin: 4px 0 0; font-size: 12px; color: #94A3B8;">Facturación Electrónica & Servicios Cloud SaaS</p>
                </td>
                <td style="text-align: right;">
                  <span style="background: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusColor}; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 700; text-transform: uppercase;">
                    ${statusText}
                  </span>
                </td>
              </tr>
            </table>
          </div>

          <div style="padding: 28px 26px;">
            <table style="width: 100%; margin-bottom: 24px; border-collapse: collapse;">
              <tr>
                <td style="vertical-align: top; width: 55%;">
                  <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #94A3B8; font-weight: 700; display: block;">FACTURADO A:</span>
                  <div style="font-size: 16px; font-weight: 700; color: #0F172A; margin-top: 4px;">${fullName}</div>
                  <div style="font-size: 13px; color: #475569; margin-top: 2px;">${companyName || 'Cliente Particular'}</div>
                  <div style="font-size: 13px; color: #64748B; margin-top: 2px;">${to}</div>
                </td>
                <td style="vertical-align: top; text-align: right; width: 45%;">
                  <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #94A3B8; font-weight: 700; display: block;">COMPROBANTE:</span>
                  <div style="font-size: 16px; font-weight: 800; color: #4B3FDE; margin-top: 4px;">${invoiceNumber}</div>
                  <div style="font-size: 12.5px; color: #64748B; margin-top: 2px;">Período: <strong>${periodCovered}</strong></div>
                  <div style="font-size: 12.5px; color: #64748B; margin-top: 2px;">Fecha de emisión: ${new Date().toLocaleDateString('es-DO')}</div>
                </td>
              </tr>
            </table>

            <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
              <thead>
                <tr style="background: #F8FAFC; border-bottom: 2px solid #E2E8F0; text-align: left;">
                  <th style="padding: 10px 8px; font-size: 12px; color: #475569; text-transform: uppercase;">Proyecto / Módulo</th>
                  <th style="padding: 10px 8px; font-size: 12px; color: #475569; text-transform: uppercase;">Detalle</th>
                  <th style="padding: 10px 8px; font-size: 12px; color: #475569; text-transform: uppercase; text-align: right;">Precio Mensual</th>
                </tr>
              </thead>
              <tbody>
                ${projectRowsHtml || `<tr><td colspan="3" style="padding: 12px 8px; font-size: 13px; color: #64748B;">Suscripción SaaS CuadreEnv</td></tr>`}
              </tbody>
            </table>

            <div style="margin-top: 20px; border-top: 2px solid #E2E8F0; padding-top: 14px; text-align: right;">
              <table style="margin-left: auto; border-collapse: collapse; min-width: 240px;">
                <tr>
                  <td style="padding: 4px 8px; font-size: 13px; color: #64748B;">Subtotal:</td>
                  <td style="padding: 4px 8px; font-size: 13px; color: #1E293B; font-weight: 600; text-align: right;">$${Number(totalAmount).toFixed(2)} ${currency}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 8px; font-size: 13px; color: #64748B;">Impuestos / Tasas:</td>
                  <td style="padding: 4px 8px; font-size: 13px; color: #1E293B; font-weight: 600; text-align: right;">$0.00 ${currency}</td>
                </tr>
                <tr style="border-top: 1px solid #CBD5E1;">
                  <td style="padding: 8px 8px; font-size: 16px; font-weight: 800; color: #0F172A;">Total a Pagar:</td>
                  <td style="padding: 8px 8px; font-size: 18px; font-weight: 800; color: #4B3FDE; text-align: right;">$${Number(totalAmount).toFixed(2)} ${currency}</td>
                </tr>
              </table>
            </div>

            ${customNotesHtml}

            <div style="margin-top: 28px; background: #F1F5F9; border-radius: 10px; padding: 18px; text-align: center;">
              <h4 style="margin: 0 0 6px; font-size: 14px; color: #1E293B;">¿Deseas realizar tu pago o enviar tu comprobante?</h4>
              <p style="margin: 0 0 14px; font-size: 12.5px; color: #64748B;">Aceptamos transferencias bancarias locales e internacionales. Contáctanos para confirmar tu acreditación.</p>
              <a href="${APP_URL}" style="background: #4B3FDE; color: #ffffff; text-decoration: none; padding: 10px 22px; border-radius: 7px; font-weight: 600; font-size: 13px; display: inline-block;">
                Acceder al Portal de Gestión
              </a>
            </div>

            <div style="margin-top: 24px; border-top: 1px solid #E2E8F0; padding-top: 16px; text-align: center;">
              <p style="font-size: 11.5px; color: #94A3B8; margin: 0;">
                Gracias por confiar en nuestras soluciones tecnológicas para tu negocio.
              </p>
            </div>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"CuadreEnv Facturación" <${EMAIL_USER}>`,
        to,
        subject: `Factura Digital ${invoiceNumber} — ${companyName || fullName} | CuadreEnv SaaS`,
        html
      });

      return { success: true, delivered: true, invoiceNumber };
    } catch (err: any) {
      logger.error({ err: err.message }, '[Email Invoice Error] Error al enviar factura');
      return { success: false, error: err.message, invoiceNumber };
    }
  },

  async sendStatusNotification({ to, subject, html }: { to: string; subject: string; html: string }) {
    if (!transporter) return { success: true, simulated: true };
    try {
      await transporter.sendMail({
        from: `"CuadreEnv Seguridad" <${EMAIL_USER}>`,
        to,
        subject,
        html
      });
      return { success: true, delivered: true };
    } catch (err: any) {
      logger.warn({ err: err.message }, `[EMAIL] Error enviando notificación de estado a ${to}`);
      return { success: false, error: err.message };
    }
  }
};
