import React from 'react';
import { useUsers } from '../context/UserContext';
import { IconChevronLeft, IconChevronRight } from './icons/FeatherIcons';

export default function Pagination() {
  const { page, setPage, totalPages, totalUsers, pageSize, setPageSize } = useUsers();

  if (totalUsers === 0) return null;

  const startRecord = (page - 1) * pageSize + 1;
  const endRecord = Math.min(page * pageSize, totalUsers);

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div className="table-footer">
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <span className="page-badge">
          Página {page} de {totalPages || 1}
        </span>
        <span className="records-text" style={{ marginLeft: 0 }}>
          Mostrando {startRecord}–{endRecord} de {totalUsers} registros
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--ink-soft)' }}>
          <span>Mostrar:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            style={{
              height: '28px',
              padding: '0 8px',
              borderRadius: '6px',
              border: '1px solid var(--line)',
              fontSize: '12px',
              background: 'var(--card)',
              color: 'var(--ink)',
              cursor: 'pointer'
            }}
            aria-label="Registros por página"
          >
            <option value={10}>10 por pág.</option>
            <option value={20}>20 por pág.</option>
            <option value={50}>50 por pág.</option>
            <option value={100}>100 por pág.</option>
            <option value={500}>500 por pág.</option>
          </select>
        </div>
      </div>

      <div className="pager">
        {/* Botón Anterior */}
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage(p => Math.max(p - 1, 1))}
          aria-label="Página anterior"
        >
          <IconChevronLeft size={13} />
          <span>Anterior</span>
        </button>

        {/* Números de página */}
        {pages.map(num => (
          <button
            key={num}
            type="button"
            className={`num ${page === num ? 'active' : ''}`}
            onClick={() => setPage(num)}
            aria-label={`Ir a página ${num}`}
          >
            {num}
          </button>
        ))}

        {/* Botón Siguiente */}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage(p => Math.min(p + 1, totalPages))}
          aria-label="Página siguiente"
        >
          <span>Siguiente</span>
          <IconChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
