import React from 'react';
import { IconAlertCircle, IconTrash, IconX } from '../icons/FeatherIcons';

/**
 * Modal universal para confirmar eliminación segura de cualquier entidad
 */
export default function ConfirmDeleteModal({
  isOpen,
  title = '¿Confirmar eliminación?',
  itemName,
  itemType = 'registro',
  description = 'Esta acción no se puede deshacer. Se revocará el acceso inmediatamente y se registrará en el sistema de auditoría.',
  confirmLabel = 'Eliminar definitivamente',
  cancelLabel = 'Cancelar',
  onConfirm,
  onClose,
  loading = false
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '16px',
        animation: 'fadeIn 0.15s ease'
      }}
      onClick={(e) => e.target === e.currentTarget && !loading && onClose?.()}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.08)',
          border: '1px solid #FEE2E2',
          overflow: 'hidden',
          animation: 'slideUp 0.18s ease'
        }}
      >
        {/* Barra superior de advertencia */}
        <div style={{ height: '4px', backgroundColor: '#DC2626' }} />

        <div style={{ padding: '24px' }}>
          {/* Icono y Encabezado */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: '#FEE2E2',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <IconAlertCircle size={24} />
            </div>

            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#111827', margin: 0 }}>
                {title}
              </h3>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: '4px 0 0', lineHeight: 1.4 }}>
                {description}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                background: 'none',
                border: 'none',
                color: '#9CA3AF',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex'
              }}
            >
              <IconX size={18} />
            </button>
          </div>

          {/* Caja con el elemento a eliminar */}
          {itemName && (
            <div
              style={{
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E7EB',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#9CA3AF',
                    display: 'block'
                  }}
                >
                  {itemType}
                </span>
                <strong style={{ fontSize: '14px', color: '#111827' }}>
                  {itemName}
                </strong>
              </div>

              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626'
                }}
              >
                Acción Irreversible
              </span>
            </div>
          )}

          {/* Acciones */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 8px rgba(220, 38, 38, 0.35)',
                transition: 'all 0.15s ease'
              }}
            >
              <IconTrash size={15} />
              <span>{loading ? 'Eliminando...' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
