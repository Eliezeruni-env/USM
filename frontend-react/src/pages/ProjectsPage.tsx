import React, { useState, useEffect, useMemo } from 'react';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import { useCurrency } from '../context/CurrencyContext';
import ProjectModal from '../components/ProjectModal';
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal';
import DataPagination from '../components/common/DataPagination';
import {
  IconLayers,
  IconPlus,
  IconSearch,
  IconRefresh,
  IconEdit,
  IconTrash,
  IconCheck,
  IconX,
  IconDollar,
  IconUsers,
  IconTag,
  IconGrid,
  IconFileText
} from '../components/icons/FeatherIcons';

export default function ProjectsPage({ onNavigateToCreate, onNavigateToEdit }) {
  const { format, formatMonthly, currency } = useCurrency();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  
  // Modal de proyecto (fallback si no se usa navegación completa)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [isDeletingProject, setIsDeletingProject] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [prjData, usersData] = await Promise.all([
        projectService.getProjects(),
        userService.list({ pageSize: 100 })
      ]);
      setProjects(prjData || []);
      setUsers(usersData.items || []);
    } catch (err) {
      console.error('Error cargando proyectos:', err);
      showToast('Error cargando el catálogo de proyectos', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    if (onNavigateToCreate) {
      onNavigateToCreate();
    } else {
      setEditingProject(null);
      setIsModalOpen(true);
    }
  };

  const handleOpenEdit = (project) => {
    if (onNavigateToEdit) {
      onNavigateToEdit(project.id);
    } else {
      setEditingProject(project);
      setIsModalOpen(true);
    }
  };


  const handleSaveProject = async (formData, editId) => {
    if (editId) {
      const updated = await projectService.updateProject(editId, formData);
      setProjects(prev => prev.map(p => p.id === editId ? { ...p, ...updated } : p));
      showToast(`¡Proyecto "${formData.name}" actualizado con éxito!`);
    } else {
      const created = await projectService.createProject(formData);
      setProjects(prev => [...prev, created]);
      showToast(`¡Proyecto "${formData.name}" creado y agregado al catálogo!`);
    }
  };

  const handleDeleteProject = (projectId, projectName) => {
    setProjectToDelete({ id: projectId, name: projectName });
  };

  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;
    setIsDeletingProject(true);
    try {
      await projectService.deleteProject(projectToDelete.id);
      setProjects(prev => prev.filter(p => p.id !== projectToDelete.id));
      showToast(`Plataforma "${projectToDelete.name}" eliminada del catálogo.`);
      setProjectToDelete(null);
    } catch (err) {
      showToast(err.message || 'Error al eliminar proyecto', 'error');
    } finally {
      setIsDeletingProject(false);
    }
  };

  // Métricas
  const totalMonthlyCatalog = projects.reduce((acc, p) => acc + Number(p.price || 0), 0);
  
  // Contar clientes por proyecto
  const getTenantsCount = (projectId) => {
    return users.filter(u => u.assignedProjects?.some(p => p.projectId === projectId)).length;
  };

  // Categorías únicas
  const categories = ['Todas', ...new Set(projects.map(p => p.category).filter(Boolean))];

  // Filtrado
  const filteredProjects = projects.filter(p => {
    if (selectedCategory !== 'Todas' && p.category !== selectedCategory) {
      return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const match =
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.shortName && p.shortName.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  // Paginación sobre los filtrados
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredProjects.slice(startIndex, startIndex + pageSize);
  }, [filteredProjects, currentPage, pageSize]);

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Toast */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 9999,
          background: toastMessage.type === 'error' ? '#B4372B' : '#0F766E',
          color: '#fff',
          padding: '12px 20px',
          borderRadius: '10px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
          fontSize: '13.5px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          {toastMessage.type === 'error' ? <IconX size={16} /> : <IconCheck size={16} />}
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="crumbs" style={{ marginBottom: '16px' }}>
        <a href="#home">Home</a>
        <span className="sep">/</span>
        <span>Catálogo de Proyectos &amp; Plataformas</span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.4px' }}>
            Gestión de Proyectos &amp; Plataformas SaaS
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0' }}>
            Crea y administra los sistemas que ofreces en alquiler, sus tarifas de renta mensual y capacidades.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn"
            onClick={loadData}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <IconRefresh size={15} />
            <span>Refrescar</span>
          </button>

          <button
            type="button"
            className="btn primary"
            onClick={handleOpenCreate}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#4B3FDE' }}
          >
            <IconPlus size={16} />
            <span>+ Nuevo Proyecto</span>
          </button>
        </div>
      </div>

      {/* KPIs de Plataformas */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Plataformas en Catálogo
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconLayers size={18} color="#4B3FDE" />
            </div>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', marginTop: '10px' }}>
            {projects.length} Sistemas
          </div>
          <div style={{ fontSize: '12.5px', color: '#0F766E', marginTop: '4px', fontWeight: 600 }}>
            {projects.filter(p => p.status === 'active').length} Disponibles para alquiler
          </div>
        </div>

        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Canon Total del Paquete
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconDollar size={18} color="#059669" />
            </div>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#059669', marginTop: '10px' }}>
            {formatMonthly(totalMonthlyCatalog)}
          </div>
          <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '4px' }}>
            Si un cliente contratara todo el catálogo
          </div>
        </div>

        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Clientes con Licencias
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#E0F2FE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconUsers size={18} color="#0284C7" />
            </div>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0284C7', marginTop: '10px' }}>
            {users.length} Clientes
          </div>
          <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '4px' }}>
            Usuarios gestionados en el sistema central
          </div>
        </div>
      </div>

      {/* Filtros, Vista & Barra de Búsqueda */}
      <div style={{
        background: '#fff',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        padding: '16px 20px',
        marginBottom: '24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        {/* Pills de Categoría */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setCurrentPage(1);
              }}
              style={{
                background: selectedCategory === cat ? '#4B3FDE' : '#F1F5F9',
                color: selectedCategory === cat ? '#fff' : '#475569',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Conmutador Cuadrícula / Tabla */}
          <div style={{ display: 'flex', borderRadius: '8px', border: '1px solid #CBD5E1', overflow: 'hidden' }}>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              style={{
                padding: '6px 10px',
                border: 'none',
                backgroundColor: viewMode === 'grid' ? '#4B3FDE' : '#FFFFFF',
                color: viewMode === 'grid' ? '#FFFFFF' : '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12px',
                fontWeight: 600
              }}
              title="Vista en Tarjetas"
            >
              <IconGrid size={15} />
              <span>Tarjetas</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                padding: '6px 10px',
                border: 'none',
                backgroundColor: viewMode === 'table' ? '#4B3FDE' : '#FFFFFF',
                color: viewMode === 'table' ? '#FFFFFF' : '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12px',
                fontWeight: 600
              }}
              title="Vista en Tabla"
            >
              <IconFileText size={15} />
              <span>Tabla</span>
            </button>
          </div>

          {/* Buscador */}
          <div style={{ position: 'relative', minWidth: '260px' }}>
            <input
              type="text"
              placeholder="Buscar por código, nombre o módulo..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13px'
              }}
            />
            <div style={{ position: 'absolute', left: '10px', top: '9px', color: '#94A3B8' }}>
              <IconSearch size={15} />
            </div>
          </div>
        </div>
      </div>

      {/* Contenido: Grid o Tabla con Paginación */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: '#64748B' }}>
          Cargando catálogo de plataformas...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div style={{
          background: '#fff',
          border: '1px dashed #CBD5E1',
          borderRadius: '16px',
          padding: '60px',
          textAlign: 'center'
        }}>
          <IconLayers size={40} color="#94A3B8" />
          <h3 style={{ fontSize: '16px', color: '#0F172A', marginTop: '12px' }}>
            No se encontraron proyectos con los filtros aplicados
          </h3>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Prueba ajustando el término de búsqueda o añade una nueva plataforma.
          </p>
          <button
            type="button"
            className="btn primary"
            onClick={handleOpenCreate}
            style={{ marginTop: '14px', background: '#4B3FDE' }}
          >
            + Crear Nuevo Proyecto
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: '20px',
            marginBottom: '20px'
          }}>
            {paginatedProjects.map(project => {
              const tenantsCount = getTenantsCount(project.id);
              const color = project.badgeColor || '#4B3FDE';

              return (
                <div
                  key={project.id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                  }}
                >
                  {/* Top Accent Strip */}
                  <div style={{ height: '5px', background: color }} />

                  <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {/* Header de la tarjeta */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: `${color}15`,
                          color: color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: `1px solid ${color}30`
                        }}>
                          <IconLayers size={22} color={color} />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{
                              background: '#F1F5F9',
                              color: '#475569',
                              fontFamily: 'monospace',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px'
                            }}>
                              {project.id}
                            </span>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '10px',
                              background: project.status === 'active' ? '#E6F4EA' : '#FEF3C7',
                              color: project.status === 'active' ? '#0F766E' : '#92400E'
                            }}>
                              {project.status === 'active' ? '● Activo' : project.status === 'beta' ? '● Beta' : '● Próximo'}
                            </span>
                          </div>
                          <h3 style={{ margin: '4px 0 0', fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>
                            {project.name}
                          </h3>
                        </div>
                      </div>
                    </div>

                    {/* Descripción */}
                    <p style={{ fontSize: '13px', color: '#475569', margin: '0 0 16px', lineHeight: 1.5 }}>
                      {project.description}
                    </p>

                    {/* Precio de Renta */}
                    <div style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '16px'
                    }}>
                      <div>
                        <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>
                          Canon de Alquiler
                        </span>
                        <span style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A' }}>
                          {formatMonthly(project.price)}
                        </span>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>
                          Clientes Activos
                        </span>
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#0F766E' }}>
                          {tenantsCount > 0 ? `${tenantsCount} empresas` : 'Disponible'}
                        </span>
                      </div>
                    </div>

                    {/* Características y Módulos */}
                    <div style={{ flex: 1, marginBottom: '20px' }}>
                      <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                        Capacidades &amp; Módulos:
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {(project.features || ['Acceso Cloud', 'Respaldo', 'Soporte']).map((feat, idx) => (
                          <span
                            key={idx}
                            style={{
                              background: '#F1F5F9',
                              color: '#334155',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              padding: '3px 8px',
                              borderRadius: '6px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <span style={{ color: color }}>✓</span> {feat}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Acciones de la Tarjeta */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '8px',
                      paddingTop: '14px',
                      borderTop: '1px solid #F1F5F9'
                    }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleOpenEdit(project)}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}
                      >
                        <IconEdit size={14} />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleDeleteProject(project.id, project.name)}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12.5px', color: '#B91C1C' }}
                        title="Eliminar plataforma"
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #E2E8F0' }}>
            <DataPagination
              currentPage={currentPage}
              totalItems={filteredProjects.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[6, 9, 18, 36]}
            />
          </div>
        </>
      ) : (
        /* Vista en Tabla */
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  <th style={{ padding: '12px 18px', fontWeight: 700 }}>Proyecto / Plataforma</th>
                  <th style={{ padding: '12px 18px', fontWeight: 700 }}>Categoría</th>
                  <th style={{ padding: '12px 18px', fontWeight: 700 }}>Canon Mensual</th>
                  <th style={{ padding: '12px 18px', fontWeight: 700 }}>Empresas</th>
                  <th style={{ padding: '12px 18px', fontWeight: 700 }}>Estado</th>
                  <th style={{ padding: '12px 18px', fontWeight: 700, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProjects.map(project => {
                  const tenantsCount = getTenantsCount(project.id);
                  const color = project.badgeColor || '#4B3FDE';

                  return (
                    <tr key={project.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            backgroundColor: `${color}15`,
                            color: color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <IconLayers size={16} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{project.name}</div>
                            <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#64748B' }}>{project.id}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 18px', color: '#475569' }}>{project.category || 'General'}</td>
                      <td style={{ padding: '12px 18px' }}>
                        <span style={{ fontWeight: 700, color: '#0F172A' }}>${project.price} {project.currency}/mes</span>
                      </td>
                      <td style={{ padding: '12px 18px' }}>
                        <span style={{ fontWeight: 700, color: '#0284C7' }}>{tenantsCount} activas</span>
                      </td>
                      <td style={{ padding: '12px 18px' }}>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '10px',
                          background: project.status === 'active' ? '#E6F4EA' : '#FEF3C7',
                          color: project.status === 'active' ? '#0F766E' : '#92400E'
                        }}>
                          {project.status === 'active' ? '● Activo' : '● Beta'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => handleOpenEdit(project)}
                            style={{ padding: '4px 8px', fontSize: '12px' }}
                          >
                            <IconEdit size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => handleDeleteProject(project.id, project.name)}
                            style={{ padding: '4px 8px', fontSize: '12px', color: '#B91C1C' }}
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <DataPagination
            currentPage={currentPage}
            totalItems={filteredProjects.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[6, 9, 18, 36]}
          />
        </div>
      )}

      {/* Modal de Creación / Edición */}
      <ProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveProject}
        projectToEdit={editingProject}
      />

      {/* Modal de Confirmación de Eliminación */}
      <ConfirmDeleteModal
        isOpen={Boolean(projectToDelete)}
        title="¿Eliminar plataforma del catálogo?"
        itemType="proyecto / plataforma"
        itemName={projectToDelete?.name}
        description="Esta acción descontinuará la plataforma del catálogo global, invalidará las llaves de verificación de licencia asociadas y se registrará en el log de auditoría."
        confirmLabel="Eliminar definitivamente"
        loading={isDeletingProject}
        onConfirm={confirmDeleteProject}
        onClose={() => !isDeletingProject && setProjectToDelete(null)}
      />
    </div>
  );
}
