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
  IconUser,
  IconUsers,
  IconSearch,
  IconChevronRight
} from './icons/FeatherIcons';

// ============================================================================
// Custom High-Fidelity SVG Checkbox matching the design
// ============================================================================
interface CustomCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (e: React.MouseEvent) => void;
  size?: number;
  title?: string;
}

const CustomCheckbox: React.FC<CustomCheckboxProps> = ({
  checked,
  indeterminate,
  disabled,
  onChange,
  size = 19,
  title
}) => {
  return (
    <div
      onClick={(e) => {
        if (!disabled) {
          e.stopPropagation();
          onChange(e);
        }
      }}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      title={title}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '5px',
        border: checked || indeterminate
          ? '1.5px solid #4338CA'
          : disabled
            ? '1.5px solid #E2E8F0'
            : '1.5px solid #CBD5E1',
        background: checked || indeterminate
          ? '#4338CA'
          : disabled
            ? '#F8FAFC'
            : '#FFFFFF',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.12s ease',
        boxShadow: (checked || indeterminate) && !disabled ? '0 1px 3px rgba(67, 56, 202, 0.25)' : 'none',
        flexShrink: 0,
        userSelect: 'none'
      }}
    >
      {checked && (
        <svg
          width={size - 7}
          height={size - 7}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      )}
      {!checked && indeterminate && (
        <svg
          width={size - 8}
          height={size - 8}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
        >
          <line x1="4" y1="12" x2="20" y2="12" />
        </svg>
      )}
    </div>
  );
};

// ============================================================================
// Toggle Switch (Activar Grupo)
// ============================================================================
const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
  <div
    onClick={onChange}
    style={{
      width: '42px',
      height: '24px',
      borderRadius: '9999px',
      background: checked ? '#10B981' : '#CBD5E1',
      position: 'relative',
      cursor: 'pointer',
      transition: 'background-color 0.2s ease',
      display: 'inline-flex',
      alignItems: 'center',
      padding: '2px',
      userSelect: 'none',
      flexShrink: 0
    }}
  >
    <div
      style={{
        width: '20px',
        height: '20px',
        borderRadius: '50%',
        background: '#FFFFFF',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        transform: checked ? 'translateX(18px)' : 'translateX(0px)',
        transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    />
  </div>
);

// ============================================================================
// Floppy Disk Save Icon
// ============================================================================
const IconFloppy: React.FC<{ size?: number; color?: string }> = ({ size = 16, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
);

// ============================================================================
// Outline Module Icons
// ============================================================================
const renderModuleIcon = (item: SaasMenuItem) => {
  const iconProps = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#334155",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const
  };

  const id = item.id.toLowerCase();

  // POS / Ventas Mostrador / Caja
  if (id === 'sales' || id.includes('pos') || id.includes('cash-register')) {
    return (
      <svg {...iconProps}>
        <rect x="3" y="14" width="18" height="7" rx="2" />
        <path d="M5 14l3-8h8l3 8" />
        <path d="M9 10h6" />
        <circle cx="8" cy="18" r="0.8" fill="#334155" />
        <circle cx="12" cy="18" r="0.8" fill="#334155" />
        <circle cx="16" cy="18" r="0.8" fill="#334155" />
      </svg>
    );
  }

  // Ventas Corporativas B2B / Clientes Empresas
  if (id === 'sales-corporate' || id.includes('corporate') || id.includes('b2b')) {
    return (
      <svg {...iconProps}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  // Rutas de Distribución / Despacho
  if (id === 'sales-distribution' || id.includes('distribution') || id.includes('truck')) {
    return (
      <svg {...iconProps}>
        <rect x="1" y="4" width="14" height="12" rx="1.5" />
        <polygon points="15 8 19 8 22 11 22 16 15 16 15 8" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="17.5" cy="18.5" r="2.5" />
      </svg>
    );
  }

  // Venta Fraccionada / Menudeo en POS / Cubos
  if (id === 'products-detail-sales' || id.includes('detail-sales') || id.includes('fractional')) {
    return (
      <svg {...iconProps}>
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    );
  }

  // Clientes / Directorio
  if (id === 'customers' || id.includes('customer')) {
    return (
      <svg {...iconProps}>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    );
  }

  // Cuentas por Cobrar / Finanzas / Monedas
  if (id === 'receivables' || id.includes('receivable') || id.includes('coin') || id.includes('credit')) {
    return (
      <svg {...iconProps}>
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    );
  }

  // Cotizaciones / Facturación / Documentos
  if (id === 'quotations' || id === 'billing' || id.includes('invoice') || id.includes('quote')) {
    return (
      <svg {...iconProps}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    );
  }

  // Inventario & Stock
  if (id.includes('inventory') || id.includes('stock') || id.includes('warehouse')) {
    return (
      <svg {...iconProps}>
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    );
  }

  // Compras & Suplidores
  if (id.includes('purchases') || id.includes('suppliers')) {
    return (
      <svg {...iconProps}>
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    );
  }

  // Usuarios / Roles / Personal
  if (id === 'users' || id.includes('admin') || id.includes('role')) {
    return (
      <svg {...iconProps}>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  // Dashboard / Reportes / Métricas
  if (id.includes('dashboard') || id.includes('metric') || id.includes('report')) {
    return (
      <svg {...iconProps}>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    );
  }

  // Default Grid / Layers
  return (
    <svg {...iconProps}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
};

// ============================================================================
// Outline Category Icons for Left Sidebar
// ============================================================================
const renderCategoryIcon = (sectionName: string, active: boolean) => {
  const color = active ? '#4338CA' : '#64748B';
  const size = 18;
  const name = sectionName.toLowerCase();

  if (name.includes('operaciones') || name.includes('ventas')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    );
  }
  if (name.includes('financiero') || name.includes('caja')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    );
  }
  if (name.includes('inventario') || name.includes('almacen')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    );
  }
  if (name.includes('compra') || name.includes('proveedor')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    );
  }
  if (name.includes('principal') || name.includes('metric')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    );
  }
  if (name.includes('pos') || name.includes('funcionalidades')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
};

// ============================================================================
// Actions Definition
// ============================================================================
interface ActionConfig {
  key: string;
  label: string;
}

const ACTION_CONFIGS: ActionConfig[] = [
  { key: 'view', label: 'Ver' },
  { key: 'create', label: 'Crear' },
  { key: 'edit', label: 'Editar' },
  { key: 'delete', label: 'Eliminar' },
  { key: 'export', label: 'Exportar' }
];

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
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number>(0);
  const [sidebarSearchTerm, setSidebarSearchTerm] = useState<string>('');
  const [tableSearchTerm, setTableSearchTerm] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('Administrador');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState<boolean>(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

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
    setSidebarSearchTerm('');
    setTableSearchTerm('');
    setIsConfirmOpen(false);
    setSelectedRole(userForModules.role || 'Administrador');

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
        actionsMap[modId] = ACTION_CONFIGS.map((a) => a.key);
      }
    }
    setModuleActionsMap(actionsMap);
  }, [userForModules]);

  if (!isModulesModalOpen || !userForModules) return null;

  // Toggle modo usuario único vs con empleados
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
          users: ACTION_CONFIGS.map((a) => a.key)
        }));
      }
    }
  };

  // Toggle Acceso directo a un módulo (columna Acceso y checkbox del módulo)
  const handleToggleModuleAccess = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedModuleIds((prev) => {
      const isCurrentlySelected = prev.includes(id);
      if (isCurrentlySelected) {
        setModuleActionsMap((map) => {
          const next = { ...map };
          delete next[id];
          return next;
        });
        if (id === 'users') setCanCreateEmployees(false);
        return prev.filter((m) => m !== id);
      } else {
        setModuleActionsMap((map) => ({
          ...map,
          [id]: ACTION_CONFIGS.map((a) => a.key)
        }));
        if (id === 'users') setCanCreateEmployees(true);
        return [...prev, id];
      }
    });
  };

  // Toggle Acción específica (Ver, Crear, Editar, Eliminar, Exportar)
  const handleToggleAction = (moduleId: string, actionKey: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setModuleActionsMap((prev) => {
      const currentActions = prev[moduleId] || [];
      const hasAction = currentActions.includes(actionKey);
      const nextActions = hasAction
        ? currentActions.filter((k) => k !== actionKey)
        : [...currentActions, actionKey];

      if (nextActions.length === 0) {
        setSelectedModuleIds((s) => s.filter((m) => m !== moduleId));
        if (moduleId === 'users') setCanCreateEmployees(false);
      } else if (!selectedModuleIds.includes(moduleId)) {
        setSelectedModuleIds((s) => [...s, moduleId]);
        if (moduleId === 'users') setCanCreateEmployees(true);
      }

      return { ...prev, [moduleId]: nextActions };
    });
  };

  // Toggle Grupo Completo para la categoría activa (Switch "Activar grupo")
  const currentCategory = CUADRE_ENV_MENU_CATALOG[activeCategoryIndex] || CUADRE_ENV_MENU_CATALOG[0];
  const catItemIds = currentCategory.items.map((i) => i.id);
  const allCurrentCatSelected = catItemIds.every((id) => selectedModuleIds.includes(id));

  const handleToggleCurrentGroup = () => {
    if (allCurrentCatSelected) {
      // Desactivar solo los ítems de esta categoría (manteniendo intactas todas las demás)
      setSelectedModuleIds((prev) => prev.filter((id) => !catItemIds.includes(id)));
      setModuleActionsMap((prev) => {
        const next = { ...prev };
        for (const id of catItemIds) {
          delete next[id];
        }
        return next;
      });
      if (catItemIds.includes('users')) setCanCreateEmployees(false);
    } else {
      // Activar todos los ítems de esta categoría con permisos completos
      setSelectedModuleIds((prev) => Array.from(new Set([...prev, ...catItemIds])));
      setModuleActionsMap((prev) => {
        const next = { ...prev };
        for (const id of catItemIds) {
          next[id] = ACTION_CONFIGS.map((a) => a.key);
        }
        return next;
      });
      if (catItemIds.includes('users')) setCanCreateEmployees(true);
    }
  };

  // Seleccionar todos los módulos de la categoría activa
  const handleSelectAllCurrentCat = () => {
    setSelectedModuleIds((prev) => Array.from(new Set([...prev, ...catItemIds])));
    setModuleActionsMap((prev) => {
      const next = { ...prev };
      for (const id of catItemIds) {
        next[id] = ACTION_CONFIGS.map((a) => a.key);
      }
      return next;
    });
    if (catItemIds.includes('users')) setCanCreateEmployees(true);
  };

  // Restablecer la categoría activa al estado inicial con el que abrió el modal
  const handleResetCurrentCat = () => {
    const initialCatIds = initialModuleIds.filter((id) => catItemIds.includes(id));
    setSelectedModuleIds((prev) => {
      const withoutCat = prev.filter((id) => !catItemIds.includes(id));
      return Array.from(new Set([...withoutCat, ...initialCatIds]));
    });
    setModuleActionsMap((prev) => {
      const next = { ...prev };
      for (const id of catItemIds) {
        if (initialCatIds.includes(id)) {
          next[id] = ACTION_CONFIGS.map((a) => a.key);
        } else {
          delete next[id];
        }
      }
      return next;
    });
  };

  // Aplicar Preset de Rol
  const handleApplyRolePreset = (roleName: string) => {
    setSelectedRole(roleName);
    const def = DEFAULT_ROLE_MODULES[roleName] || [];
    let mods = [...def];
    if (!canCreateEmployees) {
      mods = mods.filter((m) => m !== 'users');
    }
    setSelectedModuleIds(mods);
    const defMap: Record<string, string[]> = {};
    for (const id of mods) {
      defMap[id] = ACTION_CONFIGS.map((a) => a.key);
    }
    setModuleActionsMap(defMap);
    showToast(`Catálogo del rol "${roleName}" aplicado (${mods.length} módulos).`, 'info');
  };

  // Identificar qué plantilla coincide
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
      nextMap[modId] = ACTION_CONFIGS.map((a) => a.key);
    }
    setModuleActionsMap(nextMap);
    setIsTemplateModalOpen(false);
    showToast(`Plantilla "${preset.name}" aplicada (${mods.length} módulos).`, 'info');
  };

  // Guardar cambios: Garantiza que NO se pierdan módulos existentes ni de otras categorías
  const handleApplyChanges = async () => {
    setIsSaving(true);
    try {
      const isAllSelected =
        selectedModuleIds.length === CUADRE_ENV_ALL_ITEMS.length &&
        CUADRE_ENV_ALL_ITEMS.every((item) => selectedModuleIds.includes(item.id)) &&
        canCreateEmployees;

      let modulesToSave: string[] = [];
      if (isAllSelected) {
        modulesToSave = ['*'];
      } else {
        // Preserva módulos seleccionados Y cualquier módulo no listado/unsupported preexistente
        modulesToSave = Array.from(new Set([...selectedModuleIds, ...unsupportedModuleIds]));
      }

      if (!canCreateEmployees) {
        modulesToSave = modulesToSave.filter((m) => m !== 'users');
      }

      const targetModuleList = isAllSelected ? CUADRE_ENV_ALL_ITEMS.map((i) => i.id) : modulesToSave;
      const allPossibleActionsCount = targetModuleList.length * 5;
      const totalActiveActionsCount = targetModuleList.reduce(
        (sum, mId) => sum + (moduleActionsMap[mId]?.length ?? ACTION_CONFIGS.length),
        0
      );
      const isEveryActionAllowed = isAllSelected && totalActiveActionsCount >= allPossibleActionsCount;

      let permissionsToSave: string[] = [];
      if (isEveryActionAllowed) {
        permissionsToSave = ['*'];
      } else {
        permissionsToSave = targetModuleList.flatMap((modId) => {
          const actions = moduleActionsMap[modId] || ACTION_CONFIGS.map((a) => a.key);
          return actions.map((act) => `${modId}:${act}`);
        });
      }

      const result = await userService.updateModules(
        userForModules.id,
        modulesToSave,
        permissionsToSave,
        canCreateEmployees
      );

      const savedModules = result?.allowedModules ?? result?.data?.allowedModules ?? modulesToSave;
      if (result?.success !== true && !Array.isArray(savedModules)) {
        throw new Error(result?.message || 'El servidor no confirmó la asignación de módulos guardada.');
      }

      await fetchUsers();
      showToast(
        `Módulos y permisos de ${userForModules.fullName || userForModules.email} guardados con éxito.`,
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

  // Cálculos métricos globales
  const totalAssigned = selectedModuleIds.length;
  const totalCatalog = CUADRE_ENV_ALL_ITEMS.length;
  const percentage = Math.round((totalAssigned / totalCatalog) * 100);

  // Filtrado de la tabla de la categoría activa
  const visibleCategoryItems = currentCategory.items.filter((item) => {
    if (!tableSearchTerm) return true;
    const term = tableSearchTerm.toLowerCase();
    return (
      item.name.toLowerCase().includes(term) ||
      item.description.toLowerCase().includes(term) ||
      item.id.toLowerCase().includes(term)
    );
  });

  const activeInCurrentCat = catItemIds.filter((id) => selectedModuleIds.includes(id)).length;

  return (
    <div
      className="modal-backdrop"
      style={{
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        className="modal-content"
        style={{
          maxWidth: '1280px',
          width: '98%',
          height: '94vh',
          maxHeight: '960px',
          display: 'flex',
          flexDirection: 'column',
          padding: '0',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
          background: '#F8FAFC',
          border: '1px solid #E2E8F0'
        }}
      >
        {/* ================================================================== */}
        {/* TOP HEADER: Breadcrumbs, Título, Info y Botones Principales       */}
        {/* ================================================================== */}
        <div
          style={{
            padding: '16px 24px 14px 24px',
            background: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Breadcrumbs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#64748B' }}>
            <span>🏠</span>
            <span>›</span>
            <span>Clientes</span>
            <span>/</span>
            <span>Detalle del cliente</span>
            <span>/</span>
            <span style={{ fontWeight: 600, color: '#0F172A' }}>Módulos y permisos</span>
          </div>

          {/* Row Principal: Título & Botones */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: '#EEF2FF',
                  border: '1px solid #C7D2FE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4338CA',
                  flexShrink: 0
                }}
              >
                <IconShield size={22} color="#4338CA" />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
                  Módulos y permisos
                </h1>
                <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{userForModules.fullName || userForModules.email || 'Manuel Gómez'}</span>
                  <span>•</span>
                  <span>{userForModules.role || 'Administrador'}</span>
                  <span>•</span>
                  <span>{userForModules.companyName || `Compañía #${userForModules.companyId || 26}`}</span>
                </div>
              </div>
            </div>

            {/* Botones de acción del encabezado */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={closeModulesModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 18px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#FFFFFF')}
              >
                <span>←</span>
                <span>Volver al cliente</span>
              </button>

              <button
                type="button"
                onClick={() => setIsConfirmOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 22px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0F172A',
                  color: '#FFFFFF',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.25)',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#1E293B')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#0F172A')}
              >
                <IconFloppy size={16} color="#FFFFFF" />
                <span>Guardar cambios</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================== */}
        {/* BANNER CARD: Métrica de Asignación & Configuración de Rol / Modo   */}
        {/* ================================================================== */}
        <div style={{ padding: '14px 24px 0 24px' }}>
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '12px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px'
            }}
          >
            {/* Izquierda: Contador y Barra de Progreso */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#4338CA' }}>
                  {totalAssigned} de {totalCatalog} módulos asignados
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '1px' }}>
                  {percentage}% de asignación
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '140px',
                    height: '8px',
                    borderRadius: '9999px',
                    background: '#E2E8F0',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${percentage}%`,
                      height: '100%',
                      background: '#10B981',
                      borderRadius: '9999px',
                      transition: 'width 0.25s ease'
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B' }}>
                  {percentage}%
                </span>
              </div>
            </div>

            {/* Derecha: Modo Personal, Plantilla y Rol */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              {/* Modelo de personal */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 500 }}>
                  Modelo de personal:
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleCanCreateEmployees(false)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: !canCreateEmployees ? '1.5px solid #4338CA' : '1px solid #E2E8F0',
                      background: !canCreateEmployees ? '#4338CA' : '#FFFFFF',
                      color: !canCreateEmployees ? '#FFFFFF' : '#334155',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <IconUser size={14} color={!canCreateEmployees ? '#FFFFFF' : '#64748B'} />
                    <span>Usuario único</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleCanCreateEmployees(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: canCreateEmployees ? '1.5px solid #4338CA' : '1px solid #E2E8F0',
                      background: canCreateEmployees ? '#4338CA' : '#FFFFFF',
                      color: canCreateEmployees ? '#FFFFFF' : '#334155',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <IconUsers size={14} color={canCreateEmployees ? '#FFFFFF' : '#64748B'} />
                    <span>Con empleados</span>
                  </button>
                </div>
              </div>

              {/* Plantilla de acceso */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 500 }}>
                  Plantilla de acceso:
                </span>
                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <select
                    value={matchedPreset?.id || 'enterprise'}
                    onChange={(e) => {
                      const targetPreset = CUADRE_ENV_PRESETS.find((p) => p.id === e.target.value);
                      if (targetPreset) handleApplyPreset(targetPreset);
                    }}
                    style={{
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      padding: '7px 30px 7px 12px',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    <option value="enterprise">Enterprise</option>
                    <option value="kiosk">Básico / POS Kiosco</option>
                    <option value="standard">Estándar Comercial</option>
                    <option value="inventory">Inventario & Almacenes</option>
                    <option value="retail">Retail & Equipo</option>
                    <option value="distribution-b2b">Distribución B2B</option>
                  </select>
                  <div style={{ position: 'absolute', right: '10px', pointerEvents: 'none', color: '#64748B', display: 'flex' }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Rol */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 500 }}>
                  Rol:
                </span>
                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <select
                    value={selectedRole}
                    onChange={(e) => handleApplyRolePreset(e.target.value)}
                    style={{
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      padding: '7px 30px 7px 12px',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    <option value="Administrador">Administrador</option>
                    <option value="Supervisor">Supervisor</option>
                    <option value="Cajero">Cajero</option>
                    <option value="Vendedor">Vendedor</option>
                  </select>
                  <div style={{ position: 'absolute', right: '10px', pointerEvents: 'none', color: '#64748B', display: 'flex' }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================== */}
        {/* DOS COLUMNAS: SIDEBAR DE CATEGORÍAS (IZQ) + MATRIZ DE TABLA (DER)   */}
        {/* ================================================================== */}
        <div
          style={{
            display: 'flex',
            flex: 1,
            overflow: 'hidden',
            padding: '14px 24px',
            gap: '16px'
          }}
        >
          {/* ================================================================ */}
          {/* COLUMNA IZQUIERDA: SIDEBAR DE CATEGORÍAS                          */}
          {/* ================================================================ */}
          <div
            style={{
              width: '300px',
              flexShrink: 0,
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            {/* Buscador de Categoría / Módulo en Sidebar */}
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <div style={{ position: 'absolute', left: '10px', color: '#64748B', display: 'flex', pointerEvents: 'none' }}>
                <IconSearch size={15} />
              </div>
              <input
                type="text"
                placeholder="Buscar módulo..."
                value={sidebarSearchTerm}
                onChange={(e) => setSidebarSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px 8px 32px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.84rem',
                  color: '#0F172A',
                  outline: 'none',
                  background: '#FFFFFF'
                }}
                onFocus={(e) => (e.target.style.borderColor = '#4338CA')}
                onBlur={(e) => (e.target.style.borderColor = '#E2E8F0')}
              />
              {sidebarSearchTerm && (
                <button
                  type="button"
                  onClick={() => setSidebarSearchTerm('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    border: 'none',
                    background: 'transparent',
                    color: '#94A3B8',
                    cursor: 'pointer',
                    padding: '2px'
                  }}
                >
                  <IconX size={13} />
                </button>
              )}
            </div>

            {/* Lista de Categorías */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}
            >
              {CUADRE_ENV_MENU_CATALOG.map((sec, idx) => {
                const isActive = activeCategoryIndex === idx;
                const secItems = sec.items;
                const activeCount = secItems.filter((i) => selectedModuleIds.includes(i.id)).length;
                const totalCount = secItems.length;

                // Si hay búsqueda en el sidebar, resaltar si coincide
                const hasMatchingItems = sidebarSearchTerm
                  ? secItems.some((i) => i.name.toLowerCase().includes(sidebarSearchTerm.toLowerCase()))
                  : true;

                if (sidebarSearchTerm && !hasMatchingItems && !sec.section.toLowerCase().includes(sidebarSearchTerm.toLowerCase())) {
                  return null;
                }

                return (
                  <button
                    key={sec.section}
                    type="button"
                    onClick={() => {
                      setActiveCategoryIndex(idx);
                      setTableSearchTerm('');
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: 'none',
                      background: isActive ? '#EDE9FE' : 'transparent',
                      color: isActive ? '#4338CA' : '#1E293B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                      fontWeight: isActive ? 700 : 500
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.background = '#F8FAFC';
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {renderCategoryIcon(sec.section, isActive)}
                      </div>
                      <span
                        style={{
                          fontSize: '0.85rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {sec.section}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          background: isActive ? '#DDD6FE' : '#F1F5F9',
                          color: isActive ? '#4338CA' : '#64748B'
                        }}
                      >
                        {activeCount} de {totalCount}
                      </span>
                      <span style={{ fontSize: '0.85rem', color: isActive ? '#4338CA' : '#94A3B8' }}>›</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================================================================ */}
          {/* COLUMNA DERECHA: TABLA Y CONTROLES DE LA CATEGORÍA ACTIVA          */}
          {/* ================================================================ */}
          <div
            style={{
              flex: 1,
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            {/* Cabecera de la Categoría Activa */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                  {currentCategory.section}
                </h2>
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    background: '#EDE9FE',
                    color: '#4338CA'
                  }}
                >
                  {activeInCurrentCat} de {currentCategory.items.length} activos
                </span>
              </div>

              {/* Interruptor Activar Grupo */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#334155' }}>
                  Activar grupo
                </span>
                <ToggleSwitch
                  checked={allCurrentCatSelected}
                  onChange={handleToggleCurrentGroup}
                />
              </div>
            </div>

            {/* Barra de Búsqueda y Botones Rápidos de la Categoría */}
            <div
              style={{
                padding: '10px 20px',
                background: '#FAFAFC',
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap'
              }}
            >
              <div
                style={{
                  position: 'relative',
                  flex: '1 1 300px',
                  maxWidth: '480px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <div style={{ position: 'absolute', left: '12px', color: '#64748B', display: 'flex', pointerEvents: 'none' }}>
                  <IconSearch size={15} />
                </div>
                <input
                  type="text"
                  placeholder="Buscar módulo por nombre..."
                  value={tableSearchTerm}
                  onChange={(e) => setTableSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '0.85rem',
                    color: '#0F172A',
                    outline: 'none',
                    background: '#FFFFFF'
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#4338CA')}
                  onBlur={(e) => (e.target.style.borderColor = '#E2E8F0')}
                />
                {tableSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setTableSearchTerm('')}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      border: 'none',
                      background: 'transparent',
                      color: '#94A3B8',
                      cursor: 'pointer',
                      padding: '2px'
                    }}
                  >
                    <IconX size={13} />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleSelectAllCurrentCat}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#FFFFFF')}
                >
                  Seleccionar todos
                </button>

                <button
                  type="button"
                  onClick={handleResetCurrentCat}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#FFFFFF')}
                >
                  Restablecer
                </button>
              </div>
            </div>

            {/* TABLA DE MÓDULOS DE LA CATEGORÍA */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    <th style={{ padding: '10px 20px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', width: '42%' }}>
                      Módulo
                    </th>
                    <th style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', textAlign: 'center', width: '9.6%' }}>
                      Acceso ⓘ
                    </th>
                    <th style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', textAlign: 'center', width: '9.6%' }}>
                      Ver
                    </th>
                    <th style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', textAlign: 'center', width: '9.6%' }}>
                      Crear
                    </th>
                    <th style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', textAlign: 'center', width: '9.6%' }}>
                      Editar
                    </th>
                    <th style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', textAlign: 'center', width: '9.6%' }}>
                      Eliminar
                    </th>
                    <th style={{ padding: '10px 14px', fontSize: '0.8rem', fontWeight: 700, color: '#334155', textAlign: 'center', width: '9.6%' }}>
                      Exportar
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCategoryItems.map((item, idx) => {
                    const isModuleChecked = selectedModuleIds.includes(item.id);
                    const actions = moduleActionsMap[item.id] || [];
                    const hasView = actions.includes('view');
                    const hasCreate = actions.includes('create');
                    const hasEdit = actions.includes('edit');
                    const hasDelete = actions.includes('delete');
                    const hasExport = actions.includes('export');

                    const isLastRow = idx === visibleCategoryItems.length - 1;

                    return (
                      <tr
                        key={item.id}
                        style={{
                          borderBottom: isLastRow ? 'none' : '1px solid #F1F5F9',
                          background: '#FFFFFF',
                          transition: 'background-color 0.12s ease'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                      >
                        {/* Columna Módulo con Checkbox & Ícono */}
                        <td style={{ padding: '11px 20px', verticalAlign: 'middle' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <CustomCheckbox
                              checked={isModuleChecked}
                              onChange={() => handleToggleModuleAccess(item.id)}
                              size={19}
                              title={isModuleChecked ? 'Desactivar módulo' : 'Activar módulo'}
                            />
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {renderModuleIcon(item)}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '0.88rem',
                                  fontWeight: 700,
                                  color: isModuleChecked ? '#0F172A' : '#64748B',
                                  lineHeight: 1.3
                                }}
                              >
                                {item.name}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Columna Acceso */}
                        <td style={{ padding: '11px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <CustomCheckbox
                            checked={isModuleChecked}
                            onChange={() => handleToggleModuleAccess(item.id)}
                            size={19}
                            title="Acceso general al módulo"
                          />
                        </td>

                        {/* Columna Ver */}
                        <td style={{ padding: '11px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <CustomCheckbox
                            checked={isModuleChecked && hasView}
                            disabled={!isModuleChecked}
                            onChange={() => handleToggleAction(item.id, 'view')}
                            size={19}
                            title="Permiso: Ver registros"
                          />
                        </td>

                        {/* Columna Crear */}
                        <td style={{ padding: '11px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <CustomCheckbox
                            checked={isModuleChecked && hasCreate}
                            disabled={!isModuleChecked}
                            onChange={() => handleToggleAction(item.id, 'create')}
                            size={19}
                            title="Permiso: Crear registros"
                          />
                        </td>

                        {/* Columna Editar */}
                        <td style={{ padding: '11px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <CustomCheckbox
                            checked={isModuleChecked && hasEdit}
                            disabled={!isModuleChecked}
                            onChange={() => handleToggleAction(item.id, 'edit')}
                            size={19}
                            title="Permiso: Editar registros"
                          />
                        </td>

                        {/* Columna Eliminar */}
                        <td style={{ padding: '11px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <CustomCheckbox
                            checked={isModuleChecked && hasDelete}
                            disabled={!isModuleChecked}
                            onChange={() => handleToggleAction(item.id, 'delete')}
                            size={19}
                            title="Permiso: Eliminar registros"
                          />
                        </td>

                        {/* Columna Exportar */}
                        <td style={{ padding: '11px 14px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <CustomCheckbox
                            checked={isModuleChecked && hasExport}
                            disabled={!isModuleChecked}
                            onChange={() => handleToggleAction(item.id, 'export')}
                            size={19}
                            title="Permiso: Exportar datos"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ================================================================== */}
        {/* MODAL FOOTER: Total Asignados & Botones Guardar / Cancelar         */}
        {/* ================================================================== */}
        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#FFFFFF',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
            <span style={{ color: '#4338CA', fontSize: '1.25rem', fontWeight: 800 }}>
              {totalAssigned}
            </span>
            <span style={{ color: '#0F172A', fontWeight: 600, fontSize: '0.95rem' }}>
              de {totalCatalog} módulos asignados
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={closeModulesModal}
              style={{
                padding: '9px 22px',
                borderRadius: '10px',
                border: '1.5px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#0F172A',
                fontWeight: 600,
                fontSize: '0.88rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#FFFFFF')}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              style={{
                padding: '9px 24px',
                borderRadius: '10px',
                border: 'none',
                background: '#0F172A',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 6px rgba(15, 23, 42, 0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#1E293B')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#0F172A')}
            >
              <IconFloppy size={16} color="#FFFFFF" />
              <span>Guardar cambios</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* DIÁLOGO DE CONFIRMACIÓN AL GUARDAR                                 */}
      {/* ================================================================== */}
      {isConfirmOpen && (
        <div
          className="modal-backdrop"
          style={{
            zIndex: 10002,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '95%',
              borderRadius: '16px',
              background: '#FFFFFF',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              border: '1px solid #E2E8F0'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: '#EEF2FF',
                  color: '#4338CA',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <IconShield size={22} color="#4338CA" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0F172A' }}>
                  Confirmar Asignación de Módulos
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                  {userForModules.fullName || userForModules.email} • {userForModules.companyName || 'CuadreEnv'}
                </p>
              </div>
            </div>

            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.86rem', color: '#334155' }}>
                Se guardarán <strong>{selectedModuleIds.length} módulos activos</strong> directamente en la base de datos de producción (Supabase) y se sincronizará con la API de CuadreEnv.
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isSaving}
                style={{
                  padding: '9px 18px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer'
                }}
              >
                Revisar
              </button>

              <button
                type="button"
                onClick={handleApplyChanges}
                disabled={isSaving}
                style={{
                  padding: '9px 22px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#4338CA',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {isSaving ? 'Guardando...' : 'Confirmar y Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
