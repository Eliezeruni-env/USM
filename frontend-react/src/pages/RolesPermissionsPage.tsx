// ============================================================================
// RolesPermissionsPage.tsx - Gestión RBAC Multi-Tenant y Módulos Dinámicos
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
import { CUADRE_ENV_PRESETS, ModulePreset } from '../constants/modules.constant';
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
  IconCopy,
  IconEye,
  IconCode
} from '../components/icons/FeatherIcons';

const MODULE_ICONS: Record<string, React.ReactNode> = {
  dashboard: <IconTrendingUp size={16} />,
  reports: <IconBarChart size={16} />,
  sales: <IconCart size={16} />,
  billing: <IconInvoice size={16} />,
  cashregister: <IconCreditCard size={16} />,
  receivables: <IconCreditCard size={16} />,
  customers: <IconUsers size={16} />,
  inventory: <IconLayers size={16} />,
  purchases: <IconCart size={16} />,
  audit: <IconShield size={16} />,
  company: <IconSettings size={16} />
};

const ACTION_SHORT_NAMES: Record<string, string> = {
  view: 'Ver',
  create: 'Crear',
  edit: 'Editar',
  delete: 'Eliminar',
  approve: 'Aprobar',
  export: 'Exportar'
};

const TENANTS_LIST = [
  { id: 0, name: 'Todas las Empresas (Global)' },
  { id: 1, name: 'CuadreEnv, SRL (Tenant #1)' },
  { id: 2, name: 'Sucursal Este (Tenant #2)' },
  { id: 3, name: 'Almacén Central (Tenant #3)' }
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
  const [showJwtModal, setShowJwtModal] = useState<boolean>(false);
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'matrix' | 'role'>('matrix');
  const [presetTargetRoleId, setPresetTargetRoleId] = useState<string | number>(() => roles[0]?.id || 1);

  const handleMassActionToggle = (roleId: string | number, token: string) => {
    const targetRole = roles.find(r => String(r.id) === String(roleId));
    if (!targetRole || targetRole.name === 'SuperAdmin') return;

    const moduleCode = token.split(':')[0];
    const currentPerms = targetRole.permissions || [];
    const hasToken = currentPerms.includes(token);

    let updatedPerms: string[];
    let updatedModules = [...(targetRole.modules || [])];

    if (hasToken) {
      updatedPerms = currentPerms.filter(p => p !== token);
      const stillHasModule = updatedPerms.some(p => p.startsWith(`${moduleCode}:`));
      if (!stillHasModule) {
        updatedModules = updatedModules.filter(m => m !== moduleCode);
      }
    } else {
      updatedPerms = [...currentPerms, token];
      if (!updatedModules.includes(moduleCode)) {
        updatedModules.push(moduleCode);
      }
    }

    persistRoleUpdate(roleId, {
      modules: updatedModules,
      permissions: updatedPerms
    });
  };

  const handleSetAllForRole = (roleId: string | number, enableAll: boolean) => {
    const targetRole = roles.find(r => String(r.id) === String(roleId));
    if (!targetRole || targetRole.name === 'SuperAdmin') return;

    if (enableAll) {
      const allPerms = CANONICAL_MODULES.flatMap(m => m.actions.map(a => `${m.code}:${a}`));
      const allMods = CANONICAL_MODULES.map(m => m.code);
      persistRoleUpdate(roleId, { modules: allMods, permissions: allPerms });
    } else {
      persistRoleUpdate(roleId, { modules: [], permissions: [] });
    }
  };

  const handleApplyPresetToRole = (roleId: string | number, preset: ModulePreset) => {
    const targetRole = roles.find(r => String(r.id) === String(roleId));
    if (!targetRole || targetRole.name === 'SuperAdmin') return;

    const presetModules = preset.moduleIds;
    const presetPerms = CANONICAL_MODULES
      .filter(m => presetModules.includes(m.code))
      .flatMap(m => m.actions.map(a => `${m.code}:${a}`));

    persistRoleUpdate(roleId, {
      modules: presetModules,
      permissions: presetPerms
    });
  };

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

  const filteredRoles = useMemo(() => {
    if (selectedTenantId === 0) return roles;
    return roles.filter(r => r.companyId === 0 || r.companyId === selectedTenantId);
  }, [roles, selectedTenantId]);

  const filteredModules = useMemo(() => {
    if (!searchQuery.trim()) return CANONICAL_MODULES;
    const q = searchQuery.toLowerCase().trim();
    return CANONICAL_MODULES.filter(m => {
      const nameMatch = m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q);
      const actionMatch = m.actions.some(a => {
        const token = `${m.code}:${a}`.toLowerCase();
        const actionLabel = (ACTION_SHORT_NAMES[a] || a).toLowerCase();
        return token.includes(q) || actionLabel.includes(q);
      });
      return nameMatch || actionMatch;
    });
  }, [searchQuery]);

  const selectedRole = useMemo(() => {
    return roles.find(r => String(r.id) === String(selectedRoleId)) || roles[0] || null;
  }, [roles, selectedRoleId]);

  const isSystemAdmin = selectedRole?.name === 'SuperAdmin' || selectedRole?.name === 'SuperAdmin General';

  const totalModulesCount = CANONICAL_MODULES.length;
  const activeModulesCount = useMemo(() => {
    if (!selectedRole) return 0;
    if (isSystemAdmin) return totalModulesCount;
    return (selectedRole.modules || []).length;
  }, [selectedRole, totalModulesCount, isSystemAdmin]);

  const totalPermsCount = CANONICAL_PERMISSIONS.length;
  const activePermsCount = useMemo(() => {
    if (!selectedRole) return 0;
    if (isSystemAdmin) return totalPermsCount;
    return (selectedRole.permissions || []).length;
  }, [selectedRole, totalPermsCount, isSystemAdmin]);

  const activePermsPercentage = Math.round((activePermsCount / (totalPermsCount || 1)) * 100);

  const simulatedJwtPayload = useMemo(() => {
    if (!selectedRole) return {};
    return {
      sub: "45",
      email: "colaborador@cuadreenv.com",
      name: "Usuario Asignado",
      companyId: selectedRole.companyId || 1,
      role: selectedRole.name,
      modules: isSystemAdmin ? ["*"] : selectedRole.modules || [],
      allowed_modules: isSystemAdmin ? ["*"] : selectedRole.modules || [],
      allowedModules: isSystemAdmin ? ["*"] : selectedRole.modules || [],
      permissions: isSystemAdmin ? ["*"] : selectedRole.permissions || [],
      exp: Math.floor(Date.now() / 1000) + 86400
    };
  }, [selectedRole, isSystemAdmin]);

  const handleCopyJwt = () => {
    navigator.clipboard.writeText(JSON.stringify(simulatedJwtPayload, null, 2));
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  const persistRoleUpdate = (id: string | number, payload: Partial<UsmRole>) => {
    setRoles(prev => prev.map(r => String(r.id) === String(id) ? { ...r, ...payload } : r));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
    mockAnalyticsService.updateRole(id, payload as any);
    roleService.updateRole(id, payload).catch(() => {});
  };

  const handleToggleModule = (moduleCode: string) => {
    if (!selectedRole || selectedRole.name === 'SuperAdmin') return;

    const currentModules = selectedRole.modules || [];
    const moduleExists = currentModules.includes(moduleCode);
    const modConfig = CANONICAL_MODULES.find(m => m.code === moduleCode);
    if (!modConfig) return;

    const moduleTokenPrefix = `${moduleCode}:`;
    let updatedModules: string[];
    let updatedPermissions: string[];

    if (moduleExists) {
      updatedModules = currentModules.filter(m => m !== moduleCode);
      updatedPermissions = (selectedRole.permissions || []).filter(p => !p.startsWith(moduleTokenPrefix));
    } else {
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

  const handleToggleAction = (moduleCode: string, action: string) => {
    if (!selectedRole || selectedRole.name === 'SuperAdmin') return;

    const token = `${moduleCode}:${action}`;
    const currentPerms = selectedRole.permissions || [];
    const currentModules = selectedRole.modules || [];
    const hasToken = currentPerms.includes(token);

    let updatedPerms: string[];
    let updatedModules = [...currentModules];

    if (hasToken) {
      updatedPerms = currentPerms.filter(p => p !== token);
      const stillHasModulePerms = updatedPerms.some(p => p.startsWith(`${moduleCode}:`));
      if (!stillHasModulePerms) {
        updatedModules = updatedModules.filter(m => m !== moduleCode);
      }
    } else {
      updatedPerms = [...currentPerms, token];
      if (!updatedModules.includes(moduleCode)) {
        updatedModules.push(moduleCode);
      }
    }

    persistRoleUpdate(selectedRole.id, {
      modules: updatedModules,
      permissions: updatedPerms
    });
  };

  const handleToggleAllActionsInModule = (moduleCode: string) => {
    if (!selectedRole || selectedRole.name === 'SuperAdmin') return;

    const modConfig = CANONICAL_MODULES.find(m => m.code === moduleCode);
    if (!modConfig) return;

    const moduleActionTokens = modConfig.actions.map(a => `${moduleCode}:${a}`);
    const currentPerms = selectedRole.permissions || [];
    const allActive = moduleActionTokens.every(t => currentPerms.includes(t));

    let updatedPerms: string[];
    let updatedModules = [...(selectedRole.modules || [])];

    if (allActive) {
      updatedPerms = currentPerms.filter(p => !p.startsWith(`${moduleCode}:`));
      updatedModules = updatedModules.filter(m => m !== moduleCode);
    } else {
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
        }).catch(() => mockAnalyticsService.updateRole(editingRole.id, roleForm as any) as any);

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
        }).catch(() => mockAnalyticsService.createRole({
          name: roleForm.name,
          description: roleForm.description,
          color: roleForm.color,
          companyId: roleForm.companyId,
          companyName: TENANTS_LIST.find(t => t.id === roleForm.companyId)?.name,
          modules: roleForm.modules,
          permissions: roleForm.permissions
        } as any) as any);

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
    <div style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header General */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '22px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.3px' }}>
            Roles y Módulos Dinámicos
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0' }}>
            Control RBAC multi-tenant para definir con precisión qué módulos y acciones opera cada rol en CuadreEnv SaaS.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* View Mode Toggle */}
          <div style={{ display: 'flex', background: '#F1F5F9', padding: '3px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: viewMode === 'matrix' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'matrix' ? '#4B3FDE' : '#64748B',
                fontWeight: 700,
                fontSize: '12.5px',
                cursor: 'pointer',
                boxShadow: viewMode === 'matrix' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
              }}
            >
              💎 Matriz Masiva Transversal
            </button>
            <button
              type="button"
              onClick={() => setViewMode('role')}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: viewMode === 'role' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'role' ? '#4B3FDE' : '#64748B',
                fontWeight: 700,
                fontSize: '12.5px',
                cursor: 'pointer',
                boxShadow: viewMode === 'role' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
              }}
            >
              📑 Vista por Rol
            </button>
          </div>

          <select
            value={selectedTenantId}
            onChange={(e) => setSelectedTenantId(Number(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              fontSize: '13px',
              fontWeight: 600
            }}
          >
            {TENANTS_LIST.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowJwtModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <IconCode size={15} />
            <span>Ver Claims JWT</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              background: '#4B3FDE',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <IconPlus size={15} />
            <span>Crear Rol Personalizado</span>
          </button>
        </div>
      </div>

      {viewMode === 'matrix' ? (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)', overflow: 'hidden' }}>
          {/* Toolbar de la Matriz Masiva */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#FFFFFF', padding: '6px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
                <IconSearch size={14} color="#64748B" />
                <input
                  type="text"
                  placeholder="Filtrar permisos o módulos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '12.5px', width: '180px' }}
                />
              </div>

              {/* Selector de Rol para Presets */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                <span style={{ fontWeight: 700, color: '#475569' }}>Aplicar Preset a:</span>
                <select
                  value={presetTargetRoleId}
                  onChange={(e) => setPresetTargetRoleId(e.target.value)}
                  style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px', background: '#fff', fontWeight: 600 }}
                >
                  {filteredRoles.filter(r => r.name !== 'SuperAdmin').map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              {/* Presets Botones Rápidos */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {CUADRE_ENV_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPresetToRole(presetTargetRoleId, p)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: '#1E293B'
                    }}
                    title={`Aplicar ${p.name} (${p.moduleIds.length} módulos)`}
                  >
                    <span>{p.badge}</span>
                    <span>{p.name.replace('Plan ', '')}</span>
                  </button>
                ))}
              </div>
            </div>

            {savedSuccess && (
              <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <IconCheckCircle size={14} /> ¡Permisos guardados en tiempo real!
              </span>
            )}
          </div>

          {/* Grid Masivo de Permisos */}
          <div style={{ overflowX: 'auto', maxHeight: '72vh' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', position: 'sticky', top: 0, zIndex: 10 }}>
                  <th style={{ padding: '12px 16px', minWidth: '240px', background: '#F8FAFC', fontWeight: 800, color: '#0F172A' }}>
                    Módulo / Permiso Operativo
                  </th>
                  {filteredRoles.map((role) => {
                    const isSys = role.name === 'SuperAdmin';
                    const permsCount = isSys ? CANONICAL_PERMISSIONS.length : (role.permissions || []).length;
                    return (
                      <th
                        key={role.id}
                        style={{
                          padding: '12px 16px',
                          minWidth: '150px',
                          textAlign: 'center',
                          background: '#F8FAFC',
                          borderLeft: '1px solid #E2E8F0'
                        }}
                      >
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '13px' }}>
                          {role.name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', margin: '2px 0 6px' }}>
                          {permsCount} permisos
                        </div>
                        {!isSys && (
                          <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => handleSetAllForRole(role.id, true)}
                              style={{
                                fontSize: '10px',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                border: '1px solid #C7D2FE',
                                background: '#EEF2FF',
                                color: '#4338CA',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                              title="Activar todos los permisos para este rol"
                            >
                              + Todos
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetAllForRole(role.id, false)}
                              style={{
                                fontSize: '10px',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                border: '1px solid #FECACA',
                                background: '#FEF2F2',
                                color: '#DC2626',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                              title="Limpiar todos los permisos para este rol"
                            >
                              - Ninguno
                            </button>
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredModules.map((module) => {
                  const filteredActions = module.actions.filter(a => {
                    if (!searchQuery.trim()) return true;
                    const token = `${module.code}:${a}`.toLowerCase();
                    const modName = module.name.toLowerCase();
                    const actionName = (ACTION_SHORT_NAMES[a] || a).toLowerCase();
                    const q = searchQuery.toLowerCase().trim();
                    return token.includes(q) || modName.includes(q) || actionName.includes(q);
                  });

                  if (filteredActions.length === 0) return null;

                  return (
                    <React.Fragment key={module.code}>
                      {/* Fila Encabezado de Módulo */}
                      <tr style={{ background: '#F1F5F9', borderTop: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1' }}>
                        <td
                          colSpan={filteredRoles.length + 1}
                          style={{
                            padding: '8px 16px',
                            fontWeight: 800,
                            color: '#1E293B',
                            fontSize: '12.5px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>{MODULE_ICONS[module.code] || '📦'}</span>
                            <span>{module.name} ({module.code})</span>
                            <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B' }}>
                              — {module.description}
                            </span>
                          </div>
                        </td>
                      </tr>

                      {/* Filas de Permisos / Acciones */}
                      {filteredActions.map((action) => {
                        const token = `${module.code}:${action}`;
                        const actionLabel = ACTION_SHORT_NAMES[action] || action;

                        return (
                          <tr
                            key={token}
                            style={{
                              borderBottom: '1px solid #F1F5F9',
                              transition: 'background 0.1s ease'
                            }}
                          >
                            <td style={{ padding: '8px 16px', color: '#334155' }}>
                              <div style={{ fontWeight: 600 }}>{actionLabel}</div>
                              <div style={{ fontSize: '10.5px', color: '#94A3B8', fontFamily: 'monospace' }}>
                                {token}
                              </div>
                            </td>

                            {filteredRoles.map((role) => {
                              const isSys = role.name === 'SuperAdmin';
                              const hasPerm = isSys || (role.permissions || []).includes(token);

                              return (
                                <td
                                  key={role.id}
                                  style={{
                                    padding: '8px 16px',
                                    textAlign: 'center',
                                    borderLeft: '1px solid #F1F5F9',
                                    background: isSys ? '#FAF9FD' : (hasPerm ? '#F0FDF4' : 'transparent')
                                  }}
                                >
                                  {isSys ? (
                                    <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 800 }}>
                                      🔒 Total
                                    </span>
                                  ) : (
                                    <input
                                      type="checkbox"
                                      checked={hasPerm}
                                      onChange={() => handleMassActionToggle(role.id, token)}
                                      style={{
                                        width: '17px',
                                        height: '17px',
                                        accentColor: '#4B3FDE',
                                        cursor: 'pointer'
                                      }}
                                    />
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '22px', alignItems: 'start' }}>
        {/* Columna Izquierda: Catálogo de Roles */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          overflow: 'hidden'
        }}>
          <div style={{
            padding: '14px 18px',
            borderBottom: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>Catálogo de Roles</div>
              <div style={{ fontSize: '11.5px', color: '#64748B' }}>{filteredRoles.length} roles configurados</div>
            </div>
            <span style={{ fontSize: '11px', background: '#F1F5F9', color: '#475569', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
              RBAC
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredRoles.map((role) => {
              const isSelected = String(role.id) === String(selectedRole?.id);
              const isSystem = role.isSystemRole || role.name === 'SuperAdmin' || role.name === 'Admin' || role.name === 'Supervisor';
              const modsCount = isSystem && (role.name === 'Admin' || role.name === 'SuperAdmin')
                ? totalModulesCount
                : (role.modules?.length || 0);

              return (
                <div
                  key={role.id}
                  onClick={() => setSelectedRoleId(role.id)}
                  style={{
                    padding: '12px 16px',
                    borderLeft: isSelected ? `4px solid ${role.color || '#4B3FDE'}` : '4px solid transparent',
                    backgroundColor: isSelected ? '#F8FAFC' : 'transparent',
                    borderBottom: '1px solid #F1F5F9',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        backgroundColor: `${role.color || '#4B3FDE'}15`,
                        color: role.color || '#4B3FDE',
                        fontWeight: 700,
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {role.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: isSelected ? 700 : 600, color: '#0F172A' }}>
                          {role.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                          {modsCount} de {totalModulesCount} módulos
                        </div>
                      </div>
                    </div>

                    {isSystem ? (
                      <span style={{ fontSize: '10px', background: '#F1F5F9', color: '#64748B', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                        Sistema
                      </span>
                    ) : (
                      <span style={{ fontSize: '10px', background: '#EEF2FF', color: '#4B3FDE', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                        T#{role.companyId || 1}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Columna Derecha: Matriz de Módulos & Permisos */}
        {selectedRole && (
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            padding: '22px'
          }}>
            {/* Header del Rol Seleccionado */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px', paddingBottom: '16px', borderBottom: '1px solid #F1F5F9' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    {selectedRole.name}
                  </h2>
                  {selectedRole.name === 'SuperAdmin' ? (
                    <span style={{ fontSize: '11px', background: '#F1F5F9', color: '#475569', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                      🔒 Rol Maestro de Plataforma
                    </span>
                  ) : (
                    <span style={{ fontSize: '11px', background: '#EEF2FF', color: '#4B3FDE', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                      Rol Configurable ({selectedRole.name})
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '12.5px', color: '#64748B', margin: '4px 0 0' }}>
                  {selectedRole.description || 'Sin descripción asignada.'}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {savedSuccess && (
                  <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <IconCheckCircle size={14} /> Guardado
                  </span>
                )}
                {!selectedRole.isSystemRole && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedRole)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        background: '#FFFFFF',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#334155',
                        cursor: 'pointer'
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRole(selectedRole)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid #FECACA',
                        background: '#FEF2F2',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#DC2626',
                        cursor: 'pointer'
                      }}
                    >
                      Eliminar
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Barra de Progreso / Cobertura Limpia */}
            <div style={{
              background: '#F8FAFC',
              borderRadius: '10px',
              padding: '12px 16px',
              marginBottom: '20px',
              border: '1px solid #E2E8F0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '8px' }}>
                <span style={{ color: '#64748B' }}>
                  Cobertura: <strong style={{ color: '#0F172A' }}>{activeModulesCount} de {totalModulesCount} módulos</strong> • {activePermsCount} permisos activos
                </span>
                <strong style={{ color: '#4B3FDE' }}>{activePermsPercentage}%</strong>
              </div>
              <div style={{ height: '6px', backgroundColor: '#E2E8F0', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${activePermsPercentage}%`, height: '100%', backgroundColor: selectedRole.color || '#4B3FDE', transition: 'width 0.3s ease' }} />
              </div>
            </div>

            {/* Filtro y Búsqueda de Módulos */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '12px' }}>
              <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
                <input
                  type="text"
                  placeholder="Buscar módulo o permiso..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '7px 12px 7px 30px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12.5px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <div style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}>
                  <IconSearch size={14} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setModuleFilter('all')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    background: moduleFilter === 'all' ? '#0F172A' : '#FFFFFF',
                    color: moduleFilter === 'all' ? '#FFFFFF' : '#475569',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Todos ({totalModulesCount})
                </button>
                <button
                  type="button"
                  onClick={() => setModuleFilter('active')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    background: moduleFilter === 'active' ? '#0F172A' : '#FFFFFF',
                    color: moduleFilter === 'active' ? '#FFFFFF' : '#475569',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Activos ({activeModulesCount})
                </button>
              </div>
            </div>

            {/* Grid / Tabla Limpia de Módulos y Permisos */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {CANONICAL_MODULES.map((mod: CanonicalModule) => {
                const isModuleEnabled = isSystemAdmin || (selectedRole.modules || []).includes(mod.code);

                const matchesSearch = !searchQuery ||
                  mod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  mod.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  mod.description.toLowerCase().includes(searchQuery.toLowerCase());

                if (!matchesSearch) return null;
                if (moduleFilter === 'active' && !isModuleEnabled) return null;
                if (moduleFilter === 'inactive' && isModuleEnabled) return null;

                const activeActionsInMod = isSystemAdmin
                  ? mod.actions.length
                  : mod.actions.filter(a => (selectedRole.permissions || []).includes(`${mod.code}:${a}`)).length;

                return (
                  <div
                    key={mod.code}
                    style={{
                      border: isModuleEnabled ? '1px solid #E2E8F0' : '1px dashed #E2E8F0',
                      borderRadius: '10px',
                      backgroundColor: isModuleEnabled ? '#FFFFFF' : '#F8FAFC',
                      padding: '12px 16px',
                      opacity: isModuleEnabled ? 1 : 0.75,
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          backgroundColor: isModuleEnabled ? '#EEF2FF' : '#F1F5F9',
                          color: isModuleEnabled ? '#4B3FDE' : '#94A3B8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {MODULE_ICONS[mod.code] || <IconLayers size={16} />}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <strong style={{ fontSize: '13.5px', color: '#0F172A' }}>{mod.name}</strong>
                            <code style={{ fontSize: '10.5px', background: '#F1F5F9', color: '#475569', padding: '1px 5px', borderRadius: '4px' }}>
                              {mod.code}
                            </code>
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748B', marginTop: '1px' }}>
                            {mod.description}
                          </div>
                        </div>
                      </div>

                      {/* Control Maestro del Módulo */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {selectedRole.name !== 'SuperAdmin' && isModuleEnabled && (
                          <button
                            type="button"
                            onClick={() => handleToggleAllActionsInModule(mod.code)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#4B3FDE',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: '2px 6px'
                            }}
                          >
                            {activeActionsInMod === mod.actions.length ? 'Desmarcar' : 'Todas'}
                          </button>
                        )}

                        <input
                          type="checkbox"
                          checked={isModuleEnabled}
                          disabled={selectedRole.name === 'SuperAdmin'}
                          onChange={() => handleToggleModule(mod.code)}
                          style={{ width: '18px', height: '18px', cursor: selectedRole.name === 'SuperAdmin' ? 'not-allowed' : 'pointer', accentColor: '#4B3FDE' }}
                          title={isModuleEnabled ? 'Módulo Habilitado' : 'Módulo Inhabilitado'}
                        />
                      </div>
                    </div>

                    {/* Acciones Granulares en Chips Compactos */}
                    {isModuleEnabled && (
                      <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase', marginRight: '4px' }}>
                          Acciones:
                        </span>
                        {mod.actions.map((act) => {
                          const isActActive = isSystemAdmin || (selectedRole.permissions || []).includes(`${mod.code}:${act}`);
                          return (
                            <button
                              key={act}
                              type="button"
                              disabled={selectedRole.name === 'SuperAdmin'}
                              onClick={() => handleToggleAction(mod.code, act)}
                              style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: isActActive ? '1px solid #4B3FDE' : '1px solid #E2E8F0',
                                backgroundColor: isActActive ? '#EEF2FF' : '#FFFFFF',
                                color: isActActive ? '#4B3FDE' : '#64748B',
                                fontSize: '11.5px',
                                fontWeight: isActActive ? 600 : 500,
                                cursor: selectedRole.name === 'SuperAdmin' ? 'not-allowed' : 'pointer',
                                transition: 'all 0.12s ease'
                              }}
                            >
                              {ACTION_SHORT_NAMES[act] || act}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Modal Técnico: Claims JWT (Ya no ocupa la pantalla principal) */}
      {showJwtModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '16px'
          }}
          onClick={(e) => e.target === e.currentTarget && setShowJwtModal(false)}
        >
          <div style={{
            width: '100%',
            maxWidth: '560px',
            backgroundColor: '#0F172A',
            color: '#E2E8F0',
            borderRadius: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #1E293B',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #1E293B', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconShield size={16} color="#38BDF8" />
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#38BDF8' }}>
                  Claims JWT para "{selectedRole?.name}" (/v1/auth/login)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowJwtModal(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
              >
                <IconX size={16} />
              </button>
            </div>

            <div style={{ padding: '20px' }}>
              <p style={{ fontSize: '12px', color: '#94A3B8', margin: '0 0 12px' }}>
                Decodificado automáticamente por el cliente SaaS para renderizar las rutas del menú lateral con <code>moduleAccessGuard</code>.
              </p>
              <pre style={{
                margin: 0,
                fontSize: '12px',
                fontFamily: 'Consolas, monospace',
                background: '#020617',
                padding: '12px',
                borderRadius: '8px',
                overflowX: 'auto',
                border: '1px solid #1E293B',
                color: '#38BDF8'
              }}>
                {JSON.stringify(simulatedJwtPayload, null, 2)}
              </pre>

              <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleCopyJwt}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#38BDF8',
                    color: '#0F172A',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <IconCopy size={14} />
                  <span>{copiedPayload ? '¡Copiado!' : 'Copiar Payload JSON'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Rol */}
      {isModalOpen && (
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
            padding: '16px'
          }}
          onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}
        >
          <div style={{
            width: '100%',
            maxWidth: '480px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.15)',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0 }}>
                {editingRole ? 'Editar Rol Personalizado' : 'Crear Rol Personalizado'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveRole} style={{ padding: '20px 22px' }}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Nombre del Rol *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ej. Supervisor Nocturno"
                  value={roleForm.name}
                  onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Descripción de responsabilidades
                </label>
                <textarea
                  rows={2}
                  placeholder="Descripción concisa de las tareas autorizadas..."
                  value={roleForm.description}
                  onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12.5px', outline: 'none', boxSizing: 'border-box', resize: 'none' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Empresa / Tenant Asignado
                </label>
                <select
                  value={roleForm.companyId}
                  onChange={(e) => setRoleForm({ ...roleForm, companyId: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', backgroundColor: '#FFFFFF' }}
                >
                  <option value={1}>CuadreEnv, SRL (Tenant #1)</option>
                  <option value={2}>Sucursal Este (Tenant #2)</option>
                  <option value={3}>Almacén Central (Tenant #3)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '13px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#4B3FDE', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {editingRole ? 'Guardar Cambios' : 'Crear Rol'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
