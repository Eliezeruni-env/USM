// ============================================================================
// RolesPermissionsPage.tsx - Gestión RBAC Multi-Tenant y Módulos Canónicos
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import {
  roleService,
  CANONICAL_MODULES,
  CANONICAL_PERMISSIONS,
  CanonicalModule,
  UsmRole
} from '../services/roleService';
import { mockAnalyticsService } from '../services/mockAnalyticsService';
import {
  IconShield,
  IconPlus,
  IconCheck,
  IconX,
  IconEdit,
  IconTrash,
  IconUsers,
  IconLock,
  IconCheckCircle,
  IconSearch,
  IconLayers,
  IconCreditCard,
  IconInvoice,
  IconBarChart,
  IconCart,
  IconSettings,
  IconTrendingUp,
  IconCopy
} from '../components/icons/FeatherIcons';

const MODULE_ICONS: Record<string, React.ReactNode> = {
  dashboard: <IconTrendingUp size={18} />,
  reports: <IconBarChart size={18} />,
  sales: <IconCart size={18} />,
  billing: <IconInvoice size={18} />,
  cashregister: <IconCreditCard size={18} />,
  receivables: <IconCreditCard size={18} />,
  customers: <IconUsers size={18} />,
  inventory: <IconLayers size={18} />,
  purchases: <IconCart size={18} />,
  audit: <IconShield size={18} />,
  company: <IconSettings size={18} />
};

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  view: { label: 'Visualizar (view)', color: '#0EA5E9' },
  create: { label: 'Crear (create)', color: '#10B981' },
  edit: { label: 'Editar (edit)', color: '#F59E0B' },
  delete: { label: 'Eliminar (delete)', color: '#EF4444' },
  approve: { label: 'Aprobar (approve)', color: '#8B5CF6' },
  export: { label: 'Exportar (export)', color: '#64748B' }
};

const TENANTS_LIST = [
  { id: 0, name: 'Todas las Empresas (Global)' },
  { id: 1, name: 'CuadreEnv, SRL (Tenant #1)' },
  { id: 2, name: 'Sucursal Este (Tenant #2)' },
  { id: 3, name: 'Almacén Central (Tenant #3)' }
];

const PRESET_COLORS = [
  '#4B3FDE', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#64748B'
];

export default function RolesPermissionsPage() {
  const [roles, setRoles] = useState<UsmRole[]>(() => {
    const list = mockAnalyticsService.getRoles();
    return list.map(r => ({
      ...r,
      companyId: r.companyId ?? 0,
      modules: r.modules || (r.permissions || []).map(p => p.split(':')[0]).filter((v, i, a) => a.indexOf(v) === i)
    }));
  });

  const [selectedTenantId, setSelectedTenantId] = useState<number>(0);
  const [selectedRoleId, setSelectedRoleId] = useState<string | number>(() => roles[0]?.id || 1);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [moduleFilter, setModuleFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);

  // Modal para Crear / Editar Rol
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<UsmRole | null>(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    color: '#4B3FDE',
    companyId: 1,
    modules: ['sales', 'cashregister', 'customers'] as string[],
    permissions: [
      'sales:view', 'sales:create',
      'cashregister:view', 'cashregister:create',
      'customers:view'
    ] as string[]
  });

  // Cargar roles desde la API al montar
  useEffect(() => {
    roleService.getRoles(selectedTenantId || undefined)
      .then(apiRoles => {
        if (apiRoles && apiRoles.length > 0) {
          setRoles(apiRoles);
          if (!apiRoles.some(r => String(r.id) === String(selectedRoleId))) {
            setSelectedRoleId(apiRoles[0].id);
          }
        }
      })
      .catch(() => {});
  }, [selectedTenantId]);

  // Filtrar roles según tenant seleccionado
  const filteredRoles = useMemo(() => {
    if (selectedTenantId === 0) return roles;
    return roles.filter(r => r.companyId === 0 || r.companyId === selectedTenantId);
  }, [roles, selectedTenantId]);

  // Rol activo actualmente seleccionado
  const selectedRole = useMemo(() => {
    return roles.find(r => String(r.id) === String(selectedRoleId)) || roles[0] || null;
  }, [roles, selectedRoleId]);

  const totalModulesCount = CANONICAL_MODULES.length;
  const activeModulesCount = useMemo(() => {
    if (!selectedRole) return 0;
    if (selectedRole.isSystemRole && (selectedRole.name === 'Admin' || selectedRole.name === 'SuperAdmin' || selectedRole.name === 'SuperAdmin General')) {
      return totalModulesCount;
    }
    return (selectedRole.modules || []).length;
  }, [selectedRole, totalModulesCount]);

  const totalPermsCount = CANONICAL_PERMISSIONS.length;
  const activePermsCount = useMemo(() => {
    if (!selectedRole) return 0;
    if (selectedRole.isSystemRole && (selectedRole.name === 'Admin' || selectedRole.name === 'SuperAdmin' || selectedRole.name === 'SuperAdmin General')) {
      return totalPermsCount;
    }
    return (selectedRole.permissions || []).length;
  }, [selectedRole, totalPermsCount]);

  const activePermsPercentage = Math.round((activePermsCount / (totalPermsCount || 1)) * 100);

  // JWT Claim Live Simulator
  const simulatedJwtPayload = useMemo(() => {
    if (!selectedRole) return {};
    const isAdmin = selectedRole.name === 'Admin' || selectedRole.name === 'SuperAdmin' || selectedRole.name === 'SuperAdmin General';
    return {
      sub: "45",
      email: "colaborador@cuadreenv.com",
      name: "Usuario Asignado",
      companyId: selectedRole.companyId || 1,
      role: selectedRole.name,
      modules: isAdmin ? ["*"] : selectedRole.modules || [],
      allowed_modules: isAdmin ? ["*"] : selectedRole.modules || [],
      allowedModules: isAdmin ? ["*"] : selectedRole.modules || [],
      permissions: isAdmin ? ["*"] : selectedRole.permissions || [],
      Permissions: isAdmin ? ["*"] : selectedRole.permissions || [],
      exp: Math.floor(Date.now() / 1000) + 8 * 3600
    };
  }, [selectedRole]);

  const handleCopyJwt = () => {
    navigator.clipboard.writeText(JSON.stringify(simulatedJwtPayload, null, 2));
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  // Toggle de un módulo completo (agrega o remueve el módulo y sus permisos)
  const handleToggleModule = (moduleCode: string) => {
    if (!selectedRole || selectedRole.isSystemRole) return;

    const currentModules = selectedRole.modules || [];
    const moduleExists = currentModules.includes(moduleCode);
    const modConfig = CANONICAL_MODULES.find(m => m.code === moduleCode);
    if (!modConfig) return;

    const moduleTokenPrefix = `${moduleCode}:`;

    let updatedModules: string[];
    let updatedPermissions: string[];

    if (moduleExists) {
      // Remover módulo y todos sus permisos
      updatedModules = currentModules.filter(m => m !== moduleCode);
      updatedPermissions = (selectedRole.permissions || []).filter(p => !p.startsWith(moduleTokenPrefix));
    } else {
      // Agregar módulo y al menos el permiso view por defecto
      updatedModules = [...currentModules, moduleCode];
      const defaultToken = `${moduleCode}:view`;
      const perms = new Set([...(selectedRole.permissions || []), defaultToken]);
      updatedPermissions = Array.from(perms);
    }

    persistRoleUpdate(selectedRole.id, {
      modules: updatedModules,
      permissions: updatedPermissions
    });
  };

  // Toggle de una acción individual (permiso específico dentro de un módulo)
  const handleToggleAction = (moduleCode: string, action: string) => {
    if (!selectedRole || selectedRole.isSystemRole) return;

    const token = `${moduleCode}:${action}`;
    const currentPerms = selectedRole.permissions || [];
    const currentModules = selectedRole.modules || [];
    const hasToken = currentPerms.includes(token);

    let updatedPerms: string[];
    let updatedModules = [...currentModules];

    if (hasToken) {
      updatedPerms = currentPerms.filter(p => p !== token);
      // Si ya no quedan permisos para este módulo, remover también de modules
      const stillHasModulePerms = updatedPerms.some(p => p.startsWith(`${moduleCode}:`));
      if (!stillHasModulePerms) {
        updatedModules = updatedModules.filter(m => m !== moduleCode);
      }
    } else {
      updatedPerms = [...currentPerms, token];
      // Si se activa una acción y el módulo no estaba en modules, agregarlo
      if (!updatedModules.includes(moduleCode)) {
        updatedModules.push(moduleCode);
      }
    }

    persistRoleUpdate(selectedRole.id, {
      modules: updatedModules,
      permissions: updatedPerms
    });
  };

  // Toggle de todas las acciones de un módulo
  const handleToggleAllActionsInModule = (moduleCode: string) => {
    if (!selectedRole || selectedRole.isSystemRole) return;

    const modConfig = CANONICAL_MODULES.find(m => m.code === moduleCode);
    if (!modConfig) return;

    const moduleActionTokens = modConfig.actions.map(a => `${moduleCode}:${a}`);
    const currentPerms = selectedRole.permissions || [];
    const allActive = moduleActionTokens.every(t => currentPerms.includes(t));

    let updatedPerms: string[];
    let updatedModules = [...(selectedRole.modules || [])];

    if (allActive) {
      // Desactivar todas
      updatedPerms = currentPerms.filter(p => !p.startsWith(`${moduleCode}:`));
      updatedModules = updatedModules.filter(m => m !== moduleCode);
    } else {
      // Activar todas
      const set = new Set([...currentPerms, ...moduleActionTokens]);
      updatedPerms = Array.from(set);
      if (!updatedModules.includes(moduleCode)) {
        updatedModules.push(moduleCode);
      }
    }

    persistRoleUpdate(selectedRole.id, {
      modules: updatedModules,
      permissions: updatedPerms
    });
  };

  const persistRoleUpdate = (id: string | number, payload: Partial<UsmRole>) => {
    // 1. Actualizar estado local inmediatamente para UX responsivo
    setRoles(prev => prev.map(r => String(r.id) === String(id) ? { ...r, ...payload } : r));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);

    // 2. Persistir en servicio Mock
    mockAnalyticsService.updateRole(id, payload as any);

    // 3. Persistir en API Gateway
    roleService.updateRole(id, payload).catch(() => {});
  };

  // Modal para Crear Rol
  const openCreateModal = () => {
    setEditingRole(null);
    setRoleForm({
      name: '',
      description: '',
      color: '#4B3FDE',
      companyId: selectedTenantId === 0 ? 1 : selectedTenantId,
      modules: ['sales', 'cashregister', 'customers'],
      permissions: [
        'sales:view', 'sales:create',
        'cashregister:view', 'cashregister:create',
        'customers:view'
      ]
    });
    setIsModalOpen(true);
  };

  // Modal para Editar Rol
  const openEditModal = (role: UsmRole) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      description: role.description || '',
      color: role.color || '#4B3FDE',
      companyId: role.companyId || 1,
      modules: role.modules || [],
      permissions: role.permissions || []
    });
    setIsModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.name.trim()) return;

    try {
      if (editingRole) {
        const updated = await roleService.updateRole(editingRole.id, {
          name: roleForm.name,
          description: roleForm.description,
          color: roleForm.color,
          modules: roleForm.modules,
          permissions: roleForm.permissions
        }).catch(() => {
          return mockAnalyticsService.updateRole(editingRole.id, roleForm as any) as any;
        });

        if (updated) {
          setRoles(prev => prev.map(r => String(r.id) === String(editingRole.id) ? { ...r, ...updated } : r));
        }
      } else {
        const created = await roleService.createRole({
          name: roleForm.name,
          description: roleForm.description,
          color: roleForm.color,
          companyId: roleForm.companyId,
          companyName: TENANTS_LIST.find(t => t.id === roleForm.companyId)?.name,
          modules: roleForm.modules,
          permissions: roleForm.permissions
        }).catch(() => {
          return mockAnalyticsService.createRole({
            name: roleForm.name,
            description: roleForm.description,
            color: roleForm.color,
            companyId: roleForm.companyId,
            companyName: TENANTS_LIST.find(t => t.id === roleForm.companyId)?.name,
            modules: roleForm.modules,
            permissions: roleForm.permissions
          } as any) as any;
        });

        if (created) {
          setRoles(prev => [...prev, created]);
          setSelectedRoleId(created.id);
        }
      }

      setIsModalOpen(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: any) {
      alert(err.message || 'Error al guardar el rol');
    }
  };

  const handleDeleteRole = async (role: UsmRole) => {
    if (role.isSystemRole) {
      alert('No es posible eliminar un rol reservado del sistema.');
      return;
    }

    if (window.confirm(`¿Confirmas la eliminación del rol personalizado "${role.name}"?`)) {
      try {
        await roleService.deleteRole(role.id).catch(() => mockAnalyticsService.deleteRole(role.id));
        setRoles(prev => prev.filter(r => String(r.id) !== String(role.id)));
        const remaining = roles.filter(r => String(r.id) !== String(role.id));
        if (remaining.length > 0) {
          setSelectedRoleId(remaining[0].id);
        }
      } catch (err: any) {
        alert(err.message || 'Error al eliminar el rol');
      }
    }
  };

  return (
    <div className="roles-page">
      {/* Header General */}
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <div>
          <h1 className="page-title">Roles y Módulos Dinámicos</h1>
          <p className="page-subtitle">
            Configuración RBAC multi-tenant centralizada desde USM: controla con precisión quirúrgica qué módulos y acciones puede operar cada colaborador en CuadreEnv SaaS.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* Filtro de Tenant */}
          <select
            className="filter-select"
            value={selectedTenantId}
            onChange={(e) => setSelectedTenantId(Number(e.target.value))}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--ink)', fontWeight: 600 }}
          >
            {TENANTS_LIST.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          <button type="button" className="btn primary" onClick={openCreateModal}>
            <IconPlus size={16} />
            <span>Crear Rol Personalizado</span>
          </button>
        </div>
      </div>

      <div className="roles-layout">
        {/* Columna Izquierda: Lista de Roles */}
        <div className="roles-sidebar-card">
          <div className="roles-list-header">
            <div>
              <h3>Catálogo de Roles</h3>
              <p className="roles-list-subtitle">Roles de sistema y personalizados por empresa</p>
            </div>
            <span className="roles-count-pill">{filteredRoles.length} roles</span>
          </div>

          <div className="roles-list">
            {filteredRoles.map((role) => {
              const isSelected = String(role.id) === String(selectedRole?.id);
              const isSystem = role.isSystemRole || role.name === 'SuperAdmin' || role.name === 'Admin' || role.name === 'Supervisor';
              const modulesCount = isSystem && (role.name === 'Admin' || role.name === 'SuperAdmin')
                ? totalModulesCount
                : (role.modules?.length || 0);

              return (
                <div
                  key={role.id}
                  className={`role-nav-item ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedRoleId(role.id)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="role-color-bar" style={{ background: role.color || '#4B3FDE' }}></div>
                  <div className="role-item-main">
                    <div className="role-name-row">
                      <strong className="role-title">{role.name}</strong>
                      {isSystem ? (
                        <span className="system-pill" title="Rol predeterminado del sistema">Sistema</span>
                      ) : (
                        <span className="badge-tenant" title="Rol personalizado para esta empresa">Tenant #{role.companyId || 1}</span>
                      )}
                    </div>
                    <p className="role-snippet">{role.description}</p>
                    <div className="role-meta-row">
                      <span className="role-modules-tag">
                        <IconLayers size={11} /> {modulesCount} de {totalModulesCount} módulos
                      </span>
                      <span className="role-users-tag">
                        <IconUsers size={11} /> {role.userCount || 0} usuarios
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Columna Derecha: Matriz de Módulos & Permisos del Rol */}
        {selectedRole && (
          <div className="permissions-panel-card">
            {/* Header del Rol Seleccionado */}
            <div className="role-detail-header">
              <div className="role-header-left">
                <div
                  className="role-avatar-badge"
                  style={{ background: selectedRole.color || '#4B3FDE' }}
                >
                  {selectedRole.name.charAt(0)}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 className="role-current-name">{selectedRole.name}</h2>
                    {selectedRole.isSystemRole ? (
                      <span className="system-badge-lg">
                        <IconLock size={12} /> Rol de Sistema
                      </span>
                    ) : (
                      <span className="custom-badge-lg">
                        Rol Personalizado (Tenant #{selectedRole.companyId || 1})
                      </span>
                    )}
                  </div>
                  <p className="role-current-desc">{selectedRole.description}</p>
                </div>
              </div>

              <div className="role-header-actions">
                {savedSuccess && (
                  <div className="auto-save-indicator">
                    <IconCheckCircle size={14} color="#10B981" />
                    <span>Sincronizado en USM</span>
                  </div>
                )}
                {!selectedRole.isSystemRole ? (
                  <>
                    <button type="button" className="btn secondary" onClick={() => openEditModal(selectedRole)}>
                      <IconEdit size={14} />
                      <span>Editar Rol</span>
                    </button>
                    <button type="button" className="btn danger" onClick={() => handleDeleteRole(selectedRole)}>
                      <IconTrash size={14} />
                      <span>Eliminar</span>
                    </button>
                  </>
                ) : (
                  <div className="system-protected-badge">
                    <IconLock size={13} />
                    <span>Rol Protegido</span>
                  </div>
                )}
              </div>
            </div>

            {/* Banner de Cobertura y Métricas */}
            <div className="role-progress-banner">
              <div className="role-progress-meta">
                <div className="progress-label-group">
                  <span className="progress-title">Cobertura de Módulos &amp; Permisos:</span>
                  <strong className="progress-stats">
                    {activeModulesCount} de {totalModulesCount} módulos activos • {activePermsCount} de {totalPermsCount} permisos ({activePermsPercentage}%)
                  </strong>
                </div>
                <div className="progress-badges">
                  {selectedRole.isSystemRole && (selectedRole.name === 'Admin' || selectedRole.name === 'SuperAdmin') && (
                    <span className="full-access-pill">Acceso Global ("*")</span>
                  )}
                </div>
              </div>
              <div className="role-progress-track">
                <div
                  className="role-progress-fill"
                  style={{
                    width: `${activePermsPercentage}%`,
                    background: selectedRole.color || '#4B3FDE'
                  }}
                ></div>
              </div>
            </div>

            {/* Simulador de Claims JWT en Vivo */}
            <div className="jwt-preview-box" style={{ background: '#0F172A', color: '#E2E8F0', padding: '16px 20px', borderRadius: '12px', margin: '20px 0', border: '1px solid #1E293B' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <IconShield size={16} color="#38BDF8" />
                  <strong style={{ fontSize: '13px', color: '#38BDF8' }}>Claims del JWT Emitido por USM para este Rol (/v1/auth/login)</strong>
                </div>
                <button
                  type="button"
                  onClick={handleCopyJwt}
                  style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#CBD5E1', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <IconCopy size={13} />
                  <span>{copiedPayload ? '¡Copiado!' : 'Copiar Payload JSON'}</span>
                </button>
              </div>
              <p style={{ fontSize: '12px', color: '#94A3B8', margin: '0 0 10px' }}>
                El frontend Angular de CuadreEnv decodifica automáticamente los claims <code style={{ color: '#F472B6' }}>modules</code> y <code style={{ color: '#F472B6' }}>permissions</code> para renderizar solo los enlaces autorizados en el menú lateral y proteger las URLs mediante <code style={{ color: '#F472B6' }}>moduleAccessGuard</code>.
              </p>
              <pre style={{ margin: 0, fontSize: '12px', fontFamily: 'Consolas, monospace', background: '#020617', padding: '12px', borderRadius: '8px', overflowX: 'auto', border: '1px solid #1E293B' }}>
                {JSON.stringify(simulatedJwtPayload, null, 2)}
              </pre>
            </div>

            {/* Barra de Filtro de Módulos */}
            <div className="permissions-filter-toolbar">
              <div className="perm-search-box">
                <IconSearch size={14} color="#94A3B8" />
                <input
                  type="text"
                  placeholder="Buscar módulo por nombre, clave técnica o ruta..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button type="button" className="clear-search-btn" onClick={() => setSearchQuery('')}>
                    <IconX size={12} />
                  </button>
                )}
              </div>

              <div className="perm-filter-chips">
                <button
                  type="button"
                  className={`filter-chip ${moduleFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setModuleFilter('all')}
                >
                  Todos ({totalModulesCount})
                </button>
                <button
                  type="button"
                  className={`filter-chip ${moduleFilter === 'active' ? 'active' : ''}`}
                  onClick={() => setModuleFilter('active')}
                >
                  Habilitados ({activeModulesCount})
                </button>
                <button
                  type="button"
                  className={`filter-chip ${moduleFilter === 'inactive' ? 'active' : ''}`}
                  onClick={() => setModuleFilter('inactive')}
                >
                  Inhabilitados ({totalModulesCount - activeModulesCount})
                </button>
              </div>
            </div>

            {/* Listado de Módulos Canónicos con Checkboxes Granulares */}
            <div className="canonical-modules-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {CANONICAL_MODULES.map((mod: CanonicalModule) => {
                const isSystemAdmin = selectedRole.isSystemRole && (selectedRole.name === 'Admin' || selectedRole.name === 'SuperAdmin' || selectedRole.name === 'SuperAdmin General');
                const isModuleEnabled = isSystemAdmin || (selectedRole.modules || []).includes(mod.code);

                // Filtrar según búsqueda y filtro
                const matchesSearch = !searchQuery ||
                  mod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  mod.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  mod.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  mod.frontendRoutes.some(r => r.toLowerCase().includes(searchQuery.toLowerCase()));

                if (!matchesSearch) return null;
                if (moduleFilter === 'active' && !isModuleEnabled) return null;
                if (moduleFilter === 'inactive' && isModuleEnabled) return null;

                const activeActionsInMod = isSystemAdmin
                  ? mod.actions.length
                  : mod.actions.filter(a => (selectedRole.permissions || []).includes(`${mod.code}:${a}`)).length;

                return (
                  <div
                    key={mod.code}
                    className={`module-card-item ${isModuleEnabled ? 'enabled' : 'disabled'}`}
                    style={{
                      border: isModuleEnabled ? '1px solid #CBD5E1' : '1px dashed #E2E8F0',
                      borderRadius: '12px',
                      background: isModuleEnabled ? '#FFFFFF' : '#F8FAFC',
                      padding: '18px 20px',
                      boxShadow: isModuleEnabled ? '0 1px 3px rgba(0,0,0,0.04)' : 'none',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Fila Principal del Módulo: Toggle Master */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            background: isModuleEnabled ? '#EEF2FF' : '#E2E8F0',
                            color: isModuleEnabled ? '#4B3FDE' : '#94A3B8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {MODULE_ICONS[mod.code] || <IconLayers size={18} />}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--ink)' }}>{mod.name}</h3>
                            <code style={{ fontSize: '11px', background: '#F1F5F9', color: '#475569', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                              {mod.code}
                            </code>
                          </div>
                          <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--ink-soft)' }}>{mod.description}</p>
                          <div style={{ marginTop: '4px', fontSize: '11px', color: '#64748B' }}>
                            <strong>Rutas Frontend:</strong> {mod.frontendRoutes.join(', ')}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {!selectedRole.isSystemRole && (
                          <button
                            type="button"
                            onClick={() => handleToggleAllActionsInModule(mod.code)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#4B3FDE',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: '4px 8px'
                            }}
                          >
                            {activeActionsInMod === mod.actions.length ? 'Desmarcar todo' : 'Marcar todas'}
                          </button>
                        )}

                        <label className="perm-toggle-switch" title={isModuleEnabled ? 'Módulo Habilitado' : 'Módulo Inhabilitado'}>
                          <input
                            type="checkbox"
                            checked={isModuleEnabled}
                            disabled={selectedRole.isSystemRole}
                            onChange={() => handleToggleModule(mod.code)}
                          />
                          <span className="slider"></span>
                        </label>
                      </div>
                    </div>

                    {/* Acciones Granulares Operativas (view, create, edit, delete, approve, export) */}
                    <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '12px', marginTop: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Acciones Granulares ({activeActionsInMod} de {mod.actions.length} permitidas)
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {mod.actions.map((act) => {
                          const isActionActive = isSystemAdmin || (selectedRole.permissions || []).includes(`${mod.code}:${act}`);
                          const meta = ACTION_LABELS[act] || { label: act, color: '#4B3FDE' };

                          return (
                            <button
                              key={act}
                              type="button"
                              disabled={selectedRole.isSystemRole}
                              onClick={() => handleToggleAction(mod.code, act)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: isActionActive ? `1.5px solid ${meta.color}` : '1px solid #E2E8F0',
                                background: isActionActive ? '#FFFFFF' : '#F8FAFC',
                                color: isActionActive ? 'var(--ink)' : '#94A3B8',
                                fontSize: '12px',
                                fontWeight: isActionActive ? 600 : 500,
                                cursor: selectedRole.isSystemRole ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <span
                                style={{
                                  width: '8px',
                                  height: '8px',
                                  borderRadius: '999px',
                                  background: isActionActive ? meta.color : '#CBD5E1'
                                }}
                              ></span>
                              <span>{meta.label}</span>
                              {isActionActive && (
                                <IconCheck size={12} color={meta.color} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modal para Crear / Editar Rol */}
      {isModalOpen && (
        <div className="dialog-overlay">
          <div className="dialog" style={{ width: '640px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="dialog-head">
              <h3>{editingRole ? 'Editar Rol Personalizado' : 'Crear Nuevo Rol Personalizado'}</h3>
              <button type="button" className="panel-close" onClick={() => setIsModalOpen(false)}>
                <IconX size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveRole} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div className="dialog-body" style={{ overflowY: 'auto', padding: '20px' }}>
                <div className="form-section">
                  <div className="f-field" style={{ marginBottom: '14px' }}>
                    <label>Nombre del Rol *</label>
                    <input
                      type="text"
                      required
                      placeholder="ej. Cajero Turno Noche, Despachador Almacén, Auditor Externo"
                      value={roleForm.name}
                      onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                    />
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                      <span style={{ fontSize: '11px', color: '#64748B' }}>Sugerencias:</span>
                      {['Cajero Turno Noche', 'Despachador Almacén', 'Auditor Externo', 'Facturador POS'].map(sug => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => setRoleForm({ ...roleForm, name: sug })}
                          style={{ background: '#F1F5F9', border: 'none', borderRadius: '4px', fontSize: '11px', padding: '1px 6px', cursor: 'pointer', color: '#4B3FDE' }}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="f-field" style={{ marginBottom: '14px' }}>
                    <label>Empresa / Tenant Asignado *</label>
                    <select
                      value={roleForm.companyId}
                      onChange={(e) => setRoleForm({ ...roleForm, companyId: Number(e.target.value) })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--line)' }}
                    >
                      {TENANTS_LIST.filter(t => t.id > 0).map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="f-field" style={{ marginBottom: '14px' }}>
                    <label>Descripción Operativa *</label>
                    <input
                      type="text"
                      required
                      placeholder="Alcance y responsabilidades en el sistema..."
                      value={roleForm.description}
                      onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                    />
                  </div>

                  <div className="f-field" style={{ marginBottom: '18px' }}>
                    <label>Color Identificador</label>
                    <div className="preset-colors-row">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`preset-color-dot ${roleForm.color === c ? 'selected' : ''}`}
                          style={{ background: c }}
                          onClick={() => setRoleForm({ ...roleForm, color: c })}
                          aria-label={`Seleccionar color ${c}`}
                        >
                          {roleForm.color === c && <IconCheck size={12} color="#fff" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Selección de Módulos Permitidos */}
                  <div className="f-field">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ margin: 0 }}>Módulos Habilitados para este Rol ({roleForm.modules.length} de {CANONICAL_MODULES.length})</label>
                      <button
                        type="button"
                        onClick={() => {
                          const allCodes = CANONICAL_MODULES.map(m => m.code);
                          if (roleForm.modules.length === allCodes.length) {
                            setRoleForm({ ...roleForm, modules: [], permissions: [] });
                          } else {
                            const allPerms = CANONICAL_PERMISSIONS.map(p => p.token);
                            setRoleForm({ ...roleForm, modules: allCodes, permissions: allPerms });
                          }
                        }}
                        style={{ background: 'transparent', border: 'none', color: '#4B3FDE', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        {roleForm.modules.length === CANONICAL_MODULES.length ? 'Desmarcar todos' : 'Marcar todos'}
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                      {CANONICAL_MODULES.map(mod => {
                        const isChecked = roleForm.modules.includes(mod.code);
                        return (
                          <label
                            key={mod.code}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: isChecked ? '1px solid #4B3FDE' : '1px solid #E2E8F0',
                              background: isChecked ? '#EEF2FF' : '#FFFFFF',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: isChecked ? 600 : 500
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                let newMods = isChecked
                                  ? roleForm.modules.filter(m => m !== mod.code)
                                  : [...roleForm.modules, mod.code];

                                let newPerms = isChecked
                                  ? roleForm.permissions.filter(p => !p.startsWith(`${mod.code}:`))
                                  : [...roleForm.permissions, `${mod.code}:view`];

                                setRoleForm({ ...roleForm, modules: newMods, permissions: newPerms });
                              }}
                            />
                            <span>{mod.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="dialog-footer">
                <button type="button" className="btn secondary" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn primary">
                  <IconCheck size={14} />
                  <span>{editingRole ? 'Guardar Cambios' : 'Crear Rol y Sincronizar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
