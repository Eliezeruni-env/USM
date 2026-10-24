import React, { useState } from 'react';
import { authService } from '../services/authService';
import { useCurrency, CURRENCY_CONFIGS, CurrencyCode } from '../context/CurrencyContext';
import { IconLogOut, IconSearch } from './icons/FeatherIcons';
import DemoNotificationBell from './DemoNotificationBell';

interface TopbarProps {
  onLogout: () => void;
  onSelectView?: (view: string) => void;
}

export default function Topbar({ onLogout, onSelectView }: TopbarProps) {
  const [currentUser, setCurrentUser] = useState(authService.getCurrentUser());
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const { currency, setCurrency } = useCurrency();

  const getInitials = (name?: string | null) => {
    if (!name) return 'AP';
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    authService.logout();
    onLogout();
  };

  return (
    <header className="topbar">
      <nav className="top-nav">
        <span>Panel</span>
        <span className="current">Usuarios</span>
        <span>Configuración</span>
      </nav>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open:command-palette'))}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: '#FAF9FD',
            border: '1px solid #E2E8F0',
            borderRadius: '9px',
            padding: '6px 12px',
            fontSize: '12.5px',
            color: '#64748B',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          title="Buscar rápido o ejecutar comandos (Ctrl + K)"
        >
          <IconSearch size={14} color="#6366F1" />
          <span style={{ fontWeight: 600, color: '#475569' }}>Buscar...</span>
          <kbd style={{ fontSize: '10px', background: '#FFFFFF', border: '1px solid #CBD5E1', padding: '1px 5px', borderRadius: '4px', fontWeight: 800, color: '#6366F1' }}>
            Ctrl K
          </kbd>
        </button>

        {/* Selector de Divisa Global */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#F1F0F5',
            padding: '3px',
            borderRadius: '20px',
            gap: '2px',
            border: '1px solid #E2E0EB'
          }}
          title="Cambiar divisa de visualización en todo el sistema"
        >
          {(['DOP', 'USD', 'EUR'] as CurrencyCode[]).map((code) => {
            const isSelected = currency === code;
            const cfg = CURRENCY_CONFIGS[code];
            return (
              <button
                key={code}
                type="button"
                onClick={() => setCurrency(code)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  border: 'none',
                  background: isSelected ? '#FFFFFF' : 'transparent',
                  color: isSelected ? '#4B3FDE' : '#615F72',
                  fontWeight: isSelected ? 800 : 600,
                  fontSize: '11.5px',
                  cursor: 'pointer',
                  boxShadow: isSelected ? '0 1px 3px rgba(75, 63, 222, 0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
                title={`Cambiar a ${cfg.name} (${cfg.symbol})`}
              >
                <span>{cfg.flag}</span>
                <span>{code}</span>
              </button>
            );
          })}
        </div>

        {/* Campanita de Notificaciones de Demos en Tiempo Real */}
        <DemoNotificationBell onSelectView={onSelectView} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12.5px', fontWeight: '600', color: 'var(--ink)' }}>
              {currentUser?.fullName || currentUser?.name || 'Admin Principal'}
            </span>
            <span style={{ fontSize: '10.5px', color: 'var(--purple-deep)', fontWeight: '600' }}>
              Rol: {currentUser?.role || 'Admin'}
            </span>
          </div>
          <div
            className="avatar"
            title={`${currentUser?.fullName || 'Admin'} (${currentUser?.role || 'Admin'})`}
          >
            {getInitials(currentUser?.fullName || currentUser?.name)}
          </div>
          <button type="button" className="btn" onClick={handleLogout} title="Cerrar sesión" aria-label="Cerrar sesión">
            <IconLogOut size={15} />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {showLogoutConfirm && (
        <div
          className="dialog-overlay"
          onClick={(event) => event.target === event.currentTarget && setShowLogoutConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-title"
        >
          <div className="dialog" style={{ width: '360px' }}>
            <div className="dialog-head">
              <div>
                <h3 id="logout-title">Cerrar sesión</h3>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--ink-faint)' }}>
                  ¿Seguro que deseas salir del UserManagement?
                </p>
              </div>
            </div>
            <div className="dialog-body" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn" onClick={() => setShowLogoutConfirm(false)}>
                Cancelar
              </button>
              <button type="button" className="btn primary" onClick={confirmLogout}>
                <IconLogOut size={15} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
