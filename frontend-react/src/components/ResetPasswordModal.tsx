import React, { useState } from 'react';
import { useUsers } from '../context/UserContext';
import { userService } from '../services/userService';
import { IconX, IconKey, IconCheck } from './icons/FeatherIcons';

export default function ResetPasswordModal() {
  const { isResetOpen, setIsResetOpen, userToReset, showToast } = useUsers();
  const [sendByEmail, setSendByEmail] = useState(true);
  const [tempPassword, setTempPassword] = useState('');
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isResetOpen || !userToReset) return null;

  const handleReset = async () => {
    setSubmitting(true);
    try {
      const payload = {
        sendByEmail,
        temporaryPassword: tempPassword.trim() || undefined
      };

      const result = await userService.resetPassword(userToReset.id, payload);
      const temporaryPassword = result?.temporaryPassword || result?.data?.temporaryPassword;
      setGeneratedPassword(temporaryPassword || 'Temporal123#');
      showToast('Contraseña restablecida correctamente.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setIsResetOpen(false);
    setGeneratedPassword('');
    setTempPassword('');
    setCopied(false);
  };

  return (
    <div
      className="dialog-overlay"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className="dialog">
        {/* Header */}
        <div className="dialog-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ color: 'var(--amber-deep)' }}>
              <IconKey size={18} />
            </div>
            <h3>Restablecer contraseña</h3>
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
        <div className="dialog-body">
          {!generatedPassword ? (
            <>
              <p style={{ fontSize: '13.5px', color: 'var(--ink-soft)', marginTop: 0, lineHeight: 1.5 }}>
                ¿Estás seguro de que deseas restablecer la contraseña de acceso para{' '}
                <strong style={{ color: 'var(--ink)' }}>{userToReset.fullName}</strong> ({userToReset.email})?
              </p>

              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={sendByEmail}
                    onChange={(e) => setSendByEmail(e.target.checked)}
                  />
                  <span>Enviar instrucciones y contraseña por correo electrónico</span>
                </label>

                <div className="f-field" style={{ marginTop: '6px' }}>
                  <label htmlFor="custom-temp-pass">Contraseña temporal específica (opcional):</label>
                  <input
                    id="custom-temp-pass"
                    type="text"
                    placeholder="Dejar en blanco para autogenerar"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              <div style={{ fontSize: '13.5px', color: 'var(--ink-soft)', marginBottom: '12px' }}>
                La contraseña ha sido actualizada. Comparte la siguiente clave temporal con el usuario:
              </div>
              <div
                style={{
                  background: 'var(--page)',
                  padding: '12px',
                  borderRadius: '9px',
                  border: '1px solid var(--line)',
                  fontFamily: 'JetBrains Mono',
                  fontSize: '16px',
                  fontWeight: '600',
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
                  onClick={handleCopy}
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                >
                  {copied ? '✓ Copiado' : 'Copiar'}
                </button>
              </div>
              <p style={{ fontSize: '11.5px', color: 'var(--ink-faint)', marginTop: '10px', marginBottom: 0 }}>
                El usuario deberá cambiarla obligatoriamente en su próximo inicio de sesión.
              </p>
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
                <span>{submitting ? 'Generando...' : 'Generar nueva contraseña'}</span>
              </button>
            </>
          ) : (
            <button type="button" className="btn primary" onClick={handleClose}>
              <IconCheck size={16} />
              <span>Entendido</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
