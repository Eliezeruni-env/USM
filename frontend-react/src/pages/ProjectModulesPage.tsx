import React, { useState, useMemo, useEffect } from 'react';
import { useUsers } from '../context/UserContext';
import { userService } from '../services/userService';
import { useCurrency } from '../context/CurrencyContext';
import type { ProjectFeatureModule } from '../services/mockAnalyticsService';
import { usmAdminApi } from '../services/usmAdminApi';
import {
  IconLayers,
  IconPlus,
  IconCheck,
  IconX,
  IconSearch,
  IconTrash,
  IconLock,
  IconShield,
  IconCheckCircle,
  IconAlertCircle,
  IconBrand
} from '../components/icons/FeatherIcons';

const PROJECTS_CATALOG = [
  { id: 'PRJ-CUADRE', name: 'CuadreEnv SaaS', shortName: 'CuadreEnv', color: '#4B3FDE' }
];

export default function ProjectModulesPage() {
  const { companies, showToast } = useUsers();
  const { format, formatMonthly, currency } = useCurrency();
  const [viewMode, setViewMode] = useState<'company' | 'projects'>('company');

  // Multi-Tenant Company Modules & Projects State
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | string>(1);
  const [companyProjectIds, setCompanyProjectIds] = useState<string[]>(['PRJ-CUADRE']);
  const [isSavingProjects, setIsSavingProjects] = useState(false);
  const [companyModulesMap, setCompanyModulesMap] = useState<Record<string, boolean>>({});
  const [isLoadingCompanyModules, setIsLoadingCompanyModules] = useState(false);
  const [savingModuleId, setSavingModuleId] = useState<string | null>(null);

  // Projects Matrix State
  const [modules, setModules] = useState<ProjectFeatureModule[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [lastToggled, setLastToggled] = useState<string | null>(null);

  useEffect(() => {
    usmAdminApi.getProjectModules()
      .then(setModules)
      .catch(() => showToast('No se pudieron cargar los módulos desde el servidor.', 'error'));
  }, []);

  // Set default company once available
  useEffect(() => {
    if (companies && companies.length > 0 && !selectedCompanyId) {
      setSelectedCompanyId(companies[0].id);
    }
  }, [companies, selectedCompanyId]);

  // Load modules and projects for selected company
  useEffect(() => {
    if (!selectedCompanyId) return;
    setIsLoadingCompanyModules(true);

    Promise.all([
      userService.getCompanyModules(selectedCompanyId).catch(() => ({ data: { modules: [] } })),
      userService.getCompanyProjects(selectedCompanyId).catch(() => ({ data: { projectIds: ['PRJ-CUADRE'] } }))
    ])
      .then(([modRes, prjRes]: any) => {
        if (modRes && modRes.data && Array.isArray(modRes.data.modules)) {
          const map: Record<string, boolean> = {};
          modRes.data.modules.forEach((m: any) => {
            map[m.moduleId] = !!m.enabled;
          });
          setCompanyModulesMap(map);
        }
        if (prjRes && prjRes.data && Array.isArray(prjRes.data.projectIds)) {
          setCompanyProjectIds(prjRes.data.projectIds);
        }
      })
      .finally(() => {
        setIsLoadingCompanyModules(false);
      });
  }, [selectedCompanyId]);

  // Toggle project assigned to company
  const handleToggleCompanyProject = async (projectId: string) => {
    if (!selectedCompanyId) return;
    const isCurrentlyAssigned = companyProjectIds.includes(projectId);
    const newProjects = isCurrentlyAssigned
      ? companyProjectIds.filter(p => p !== projectId)
      : [...companyProjectIds, projectId];

    setCompanyProjectIds(newProjects);
    setIsSavingProjects(true);
    try {
      await userService.setCompanyProjects(selectedCompanyId, newProjects);
      const prj = PROJECTS_CATALOG.find(p => p.id === projectId);
      const comp = companies.find(c => String(c.id) === String(selectedCompanyId));
      showToast(`Proyecto "${prj?.name || projectId}" ${!isCurrentlyAssigned ? 'asignado a' : 'removido de'} ${comp?.name || 'la empresa'}.`);
    } catch (err: any) {
      setCompanyProjectIds(companyProjectIds); // Revert
      showToast(err?.message || 'Error al actualizar proyectos de la empresa', 'error');
    } finally {
      setIsSavingProjects(false);
    }
  };

  // Toggle module for selected company (Persisted to SQL Server)
  const handleToggleCompanyModule = async (moduleId: string, currentStatus: boolean) => {
    if (!selectedCompanyId) return;
    const newStatus = !currentStatus;
    setSavingModuleId(moduleId);

    // Optimistic update
    setCompanyModulesMap(prev => ({ ...prev, [moduleId]: newStatus }));

    try {
      await userService.setCompanyModules(selectedCompanyId, [
        { moduleId, enabled: newStatus }
      ]);
      const mod = modules.find(m => m.id === moduleId);
      const comp = companies.find(c => String(c.id) === String(selectedCompanyId));
      showToast(`Módulo "${mod?.name || moduleId}" ${newStatus ? 'activado' : 'desactivado'} para ${comp?.name || 'la empresa'}.`);
    } catch (err: any) {
      // Revert on error
      setCompanyModulesMap(prev => ({ ...prev, [moduleId]: currentStatus }));
      showToast(err?.message || 'Error al guardar configuración de módulo', 'error');
    } finally {
      setSavingModuleId(null);
    }
  };

  // Modal para Crear Módulo
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    category: 'Fiscal & Facturación' as any,
    icon: 'layers',
    monthlyPriceAddon: 20,
    minVersion: 'v2.0.0',
    selectedProjects: ['PRJ-CUADRE']
  });

  const categories = useMemo(() => {
    const cats = new Set<string>();
    modules.forEach(m => cats.add(m.category));
    return Array.from(cats);
  }, [modules]);

  const filteredModules = useMemo(() => {
    return modules.filter(m => {
      const matchCat = categoryFilter === 'all' || m.category === categoryFilter;
      const matchQ = !searchQuery ||
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQ;
    });
  }, [modules, categoryFilter, searchQuery]);

  const handleToggleModule = async (moduleId: string, projectId: string) => {
    try {
      const updated = await usmAdminApi.toggleProjectModule(moduleId, projectId);
      setModules(prev => prev.map(m => (m.id === moduleId ? updated : m)));
      setLastToggled(`${moduleId}-${projectId}`);
      setTimeout(() => setLastToggled(null), 1500);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Error al actualizar el módulo', 'error');
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await usmAdminApi.createProjectModule({
        code: formData.code.toUpperCase().replace(/\s+/g, '_'),
        name: formData.name,
        description: formData.description,
        category: formData.category,
        icon: formData.icon,
        monthlyPriceAddon: Number(formData.monthlyPriceAddon),
        minVersion: formData.minVersion || 'v1.0.0',
        activeProjects: formData.selectedProjects
      });

      setModules(prev => [...prev, created]);
      setIsModalOpen(false);
      setFormData({
        code: '',
        name: '',
        description: '',
        category: 'Fiscal & Facturación',
        icon: 'layers',
        monthlyPriceAddon: 20,
        minVersion: 'v2.0.0',
        selectedProjects: ['PRJ-CUADRE']
      });
      showToast(`Módulo "${created.name}" guardado en base de datos.`);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Error al crear el módulo', 'error');
    }
  };

  const handleDeleteModule = async (id: string) => {
    if (window.confirm('¿Deseas eliminar este módulo del catálogo?')) {
      try {
        await usmAdminApi.deleteProjectModule(id);
        setModules(prev => prev.filter(m => m.id !== id));
        showToast('Módulo eliminado correctamente.');
      } catch (err: any) {
        showToast(err?.response?.data?.message || 'Error al eliminar el módulo', 'error');
      }
    }
  };

  return (
    <div className="content project-modules-page">
      <div className="crumbs">
        <a href="#home">Home</a>
        <span className="sep">/</span>
        <span>Gestor de Módulos para Proyectos</span>
      </div>

      <div className="page-head">
        <div>
          <div className="analytics-title-badge" style={{ background: '#10B98120', color: '#10B981', borderColor: '#10B981' }}>
            <IconCheck size={12} />
            <span>Catálogo Persistido en Base de Datos</span>
          </div>
          <h1>Matriz de Activación de Módulos por Proyecto</h1>
          <p>Crea módulos funcionales y define qué plataformas del catálogo tienen activas cada una de estas características</p>
        </div>

        <button type="button" className="btn primary" onClick={() => setIsModalOpen(true)}>
          <IconPlus size={15} />
          <span>Nuevo Módulo Funcional</span>
        </button>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="sub-filters-bar">
        <div className="sub-search-input">
          <IconSearch size={15} color="#64748B" />
          <input
            type="text"
            placeholder="Buscar módulo por nombre, código o descripción..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="project-filter-select">
          <IconLayers size={14} color="#64748B" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoría"
          >
            <option value="all">Todas las Categorías</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Selector de Modo: Asignación por Empresa vs Matriz Global */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '20px',
        borderBottom: '2px solid #E2E8F0',
        paddingBottom: '12px'
      }}>
        <button
          type="button"
          onClick={() => setViewMode('company')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px',
            border: 'none',
            background: viewMode === 'company' ? '#4B3FDE' : '#F1F5F9',
            color: viewMode === 'company' ? '#FFFFFF' : '#475569',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <IconBrand size={16} />
          <span>🏢 Asignación por Empresa (Multi-Tenant CuadreEnv)</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('projects')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px',
            border: 'none',
            background: viewMode === 'projects' ? '#4B3FDE' : '#F1F5F9',
            color: viewMode === 'projects' ? '#FFFFFF' : '#475569',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <IconLayers size={16} />
          <span>🌐 Matriz de Plataformas Globales</span>
        </button>
      </div>

      {/* VISTA 1: ASIGNACIÓN POR EMPRESA / TENANT */}
      {viewMode === 'company' ? (
        <div>
          {/* Banner Multi-Tenant SuperAdmin */}
          <div style={{
            background: '#EEECFD',
            border: '1px solid #C7D2FE',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: '#4B3FDE',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <IconShield size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#3229A8', fontSize: '14px' }}>
                Control Maestro del SuperAdmin sobre Empresas
              </div>
              <div style={{ fontSize: '12.5px', color: '#4B5563', marginTop: '2px', lineHeight: '1.4' }}>
                Como SuperAdmin, los módulos que actives aquí definirán exactamente qué funcionalidades tendrá disponibles el Administrador de esta empresa en <strong>CuadreEnv SaaS</strong>. Los cambios se guardan de inmediato en la base de datos SQL Server (`dbo.CompanyModules`).
              </div>
            </div>
          </div>

          {/* Selector de Empresa */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#1E293B' }}>
                Selecciona la Empresa / Tenant:
              </span>
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(Number(e.target.value))}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#F8FAFC',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#0F172A',
                  cursor: 'pointer',
                  minWidth: '260px'
                }}
              >
                {companies.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name} (ID: {comp.id})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{
                background: '#EEF2FF',
                border: '1px solid #C7D2FE',
                color: '#4338CA',
                padding: '5px 12px',
                borderRadius: '16px',
                fontSize: '12px',
                fontWeight: 700
              }}>
                {companyProjectIds.length} Proyectos Asignados
              </span>
              <span style={{
                background: '#F0FDF4',
                border: '1px solid #BBF7D0',
                color: '#166534',
                padding: '5px 12px',
                borderRadius: '16px',
                fontSize: '12px',
                fontWeight: 700
              }}>
                {Object.values(companyModulesMap).filter(Boolean).length} Módulos Activos
              </span>
              {isLoadingCompanyModules && (
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Cargando permisos de empresa...
                </span>
              )}
            </div>
          </div>

          {/* 1. SECCIÓN: PROYECTOS DEL ECOSISTEMA ASIGNADOS A LA EMPRESA */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <IconLayers size={18} color="#4B3FDE" />
                  <span>1. Proyectos Asignados a esta Empresa</span>
                </h3>
                <p style={{ fontSize: '12.5px', color: '#64748B', margin: '3px 0 0 0' }}>
                  Los módulos disponibles para activar en esta empresa dependen exclusivamente de los proyectos que tenga asignados.
                </p>
              </div>
              {isSavingProjects && (
                <span style={{ fontSize: '12px', color: '#4B3FDE', fontWeight: 600 }}>
                  Guardando proyectos en base de datos...
                </span>
              )}
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              marginTop: '14px'
            }}>
              {PROJECTS_CATALOG.map((proj) => {
                const isAssigned = companyProjectIds.includes(proj.id);
                return (
                  <div
                    key={proj.id}
                    onClick={() => handleToggleCompanyProject(proj.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      border: isAssigned ? `2px solid ${proj.color}` : '2px dashed #CBD5E1',
                      background: isAssigned ? `${proj.color}10` : '#F8FAFC',
                      transition: 'all 0.15s ease',
                      userSelect: 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        background: proj.color
                      }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13.5px', color: isAssigned ? '#0F172A' : '#64748B' }}>
                          {proj.name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                          {proj.id}
                        </div>
                      </div>
                    </div>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '3px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: isAssigned ? '#DCFCE7' : '#F1F5F9',
                      color: isAssigned ? '#166534' : '#94A3B8',
                      border: isAssigned ? '1px solid #86EFAC' : '1px solid #E2E8F0'
                    }}>
                      {isAssigned ? <IconCheck size={11} /> : <IconX size={11} />}
                      {isAssigned ? 'Vinculado' : 'No Asignado'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. SECCIÓN: TABLA DE MÓDULOS POR PROYECTO */}
          <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconShield size={18} color="#10B981" />
                <span>2. Módulos Funcionales Disponibles por Proyecto</span>
              </h3>
              <p style={{ fontSize: '12.5px', color: '#64748B', margin: '3px 0 0 0' }}>
                Activa o desactiva módulos individuales. Si el proyecto de un módulo no está asignado a la empresa, el módulo permanece bloqueado.
              </p>
            </div>
          </div>

          <div className="table-card modules-matrix-card">
            <table className="table matrix-table">
              <thead>
                <tr>
                  <th style={{ width: '320px' }}>Módulo Funcional</th>
                  <th style={{ width: '220px' }}>Proyectos del Módulo</th>
                  <th>Categoría</th>
                  <th>Add-on ($/mes)</th>
                  <th style={{ textAlign: 'center', width: '210px' }}>Estado para esta Empresa</th>
                  <th style={{ textAlign: 'center', width: '130px' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filteredModules.map((mod) => {
                  const isEnabled = !!companyModulesMap[mod.id];
                  const isSaving = savingModuleId === mod.id;
                  // Compatibility: at least one project offering this module is assigned to the company
                  const linkedProjects = mod.activeProjects.filter(pid => companyProjectIds.includes(pid));
                  const isCompatible = linkedProjects.length > 0;
                  const missingProjects = mod.activeProjects.filter(pid => !companyProjectIds.includes(pid));

                  return (
                    <tr
                      key={mod.id}
                      className="module-matrix-row"
                      style={{
                        background: !isCompatible ? '#FAFAFA' : undefined,
                        opacity: !isCompatible ? 0.8 : 1
                      }}
                    >
                      <td>
                        <div className="mod-info-cell">
                          <div className="mod-icon-box" style={{ background: isEnabled ? '#EEECFD' : (!isCompatible ? '#F8FAFC' : '#F1F5F9') }}>
                            {!isCompatible ? (
                              <IconLock size={16} color="#94A3B8" />
                            ) : (
                              <IconLayers size={16} color={isEnabled ? '#4B3FDE' : '#64748B'} />
                            )}
                          </div>
                          <div>
                            <div className="mod-name-line">
                              <strong className="mod-title" style={{ color: !isCompatible ? '#64748B' : '#0F172A' }}>
                                {mod.name}
                              </strong>
                              <span className="mod-code-chip">{mod.code}</span>
                            </div>
                            <p className="mod-desc-text">{mod.description}</p>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                          {mod.activeProjects.map(pid => {
                            const prj = PROJECTS_CATALOG.find(p => p.id === pid);
                            const isAssignedToComp = companyProjectIds.includes(pid);
                            return (
                              <span
                                key={pid}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  padding: '2px 7px',
                                  borderRadius: '10px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  background: isAssignedToComp ? `${prj?.color || '#4B3FDE'}20` : '#F1F5F9',
                                  color: isAssignedToComp ? (prj?.color || '#4B3FDE') : '#94A3B8',
                                  border: isAssignedToComp ? `1px solid ${prj?.color || '#4B3FDE'}50` : '1px solid #E2E8F0'
                                }}
                                title={isAssignedToComp ? `Asignado a la empresa` : `No asignado a la empresa`}
                              >
                                {isAssignedToComp ? <IconCheck size={10} /> : <IconLock size={10} />}
                                {prj?.shortName || pid}
                              </span>
                            );
                          })}
                        </div>
                      </td>

                      <td>
                        <span className="category-tag">{mod.category}</span>
                      </td>

                      <td>
                        <span className="price-tag">+{formatMonthly(mod.monthlyPriceAddon)}</span>
                      </td>

                      <td style={{ textAlign: 'center' }}>
                        {!isCompatible ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '16px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: '#FFFBEB',
                            color: '#B45309',
                            border: '1px solid #FDE68A'
                          }} title="Debes asignar al menos un proyecto de este módulo a la empresa">
                            <IconLock size={12} />
                            Requiere Proyecto
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 12px',
                            borderRadius: '16px',
                            fontSize: '12px',
                            fontWeight: 700,
                            background: isEnabled ? '#DCFCE7' : '#F1F5F9',
                            color: isEnabled ? '#15803D' : '#64748B',
                            border: isEnabled ? '1px solid #86EFAC' : '1px solid #E2E8F0'
                          }}>
                            {isEnabled ? <IconCheck size={13} /> : <IconX size={13} />}
                            {isEnabled ? 'Habilitado para Admin' : 'Inactivo (Disponible)'}
                          </span>
                        )}
                      </td>

                      <td style={{ textAlign: 'center' }}>
                        {!isCompatible ? (
                          <button
                            type="button"
                            onClick={() => handleToggleCompanyProject(mod.activeProjects[0])}
                            style={{
                              background: '#F8FAFC',
                              color: '#4B3FDE',
                              border: '1px solid #CBD5E1',
                              borderRadius: '6px',
                              padding: '6px 10px',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.15s ease'
                            }}
                            title={`Asignar proyecto ${PROJECTS_CATALOG.find(p => p.id === mod.activeProjects[0])?.name || mod.activeProjects[0]} a esta empresa`}
                          >
                            <IconPlus size={11} />
                            Vincular
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleToggleCompanyModule(mod.id, isEnabled)}
                            style={{
                              background: isEnabled ? '#EF4444' : '#10B981',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '6px',
                              padding: '7px 14px',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: isSaving ? 'not-allowed' : 'pointer',
                              opacity: isSaving ? 0.6 : 1,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {isSaving ? 'Guardando...' : (isEnabled ? 'Desactivar' : 'Activar')}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* VISTA 2: MATRIZ DE MÓDULOS VS PROYECTOS SAAS */
        <div className="table-card modules-matrix-card">
        <table className="table matrix-table">
          <thead>
            <tr>
              <th style={{ width: '380px' }}>Módulo / Característica</th>
              <th>Categoría</th>
              <th>Add-on ($/mes)</th>
              {PROJECTS_CATALOG.map((proj) => (
                <th key={proj.id} className="project-column-header">
                  <div className="proj-header-badge" style={{ borderColor: proj.color, color: proj.color }}>
                    <span>{proj.shortName}</span>
                  </div>
                </th>
              ))}
              <th style={{ width: '70px', textAlign: 'center' }}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filteredModules.map((mod) => (
              <tr key={mod.id} className="module-matrix-row">
                <td>
                  <div className="mod-info-cell">
                    <div className="mod-icon-box">
                      <IconLayers size={16} color="#8B5CF6" />
                    </div>
                    <div>
                      <div className="mod-name-line">
                        <strong className="mod-title">{mod.name}</strong>
                        <span className="mod-code-chip">{mod.code}</span>
                      </div>
                      <p className="mod-desc-text">{mod.description}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="category-tag">{mod.category}</span>
                </td>
                <td>
                  <span className="price-tag">+{formatMonthly(mod.monthlyPriceAddon)}</span>
                </td>
                {PROJECTS_CATALOG.map((proj) => {
                  const isEnabled = mod.activeProjects.includes(proj.id);
                  const justToggled = lastToggled === `${mod.id}-${proj.id}`;

                  return (
                    <td key={proj.id} className="matrix-toggle-cell">
                      <button
                        type="button"
                        className={`matrix-toggle-btn ${isEnabled ? 'enabled' : 'disabled'} ${justToggled ? 'pulsing' : ''}`}
                        onClick={() => handleToggleModule(mod.id, proj.id)}
                        title={isEnabled ? `Desactivar en ${proj.name}` : `Activar en ${proj.name}`}
                      >
                        {isEnabled ? (
                          <>
                            <IconCheck size={13} />
                            <span>ON</span>
                          </>
                        ) : (
                          <>
                            <IconX size={13} />
                            <span>OFF</span>
                          </>
                        )}
                      </button>
                    </td>
                  );
                })}
                <td style={{ textAlign: 'center' }}>
                  <button
                    type="button"
                    className="btn-icon delete"
                    onClick={() => handleDeleteModule(mod.id)}
                    title="Eliminar módulo"
                  >
                    <IconTrash size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* Modal de Creación de Módulo */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Crear Nuevo Módulo Funcional</h3>
              <button type="button" className="close-btn" onClick={() => setIsModalOpen(false)}>
                <IconX size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateModule} className="modal-body">
              <div className="form-group">
                <label>Nombre del Módulo *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Conciliación Bancaria Automática"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Código Único (Identificador) *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej. BANK_RECON_AUTO"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Categoría</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  >
                    <option value="Fiscal & Facturación">Fiscal &amp; Facturación</option>
                    <option value="Caja & Arqueo">Caja &amp; Arqueo</option>
                    <option value="Operaciones & Stock">Operaciones &amp; Stock</option>
                    <option value="Operaciones & Servicios">Operaciones &amp; Servicios</option>
                    <option value="Comercial & CRM">Comercial &amp; CRM</option>
                    <option value="Seguridad & Auditoría">Seguridad &amp; Auditoría</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Descripción de Funcionalidad *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe qué beneficios y automatizaciones provee este módulo a los proyectos..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Costo Add-on Adicional ($/mes)</label>
                  <div className="input-with-symbol">
                    <span className="sym">$</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.monthlyPriceAddon}
                      onChange={(e) => setFormData({ ...formData, monthlyPriceAddon: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Versión Mínima Requerida</label>
                  <input
                    type="text"
                    placeholder="ej. v2.1.0"
                    value={formData.minVersion}
                    onChange={(e) => setFormData({ ...formData, minVersion: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Habilitar inicialmente en los proyectos:</label>
                <div className="projects-checkbox-grid">
                  {PROJECTS_CATALOG.map((proj) => {
                    const isChecked = formData.selectedProjects.includes(proj.id);
                    return (
                      <label key={proj.id} className={`project-check-chip ${isChecked ? 'checked' : ''}`}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            const updated = isChecked
                              ? formData.selectedProjects.filter(id => id !== proj.id)
                              : [...formData.selectedProjects, proj.id];
                            setFormData({ ...formData, selectedProjects: updated });
                          }}
                        />
                        <span className="proj-dot" style={{ background: proj.color }}></span>
                        <span>{proj.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn secondary" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn primary">
                  <IconCheck size={15} />
                  <span>Crear Módulo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
