import React, { useState } from 'react';
import { authService } from '../services/authService';
import { useUsers } from '../context/UserContext';
import { IconX, IconCheck } from './icons/FeatherIcons';

export default function LoginModal({ isOpen, onClose, onLoginSuccess }) {
  const [identifier, setIdentifier] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useUsers();

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Por favor completa todos los campos.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({
        username: identifier.trim(),
        password
      });

      showToast(`¡Bienvenido, ${res.user?.fullName || res.user?.name}! Acceso concedido.`);
      if (onLoginSuccess) onLoginSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión.');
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
      <div className="dialog" style={{ width: '400px' }}>
        <div className="dialog-head">
          <div>
            <h3>Iniciar Sesión en CuadreEnv</h3>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--ink-faint)' }}>
              Acceso para colaboradores y clientes
            </p>
          </div>
          <button type="button" className="panel-close" onClick={onClose} aria-label="Cerrar modal">
            <IconX size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="dialog-body">
          {error && (
            <div style={{ background: '#FEE2E2', border: '1px solid #F87171', color: '#B91C1C', padding: '10px', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px' }}>
              {error}
            </div>
          )}

          <div className="f-field" style={{ marginBottom: '14px' }}>
            <label htmlFor="login-identifier">Usuario o Correo Electrónico</label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              placeholder="Ej. wendy.ferreira o admin@cuadreenv.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoFocus
            />
          </div>

          <div className="f-field" style={{ marginBottom: '6px' }}>
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <p style={{ fontSize: '11px', color: 'var(--ink-faint)', margin: '4px 0 0' }}>
            Ingresa con las credenciales que fueron asignadas por el administrador.
          </p>

          <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn primary" disabled={loading}>
              <IconCheck size={16} />
              <span>{loading ? 'Validando...' : 'Iniciar Sesión'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
