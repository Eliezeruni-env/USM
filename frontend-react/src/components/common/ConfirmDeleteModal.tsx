import React from 'react';
import { IconTrash, IconX, IconAlertTriangle } from '../icons/FeatherIcons';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title?: string;
  itemName?: string;
  itemType?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onClose?: () => void;
  loading?: boolean;
}

/**
 * Modal universal para confirmar eliminación segura con estética limpia y moderna
 */
export default function ConfirmDeleteModal({
  isOpen,
  title = '¿Eliminar usuario?',
  itemName,
  itemType = 'usuario',
  description = 'Esta acción revocará el acceso permanentemente y se registrará en la auditoría.',
  confirmLabel = 'Eliminar usuario',
  cancelLabel = 'Cancelar',
  onConfirm,
  onClose,
  loading = false
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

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
      onClick={(e) => e.target === e.currentTarget && !loading && onClose?.()}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.15)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          animation: 'slideUp 0.18s ease'
        }}
      >
        <div style={{ padding: '22px 24px' }}>
          {/* Header con icono suave */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#FEF2F2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <IconAlertTriangle size={18} />
              </div>

              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0, letterSpacing: '-0.2px' }}>
                  {title}
                </h3>
                <p style={{ fontSize: '12.5px', color: '#64748B', margin: '2px 0 0', lineHeight: 1.4 }}>
                  {description}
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
                padding: '4px',
                borderRadius: '6px',
                display: 'flex'
              }}
            >
              <IconX size={16} />
            </button>
          </div>

          {/* Ficha limpia del elemento */}
          {itemName && (
            <div
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '10px 14px',
                marginBottom: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    color: '#94A3B8',
                    display: 'block'
                  }}
                >
                  {itemType}
                </span>
                <strong style={{ fontSize: '13.5px', color: '#0F172A' }}>
                  {itemName}
                </strong>
              </div>

              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626'
                }}
              >
                Irreversible
              </span>
            </div>
          )}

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
              {cancelLabel}
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              <IconTrash size={14} />
              <span>{loading ? 'Eliminando...' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
