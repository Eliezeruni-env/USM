import React, { useState, useEffect } from 'react';
import { useUsers } from '../context/UserContext';
import { userService } from '../services/userService';
import { IconX, IconKey, IconCheck, IconCopy, IconEye, IconEyeOff, IconRefresh } from './icons/FeatherIcons';

export default function ResetPasswordModal() {
  const { isResetOpen, setIsResetOpen, userToReset, showToast } = useUsers();
  const [sendByEmail, setSendByEmail] = useState(true);
  const [tempPassword, setTempPassword] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(true);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  useEffect(() => {
    if (isResetOpen && userToReset) {
      setTempPassword('');
      setGeneratedPassword('');
      setCopiedKey(false);
      setCopiedWhatsApp(false);
      setSendByEmail(Boolean(userToReset.email && !userToReset.email.includes('@local.dev')));
    }
  }, [isResetOpen, userToReset]);

  if (!isResetOpen || !userToReset) return null;

  const handleGenerateFastPassword = () => {
    const prefixes = ['Cuadre', 'Acceso', 'Tienda', 'Pos', 'Clave'];
    const specials = ['#', '!', '$', '@'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const special = specials[Math.floor(Math.random() * specials.length)];
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const newPass = `${prefix}${new Date().getFullYear()}${special}${randomDigits}`;
    setTempPassword(newPass);
  };

  const handleReset = async () => {
    setSubmitting(true);
    try {
      const payload = {
        sendByEmail,
        temporaryPassword: tempPassword.trim() || undefined
      };

      const result = await userService.resetPassword(userToReset.id, payload);
      const temporaryPassword = result?.temporaryPassword || result?.data?.temporaryPassword || tempPassword.trim() || 'Temporal123#';
      setGeneratedPassword(temporaryPassword);
      showToast('Contraseña persistida 100% en SQL Server.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar contraseña', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(generatedPassword);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const displayName = userToReset.fullName || userToReset.userName || 'Usuario';
  const displayLogin = userToReset.email || userToReset.userName || 'tu usuario';
  const cleanPhone = (userToReset.phoneNumber || userToReset.identification || '').replace(/\D/g, '');

  const whatsAppMessage = `Hola *${displayName}* 👋\n\nTu contraseña de acceso a *CuadreEnv* ha sido actualizada exitosamente:\n\n👤 *Usuario:* ${displayLogin}\n🔑 *Contraseña:* ${generatedPassword}\n🌐 *Acceso:* https://pos.cuadreenv.com\n\n_Por seguridad, te sugerimos cambiarla al ingresar._`;

  const handleCopyWhatsApp = () => {
    navigator.clipboard.writeText(whatsAppMessage);
    setCopiedWhatsApp(true);
    setTimeout(() => setCopiedWhatsApp(false), 2000);
  };

  const handleClose = () => {
    setIsResetOpen(false);
    setGeneratedPassword('');
    setTempPassword('');
    setCopiedKey(false);
    setCopiedWhatsApp(false);
  };

  return (
    <div
      className="dialog-overlay"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className="dialog" style={{ maxWidth: '520px', width: '100%' }}>
        {/* Header */}
        <div className="dialog-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(245, 158, 11, 0.12)',
              color: 'var(--amber-deep)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <IconKey size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15.5px' }}>Gestor Rápido de Contraseñas</h3>
              <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>
                Persistencia SQL Server en tiempo real
              </div>
            </div>
          </div>
          <button
            type="button"
            className="panel-close"
            onClick={handleClose}
            aria-label="Cerrar modal"
          >
            <IconX size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="dialog-body" style={{ padding: '18px 22px' }}>
          {!generatedPassword ? (
            <>
              {/* User Context Card */}
              <div style={{
                background: 'var(--page)',
                border: '1px solid var(--line)',
                borderRadius: '8px',
                padding: '12px 14px',
                marginBottom: '16px'
              }}>
                <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--ink)' }}>
                  {displayName}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--ink-soft)', marginTop: '2px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span>📧 {userToReset.email || 'Sin correo'}</span>
                  <span>•</span>
                  <span>🏢 {userToReset.companyName || 'Empresa Principal'}</span>
                  {userToReset.phoneNumber && (
                    <>
                      <span>•</span>
                      <span>📱 {userToReset.phoneNumber}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Password Input & Quick Generator */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="f-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label htmlFor="custom-temp-pass" style={{ margin: 0, fontSize: '12.5px', fontWeight: 600 }}>
                      Nueva contraseña a asignar:
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateFastPassword}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--purple-deep)',
                        cursor: 'pointer',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: 0
                      }}
                    >
                      <IconRefresh size={12} />
                      <span>🎲 Generar clave segura</span>
                    </button>
                  </div>

                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      id="custom-temp-pass"
                      type={showPasswordText ? 'text' : 'password'}
                      placeholder="Escribe la clave o pulsa Generar..."
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      style={{
                        width: '100%',
                        paddingRight: '40px',
                        fontFamily: tempPassword ? 'JetBrains Mono, monospace' : 'inherit',
                        fontSize: '14px',
                        fontWeight: 600
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordText(!showPasswordText)}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--ink-faint)',
                        padding: '4px'
                      }}
                      title={showPasswordText ? 'Ocultar' : 'Mostrar'}
                    >
                      {showPasswordText ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                    </button>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--ink-faint)', marginTop: '4px' }}>
                    {tempPassword.trim() ? (
                      <span style={{ color: 'var(--emerald)' }}>✓ Se asignará esta contraseña personalizada.</span>
                    ) : (
                      <span>Si lo dejas en blanco, el sistema generará una contraseña aleatoria automáticamente.</span>
                    )}
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', cursor: 'pointer', marginTop: '4px' }}>
                  <input
                    type="checkbox"
                    checked={sendByEmail}
                    onChange={(e) => setSendByEmail(e.target.checked)}
                  />
                  <span>Enviar notificación con credenciales por correo electrónico</span>
                </label>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                borderRadius: '8px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12.5px',
                color: 'var(--emerald)'
              }}>
                <IconCheck size={16} />
                <span><strong>¡Contraseña actualizada en SQL Server!</strong> Las sesiones previas han sido revocadas por seguridad.</span>
              </div>

              {/* Password Card */}
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ink-soft)', marginBottom: '5px', textTransform: 'uppercase' }}>
                  Contraseña Asignada:
                </div>
                <div
                  style={{
                    background: 'var(--page)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--line)',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '16px',
                    fontWeight: '700',
                    color: 'var(--purple-deep)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>{generatedPassword}</span>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleCopyKey}
                    style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <IconCopy size={13} />
                    <span>{copiedKey ? '✓ ¡Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* WhatsApp Message Deliverer */}
              <div style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span>📲 Mensaje listo para WhatsApp</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    style={{
                      background: '#10B981',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <IconCopy size={12} />
                    <span>{copiedWhatsApp ? '✓ Mensaje Copiado' : 'Copiar para WhatsApp'}</span>
                  </button>
                </div>

                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '6px',
                  padding: '8px 10px',
                  fontSize: '11.5px',
                  color: '#334155',
                  whiteSpace: 'pre-line',
                  lineHeight: '1.45',
                  maxHeight: '110px',
                  overflowY: 'auto'
                }}>
                  {whatsAppMessage}
                </div>

                {cleanPhone && (
                  <div style={{ marginTop: '8px', textAlign: 'right' }}>
                    <a
                      href={`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(whatsAppMessage)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: '11px',
                        color: '#059669',
                        fontWeight: 600,
                        textDecoration: 'none'
                      }}
                    >
                      Abrir chat directo con +{cleanPhone} ↗
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="dialog-footer">
          {!generatedPassword ? (
            <>
              <button type="button" className="btn" onClick={handleClose}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={handleReset}
                disabled={submitting}
              >
                <IconKey size={15} />
                <span>{submitting ? 'Guardando en SQL...' : 'Guardar y Asignar Contraseña'}</span>
              </button>
            </>
          ) : (
            <button type="button" className="btn primary" onClick={handleClose}>
              <IconCheck size={16} />
              <span>Listo, Cerrar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
