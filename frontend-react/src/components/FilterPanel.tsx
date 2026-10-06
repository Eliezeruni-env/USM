import React from 'react';
import { useUsers } from '../context/UserContext';
import { IconFilter, IconSearch, IconX } from './icons/FeatherIcons';

export default function FilterPanel() {
  const {
    filters,
    totalUsers,
    roles,
    companies,
    projects = [],
    handleFilterChange,
    handleClearFilters
  } = useUsers();

  return (
    <div className="filters">
      {/* Header */}
      <div className="filters-head">
        <div className="label">
          <IconFilter size={16} color="var(--purple)" />
          <span>Filtros</span>
        </div>
        <div className="count">{totalUsers} usuarios encontrados</div>
      </div>

      {/* Body */}
      <div className="filters-body">
        {/* Search */}
        <div className="field">
          <label htmlFor="filter-search">Nombre / email</label>
          <div className="control">
            <span className="leading">
              <IconSearch size={15} color="var(--ink-faint)" />
            </span>
            <input
              id="filter-search"
              type="text"
              placeholder="Buscar usuario..."
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
              aria-label="Buscar usuario por nombre o correo"
            />
          </div>
        </div>

        {/* Proyecto / Plataforma */}
        <div className="field">
          <label htmlFor="filter-project">Plataforma SaaS</label>
          <div className="control">
            <select
              id="filter-project"
              value={filters.projectId || 'Todos'}
              onChange={(e) => handleFilterChange('projectId', e.target.value)}
              aria-label="Filtrar por proyecto alquilado"
            >
              <option value="Todos">Todas las plataformas</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.shortName || p.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Rol */}
        <div className="field">
          <label htmlFor="filter-role">Rol</label>
          <div className="control">
            <select
              id="filter-role"
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              aria-label="Filtrar por rol"
            >
              <option value="Todos los roles">Todos los roles</option>
              {roles.map(r => (
                <option key={r.id} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Estatus */}
        <div className="field">
          <label htmlFor="filter-status">Estatus</label>
          <div className="control">
            <select
              id="filter-status"
              value={filters.active}
              onChange={(e) => handleFilterChange('active', e.target.value)}
              aria-label="Filtrar por estatus"
            >
              <option value="Todos">Todos</option>
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>
        </div>

        {/* Empresa / Sucursal */}
        <div className="field">
          <label htmlFor="filter-company">Empresa / sucursal</label>
          <div className="control">
            <select
              id="filter-company"
              value={filters.companyId}
              onChange={(e) => handleFilterChange('companyId', e.target.value)}
              aria-label="Filtrar por empresa o sucursal"
            >
              <option value="Todas">Todas</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>


        {/* Limpiar */}
        <button
          type="button"
          className="clear-btn"
          onClick={handleClearFilters}
          aria-label="Limpiar todos los filtros"
        >
          <IconX size={14} color="var(--ink-soft)" />
          <span>Limpiar</span>
        </button>
      </div>
    </div>
  );
}
