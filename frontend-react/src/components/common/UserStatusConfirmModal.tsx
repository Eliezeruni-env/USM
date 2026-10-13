import React, { useState, useEffect } from 'react';
import {
  IconShield,
  IconCheckCircle,
  IconMail,
  IconX,
  IconCheck,
  IconLock
} from '../icons/FeatherIcons';

interface UserStatusConfirmModalProps {
  isOpen: boolean;
  user: any | null;
  targetStatus: boolean; // false = suspender/desactivar, true = reactivar/activar
  onConfirm: (options: { reason: string; notifyEmail: boolean; notes?: string }) => Promise<void> | void;
  onClose: () => void;
  loading?: boolean;
}

const PRESET_SUSPEND_REASONS = [
  'Suspensión preventiva por administración',
  'Mora o impago recurrente de suscripción',
  'Solicitud formal de baja temporal por el cliente',
  'Mantenimiento preventivo o verificación de seguridad',
  'Cierre o traspaso de operaciones comerciales'
];

const PRESET_REACTIVATE_REASONS = [
  'Pago regularizado y verificado exitosamente',
  'Reactivación formal por la administración',
  'Reactivación solicitada por el cliente',
  'Resolución de incidencia de seguridad'
];

export default function UserStatusConfirmModal({
  isOpen,
  user,
  targetStatus,
  onConfirm,
  onClose,
  loading = false
}: UserStatusConfirmModalProps) {
  const isDeactivating = !targetStatus;
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');
  const [notifyEmail, setNotifyEmail] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      const presets = isDeactivating ? PRESET_SUSPEND_REASONS : PRESET_REACTIVATE_REASONS;
      setSelectedPreset(presets[0]);
      setCustomReason('');
      setNotifyEmail(true);
    }
  }, [isOpen, isDeactivating]);

  if (!isOpen || !user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = customReason.trim()
      ? `${selectedPreset}: ${customReason.trim()}`
      : selectedPreset;

    onConfirm({
      reason: finalReason,
      notifyEmail
    });
  };

  const displayName = user.fullName || user.userName || user.name || 'Usuario';
  const displayEmail = user.email || 'Sin correo registrado';
  const roleName = user.role || 'Usuario';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '16px',
        animation: 'fadeIn 0.15s ease'
      }}
      onClick={(e) => e.target === e.currentTarget && !loading && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.15)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          animation: 'slideUp 0.18s ease'
        }}
      >
        {/* Header minimalista y elegante */}
        <div style={{
          padding: '20px 24px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #F1F5F9'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: isDeactivating ? '#FEF2F2' : '#F0FDF4',
              color: isDeactivating ? '#DC2626' : '#16A34A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              {isDeactivating ? <IconLock size={18} /> : <IconCheckCircle size={18} />}
            </div>
            <div>
              <h2 style={{
                fontSize: '16px',
                fontWeight: 700,
                color: '#0F172A',
                margin: 0,
                letterSpacing: '-0.2px'
              }}>
                {isDeactivating ? 'Desactivar usuario' : 'Activar usuario'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748B' }}>
                {isDeactivating
                  ? 'Se revocará el acceso a CuadreEnv SaaS de inmediato.'
                  : 'Se restaurará el acceso y permisos a CuadreEnv SaaS.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            style={{
              background: 'none',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex'
            }}
          >
            <IconX size={16} />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} style={{ padding: '20px 24px' }}>
          {/* Ficha compacta de usuario */}
          <div style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            padding: '12px 14px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: '#EEF2FF',
                color: '#4B3FDE',
                fontWeight: 700,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                  {displayName}
                </div>
                <div style={{ fontSize: '12px', color: '#64748B' }}>
                  {displayEmail}
                </div>
              </div>
            </div>

            <span style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '3px 8px',
              borderRadius: '6px',
              background: '#F1F5F9',
              color: '#475569'
            }}>
              {roleName}
            </span>
          </div>

          {/* Motivo */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{
              display: 'block',
              fontSize: '12.5px',
              fontWeight: 600,
              color: '#334155',
              marginBottom: '6px'
            }}>
              Motivo del cambio de estado
            </label>
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
                outline: 'none',
                marginBottom: '8px'
              }}
            >
              {(isDeactivating ? PRESET_SUSPEND_REASONS : PRESET_REACTIVATE_REASONS).map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Nota adicional opcional para auditoría..."
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12.5px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Notificación limpia por correo */}
          <label style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px',
            cursor: 'pointer',
            fontSize: '12.5px',
            color: '#475569'
          }}>
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
              style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#4B3FDE' }}
            />
            <span>Enviar notificación por correo al usuario ({displayEmail})</span>
          </label>

          {/* Botones de acción limpios */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 600,
                color: '#475569',
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '13px',
                fontWeight: 600,
                color: '#FFFFFF',
                backgroundColor: isDeactivating ? '#DC2626' : '#16A34A',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? (
                <span>Guardando...</span>
              ) : isDeactivating ? (
                <>
                  <IconLock size={14} />
                  <span>Desactivar acceso</span>
                </>
              ) : (
                <>
                  <IconCheck size={14} />
                  <span>Activar acceso</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
