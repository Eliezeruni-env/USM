import React, { useState, useEffect } from 'react';
import { useUsers } from '../context/UserContext';
import { userService } from '../services/userService';
import {
  CUADRE_ENV_MENU_CATALOG,
  CUADRE_ENV_ALL_ITEMS,
  CUADRE_ENV_PRESETS,
  DEFAULT_ROLE_MODULES,
  resolveMenuItemAssignment,
  SaasMenuItem,
  ModulePreset
} from '../constants/modules.constant';
import {
  IconX,
  IconCheck,
  IconShield,
  IconRefresh
} from './icons/FeatherIcons';

interface ActionConfig {
  key: string;
  label: string;
  color: string;
  bg: string;
  border: string;
}

const ACTION_CONFIGS: Record<string, ActionConfig> = {
  view: { key: 'view', label: 'Ver', color: '#3730A3', bg: '#EEF2FF', border: '#C7D2FE' },
  create: { key: 'create', label: 'Crear', color: '#166534', bg: '#DCFCE7', border: '#BBF7D0' },
  edit: { key: 'edit', label: 'Editar', color: '#92400E', bg: '#FEF3C7', border: '#FDE68A' },
  delete: { key: 'delete', label: 'Eliminar', color: '#991B1B', bg: '#FEE2E2', border: '#FECACA' },
  approve: { key: 'approve', label: 'Aprobar', color: '#6B21A8', bg: '#F3E8FF', border: '#E9D5FF' },
  export: { key: 'export', label: 'Exportar', color: '#0369A1', bg: '#E0F2FE', border: '#BAE6FD' }
};

function getItemActions(itemId: string): ActionConfig[] {
  if (itemId === 'dashboard') {
    return [ACTION_CONFIGS.view];
  }
  if (itemId === 'metrics' || itemId === 'billing-reports-dgii') {
    return [ACTION_CONFIGS.view, ACTION_CONFIGS.export];
  }
  if (itemId === 'cash-register' || itemId === 'fraud-guardian' || itemId === 'admin-approvals') {
    return [ACTION_CONFIGS.view, ACTION_CONFIGS.create, ACTION_CONFIGS.edit, ACTION_CONFIGS.approve];
  }
  if (itemId === 'receivables' || itemId === 'customers' || itemId === 'inventory-stock' || itemId === 'purchases-orders') {
    return [ACTION_CONFIGS.view, ACTION_CONFIGS.create, ACTION_CONFIGS.edit, ACTION_CONFIGS.delete, ACTION_CONFIGS.export];
  }
  return [ACTION_CONFIGS.view, ACTION_CONFIGS.create, ACTION_CONFIGS.edit, ACTION_CONFIGS.delete];
}

export default function UserModulesModal() {
  const {
    isModulesModalOpen,
    closeModulesModal,
    userForModules,
    fetchUsers,
    showToast
  } = useUsers();

  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>([]);
  const [initialModuleIds, setInitialModuleIds] = useState<string[]>([]);
  const [moduleActionsMap, setModuleActionsMap] = useState<Record<string, string[]>>({});
  const [unsupportedModuleIds, setUnsupportedModuleIds] = useState<string[]>([]);
  const [canCreateEmployees, setCanCreateEmployees] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!userForModules) return;

    const userCanCreateEmp = userForModules.canCreateEmployees !== undefined
      ? Boolean(userForModules.canCreateEmployees)
      : ((userForModules as any).CanCreateEmployees !== undefined
        ? ((userForModules as any).CanCreateEmployees === 1 || (userForModules as any).CanCreateEmployees === true)
        : true);
    setCanCreateEmployees(userCanCreateEmp);

    const raw =
      userForModules.allowedModules ??
      userForModules.modules ??
      (userForModules as any).AllowedModulesJson ??
      (userForModules as any).allowedModuleJson ??
      (userForModules as any).allowedModulesJson;

    const rawPerms =
      (userForModules as any).permissions ??
      (userForModules as any).Permissions ??
      (userForModules as any).permissionsJson ??
      (userForModules as any).PermissionsJson;

    const { itemIds: initial, unsupportedIds: unsupported } = resolveMenuItemAssignment(raw);
    const filteredInitial = !userCanCreateEmp ? initial.filter((id) => id !== 'users') : initial;
    setSelectedModuleIds(filteredInitial);
    setInitialModuleIds(filteredInitial);
    setUnsupportedModuleIds(unsupported);
    setSearchTerm('');
    setIsConfirmOpen(false);

    // Inicializar mapa de acciones granulares
    const parsedPermList: string[] = Array.isArray(rawPerms)
      ? rawPerms.filter((p: any) => typeof p === 'string')
      : [];

    const actionsMap: Record<string, string[]> = {};
    for (const modId of filteredInitial) {
      const explicitActions = parsedPermList
        .filter((p) => p.startsWith(`${modId}:`))
        .map((p) => p.split(':')[1])
        .filter(Boolean);

      if (explicitActions.length > 0) {
        actionsMap[modId] = explicitActions;
      } else {
        // Por defecto todas las acciones disponibles para este módulo
        actionsMap[modId] = getItemActions(modId).map((a) => a.key);
      }
    }
    setModuleActionsMap(actionsMap);
  }, [userForModules]);

  const handleToggleCanCreateEmployees = (allowed: boolean) => {
    setCanCreateEmployees(allowed);
    if (!allowed) {
      setSelectedModuleIds((prev) => prev.filter((id) => id !== 'users'));
      setModuleActionsMap((map) => {
        const next = { ...map };
        delete next['users'];
        return next;
      });
    } else {
      if (!selectedModuleIds.includes('users')) {
        setSelectedModuleIds((prev) => [...prev, 'users']);
        setModuleActionsMap((map) => ({
          ...map,
          users: getItemActions('users').map((a) => a.key)
        }));
      }
    }
  };

  if (!isModulesModalOpen || !userForModules) return null;

  const handleToggleModule = (id: string) => {
    setSelectedModuleIds((prev) => {
      const isCurrentlySelected = prev.includes(id);
      if (isCurrentlySelected) {
        setModuleActionsMap((map) => {
          const next = { ...map };
          delete next[id];
          return next;
        });
        if (id === 'users') {
          setCanCreateEmployees(false);
        }
        return prev.filter((m) => m !== id);
      } else {
        setModuleActionsMap((map) => ({
          ...map,
          [id]: map[id]?.length ? map[id] : getItemActions(id).map((a) => a.key)
        }));
        if (id === 'users') {
          setCanCreateEmployees(true);
        }
        return [...prev, id];
      }
    });
  };

  const handleToggleSection = (sectionItems: SaasMenuItem[], selectAll: boolean) => {
    const itemIds = sectionItems.map((i) => i.id);
    setSelectedModuleIds((prev) => {
      let next = selectAll
        ? Array.from(new Set([...prev, ...itemIds]))
        : prev.filter((id) => !itemIds.includes(id));
      return next;
    });

    setModuleActionsMap((map) => {
      const nextMap = { ...map };
      for (const id of itemIds) {
        if (selectAll) {
          nextMap[id] = getItemActions(id).map((a) => a.key);
        } else {
          delete nextMap[id];
        }
      }
      return nextMap;
    });

    if (itemIds.includes('users')) {
      setCanCreateEmployees(selectAll);
    }
  };

  const handleToggleAction = (moduleId: string, actionKey: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setModuleActionsMap((prev) => {
      const currentActions = prev[moduleId] || getItemActions(moduleId).map((a) => a.key);
      const hasAction = currentActions.includes(actionKey);
      const nextActions = hasAction
        ? currentActions.filter((k) => k !== actionKey)
        : [...currentActions, actionKey];

      // Si se desmarcan todas las acciones, desmarcar el módulo
      if (nextActions.length === 0) {
        setSelectedModuleIds((s) => s.filter((m) => m !== moduleId));
      } else if (!selectedModuleIds.includes(moduleId)) {
        setSelectedModuleIds((s) => [...s, moduleId]);
      }

      return { ...prev, [moduleId]: nextActions };
    });
  };

  const handleSetAllActionsForModule = (moduleId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const allActions = getItemActions(moduleId).map((a) => a.key);
    setModuleActionsMap((prev) => ({ ...prev, [moduleId]: allActions }));
    if (!selectedModuleIds.includes(moduleId)) {
      setSelectedModuleIds((s) => [...s, moduleId]);
    }
  };

  const handleSetReadOnlyForModule = (moduleId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setModuleActionsMap((prev) => ({ ...prev, [moduleId]: ['view'] }));
    if (!selectedModuleIds.includes(moduleId)) {
      setSelectedModuleIds((s) => [...s, moduleId]);
    }
  };

  const handleSelectAll = () => {
    const allIds = CUADRE_ENV_ALL_ITEMS.map((i) => i.id);
    setSelectedModuleIds(allIds);
    const fullMap: Record<string, string[]> = {};
    for (const id of allIds) {
      fullMap[id] = getItemActions(id).map((a) => a.key);
    }
    setModuleActionsMap(fullMap);
  };

  const handleDeselectAll = () => {
    setSelectedModuleIds([]);
    setModuleActionsMap({});
  };

  const handleResetToRoleDefault = () => {
    const roleName = userForModules.role || 'Admin';
    const def = DEFAULT_ROLE_MODULES[roleName] || [];
    setSelectedModuleIds(def);
    const defMap: Record<string, string[]> = {};
    for (const id of def) {
      defMap[id] = getItemActions(id).map((a) => a.key);
    }
    setModuleActionsMap(defMap);
  };

  const handleApplyRolePreset = (roleName: string) => {
    const def = DEFAULT_ROLE_MODULES[roleName] || [];
    let mods = [...def];
    if (!canCreateEmployees) {
      mods = mods.filter((m) => m !== 'users');
    }
    setSelectedModuleIds(mods);
    const defMap: Record<string, string[]> = {};
    for (const id of mods) {
      defMap[id] = getItemActions(id).map((a) => a.key);
    }
    setModuleActionsMap(defMap);
    showToast(`Preset de rol "${roleName}" aplicado (${mods.length} módulos).`, 'info');
  };

  const matchedPreset = CUADRE_ENV_PRESETS.find((p) => {
    const expected = !canCreateEmployees ? p.moduleIds.filter((m) => m !== 'users') : p.moduleIds;
    return (
      expected.length === selectedModuleIds.length &&
      expected.every((id) => selectedModuleIds.includes(id))
    );
  });

  const handleApplyPreset = (preset: ModulePreset) => {
    let mods = [...preset.moduleIds];
    if (!canCreateEmployees) {
      mods = mods.filter((m) => m !== 'users');
    }
    setSelectedModuleIds(mods);
    const nextMap: Record<string, string[]> = {};
    for (const modId of mods) {
      nextMap[modId] = getItemActions(modId).map((a) => a.key);
    }
    setModuleActionsMap(nextMap);
    showToast(`Plantilla "${preset.name}" aplicada (${mods.length} módulos).`, 'info');
  };

  // Cálculo de diferencias para el modal de confirmación
  const addedModules = selectedModuleIds.filter((m) => !initialModuleIds.includes(m));
  const removedModules = initialModuleIds.filter((m) => !selectedModuleIds.includes(m));
  const hasChanges = addedModules.length > 0 || removedModules.length > 0 || unsupportedModuleIds.length > 0;

  const handleOpenConfirm = () => {
    if (!hasChanges && Object.keys(moduleActionsMap).length === 0) {
      showToast('No has realizado cambios en la lista de módulos.', 'info');
      return;
    }
    setIsConfirmOpen(true);
  };

  const handleApplyChanges = async () => {
    setIsSaving(true);
    try {
      const isPlatformSuper =
        userForModules?.role === 'SuperAdmin' ||
        userForModules?.role === 'Admin' ||
        Boolean((userForModules as any)?.isSuperUser);

      const isAllSelected =
        selectedModuleIds.length === CUADRE_ENV_ALL_ITEMS.length &&
        CUADRE_ENV_ALL_ITEMS.every((item) => selectedModuleIds.includes(item.id)) &&
        canCreateEmployees &&
        isPlatformSuper;
      
      let modulesToSave: string[] = [];
      if (isAllSelected) {
        modulesToSave = ['*'];
      } else {
        modulesToSave = Array.from(new Set(selectedModuleIds));
      }

      if (!canCreateEmployees) {
        modulesToSave = modulesToSave.filter((m) => m !== 'users');
      }

      // Recopilar permisos granulares para cada módulo activo
      const permissionsToSave = modulesToSave.flatMap((modId) => {
        if (modId === '*') return [];
        const actions = moduleActionsMap[modId] || getItemActions(modId).map((a) => a.key);
        return actions.map((act) => `${modId}:${act}`);
      });

      const result = await userService.updateModules(userForModules.id, modulesToSave, permissionsToSave, canCreateEmployees);
      const savedModules = result?.allowedModules ?? result?.data?.allowedModules ?? modulesToSave;
      if (result?.success !== true && !Array.isArray(savedModules)) {
        throw new Error(result?.message || 'El servidor no confirmó la asignación de módulos guardada.');
      }
      await fetchUsers();
      showToast(
        `Módulos y permisos de ${userForModules.fullName || userForModules.email} guardados (${savedModules.includes('*') ? 'Acceso total' : `${savedModules.length} módulos SaaS`}, ${permissionsToSave.length} acciones asignadas, ${canCreateEmployees ? 'con empleados' : 'usuario único'}).`,
        'success'
      );
      setIsConfirmOpen(false);
      closeModulesModal();
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Error al actualizar los módulos.';
      showToast(errorMsg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const getItemName = (id: string) => {
    const item = CUADRE_ENV_ALL_ITEMS.find((i) => i.id === id);
    return item ? item.name : id;
  };

  const filteredCatalog = CUADRE_ENV_MENU_CATALOG.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.id.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter((section) => section.items.length > 0);

  return (
    <div className="modal-backdrop" style={{ zIndex: 9999 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '880px',
          width: '95%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '0',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          background: 'var(--card-bg, #ffffff)'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-color, #E2E8F0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--header-bg, #F8FAFC)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: '#4B3FDE15',
                color: '#4B3FDE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconShield size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--ink, #0F172A)' }}>
                Gestión de Módulos & Permisos Granulares
              </h2>
              <div style={{ fontSize: '0.85rem', color: 'var(--ink-soft, #64748B)', marginTop: '2px' }}>
                Usuario: <strong style={{ color: 'var(--ink, #1E293B)' }}>{userForModules.fullName || userForModules.email}</strong> • Rol:{' '}
                <span
                  style={{
                    background: '#4B3FDE15',
                    color: '#4B3FDE',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.78rem'
                  }}
                >
                  {userForModules.role}
                </span>{' '}
                • Empresa: <strong>{userForModules.companyName || 'SaaS Onboarding'}</strong>
              </div>
            </div>
          </div>
          <button
            onClick={closeModulesModal}
            className="act-btn"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748B' }}
            title="Cerrar"
          >
            <IconX size={20} />
          </button>
        </div>

        {/* Banner Selector de Modo: Usuario Único vs Empresa con Empleados */}
        <div
          style={{
            padding: '12px 24px',
            background: canCreateEmployees ? '#F0FDF4' : '#F8FAFC',
            borderBottom: '1px solid var(--border-color, #E2E8F0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🏢 Modelo de Personal:</span>
              <span
                style={{
                  background: canCreateEmployees ? '#DCFCE7' : '#EEF2FF',
                  color: canCreateEmployees ? '#166534' : '#3730A3',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  border: canCreateEmployees ? '1px solid #BBF7D0' : '1px solid #C7D2FE'
                }}
              >
                {canCreateEmployees ? '👥 Empresa con Empleados' : '👤 Usuario Único (Sin empleados)'}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
              {canCreateEmployees
                ? 'El usuario puede crear cajeros, supervisores y personal para su empresa.'
                : 'Usuario independiente: Tiene prohibido registrar empleados; el módulo de Usuarios se desactiva y bloquea automáticamente.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleToggleCanCreateEmployees(false)}
              style={{
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid',
                borderColor: !canCreateEmployees ? '#4B3FDE' : '#CBD5E1',
                background: !canCreateEmployees ? '#4B3FDE' : '#FFFFFF',
                color: !canCreateEmployees ? '#FFFFFF' : '#475569',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                transition: 'all 0.15s ease'
              }}
            >
              👤 Usuario Único
            </button>
            <button
              type="button"
              onClick={() => handleToggleCanCreateEmployees(true)}
              style={{
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid',
                borderColor: canCreateEmployees ? '#16A34A' : '#CBD5E1',
                background: canCreateEmployees ? '#16A34A' : '#FFFFFF',
                color: canCreateEmployees ? '#FFFFFF' : '#475569',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                transition: 'all 0.15s ease'
              }}
            >
              👥 Con Empleados
            </button>
          </div>
        </div>

        {/* Plantillas Rápidas (Presets SaaS) */}
        <div
          style={{
            padding: '12px 24px',
            background: '#F8FAFC',
            borderBottom: '1px solid var(--border-color, #E2E8F0)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              flexWrap: 'wrap',
              gap: '8px'
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>⚡ Plantillas Rápidas (Presets SaaS):</span>
              <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>
                Aplica la configuración ideal para el cliente con un solo clic
              </span>
            </div>
            {matchedPreset && (
              <span
                style={{
                  background: matchedPreset.bg,
                  color: matchedPreset.color,
                  border: `1px solid ${matchedPreset.border}`,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 700
                }}
              >
                Activo: {matchedPreset.name}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '8px'
            }}
          >
            {CUADRE_ENV_PRESETS.map((preset) => {
              const isSelected = matchedPreset?.id === preset.id;
              const expectedCount = !canCreateEmployees ? preset.moduleIds.filter((m) => m !== 'users').length : preset.moduleIds.length;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1.5px solid',
                    borderColor: isSelected ? preset.color : '#E2E8F0',
                    background: isSelected ? preset.bg : '#FFFFFF',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxShadow: isSelected ? `0 2px 8px ${preset.border}` : 'none'
                  }}
                  title={preset.description}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: preset.color }}>
                      {preset.badge}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 600 }}>
                      {expectedCount} mods
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#475569', lineHeight: 1.2 }}>
                    {preset.tagline}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toolbar & Controls */}
        <div
          style={{
            padding: '14px 24px',
            background: 'var(--bg-subtle, #F1F5F9)',
            borderBottom: '1px solid var(--border-color, #E2E8F0)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <input
            type="text"
            placeholder="🔍 Filtrar módulos por nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              minWidth: '260px',
              fontSize: '0.88rem'
            }}
          />

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleSelectAll}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Seleccionar Todos ({CUADRE_ENV_ALL_ITEMS.length})
            </button>
            <button
              type="button"
              onClick={handleDeselectAll}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #FCA5A5',
                color: '#DC2626',
                background: '#FEF2F2',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Desmarcar Todos
            </button>
            <button
              type="button"
              onClick={handleResetToRoleDefault}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #C7D2FE',
                color: '#4338CA',
                background: '#EEF2FF',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <IconRefresh size={13} />
              Rol Actual
            </button>
            <button
              type="button"
              onClick={() => handleApplyRolePreset('Administrador')}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
              title="Cargar catálogo completo de Administrador"
            >
              👑 Admin
            </button>
            <button
              type="button"
              onClick={() => handleApplyRolePreset('Cajero')}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
              title="Cargar módulos de POS, Caja, Cobros y Productos"
            >
              💵 Cajero
            </button>
            <button
              type="button"
              onClick={() => handleApplyRolePreset('Vendedor')}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
              title="Cargar módulos de Ventas y Facturación"
            >
              🛒 Vendedor
            </button>
            <button
              type="button"
              onClick={() => handleApplyRolePreset('Almacenista')}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '0.82rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
              title="Cargar módulos de Inventario y Almacenes"
            >
              📦 Almacén
            </button>
          </div>
        </div>

        {/* Modules List Body */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '24px'
          }}
        >
          {unsupportedModuleIds.length > 0 && (
            <div
              role="alert"
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #FCD34D',
                background: '#FFFBEB',
                color: '#92400E',
                fontSize: '0.86rem'
              }}
            >
              La asignación guardada contiene IDs fuera del catálogo actual ({unsupportedModuleIds.join(', ')}).
              Al confirmar, se reemplazará por los módulos seleccionados.
            </div>
          )}
          {filteredCatalog.map((section) => {
            const secItemIds = section.items.map((i) => i.id);
            const activeInSection = secItemIds.filter((id) => selectedModuleIds.includes(id)).length;
            const allSecSelected = activeInSection === section.items.length && section.items.length > 0;

            return (
              <div key={section.section}>
                <div
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    color: 'var(--ink, #1E293B)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{section.section}</span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        background: '#E2E8F0',
                        color: '#475569',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontWeight: 600
                      }}
                    >
                      {activeInSection} de {section.items.length} activos
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleSection(section.items, !allSecSelected)}
                    style={{
                      background: allSecSelected ? '#FEF2F2' : '#EEF2FF',
                      border: allSecSelected ? '1px solid #FECACA' : '1px solid #C7D2FE',
                      color: allSecSelected ? '#DC2626' : '#4338CA',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '3px 10px',
                      borderRadius: '6px',
                      transition: 'all 0.12s ease'
                    }}
                  >
                    {allSecSelected ? 'Desactivar Sección' : 'Activar Sección'}
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
                    gap: '12px'
                  }}
                >
                  {section.items.map((item: SaasMenuItem) => {
                    const isChecked = selectedModuleIds.includes(item.id);
                    const availableActions = getItemActions(item.id);
                    const activeActions = moduleActionsMap[item.id] || [];

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleToggleModule(item.id)}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '10px',
                          border: isChecked ? '2px solid #4B3FDE' : '1px solid #E2E8F0',
                          background: isChecked ? '#4B3FDE06' : '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          userSelect: 'none'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} // Click handled by parent div
                            style={{ marginTop: '3px', cursor: 'pointer', width: '17px', height: '17px', accentColor: '#4B3FDE' }}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.93rem', color: isChecked ? '#4B3FDE' : '#1E293B' }}>
                                  {item.name}
                                </span>
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                background: '#F1F5F9',
                                color: '#64748B',
                                fontFamily: 'monospace'
                              }}
                            >
                              {item.id}
                            </span>
                            <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#64748B', lineHeight: '1.3' }}>
                              {item.description}
                            </p>
                          </div>
                        </div>

                      {/* SELECTOR GRANULAR DE ACCIONES (Crear, Editar, Eliminar, Ver) */}
                      {isChecked && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            marginTop: '4px',
                            paddingTop: '8px',
                            borderTop: '1px solid #E2E8F0',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px'
                          }}
                        >
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', marginRight: '3px' }}>
                              Permisos:
                            </span>
                            {availableActions.map((action) => {
                              const isActive = activeActions.includes(action.key);
                              return (
                                <button
                                  key={action.key}
                                  type="button"
                                  onClick={(e) => handleToggleAction(item.id, action.key, e)}
                                  title={`Click para ${isActive ? 'revocar' : 'otorgar'} permiso de ${action.label}`}
                                  style={{
                                    border: isActive ? `1px solid ${action.border}` : '1px solid #CBD5E1',
                                    background: isActive ? action.bg : '#F8FAFC',
                                    color: isActive ? action.color : '#94A3B8',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    transition: 'all 0.12s ease',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}
                                >
                                  {isActive ? '✓' : '✗'} {action.label}
                                </button>
                              );
                            })}
                          </div>

                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={(e) => handleSetReadOnlyForModule(item.id, e)}
                              title="Solo Lectura (Ver)"
                              style={{
                                border: '1px solid #E2E8F0',
                                background: '#FFFFFF',
                                color: '#475569',
                                fontSize: '0.7rem',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                cursor: 'pointer'
                              }}
                            >
                              Solo Ver
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleSetAllActionsForModule(item.id, e)}
                              title="Todos los permisos"
                              style={{
                                border: '1px solid #C7D2FE',
                                background: '#EEF2FF',
                                color: '#4338CA',
                                fontSize: '0.7rem',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                cursor: 'pointer'
                              }}
                            >
                              Todos
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

        {/* Footer */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid var(--border-color, #E2E8F0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--header-bg, #F8FAFC)'
          }}
        >
          <div style={{ fontSize: '0.9rem', color: '#475569' }}>
            Módulos asignados: <strong style={{ color: '#4B3FDE', fontSize: '1.05rem' }}>{selectedModuleIds.length}</strong> de{' '}
            {CUADRE_ENV_ALL_ITEMS.length}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={closeModulesModal}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleOpenConfirm}
              style={{
                padding: '9px 22px',
                borderRadius: '8px',
                border: 'none',
                background: '#4B3FDE',
                color: '#FFFFFF',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(75, 63, 222, 0.35)'
              }}
            >
              <IconCheck size={16} />
              Guardar Cambios ({selectedModuleIds.length})
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DE CONFIRMACIÓN DE CAMBIOS PREVIO A APLICAR EN LA BASE DE DATOS */}
      {isConfirmOpen && (
        <div
          className="modal-backdrop"
          style={{
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div
            className="modal-content"
            style={{
              maxWidth: '560px',
              width: '90%',
              borderRadius: '16px',
              padding: '24px',
              background: '#FFFFFF',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: '#FEF3C7',
                  color: '#D97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px'
                }}
              >
                ⚠️
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
                  Confirmar Modificación de Accesos
                </h3>
                <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
                  Esta acción actualizará los módulos y permisos asignados directamente en la base de datos SQL Server.
                </span>
              </div>
            </div>

            <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '8px', fontSize: '0.88rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                Usuario: <strong>{userForModules.fullName || userForModules.email}</strong> ({userForModules.email})
              </div>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '6px',
                  background: canCreateEmployees ? '#DCFCE7' : '#EEF2FF',
                  color: canCreateEmployees ? '#166534' : '#3730A3',
                  border: canCreateEmployees ? '1px solid #BBF7D0' : '1px solid #C7D2FE'
                }}
              >
                {canCreateEmployees ? '👥 Con Empleados' : '👤 Usuario Único'}
              </span>
            </div>

            {/* Advertencia especial si se ocultan TODOS los módulos */}
            {selectedModuleIds.length === 0 && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1.5px solid #FCA5A5',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  color: '#991B1B',
                  fontSize: '0.86rem'
                }}
              >
                <strong>⚠️ OCULTAR TODOS LOS MÓDULOS:</strong> Has desmarcado todos los módulos del sistema (0 módulos seleccionados). Al confirmar, el menú y las operaciones del sistema quedarán totalmente ocultos para este usuario.
              </div>
            )}

            {/* Módulos que se agregarán */}
            {addedModules.length > 0 && (
              <div
                style={{
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  borderRadius: '8px',
                  padding: '12px'
                }}
              >
                <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.85rem', marginBottom: '6px' }}>
                  ➕ Módulos que se van a ACTIVAR (+{addedModules.length}):
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {addedModules.map((id) => (
                    <span
                      key={id}
                      style={{
                        background: '#DCFCE7',
                        color: '#15803D',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 600
                      }}
                    >
                      {getItemName(id)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Módulos que se revocarán */}
            {removedModules.length > 0 && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: '8px',
                  padding: '12px'
                }}
              >
                <div style={{ fontWeight: 700, color: '#991B1B', fontSize: '0.85rem', marginBottom: '6px' }}>
                  ➖ Módulos que se van a REVOCAR (-{removedModules.length}):
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {removedModules.map((id) => (
                    <span
                      key={id}
                      style={{
                        background: '#FEE2E2',
                        color: '#B91C1C',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 600
                      }}
                    >
                      {getItemName(id)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isSaving}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Volver Atrás
              </button>
              <button
                type="button"
                onClick={handleApplyChanges}
                disabled={isSaving}
                style={{
                  padding: '9px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#16A34A',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(22, 163, 74, 0.35)'
                }}
              >
                {isSaving ? 'Guardando...' : 'Confirmar y Aplicar Cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
