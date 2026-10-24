import React from 'react';
import { useUsers } from '../context/UserContext';
import {
  IconEdit,
  IconKey,
  IconEye,
  IconTrash,
  IconShield,
  IconCheckCircle
} from './icons/FeatherIcons';

// Helper para obtener colores consistentes de avatar
function getAvatarBg(initials, id) {
  const colors = ['#4B3FDE', '#2E6FDD', '#BA7517', '#9694A8', '#1D9E75', '#B4372B'];
  return colors[id % colors.length] || '#4B3FDE';
}

// Helper para obtener iniciales
function getInitials(firstName, lastName, fullName) {
  if (firstName && lastName) {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  }
  if (fullName) {
    const parts = fullName.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'US';
}

import { formatFriendlyLastLogin } from '../utils/date.util';

// Helper para formatear fecha de último acceso
function formatLastLogin(dateStr) {
  return formatFriendlyLastLogin(dateStr);
}

// Helper para clase CSS de los badges de roles
function getRoleBadgeClass(role) {
  const r = (role || '').toLowerCase();
  if (r.includes('admin')) return 'pill role-admin';
  if (r.includes('cajero')) return 'pill role-cajero';
  if (r.includes('vendedor')) return 'pill role-vendedor';
  if (r.includes('supervisor')) return 'pill role-supervisor';
  return 'pill role-cajero';
}

export default function UserTable() {
  const {
    users,
    loading,
    userView,
    handleToggleStatus,
    handleDeleteUser,
    openEditModal,
    openResetPasswordModal,
    openDetailDrawer,
    openModulesModal,
    openImpersonateModal
  } = useUsers();

  if (loading && users.length === 0) {
    return (
      <div className="table-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--ink-faint)' }}>
        Cargando usuarios...
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="table-card" style={{ padding: '50px', textAlign: 'center' }}>
        <p style={{ fontSize: '15px', color: 'var(--ink-soft)', marginBottom: '8px' }}>
          No se encontraron usuarios con los filtros aplicados.
        </p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table>
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Super</th>
            <th>Empresa</th>
            <th>Estatus</th>
            <th>Último acceso</th>
            <th style={{ textAlign: 'right' }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const initials = getInitials(u.firstName, u.lastName, u.fullName);
            const avatarBg = getAvatarBg(initials, u.id);

            return (
              <tr key={u.id}>
                {/* Usuario (Avatar + Nombre + Email) */}
                <td>
                  <div className="user-cell">
                    <div className="user-avatar" style={{ background: avatarBg }}>
                      {initials}
                    </div>
                    <div>
                      <div className="user-name">{u.fullName || `${u.firstName} ${u.lastName}`}</div>
                      <div className="user-email">{u.email}</div>
                    </div>
                  </div>
                </td>

                {/* Rol & Tipo de Usuario */}
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                    <span className={getRoleBadgeClass(u.role)}>
                      {u.role}
                    </span>
                    {u.canCreateEmployees === false || (u as any).CanCreateEmployees === 0 || (u as any).CanCreateEmployees === false ? (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          background: '#F1F5F9',
                          color: '#475569',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          fontWeight: 700,
                          border: '1px solid #CBD5E1',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                        title="Usuario Único: No puede crear empleados"
                      >
                        👤 Solo
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          background: '#ECFDF5',
                          color: '#047857',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          fontWeight: 700,
                          border: '1px solid #A7F3D0',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                        title="Empresa con Empleados: Puede crear empleados"
                      >
                        👥 Equipo
                      </span>
                    )}
                  </div>
                </td>

                <td>
                  <span className={`super-badge ${u.isSuperUser === true ? 'enabled' : ''}`}>
                    {u.isSuperUser === true ? 'Sí' : 'No'}
                  </span>
                </td>

                {/* Empresa */}
                <td>
                  <span style={{ color: 'var(--ink)' }}>
                    {u.companyName || (u.companyId ? (u.companyId === 1 ? 'CuadreEnv, SRL' : u.companyId === 2 ? 'Sucursal Este' : 'Almacén Central') : <span style={{ color: '#4B3FDE', fontWeight: 600, fontSize: '0.78rem' }}>⚡ Sin Empresa (Onboarding)</span>)}
                  </span>
                </td>

                {/* Estatus con Switch Toggle o badge de Eliminado */}
                <td>
                  {userView === 'deleted' ? (
                    <span
                      className="pill"
                      style={{
                        background: '#FEE2E2',
                        color: '#991B1B',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '3px 9px',
                        fontSize: '0.75rem',
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#DC2626' }} />
                      Eliminado
                    </span>
                  ) : (
                    <div
                      className="status-toggle"
                      onClick={() => handleToggleStatus(u)}
                      title={`Click para ${u.active ? 'desactivar' : 'activar'}`}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && handleToggleStatus(u)}
                      aria-label={`Estado actual: ${u.active ? 'Activo' : 'Inactivo'}. Presiona para cambiar.`}
                    >
                      <div className={`switch ${u.active ? 'on' : 'off'}`} />
                      <span className={`status-label ${u.active ? 'on' : 'off'}`}>
                        {u.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                  )}
                </td>

                {/* Último acceso */}
                <td>
                  <span className="last-login">{formatLastLogin(u.lastLoginAt)}</span>
                </td>

                {/* Acciones */}
                <td>
                  <div className="actions-cell">
                    {userView === 'deleted' ? (
                      <button
                        type="button"
                        className="act-btn"
                        title="Reactivar y restaurar cuenta de usuario"
                        style={{
                          color: '#059669',
                          background: '#ECFDF5',
                          border: '1px solid #10B98144',
                          padding: '4px 10px',
                          width: 'auto',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          borderRadius: '7px',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                        }}
                        onClick={() => handleToggleStatus({ ...u, active: false })}
                        aria-label={`Restaurar y activar usuario ${u.fullName}`}
                      >
                        <IconCheckCircle size={15} />
                        <span>Activar / Restaurar</span>
                      </button>
                    ) : (
                      <>
                        {/* Editar */}
                        <button
                          type="button"
                          className="act-btn edit"
                          title="Editar usuario"
                          onClick={() => openEditModal(u)}
                          aria-label={`Editar usuario ${u.fullName}`}
                        >
                          <IconEdit size={15} />
                        </button>

                        {/* Gestionar Módulos y Accesos */}
                        <button
                          type="button"
                          className="act-btn"
                          title="Gestionar módulos y accesos del SaaS"
                          style={{ color: '#4B3FDE', background: '#4B3FDE12' }}
                          onClick={() => openModulesModal(u)}
                          aria-label={`Gestionar módulos de ${u.fullName}`}
                        >
                          <IconShield size={15} />
                        </button>

                        {/* Restablecer Contraseña */}
                        <button
                          type="button"
                          className="act-btn key"
                          title="Restablecer contraseña"
                          onClick={() => openResetPasswordModal(u)}
                          aria-label={`Restablecer contraseña de ${u.fullName}`}
                        >
                          <IconKey size={15} />
                        </button>

                        {/* Ver Detalle / Auditoría */}
                        <button
                          type="button"
                          className="act-btn"
                          title="Ver detalle"
                          onClick={() => openDetailDrawer(u)}
                          aria-label={`Ver detalles de ${u.fullName}`}
                        >
                          <IconEye size={15} />
                        </button>

                        {/* Impersonación (Login As) */}
                        <button
                          type="button"
                          className="act-btn"
                          title="Iniciar sesión como este usuario (Login As)"
                          style={{ color: '#4338CA', background: '#EEF2FF', border: '1px solid #C7D2FE' }}
                          onClick={() => openImpersonateModal(u)}
                          aria-label={`Iniciar sesión como ${u.fullName}`}
                        >
                          <span style={{ fontSize: '12px', fontWeight: 800 }}>👤 As</span>
                        </button>

                        {/* Eliminar usuario */}
                        <button
                          type="button"
                          className="act-btn danger"
                          title="Eliminar usuario"
                          onClick={() => handleDeleteUser(u)}
                          aria-label={`Eliminar usuario ${u.fullName}`}
                        >
                          <IconTrash size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
