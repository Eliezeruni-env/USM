import React, { useState, useEffect } from 'react';
import { useUsers } from '../context/UserContext';
import { userService } from '../services/userService';
import { useCurrency, CURRENCY_CONFIGS, CurrencyCode } from '../context/CurrencyContext';
import {
  IconUser,
  IconShield,
  IconLock,
  IconRefresh,
  IconCheck,
  IconX,
  IconPlus,
  IconTrash,
  IconEdit,
  IconBrand,
  IconCheckCircle,
  IconAlertCircle,
  IconCreditCard
} from '../components/icons/FeatherIcons';

function generateSecurePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789#@$%';
  let pass = '';
  for (let i = 0; i < 12; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

export default function SettingsPage() {
  const { showToast } = useUsers();
  const { currency, setCurrency, rates, updateRate, resetRates, convert, format } = useCurrency();
  const [activeTab, setActiveTab] = useState<'profile' | 'superadmins' | 'tenants' | 'currencies'>('profile');

  // Currency Rates Editor State
  const [rateDOP, setRateDOP] = useState<number>(rates.DOP);
  const [rateEUR, setRateEUR] = useState<number>(rates.EUR);
  const [previewAmount, setPreviewAmount] = useState<number>(49);

  // Active user data from session
  const [sessionUser, setSessionUser] = useState<any>(() => {
    try {
      const stored = sessionStorage.getItem('cuadreenv_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Profile Form state
  const [profileForm, setProfileForm] = useState({
    name: sessionUser?.fullName || sessionUser?.name || '',
    email: sessionUser?.email || '',
    username: sessionUser?.username || sessionUser?.userName || '',
    password: ''
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // SuperAdmins List state
  const [superAdmins, setSuperAdmins] = useState<any[]>([]);
  const [isLoadingSuperAdmins, setIsLoadingSuperAdmins] = useState(false);

  // Modal Crear/Editar SuperAdmin
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSuperAdmin, setEditingSuperAdmin] = useState<any>(null);
  const [modalForm, setModalForm] = useState({
    name: '',
    email: '',
    username: '',
    password: ''
  });
  const [isSubmittingModal, setIsSubmittingModal] = useState(false);

  // Load superadmins on mount or tab change
  const loadSuperAdmins = async () => {
    setIsLoadingSuperAdmins(true);
    try {
      const res = await userService.listSuperUsers();
      if (res && res.data) {
        setSuperAdmins(res.data);
      }
    } catch (err: any) {
      showToast(err?.message || 'Error al cargar SuperAdmins', 'error');
    } finally {
      setIsLoadingSuperAdmins(false);
    }
  };

  useEffect(() => {
    loadSuperAdmins();
  }, []);

  // Handle Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim() || !profileForm.email.trim() || !profileForm.username.trim()) {
      showToast('Por favor completa todos los campos requeridos.', 'error');
      return;
    }

    setIsSavingProfile(true);
    try {
      const payload: any = {
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        username: profileForm.username.trim()
      };
      if (profileForm.password.trim()) {
        if (profileForm.password.length < 8) {
          showToast('La nueva contraseña debe tener al menos 8 caracteres.', 'error');
          setIsSavingProfile(false);
          return;
        }
        payload.password = profileForm.password.trim();
      }

      const res = await userService.updateSuperAdmin(sessionUser.id, payload);
      showToast('Perfil de SuperAdmin actualizado exitosamente.');

      // Update local storage and session
      const updatedUser = {
        ...sessionUser,
        name: res.data.name,
        fullName: res.data.fullName || res.data.name,
        email: res.data.email,
        username: res.data.username || res.data.userName
      };
      sessionStorage.setItem('cuadreenv_user', JSON.stringify(updatedUser));
      setSessionUser(updatedUser);
      setProfileForm(prev => ({ ...prev, password: '' }));
      window.dispatchEvent(new Event('auth:login'));
      loadSuperAdmins();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Error al actualizar perfil', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Open Create SuperAdmin Modal
  const handleOpenCreateModal = () => {
    setEditingSuperAdmin(null);
    setModalForm({
      name: '',
      email: '',
      username: '',
      password: generateSecurePassword()
    });
    setIsModalOpen(true);
  };

  // Open Edit SuperAdmin Modal
  const handleOpenEditModal = (admin: any) => {
    setEditingSuperAdmin(admin);
    setModalForm({
      name: admin.name || admin.fullName || '',
      email: admin.email || '',
      username: admin.username || admin.userName || '',
      password: ''
    });
    setIsModalOpen(true);
  };

  // Submit Modal (Create or Edit)
  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalForm.name.trim() || !modalForm.email.trim() || !modalForm.username.trim()) {
      showToast('Todos los campos son obligatorios.', 'error');
      return;
    }

    if (!editingSuperAdmin && (!modalForm.password || modalForm.password.length < 8)) {
      showToast('La contraseña debe tener al menos 8 caracteres.', 'error');
      return;
    }

    setIsSubmittingModal(true);
    try {
      if (editingSuperAdmin) {
        const payload: any = {
          name: modalForm.name.trim(),
          email: modalForm.email.trim(),
          username: modalForm.username.trim()
        };
        if (modalForm.password.trim()) payload.password = modalForm.password.trim();

        await userService.updateSuperAdmin(editingSuperAdmin.id, payload);
        showToast('SuperAdmin actualizado con éxito.');
      } else {
        await userService.createSuperAdmin({
          name: modalForm.name.trim(),
          email: modalForm.email.trim(),
          username: modalForm.username.trim(),
          password: modalForm.password.trim()
        });
        showToast('Nuevo SuperAdmin creado y registrado con éxito.');
      }

      setIsModalOpen(false);
      loadSuperAdmins();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Error en la operación', 'error');
    } finally {
      setIsSubmittingModal(false);
    }
  };

  // Revoke SuperAdmin privilege
  const handleRevokeSuperAdmin = async (admin: any) => {
    if (admin.id === sessionUser?.id) {
      showToast('No puedes revocar tus propios privilegios de SuperAdmin.', 'error');
      return;
    }

    if (superAdmins.length <= 1) {
      showToast('No se puede revocar el último SuperAdmin de la plataforma.', 'error');
      return;
    }

    if (!window.confirm(`¿Estás seguro de degradar al SuperAdmin ${admin.name || admin.username} a rol Admin de Empresa?`)) {
      return;
    }

    try {
      await userService.removeSuperUser(admin.id);
      showToast('Privilegio de SuperAdmin revocado.');
      loadSuperAdmins();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Error al revocar SuperAdmin', 'error');
    }
  };

  return (
    <div className="content" style={{ padding: '24px 32px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <span style={{
            background: '#EEECFD',
            color: '#4B3FDE',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.5px'
          }}>
            PANEL DE CONTROL MAESTRO
          </span>
          <span style={{ fontSize: '13px', color: '#6B7280' }}>
            Multi-Tenant CuadreEnv
          </span>
        </div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#111827', margin: 0 }}>
          Configuración y SuperAdmins
        </h1>
        <p style={{ color: '#4B5563', fontSize: '14px', marginTop: '4px' }}>
          Administra tus credenciales directas, crea y gestiona cuentas de SuperAdmin adicionales y supervisa las reglas de aislamiento multi-tenant.
        </p>
      </div>

      {/* Tabs Navigation */}
      <div style={{
        display: 'flex',
        gap: '8px',
        borderBottom: '2px solid #E5E7EB',
        marginBottom: '24px'
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'profile' ? '3px solid #4B3FDE' : '3px solid transparent',
            color: activeTab === 'profile' ? '#4B3FDE' : '#6B7280',
            fontWeight: activeTab === 'profile' ? 700 : 500,
            fontSize: '14px',
            cursor: 'pointer',
            marginBottom: '-2px',
            transition: 'all 0.15s ease'
          }}
        >
          <IconUser size={17} />
          Mi Perfil SuperAdmin
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('superadmins')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'superadmins' ? '3px solid #4B3FDE' : '3px solid transparent',
            color: activeTab === 'superadmins' ? '#4B3FDE' : '#6B7280',
            fontWeight: activeTab === 'superadmins' ? 700 : 500,
            fontSize: '14px',
            cursor: 'pointer',
            marginBottom: '-2px',
            transition: 'all 0.15s ease'
          }}
        >
          <IconShield size={17} />
          Gestión de SuperAdmins ({superAdmins.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tenants')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'tenants' ? '3px solid #4B3FDE' : '3px solid transparent',
            color: activeTab === 'tenants' ? '#4B3FDE' : '#6B7280',
            fontWeight: activeTab === 'tenants' ? 700 : 500,
            fontSize: '14px',
            cursor: 'pointer',
            marginBottom: '-2px',
            transition: 'all 0.15s ease'
          }}
        >
          <IconBrand size={17} />
          Políticas Multi-Tenant &amp; SaaS
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('currencies')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'currencies' ? '3px solid #4B3FDE' : '3px solid transparent',
            color: activeTab === 'currencies' ? '#4B3FDE' : '#6B7280',
            fontWeight: activeTab === 'currencies' ? 700 : 500,
            fontSize: '14px',
            cursor: 'pointer',
            marginBottom: '-2px',
            transition: 'all 0.15s ease'
          }}
        >
          <IconCreditCard size={17} />
          Divisas y Tasas de Cambio
        </button>
      </div>

      {/* TAB 1: MI PERFIL */}
      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          {/* Identity Card */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #4B3FDE 0%, #7C3AED 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              fontWeight: 800,
              margin: '0 auto 16px',
              boxShadow: '0 4px 12px rgba(75, 63, 222, 0.3)'
            }}>
              {(sessionUser?.fullName || sessionUser?.name || 'S')[0]?.toUpperCase()}
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#111827', margin: '0 0 4px' }}>
              {sessionUser?.fullName || sessionUser?.name || 'SuperAdmin'}
            </h2>
            <div style={{ fontSize: '13px', color: '#6B7280', marginBottom: '12px' }}>
              @{sessionUser?.username || sessionUser?.userName || 'admin'}
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#F0FDF4',
              border: '1px solid #BBF7D0',
              color: '#166534',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 700
            }}>
              <IconShield size={13} /> SuperAdmin Global Activo
            </span>

            <div style={{ marginTop: '20px', textAlign: 'left', borderTop: '1px solid #F3F4F6', paddingTop: '16px' }}>
              <div style={{ fontSize: '12px', color: '#9CA3AF', marginBottom: '4px' }}>Nivel de Acceso:</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>Control Maestro USM &amp; CuadreEnv SaaS</div>
              <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '12px', marginBottom: '4px' }}>Empresa Vinculada:</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
                {sessionUser?.companyName || 'Acceso Global (Todas las Empresas)'}
              </div>
            </div>
          </div>

          {/* Profile Form Card */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', marginTop: 0, marginBottom: '6px' }}>
              Editar Información Personal &amp; Acceso
            </h3>
            <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '20px' }}>
              Los cambios se aplicarán inmediatamente en la base de datos de CuadreEnv SaaS (SQL Server).
            </p>

            <form onSubmit={handleSaveProfile}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                    Nombre Completo *
                  </label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm(p => ({ ...p, name: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm(p => ({ ...p, email: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                    Nombre de Usuario *
                  </label>
                  <input
                    type="text"
                    value={profileForm.username}
                    onChange={(e) => setProfileForm(p => ({ ...p, username: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                    Nueva Contraseña (Opcional)
                  </label>
                  <input
                    type="password"
                    placeholder="Dejar en blanco para no cambiar"
                    value={profileForm.password}
                    onChange={(e) => setProfileForm(p => ({ ...p, password: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{
                background: '#F9FAFB',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <IconLock size={18} color="#4B3FDE" />
                <span style={{ fontSize: '12.5px', color: '#4B5563' }}>
                  Tu contraseña se cifra con el estándar <strong>BCrypt (factor de costo 10)</strong> para compatibilidad nativa tanto en USM como en el SaaS CuadreEnv (.NET Core).
                </span>
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                style={{
                  background: '#4B3FDE',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '11px 24px',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: isSavingProfile ? 'not-allowed' : 'pointer',
                  opacity: isSavingProfile ? 0.7 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <IconCheck size={16} />
                {isSavingProfile ? 'Guardando Cambios...' : 'Guardar Cambios de Perfil'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: GESTIÓN DE SUPERADMINS */}
      {activeTab === 'superadmins' && (
        <div>
          {/* Header Action Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px'
          }}>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                SuperAdministradores Globales
              </h3>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: '4px 0 0' }}>
                Todos los usuarios con rol SuperAdmin tienen acceso maestro al UserManagement y control sobre todas las empresas.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              style={{
                background: '#4B3FDE',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 18px',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 4px rgba(75,63,222,0.2)'
              }}
            >
              <IconPlus size={16} />
              Nuevo SuperAdmin
            </button>
          </div>

          {/* Table */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#4B5563', textTransform: 'uppercase' }}>
                    SuperAdmin
                  </th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#4B5563', textTransform: 'uppercase' }}>
                    Usuario / Email
                  </th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#4B5563', textTransform: 'uppercase' }}>
                    Nivel de Acceso
                  </th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#4B5563', textTransform: 'uppercase' }}>
                    Estado
                  </th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#4B5563', textTransform: 'uppercase', textAlign: 'right' }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoadingSuperAdmins ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#6B7280' }}>
                      Cargando lista de SuperAdmins...
                    </td>
                  </tr>
                ) : superAdmins.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#6B7280' }}>
                      No se encontraron SuperAdmins registrados.
                    </td>
                  </tr>
                ) : (
                  superAdmins.map((admin) => {
                    const isCurrent = admin.id === sessionUser?.id || admin.email === sessionUser?.email;
                    return (
                      <tr key={admin.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.15s ease' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              background: '#EEECFD',
                              color: '#4B3FDE',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '14px'
                            }}>
                              {(admin.name || admin.fullName || 'A')[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#111827', fontSize: '14px' }}>
                                {admin.name || admin.fullName}
                                {isCurrent && (
                                  <span style={{
                                    marginLeft: '8px',
                                    background: '#E0E7FF',
                                    color: '#3730A3',
                                    fontSize: '11px',
                                    padding: '2px 8px',
                                    borderRadius: '10px',
                                    fontWeight: 700
                                  }}>
                                    Tú (Sesión actual)
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '12px', color: '#6B7280' }}>
                                ID: {admin.id} &bull; Creado: {admin.createdAt ? admin.createdAt.split('T')[0] : 'Activo'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontSize: '13.5px', color: '#111827', fontWeight: 500 }}>
                            {admin.email}
                          </div>
                          <div style={{ fontSize: '12px', color: '#6B7280' }}>
                            @{admin.username || admin.userName}
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <span style={{
                            background: '#FDF2F8',
                            color: '#BE185D',
                            border: '1px solid #FBCFE8',
                            padding: '4px 10px',
                            borderRadius: '16px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <IconShield size={12} /> SuperAdmin Maestro
                          </span>
                        </td>

                        <td style={{ padding: '14px 16px' }}>
                          <span style={{
                            background: '#F0FDF4',
                            color: '#166534',
                            border: '1px solid #BBF7D0',
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 600
                          }}>
                            Activo
                          </span>
                        </td>

                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(admin)}
                              style={{
                                background: '#F3F4F6',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                padding: '6px 10px',
                                fontSize: '12px',
                                fontWeight: 600,
                                color: '#374151',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title="Editar credenciales"
                            >
                              <IconEdit size={13} /> Editar
                            </button>

                            {!isCurrent && (
                              <button
                                type="button"
                                onClick={() => handleRevokeSuperAdmin(admin)}
                                style={{
                                  background: '#FEE2E2',
                                  border: '1px solid #FCA5A5',
                                  borderRadius: '6px',
                                  padding: '6px 10px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: '#B91C1C',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title="Degradar a Admin de Empresa"
                              >
                                <IconTrash size={13} /> Revocar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: POLÍTICAS MULTI-TENANT & SAAS */}
      {activeTab === 'tenants' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Card 1: Jerarquía de Roles */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <span style={{ fontSize: '24px' }}>🏛️</span>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                Jerarquía Multi-Tenant de la Plataforma
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
              <div style={{
                background: '#EEECFD',
                borderLeft: '4px solid #4B3FDE',
                padding: '12px 14px',
                borderRadius: '0 8px 8px 0'
              }}>
                <div style={{ fontWeight: 800, color: '#3229A8', fontSize: '13.5px' }}>
                  1. SuperAdmin (USM &amp; Control Global)
                </div>
                <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px', lineHeight: '1.4' }}>
                  Acceso irrestricto a la consola de UserManagement. Puede crear y configurar tantos SuperAdmins como desee, gestionar empresas y habilitar o deshabilitar módulos para cada cliente.
                </div>
              </div>

              <div style={{
                background: '#F0FDF4',
                borderLeft: '4px solid #16A34A',
                padding: '12px 14px',
                borderRadius: '0 8px 8px 0'
              }}>
                <div style={{ fontWeight: 800, color: '#15803D', fontSize: '13.5px' }}>
                  2. Admin de Empresa (Tenant Owner)
                </div>
                <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px', lineHeight: '1.4' }}>
                  Creado desde USM como cliente de la plataforma. Inicia sesión en CuadreEnv SaaS (`http://localhost:4200/login`). Administra exclusivamente los datos de su empresa y sus proyectos contratados.
                </div>
              </div>

              <div style={{
                background: '#F9FAFB',
                borderLeft: '4px solid #9CA3AF',
                padding: '12px 14px',
                borderRadius: '0 8px 8px 0'
              }}>
                <div style={{ fontWeight: 800, color: '#374151', fontSize: '13.5px' }}>
                  3. Empleados Operativos (Cajeros, Vendedores, etc.)
                </div>
                <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px', lineHeight: '1.4' }}>
                  Pertenecen exclusivamente a cada tenant. Son creados y asignados dentro de CuadreEnv SaaS por cada Admin de Empresa, evitando mezclar cuentas operativas con clientes SaaS globales en USM.
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Conectividad y Acceso Directo SaaS */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <span style={{ fontSize: '24px' }}>🔐</span>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Conectividad y Hashing BCrypt
                </h3>
              </div>

              <p style={{ fontSize: '13px', color: '#4B5563', lineHeight: '1.5' }}>
                Todas las cuentas generadas en USM se insertan en la base de datos SQL Server (`onionCrud.dbo.Users`) con un hash <strong>BCrypt estándar ($2a$10$)</strong> idéntico al que verifica el backend de CuadreEnv SaaS (.NET Core).
              </p>

              <div style={{
                background: '#FEF3C7',
                border: '1px solid #FCD34D',
                borderRadius: '8px',
                padding: '12px 14px',
                marginTop: '16px'
              }}>
                <div style={{ fontWeight: 700, color: '#92400E', fontSize: '12.5px', marginBottom: '4px' }}>
                  💡 Onboarding de Nuevas Empresas:
                </div>
                <div style={{ fontSize: '12px', color: '#78350F', lineHeight: '1.4' }}>
                  Si creas un Admin con la opción <strong>"Sin Empresa (SaaS Onboarding)"</strong>, al hacer login en CuadreEnv SaaS por primera vez, el sistema detectará que su empresa está pendiente y le solicitará los datos fiscales de su negocio.
                </div>
              </div>
            </div>

            <div style={{ marginTop: '24px' }}>
              <a
                href="http://localhost:4200/login"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: '#111827',
                  color: '#FFFFFF',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '13.5px'
                }}
              >
                Abrir Portal CuadreEnv SaaS (http://localhost:4200/login) ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DIVISAS Y TASAS DE CAMBIO */}
      {activeTab === 'currencies' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Card 1: Preferencia de Divisa Activa */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <span style={{ fontSize: '24px' }}>💱</span>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Divisa de Visualización Global
                </h3>
                <p style={{ fontSize: '13px', color: '#6B7280', margin: '2px 0 0' }}>
                  Selecciona la moneda en la que deseas ver los montos en todo el sistema.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '18px' }}>
              {(['DOP', 'USD', 'EUR'] as CurrencyCode[]).map((code) => {
                const isSelected = currency === code;
                const cfg = CURRENCY_CONFIGS[code];
                return (
                  <div
                    key={code}
                    onClick={() => {
                      setCurrency(code);
                      showToast(`Divisa global cambiada a ${cfg.name} (${code}).`);
                    }}
                    style={{
                      border: isSelected ? '2px solid #4B3FDE' : '1px solid #E5E7EB',
                      background: isSelected ? '#F5F3FF' : '#FFFFFF',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '24px' }}>{cfg.flag}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: isSelected ? '#3229A8' : '#111827' }}>
                          {cfg.name} ({code})
                        </div>
                        <div style={{ fontSize: '12px', color: '#6B7280' }}>
                          Símbolo: <strong>{cfg.symbol}</strong> • Formato: {code === 'DOP' ? 'RD$ 1,000.00' : (code === 'USD' ? '$1,000.00 USD' : '1,000.00 €')}
                        </div>
                      </div>
                    </div>

                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: isSelected ? '6px solid #4B3FDE' : '2px solid #D1D5DB',
                      background: '#FFFFFF'
                    }} />
                  </div>
                );
              })}
            </div>

            <div style={{
              background: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: '8px',
              padding: '12px 14px',
              marginTop: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <IconCheckCircle size={16} color="#16A34A" />
              <span style={{ fontSize: '12.5px', color: '#166534' }}>
                Tu preferencia se guarda automáticamente y se sincroniza con el selector rápido del Topbar.
              </span>
            </div>
          </div>

          {/* Card 2: Tasas de Cambio & Conversor en Vivo */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <span style={{ fontSize: '24px' }}>📈</span>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Tasas de Cambio de Referencia
                </h3>
                <p style={{ fontSize: '13px', color: '#6B7280', margin: '2px 0 0' }}>
                  Ajusta la tasa de cambio con respecto al Dólar (USD base).
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  🇩🇴 1 USD = ? DOP (Pesos Dominicanos)
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input
                    type="number"
                    step="0.05"
                    min="1"
                    value={rateDOP}
                    onChange={(e) => setRateDOP(Number(e.target.value))}
                    style={{
                      flex: 1,
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #D1D5DB',
                      fontSize: '14px',
                      fontWeight: 600
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateRate('DOP', Number(rateDOP));
                      showToast(`Tasa USD -> DOP actualizada a ${rateDOP}.`);
                    }}
                    style={{
                      background: '#4B3FDE',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '9px 16px',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  💶 1 USD = ? EUR (Euros)
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={rateEUR}
                    onChange={(e) => setRateEUR(Number(e.target.value))}
                    style={{
                      flex: 1,
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #D1D5DB',
                      fontSize: '14px',
                      fontWeight: 600
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateRate('EUR', Number(rateEUR));
                      showToast(`Tasa USD -> EUR actualizada a ${rateEUR}.`);
                    }}
                    style={{
                      background: '#4B3FDE',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '9px 16px',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => {
                    resetRates();
                    setRateDOP(60.50);
                    setRateEUR(0.92);
                    showToast('Tasas de cambio restauradas a los valores de referencia oficiales.');
                  }}
                  style={{
                    background: '#F3F4F6',
                    border: '1px solid #D1D5DB',
                    borderRadius: '6px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#4B5563',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <IconRefresh size={13} /> Restaurar Oficiales (BCRD / BCE)
                </button>
              </div>

              {/* Simulador de Conversión en Vivo */}
              <div style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '14px',
                marginTop: '10px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>
                  Simulador de Conversión en Vivo:
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '12px', color: '#64748B' }}>Monto Base USD:</span>
                  <input
                    type="number"
                    value={previewAmount}
                    onChange={(e) => setPreviewAmount(Number(e.target.value))}
                    style={{
                      width: '90px',
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      fontSize: '13px',
                      fontWeight: 700
                    }}
                  />
                  <span style={{ fontSize: '12px', color: '#64748B' }}>USD</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B' }}>🇩🇴 DOP</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B', marginTop: '2px' }}>
                      RD$ {(previewAmount * rates.DOP).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B' }}>💵 USD</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B', marginTop: '2px' }}>
                      ${previewAmount.toFixed(2)}
                    </div>
                  </div>

                  <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B' }}>💶 EUR</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B', marginTop: '2px' }}>
                      {(previewAmount * rates.EUR).toFixed(2)} €
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVO / EDITAR SUPERADMIN */}
      {isModalOpen && (
        <div
          className="overlay"
          onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="panel" style={{ maxWidth: '520px' }}>
            <div className="panel-head">
              <div>
                <h2>{editingSuperAdmin ? 'Editar SuperAdmin' : 'Nuevo SuperAdmin Global'}</h2>
                <p>
                  {editingSuperAdmin
                    ? `Modifica los accesos de ${editingSuperAdmin.name || editingSuperAdmin.username}`
                    : 'Crea una cuenta con privilegios maestros sobre toda la plataforma USM'}
                </p>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={() => setIsModalOpen(false)}
              >
                <IconX size={14} />
              </button>
            </div>

            <form className="panel-body" onSubmit={handleSubmitModal}>
              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label>Nombre Completo *</label>
                <input
                  type="text"
                  placeholder="Ej. Carlos Martínez"
                  value={modalForm.name}
                  onChange={(e) => setModalForm(p => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label>Correo Electrónico *</label>
                <input
                  type="email"
                  placeholder="admin@empresa.com"
                  value={modalForm.email}
                  onChange={(e) => setModalForm(p => ({ ...p, email: e.target.value }))}
                  required
                />
              </div>

              <div className="f-field" style={{ marginBottom: '14px' }}>
                <label>Nombre de Usuario *</label>
                <input
                  type="text"
                  placeholder="carlos.admin"
                  value={modalForm.username}
                  onChange={(e) => setModalForm(p => ({ ...p, username: e.target.value }))}
                  required
                />
              </div>

              <div className="f-field" style={{ marginBottom: '20px' }}>
                <label>
                  {editingSuperAdmin ? 'Nueva Contraseña (Opcional)' : 'Contraseña Inicial *'}
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder={editingSuperAdmin ? 'Dejar en blanco para no modificar' : 'Mínimo 8 caracteres'}
                    value={modalForm.password}
                    onChange={(e) => setModalForm(p => ({ ...p, password: e.target.value }))}
                    style={{ flex: 1 }}
                    required={!editingSuperAdmin}
                  />
                  <button
                    type="button"
                    onClick={() => setModalForm(p => ({ ...p, password: generateSecurePassword() }))}
                    style={{
                      background: '#F3F4F6',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      padding: '0 12px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '12px',
                      color: '#4B5563'
                    }}
                    title="Generar contraseña segura"
                  >
                    <IconRefresh size={14} /> Generar
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    background: '#F3F4F6',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    padding: '9px 16px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#4B5563',
                    cursor: 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingModal}
                  style={{
                    background: '#4B3FDE',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '9px 20px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: isSubmittingModal ? 'not-allowed' : 'pointer',
                    opacity: isSubmittingModal ? 0.7 : 1
                  }}
                >
                  {isSubmittingModal ? 'Guardando...' : (editingSuperAdmin ? 'Guardar Cambios' : 'Crear SuperAdmin')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
