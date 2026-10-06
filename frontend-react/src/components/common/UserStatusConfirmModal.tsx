import React, { useState, useEffect } from 'react';
import {
  IconAlertCircle,
  IconCheckCircle,
  IconShield,
  IconMail,
  IconLock,
  IconX,
  IconCheck
} from '../icons/FeatherIcons';

interface UserStatusConfirmModalProps {
  isOpen: boolean;
  user: any | null;
  targetStatus: boolean; // false = suspender/bloquear, true = reactivar
  onConfirm: (options: { reason: string; notifyEmail: boolean; notes?: string }) => Promise<void> | void;
  onClose: () => void;
  loading?: boolean;
}

const PRESET_SUSPEND_REASONS = [
  'Mora o impago recurrente de suscripción (> 5 días de gracia)',
  'Violación de términos de servicio o uso no autorizado',
  'Solicitud formal de baja temporal por el cliente',
  'Mantenimiento preventivo o verificación de seguridad',
  'Cierre o traspaso de operaciones comerciales'
];

const PRESET_REACTIVATE_REASONS = [
  'Pago regularizado y verificado exitosamente',
  'Acuerdo comercial o refinanciamiento aprobado',
  'Reactivación solicitada formalmente por el cliente',
  'Resolución favorable de incidencia de seguridad'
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
  const [doubleConfirmed, setDoubleConfirmed] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>(new Date().toLocaleString('es-DO'));

  useEffect(() => {
    if (isOpen) {
      const presets = isDeactivating ? PRESET_SUSPEND_REASONS : PRESET_REACTIVATE_REASONS;
      setSelectedPreset(presets[0]);
      setCustomReason('');
      setNotifyEmail(true);
      setDoubleConfirmed(!isDeactivating);
      setCurrentTime(new Date().toLocaleString('es-DO'));
    }
  }, [isOpen, isDeactivating]);

  if (!isOpen || !user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeactivating && !doubleConfirmed) return;

    const finalReason = customReason.trim()
      ? `${selectedPreset}: ${customReason.trim()}`
      : selectedPreset;

    onConfirm({
      reason: finalReason,
      notifyEmail
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(4px)',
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
          maxWidth: '540px',
          backgroundColor: '#FFFFFF',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: isDeactivating ? '1px solid #FCA5A5' : '1px solid #86EFAC',
          overflow: 'hidden',
          animation: 'slideUp 0.18s ease'
        }}
      >
        {/* Barra superior de color preventivo */}
        <div style={{ height: '5px', backgroundColor: isDeactivating ? '#DC2626' : '#10B981' }} />

        {/* Header Simbólico con Señal de Advertencia */}
        <div style={{
          padding: '20px 24px 16px',
          background: isDeactivating ? 'linear-gradient(180deg, #FEF2F2 0%, #FFFFFF 100%)' : 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)',
          borderBottom: '1px solid #F1F5F9',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              backgroundColor: isDeactivating ? '#FEE2E2' : '#DCFCE7',
              color: isDeactivating ? '#DC2626' : '#16A34A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              {isDeactivating ? <IconShield size={24} /> : <IconCheckCircle size={24} />}
            </div>
            <div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.4px',
                textTransform: 'uppercase',
                backgroundColor: isDeactivating ? '#FEE2E2' : '#DCFCE7',
                color: isDeactivating ? '#991B1B' : '#166534',
                marginBottom: '4px'
              }}>
                {isDeactivating ? '⚠️ Señal de Alerta y Seguridad' : '✅ Habilitación de Acceso'}
              </div>
              <h2 style={{
                fontSize: '18px',
                fontWeight: 800,
                color: '#0F172A',
                margin: 0,
                letterSpacing: '-0.3px'
              }}>
                {isDeactivating ? '¿Suspender y bloquear acceso al usuario?' : '¿Reactivar acceso al usuario?'}
              </h2>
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
              padding: '4px'
            }}
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Ficha del Usuario a Afectar */}
        <form onSubmit={handleSubmit} style={{ padding: '20px 24px' }}>
          <div style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '14px 16px',
            marginBottom: '18px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                  Cliente / Usuario Afectado
                </span>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                  {user.fullName || user.userName}
                </div>
                <div style={{ fontSize: '12.5px', color: '#64748B' }}>
                  {user.email} • {user.companyName || 'Sin Empresa'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{
                  display: 'inline-block',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  backgroundColor: isDeactivating ? '#DC2626' : '#10B981',
                  color: '#FFFFFF'
                }}>
                  {isDeactivating ? 'Pasa a: BLOQUEADO' : 'Pasa a: ACTIVO'}
                </span>
                <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '4px' }}>
                  Plan: {user.plan?.name || 'Estándar'}
                </div>
              </div>
            </div>
          </div>

          {/* Motivo de la Acción (Requerido para Auditoría) */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 700,
              color: '#1E293B',
              marginBottom: '6px'
            }}>
              Causa o Motivo del Movimiento <span style={{ color: '#DC2626' }}>* (Registrado en Auditoría)</span>
            </label>
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13.5px',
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

            <textarea
              rows={2}
              placeholder="Detalles adicionales opcionales para el log de auditoría..."
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13px',
                color: '#0F172A',
                backgroundColor: '#FFFFFF',
                outline: 'none',
                resize: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Notificación por Correo */}
          <div style={{
            background: '#F0F9FF',
            border: '1px solid #BAE6FD',
            borderRadius: '10px',
            padding: '12px 14px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <IconMail size={18} color="#0284C7" />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0369A1' }}>
                  Notificar al usuario por correo electrónico
                </div>
                <div style={{ fontSize: '11.5px', color: '#0284C7' }}>
                  Se enviará un aviso formal a <strong>{user.email || 'su correo'}</strong> con el motivo indicado.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              id="notifyEmailCheck"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
              style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#0284C7' }}
            />
          </div>

          {/* Bloque de Metadatos de Auditoría Automáticos */}
          <div style={{
            background: '#F8FAFC',
            border: '1px dashed #CBD5E1',
            borderRadius: '8px',
            padding: '10px 14px',
            marginBottom: '16px',
            fontSize: '12px',
            color: '#475569',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <span>⏱️ <strong>Hora automática:</strong> {currentTime}</span>
            <span>🛡️ <strong>Severidad:</strong> {isDeactivating ? 'ALTA (Bloqueo)' : 'INFO (Reactivación)'}</span>
            <span>📝 <strong>Acción:</strong> {isDeactivating ? 'SUSPEND_USER' : 'REACTIVATE_USER'}</span>
          </div>

          {/* Doble Verificación para Bloqueo */}
          {isDeactivating && (
            <div style={{
              background: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: '8px',
              padding: '10px 14px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <input
                type="checkbox"
                id="doubleConfirmCheck"
                checked={doubleConfirmed}
                onChange={(e) => setDoubleConfirmed(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#DC2626' }}
                required
              />
              <label htmlFor="doubleConfirmCheck" style={{ fontSize: '12.5px', fontWeight: 700, color: '#9F1239', cursor: 'pointer' }}>
                Confirmo conscientemente que voy a bloquear el acceso al sistema para este usuario.
              </label>
            </div>
          )}

          {/* Footer de Acciones */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading || (isDeactivating && !doubleConfirmed)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '13.5px',
                fontWeight: 700,
                color: '#FFFFFF',
                backgroundColor: isDeactivating
                  ? (doubleConfirmed ? '#DC2626' : '#9CA3AF')
                  : '#10B981',
                cursor: (loading || (isDeactivating && !doubleConfirmed)) ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {loading ? (
                <span>Procesando...</span>
              ) : isDeactivating ? (
                <>
                  <IconLock size={15} />
                  <span>Confirmar Bloqueo de Acceso</span>
                </>
              ) : (
                <>
                  <IconCheck size={15} />
                  <span>Confirmar Reactivación</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
