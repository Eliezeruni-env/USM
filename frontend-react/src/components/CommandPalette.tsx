import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useUsers } from '../context/UserContext';
import { CUADRE_ENV_PRESETS } from '../constants/modules.constant';
import {
  IconSearch,
  IconX,
  IconShield,
  IconKey,
  IconUsers,
  IconBriefcase,
  IconCheck,
  IconEye,
  IconTrendingUp,
  IconBarChart,
  IconSettings
} from './icons/FeatherIcons';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectView?: (view: string) => void;
}

interface PaletteAction {
  id: string;
  title: string;
  subtitle?: string;
  category: 'NavegaciÃ³n' | 'Acciones RÃ¡pidas' | 'Usuarios' | 'Presets SaaS';
  icon: string | React.ReactNode;
  handler: () => void;
}

export default function CommandPalette({ isOpen, onClose, onSelectView }: CommandPaletteProps) {
  const {
    users,
    openCreateModal,
    openImpersonateModal,
    openModulesModal,
    openResetPasswordModal,
    openDetailDrawer,
    showToast
  } = useUsers();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const allActions = useMemo(() => {
    const list: PaletteAction[] = [
      // Acciones RÃ¡pidas
      {
        id: 'act-new-user',
        title: 'Nuevo Usuario / Administrador de Empresa',
        subtitle: 'Crear cuenta de cliente, definir mÃ³dulos y generar credenciales',
        category: 'Acciones RÃ¡pidas',
        icon: 'âž•',
        handler: () => {
          onClose();
          openCreateModal();
        }
      },
      {
        id: 'act-tenant-hub',
        title: 'Tenant Hub (GestiÃ³n por Empresa)',
        subtitle: 'LÃ­mites de empleados, terminales y control de licencias SaaS',
        category: 'Acciones RÃ¡pidas',
        icon: 'ðŸ¢',
        handler: () => {
          onClose();
          onSelectView?.('companies');
        }
      },
      {
        id: 'act-matrix',
        title: 'Matriz Masiva de Permisos & RBAC',
        subtitle: 'ConfiguraciÃ³n transversal de mÃ³dulos y acciones para roles',
        category: 'Acciones RÃ¡pidas',
        icon: 'ðŸ’Ž',
        handler: () => {
          onClose();
          onSelectView?.('roles-permissions');
        }
      },

      // NavegaciÃ³n
      {
        id: 'nav-users',
        title: 'GestiÃ³n de Usuarios',
        subtitle: 'CatÃ¡logo de usuarios, roles y estados',
        category: 'NavegaciÃ³n',
        icon: 'ðŸ‘¥',
        handler: () => {
          onClose();
          onSelectView?.('users');
        }
      },
      {
        id: 'nav-audit',
        title: 'Logs de AuditorÃ­a en Tiempo Real',
        subtitle: 'Trazabilidad completa de operaciones y seguridad',
        category: 'NavegaciÃ³n',
        icon: 'ðŸ›¡ï¸',
        handler: () => {
          onClose();
          onSelectView?.('audit-logs');
        }
      },
      {
        id: 'nav-analytics',
        title: 'AnalÃ­tica y MÃ©tricas en Tiempo Real',
        subtitle: 'MRR, terminales conectadas y tasa de actividad',
        category: 'NavegaciÃ³n',
        icon: 'ðŸ“Š',
        handler: () => {
          onClose();
          onSelectView?.('realtime-analytics');
        }
      },
      {
        id: 'nav-billing',
        title: 'FacturaciÃ³n & Pagos',
        subtitle: 'Control de suscripciones, cobros y comprobantes',
        category: 'NavegaciÃ³n',
        icon: 'ðŸ’³',
        handler: () => {
          onClose();
          onSelectView?.('payments');
        }
      },
      {
        id: 'nav-tickets',
        title: 'Prospectos & Solicitudes de Demo',
        subtitle: 'Prospectos capturados desde la Landing Page',
        category: 'NavegaciÃ³n',
        icon: 'ðŸŽ«',
        handler: () => {
          onClose();
          onSelectView?.('tickets');
        }
      },
      {
        id: 'nav-settings',
        title: 'ConfiguraciÃ³n de USM',
        subtitle: 'Ajustes globales de plataforma y sincronizaciÃ³n',
        category: 'NavegaciÃ³n',
        icon: 'âš™ï¸',
        handler: () => {
          onClose();
          onSelectView?.('settings');
        }
      }
    ];

    // Presets SaaS
    CUADRE_ENV_PRESETS.forEach((preset) => {
      list.push({
        id: `preset-${preset.id}`,
        title: `Plantilla SaaS: ${preset.name}`,
        subtitle: `${preset.badge} (${preset.moduleIds.length} mÃ³dulos habilitados) - ${preset.description}`,
        category: 'Presets SaaS',
        icon: 'âš¡',
        handler: () => {
          onClose();
          showToast(`Preset "${preset.name}" seleccionado (${preset.moduleIds.length} mÃ³dulos).`, 'info');
          onSelectView?.('roles-permissions');
        }
      });
    });

    // Usuarios del sistema
    users.slice(0, 15).forEach((u) => {
      const displayName = u.fullName || u.userName || u.email;
      const comp = u.companyName || `Empresa #${u.companyId || 1}`;
      list.push({
        id: `user-impersonate-${u.id}`,
        title: `Login As: ${displayName}`,
        subtitle: `Impersonar en tiempo real como ${u.role || 'Usuario'} de ${comp}`,
        category: 'Usuarios',
        icon: 'ðŸ‘¤',
        handler: () => {
          onClose();
          openImpersonateModal(u);
        }
      });
      list.push({
        id: `user-modules-${u.id}`,
        title: `MÃ³dulos de: ${displayName}`,
        subtitle: `Gestionar permisos y visibilidad SaaS para ${comp}`,
        category: 'Usuarios',
        icon: 'ðŸ§©',
        handler: () => {
          onClose();
          openModulesModal(u);
        }
      });
    });

    return list;
  }, [users, onClose, onSelectView, openCreateModal, openImpersonateModal, openModulesModal, showToast]);

  const filteredActions = useMemo(() => {
    if (!query.trim()) return allActions;
    const q = query.toLowerCase().trim();
    return allActions.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.subtitle && a.subtitle.toLowerCase().includes(q)) ||
        a.category.toLowerCase().includes(q)
    );
  }, [allActions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredActions]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredActions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredActions.length) % Math.max(1, filteredActions.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredActions[selectedIndex]) {
        filteredActions[selectedIndex].handler();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        zIndex: 10001,
        backdropFilter: 'blur(6px)',
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '80px'
      }}
    >
      <div
        className="modal-content"
        style={{
          maxWidth: '640px',
          width: '94%',
          background: '#FFFFFF',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '80vh'
        }}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: '#FAF9FD'
          }}
        >
          <IconSearch size={20} color="#4B3FDE" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escribe un comando, usuario, empresa o preset... (Ctrl+K)"
            style={{
              width: '100%',
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: '15px',
              fontWeight: 600,
              color: '#0F172A'
            }}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: '4px' }}
            >
              <IconX size={16} />
            </button>
          ) : (
            <kbd
              style={{
                fontSize: '11px',
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                padding: '2px 6px',
                borderRadius: '6px',
                color: '#64748B',
                fontWeight: 700
              }}
            >
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 0' }}>
          {filteredActions.length === 0 ? (
            <div style={{ padding: '36px 20px', textAlign: 'center', color: '#64748B' }}>
              <div style={{ fontSize: '28px', marginBottom: '8px' }}>ðŸ”</div>
              <div style={{ fontWeight: 700, fontSize: '14px', color: '#0F172A' }}>No se encontraron coincidencias</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>Prueba buscando por "usuario", "empresa", "preset" o "permisos"</div>
            </div>
          ) : (
            filteredActions.map((action, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={action.id}
                  onClick={() => action.handler()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    padding: '11px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    background: isSelected ? '#EEECFD' : 'transparent',
                    borderLeft: isSelected ? '4px solid #4B3FDE' : '4px solid transparent',
                    transition: 'all 0.1s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: isSelected ? '#4B3FDE' : '#F1F5F9',
                        color: isSelected ? '#FFFFFF' : '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '15px'
                      }}
                    >
                      {action.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: isSelected ? '#3229A8' : '#0F172A' }}>
                        {action.title}
                      </div>
                      {action.subtitle && (
                        <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>
                          {action.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: isSelected ? '#DDD8FB' : '#F1F5F9',
                      color: isSelected ? '#3229A8' : '#64748B'
                    }}
                  >
                    {action.category}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div
          style={{
            padding: '10px 20px',
            borderTop: '1px solid #E2E8F0',
            background: '#F8FAFC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            color: '#64748B'
          }}
        >
          <div style={{ display: 'flex', gap: '14px' }}>
            <span><kbd style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '1px 4px', borderRadius: '4px' }}>â†‘â†“</kbd> Navegar</span>
            <span><kbd style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '1px 4px', borderRadius: '4px' }}>â†µ</kbd> Ejecutar</span>
            <span><kbd style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '1px 4px', borderRadius: '4px' }}>ESC</kbd> Cerrar</span>
          </div>
          <span style={{ fontWeight: 600, color: '#4B3FDE' }}>CuadreEnv Command Palette</span>
        </div>
      </div>
    </div>
  );
}

