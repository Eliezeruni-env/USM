import React from 'react';
import { useUsers } from '../context/UserContext';
import StatCards from '../components/StatCards';
import FilterPanel from '../components/FilterPanel';
import UserTable from '../components/UserTable';
import Pagination from '../components/Pagination';
import UserModal from '../components/UserModal';
import UserDetailDrawer from '../components/UserDetailDrawer';
import ResetPasswordModal from '../components/ResetPasswordModal';
import UserModulesModal from '../components/UserModulesModal';
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal';
import UserStatusConfirmModal from '../components/common/UserStatusConfirmModal';
import ImpersonateModal from '../components/ImpersonateModal';
import { IconPlus, IconCheck, IconX } from '../components/icons/FeatherIcons';

export default function UsersPage() {
  const {
    openCreateModal,
    toasts,
    userView,
    handleUserViewChange,
    userToDelete,
    isDeletingUser,
    confirmDeleteUser,
    cancelDeleteUser,
    userToToggleStatus,
    statusModalOpen,
    isUpdatingStatus,
    confirmToggleStatus,
    closeStatusModal,
    isImpersonateOpen,
    closeImpersonateModal,
    userToImpersonate
  } = useUsers();

  return (
    <div className="content">
      {/* Breadcrumbs */}
      <div className="crumbs">
        <a href="#home">Home</a>
        <span className="sep">/</span>
        <span>Gestión de usuarios</span>
      </div>

      <div className="user-views" role="tablist" aria-label="Vistas de usuarios">
        <button type="button" className={userView === 'all' ? 'selected' : ''} onClick={() => handleUserViewChange('all')}>Todos</button>
        <button type="button" className={userView === 'active' ? 'selected' : ''} onClick={() => handleUserViewChange('active')}>Activos</button>
        <button type="button" className={userView === 'inactive' ? 'selected' : ''} onClick={() => handleUserViewChange('inactive')}>Desactivados</button>
        <button type="button" className={userView === 'deleted' ? 'selected' : ''} onClick={() => handleUserViewChange('deleted')}>Eliminados</button>
      </div>

      {/* Header Card */}
      <div className="page-head">
        <div>
          <h1>Gestión de usuarios</h1>
          <p>Administra las cuentas, roles y accesos de las personas que trabajan en el sistema</p>
        </div>
        <button
          type="button"
          className="btn primary"
          onClick={openCreateModal}
          aria-label="Crear nuevo usuario"
        >
          <IconPlus size={15} />
          <span>Nuevo usuario</span>
        </button>
      </div>

      {/* Stat Cards (18 Total, 15 Activos, 3 Inactivos, 7 Sesiones hoy) */}
      <StatCards />

      {/* Filter Panel */}
      <FilterPanel />

      {/* User Table & Pagination */}
      <div className="table-card">
        <UserTable />
        <Pagination />
      </div>

      {/* Modales y Drawers montados globalmente en App.tsx */}
      <UserDetailDrawer />
      <ResetPasswordModal />
      <ConfirmDeleteModal
        isOpen={Boolean(userToDelete)}
        title="¿Eliminar usuario del sistema?"
        itemType="usuario / cliente"
        itemName={userToDelete ? `${userToDelete.fullName || ''} (${userToDelete.email || userToDelete.userName || ''})` : ''}
        description="Se revocará el acceso al sistema inmediatamente, se desasociarán sus licencias de proyectos activas y la acción quedará registrada en el log de auditoría."
        confirmLabel="Eliminar definitivamente"
        loading={isDeletingUser}
        onConfirm={confirmDeleteUser}
        onClose={cancelDeleteUser}
      />
      <UserStatusConfirmModal
        isOpen={statusModalOpen}
        user={userToToggleStatus}
        targetStatus={userToToggleStatus ? !userToToggleStatus.active : false}
        loading={isUpdatingStatus}
        onConfirm={confirmToggleStatus}
        onClose={closeStatusModal}
      />
      <ImpersonateModal
        isOpen={isImpersonateOpen}
        onClose={closeImpersonateModal}
        user={userToImpersonate}
      />

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'success' ? <IconCheck size={16} color="var(--green)" /> : <IconX size={16} color="#F87171" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
