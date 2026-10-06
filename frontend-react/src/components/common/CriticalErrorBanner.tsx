import React from 'react';
import { IconAlertTriangle, IconRefreshCw, IconX } from '../icons/FeatherIcons';

interface CriticalErrorBannerProps {
  message: string;
  onDismiss: () => void;
  onRetry?: () => void;
}

export default function CriticalErrorBanner({ message, onDismiss, onRetry }: CriticalErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      style={{
        background: '#FEF2F2',
        borderBottom: '2px solid #EF4444',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        color: '#991B1B',
        boxShadow: '0 2px 8px rgba(239, 68, 68, 0.15)',
        position: 'sticky',
        top: 0,
        zIndex: 1000
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px' }}>
        <IconAlertTriangle size={20} color="#EF4444" />
        <div>
          <strong style={{ fontWeight: 700, marginRight: '6px' }}>ALERTA CRÍTICA:</strong>
          <span>{message}</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              background: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600
            }}
          >
            <IconRefreshCw size={14} />
            Reintentar
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          title="Cerrar notificación"
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#991B1B',
            display: 'flex',
            alignItems: 'center',
            padding: '4px'
          }}
        >
          <IconX size={18} />
        </button>
      </div>
    </div>
  );
}
