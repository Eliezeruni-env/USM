import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { useUsers } from '../context/UserContext';
import { IconX, IconCheck, IconKey, IconEye, IconEyeOff } from './icons/FeatherIcons';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess?: (user: any) => void;
}

export default function LoginModal({ isOpen, onClose, onLoginSuccess }: LoginModalProps) {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset' | 'mfa'>('login');
  
  // Login form states
  const [identifier, setIdentifier] = useState('admin@cuadre.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // MFA states
  const [mfaToken, setMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  
  // Forgot password states
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState('');
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  // Reset password states
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [tokenVerifiedUser, setTokenVerifiedUser] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useUsers();

  // Detectar si el usuario abrió la página con enlace ?token=...
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tokenParam = params.get('token');
      if (tokenParam) {
        setResetToken(tokenParam);
        setMode('reset');
        setLoading(true);
        authService.verifyResetToken(tokenParam)
          .then((res: any) => {
            if (res.valid) {
              setTokenVerifiedUser(res.email || res.userName || 'Usuario verificado');
            }
          })
          .catch((err: any) => {
            setError(err.response?.data?.message || err.message || 'El enlace de recuperación es inválido o ha expirado.');
          })
          .finally(() => setLoading(false));
      }
    } catch (_) {}
  }, []);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Por favor completa todos los campos.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({
        email: identifier.trim(),
        username: identifier.trim(),
        password
      });

      if (res.mfaRequired && res.mfaToken) {
        setMfaToken(res.mfaToken);
        setMfaCode('');
        setMode('mfa');
        setError('');
        return;
      }

      showToast(`¡Bienvenido, ${res.user?.fullName || res.user?.name || res.user?.email || identifier.trim()}! Acceso concedido.`);
      if (onLoginSuccess) onLoginSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Error al iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!mfaCode.trim()) {
      setError(useRecoveryCode ? 'Ingresa tu código de recuperación.' : 'Ingresa el código de 6 dígitos.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.validateLogin2FA(mfaToken, mfaCode.trim());
      showToast(`¡Bienvenido, ${res.user?.fullName || res.user?.name}! Acceso verificado con 2FA.`);
      if (onLoginSuccess) onLoginSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Código de verificación incorrecto.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setForgotSuccessMsg('');
    setDevResetToken(null);

    if (!forgotIdentifier.trim()) {
      setError('Por favor ingresa tu correo electrónico o nombre de usuario.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(forgotIdentifier.trim());
      setForgotSuccessMsg(res.message || 'Instrucciones enviadas exitosamente.');
      if (res.devToken) {
        setDevResetToken(res.devToken);
      }
      showToast('Enlace de recuperación generado (validez: 15 min).');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Error al solicitar recuperación.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!resetToken.trim()) {
      setError('El token de recuperación es requerido.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError('La nueva contraseña debe contener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden. Por favor verifícalas.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword(resetToken.trim(), newPassword);
      showToast('¡Contraseña restablecida con éxito!');
      // Limpiar parámetros de la URL
      if (window.history?.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setMode('login');
      setPassword(newPassword);
      setError('');
      setForgotSuccessMsg('');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Error al restablecer la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="dialog-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className="dialog" style={{ width: '420px', maxWidth: '95vw' }}>
        {/* Modal Header */}
        <div className="dialog-head">
          <div>
            <h3>
              {mode === 'login' && 'Iniciar Sesión en CuadreEnv'}
              {mode === 'mfa' && 'Verificación de Dos Pasos (2FA)'}
              {mode === 'forgot' && 'Recuperar Contraseña'}
              {mode === 'reset' && 'Establecer Nueva Contraseña'}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--ink-faint)' }}>
              {mode === 'login' && 'Acceso unificado para colaboradores y clientes'}
              {mode === 'mfa' && 'Introduce el código de tu aplicación autenticadora'}
              {mode === 'forgot' && 'Enlace seguro con validez estricta de 15 minutos'}
              {mode === 'reset' && 'Crea una contraseña segura para tu cuenta'}
            </p>
          </div>
          <button type="button" className="panel-close" onClick={onClose} aria-label="Cerrar modal">
            <IconX size={14} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="dialog-body" style={{ padding: '20px 24px' }}>
          {error && (
            <div style={{ background: '#FEE2E2', border: '1px solid #F87171', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', fontSize: '12.5px', marginBottom: '16px' }}>
              {error}
            </div>
          )}

          {/* 1. MODO INICIAR SESIÓN */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label htmlFor="login-identifier" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Usuario o Correo Electrónico
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Ej. wendy.ferreira o admin@cuadreenv.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoFocus
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div className="f-field" style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label htmlFor="login-password" style={{ fontWeight: 600, fontSize: '13px', margin: 0 }}>
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setForgotIdentifier(identifier.includes('@') ? identifier : '');
                    }}
                    style={{ background: 'none', border: 'none', color: '#4B3FDE', fontSize: '12px', cursor: 'pointer', padding: 0, fontWeight: 500 }}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ width: '100%', padding: '10px 38px 10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0 }}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn" onClick={onClose} style={{ padding: '9px 18px' }}>
                  Cancelar
                </button>
                <button type="submit" className="btn primary" disabled={loading} style={{ padding: '9px 20px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconCheck size={16} />
                  <span>{loading ? 'Validando...' : 'Iniciar Sesión'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 1.5. MODO VERIFICACIÓN DE DOS PASOS (MFA / 2FA) */}
          {mode === 'mfa' && (
            <form onSubmit={handleMfaSubmit}>
              <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: '#EEF2FF', color: '#4F46E5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                  <IconKey size={24} />
                </div>
                <h4 style={{ margin: '0 0 4px', fontSize: '15px', color: '#1E293B' }}>
                  {useRecoveryCode ? 'Código de Recuperación' : 'Código de Autenticación TOTP'}
                </h4>
                <p style={{ margin: 0, fontSize: '12px', color: '#64748B', lineHeight: 1.4 }}>
                  {useRecoveryCode
                    ? 'Introduce uno de tus códigos de recuperación de respaldo (formato XXXX-XXXX).'
                    : 'Abre tu aplicación autenticadora (Google Authenticator, Microsoft o Authy) e introduce el código de 6 dígitos.'}
                </p>
              </div>

              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label htmlFor="mfa-code" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', textAlign: 'center' }}>
                  {useRecoveryCode ? 'Código de Recuperación' : 'Código de 6 Dígitos'}
                </label>
                <input
                  id="mfa-code"
                  type="text"
                  placeholder={useRecoveryCode ? 'Ej. ABCD-1234' : '000000'}
                  maxLength={useRecoveryCode ? 16 : 6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '2px solid #4F46E5',
                    fontSize: useRecoveryCode ? '16px' : '22px',
                    textAlign: 'center',
                    letterSpacing: useRecoveryCode ? '2px' : '6px',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setUseRecoveryCode(!useRecoveryCode);
                    setMfaCode('');
                    setError('');
                  }}
                  style={{ background: 'none', border: 'none', color: '#4F46E5', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  {useRecoveryCode ? '← Usar código de 6 dígitos de la app' : '¿No tienes tu celular a mano? Usa un código de respaldo'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setMfaToken('');
                    setMfaCode('');
                    setError('');
                  }}
                  style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '12.5px', cursor: 'pointer', padding: 0 }}
                >
                  ← Volver al login
                </button>

                <button type="submit" className="btn primary" disabled={loading} style={{ padding: '9px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconCheck size={16} />
                  <span>{loading ? 'Verificando...' : 'Verificar y Entrar'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 2. MODO RECUPERAR CONTRASEÑA (SOLICITAR ENLACE DE 15 MIN) */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit}>
              {forgotSuccessMsg ? (
                <div style={{ background: '#ECFDF5', border: '1px solid #6EE7B7', color: '#065F46', padding: '14px', borderRadius: '8px', fontSize: '13px', lineHeight: 1.5, marginBottom: '16px' }}>
                  <div style={{ fontWeight: 600, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconCheck size={16} /> Correo de recuperación enviado
                  </div>
                  {forgotSuccessMsg}

                  {devResetToken && (
                    <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #A7F3D0', fontSize: '12px' }}>
                      <span style={{ color: '#047857', fontWeight: 600 }}>Entorno Local de Pruebas:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setResetToken(devResetToken);
                          setMode('reset');
                          setError('');
                        }}
                        style={{ display: 'block', marginTop: '6px', background: '#059669', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '11.5px' }}
                      >
                        Continuar directamente con el token recibido →
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5, marginTop: 0, marginBottom: '16px' }}>
                    Ingresa tu correo electrónico o nombre de usuario. Te enviaremos un enlace de un solo uso con <strong>validez de 15 minutos</strong> para que puedas crear una nueva contraseña de forma segura.
                  </p>

                  <div className="f-field" style={{ marginBottom: '16px' }}>
                    <label htmlFor="forgot-identifier" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Correo o Nombre de Usuario
                    </label>
                    <input
                      id="forgot-identifier"
                      type="text"
                      placeholder="Ej. wendy.ferreira o wendy@cuadreenv.com"
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      autoFocus
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                </>
              )}

              <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setForgotSuccessMsg('');
                  }}
                  style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '12.5px', cursor: 'pointer', padding: 0 }}
                >
                  ← Volver al login
                </button>

                {!forgotSuccessMsg && (
                  <button type="submit" className="btn primary" disabled={loading} style={{ padding: '9px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconKey size={15} />
                    <span>{loading ? 'Enviando...' : 'Enviar Enlace (15 min)'}</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* 3. MODO RESTABLECER CONTRASEÑA (INGRESAR NUEVA CLAVE CON TOKEN) */}
          {mode === 'reset' && (
            <form onSubmit={handleResetSubmit}>
              {tokenVerifiedUser && (
                <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1E40AF', padding: '8px 12px', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconCheck size={14} /> Cuenta identificada: <strong>{tokenVerifiedUser}</strong>
                </div>
              )}

              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label htmlFor="reset-token" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Código o Token de Recuperación
                </label>
                <input
                  id="reset-token"
                  type="text"
                  placeholder="Token recibido en tu correo"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontSize: '12px' }}
                />
              </div>

              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label htmlFor="reset-new-password" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Nueva Contraseña
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    style={{ width: '100%', padding: '10px 38px 10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0 }}
                  >
                    {showNewPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>

              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label htmlFor="reset-confirm-password" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Confirmar Nueva Contraseña
                </label>
                <input
                  id="reset-confirm-password"
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder="Repite la nueva contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '12.5px', cursor: 'pointer', padding: 0 }}
                >
                  ← Cancelar y volver al login
                </button>

                <button type="submit" className="btn primary" disabled={loading} style={{ padding: '9px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconCheck size={16} />
                  <span>{loading ? 'Guardando...' : 'Actualizar Contraseña'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
