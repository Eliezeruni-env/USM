import React, { useState } from 'react';
import { IconAlertTriangle, IconX } from '../icons/FeatherIcons';

interface BulkConfirmModalProps {
  isOpen: boolean;
  title: string;
  itemCount: number;
  actionType: 'SUSPENDER' | 'ELIMINAR' | 'ACTIVAR';
  onConfirm: () => void;
  onCancel: () => void;
  isProcessing?: boolean;
}

export default function BulkConfirmModal({
  isOpen,
  title,
  itemCount,
  actionType,
  onConfirm,
  onCancel,
  isProcessing = false
}: BulkConfirmModalProps) {
  const [typedConfirmation, setTypedConfirmation] = useState('');

  if (!isOpen) return null;

  const isConfirmed = typedConfirmation.trim().toUpperCase() === 'CONFIRMAR';

  return (
    <div className="modal-overlay" style={{ zIndex: 9999 }}>
      <div className="modal-content" style={{ maxWidth: '480px', padding: '24px', borderTop: '4px solid #EF4444' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#EF4444' }}>
            <IconAlertTriangle size={24} />
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
          >
            <IconX size={20} />
          </button>
        </div>

        <p style={{ color: '#334155', fontSize: '14px', lineHeight: '1.5', margin: '0 0 16px 0' }}>
          Esta acción afectará a <strong>{itemCount} registros</strong> simultáneamente. Para prevenir ejecuciones accidentales, debe escribir exactamente la palabra <strong>CONFIRMAR</strong> a continuación:
        </p>

        <input
          type="text"
          value={typedConfirmation}
          onChange={(e) => setTypedConfirmation(e.target.value)}
          placeholder="Escriba CONFIRMAR"
          disabled={isProcessing}
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '2px solid #CBD5E1',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 600,
            marginBottom: '20px',
            outline: 'none',
            boxSizing: 'border-box'
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            style={{
              padding: '8px 16px',
              background: '#F1F5F9',
              border: '1px solid #CBD5E1',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 500
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!isConfirmed || isProcessing}
            style={{
              padding: '8px 20px',
              background: isConfirmed ? '#EF4444' : '#FDA4AF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              cursor: isConfirmed ? 'pointer' : 'not-allowed',
              fontWeight: 600
            }}
          >
            {isProcessing ? 'Procesando...' : `Ejecutar (${actionType})`}
          </button>
        </div>
      </div>
    </div>
  );
}
