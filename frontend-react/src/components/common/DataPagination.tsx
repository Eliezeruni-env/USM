import React from 'react';
import { IconChevronLeft, IconChevronRight } from '../icons/FeatherIcons';

/**
 * Componente universal de paginación
 * @param {number} currentPage - Página actual (1-indexed)
 * @param {number} totalItems - Total de registros
 * @param {number} pageSize - Cantidad de registros por página
 * @param {function} onPageChange - Callback al cambiar de página
 * @param {function} onPageSizeChange - Callback al cambiar tamaño de página
 * @param {number[]} pageSizeOptions - Opciones de registros por página (ej: [10, 25, 50])
 */
export default function DataPagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100]
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, totalItems);

  const getVisiblePages = () => {
    const delta = 1;
    const range = [];
    const rangeWithDots = [];

    for (
      let i = Math.max(2, safeCurrentPage - delta);
      i <= Math.min(totalPages - 1, safeCurrentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (safeCurrentPage - delta > 2) {
      rangeWithDots.push(1, '...');
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (safeCurrentPage + delta < totalPages - 1) {
      rangeWithDots.push('...', totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    return [...new Set(rangeWithDots)];
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 18px',
        backgroundColor: '#FFFFFF',
        borderTop: '1px solid #EAEAEF',
        flexWrap: 'wrap',
        gap: '12px',
        fontSize: '13px',
        color: '#4B5563'
      }}
    >
      {/* Conteo de registros */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <span>
          Mostrando{' '}
          <strong style={{ color: '#111827', fontWeight: 600 }}>{startItem}</strong> -{' '}
          <strong style={{ color: '#111827', fontWeight: 600 }}>{endItem}</strong> de{' '}
          <strong style={{ color: '#111827', fontWeight: 700 }}>{totalItems}</strong> registros
        </span>

        {onPageSizeChange && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#6B7280' }}>Mostrar:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                border: '1px solid #D1D5DB',
                borderRadius: '6px',
                backgroundColor: '#F9FAFB',
                color: '#374151',
                cursor: 'pointer',
                fontWeight: 600,
                outline: 'none'
              }}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / pág
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Controles de página */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage - 1)}
          disabled={safeCurrentPage <= 1}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            border: '1px solid #E5E7EB',
            backgroundColor: safeCurrentPage <= 1 ? '#F3F4F6' : '#FFFFFF',
            color: safeCurrentPage <= 1 ? '#9CA3AF' : '#374151',
            cursor: safeCurrentPage <= 1 ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease'
          }}
          title="Página anterior"
        >
          <IconChevronLeft size={16} />
        </button>

        {getVisiblePages().map((p, idx) => {
          if (p === '...') {
            return (
              <span
                key={`dots-${idx}`}
                style={{
                  padding: '0 6px',
                  color: '#9CA3AF',
                  fontSize: '13px',
                  userSelect: 'none'
                }}
              >
                ...
              </span>
            );
          }

          const isActive = p === safeCurrentPage;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              style={{
                minWidth: '32px',
                height: '32px',
                padding: '0 6px',
                borderRadius: '6px',
                border: isActive ? '1px solid #4F46E5' : '1px solid #E5E7EB',
                backgroundColor: isActive ? '#4F46E5' : '#FFFFFF',
                color: isActive ? '#FFFFFF' : '#374151',
                fontWeight: isActive ? 700 : 500,
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= totalPages}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            border: '1px solid #E5E7EB',
            backgroundColor: safeCurrentPage >= totalPages ? '#F3F4F6' : '#FFFFFF',
            color: safeCurrentPage >= totalPages ? '#9CA3AF' : '#374151',
            cursor: safeCurrentPage >= totalPages ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease'
          }}
          title="Página siguiente"
        >
          <IconChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
