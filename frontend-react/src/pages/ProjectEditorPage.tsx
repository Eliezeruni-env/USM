import React, { useState, useEffect } from 'react';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import {
  IconLayers,
  IconArrowLeft,
  IconSave,
  IconPlus,
  IconX,
  IconCheck,
  IconAlertCircle,
  IconTag,
  IconDollar,
  IconUsers,
  IconCheckCircle
} from '../components/icons/FeatherIcons';

const COLOR_PALETTE = [
  { hex: '#4B3FDE', name: 'Índigo Royal' },
  { hex: '#0284C7', name: 'Azul Océano' },
  { hex: '#059669', name: 'Verde Éxito' },
  { hex: '#D97706', name: 'Ámbar Cálido' },
  { hex: '#DC2626', name: 'Rojo Coral' },
  { hex: '#7C3AED', name: 'Púrpura Deep' },
  { hex: '#0D9488', name: 'Turquesa Teal' },
  { hex: '#EA580C', name: 'Naranja Fuego' }
];

const CATEGORIES = [
  'General',
  'Caja & Arqueos',
  'Facturación & Impuestos',
  'Punto de Venta (POS)',
  'Almacén & Inventario',
  'CRM & Ventas',
  'Recursos Humanos'
];

interface ProjectEditorPageProps {
  projectId?: string | null;
  mode?: string;
  onBack?: () => void;
  onSaved?: (savedProject?: any) => void;
}

export default function ProjectEditorPage({
  projectId = null,
  mode = 'create', // 'create' | 'edit'
  onBack,
  onSaved
}: ProjectEditorPageProps) {
  const isEditing = mode === 'edit' && Boolean(projectId);

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    shortName: '',
    description: '',
    price: 49,
    currency: 'USD',
    billingCycle: 'mensual',
    category: 'General',
    badgeColor: '#4B3FDE',
    status: 'active',
    features: [
      'Acceso Cloud 24/7',
      'Copias de seguridad diarias',
      'Soporte prioritario'
    ]
  });

  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [manualCodeEdit, setManualCodeEdit] = useState(false);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [assignedTenants, setAssignedTenants] = useState([]);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        setLoading(true);
        const [projects, usersRes] = await Promise.all([
          projectService.getProjects(),
          userService.list({ pageSize: 100 })
        ]);

        const allUsers = usersRes?.items || [];

        if (isEditing) {
          const found = (projects || []).find((p) => p.id === projectId);
          if (found) {
            setFormData({
              id: found.id || '',
              name: found.name || '',
              shortName: found.shortName || '',
              description: found.description || '',
              price: found.price || 49,
              currency: found.currency || 'USD',
              billingCycle: found.billingCycle || 'mensual',
              category: found.category || 'General',
              badgeColor: found.badgeColor || '#4B3FDE',
              status: found.status || 'active',
              features: Array.isArray(found.features) && found.features.length > 0
                ? found.features
                : ['Acceso Cloud 24/7', 'Copias de seguridad diarias']
            });
            setManualCodeEdit(true);

            // Filtrar clientes con este proyecto
            const tenants = allUsers.filter((u) =>
              u.assignedProjects?.some((p) => p.projectId === projectId)
            );
            setAssignedTenants(tenants);
          } else {
            setError(`No se encontró el proyecto con identificador "${projectId}"`);
          }
        }
      } catch (err) {
        console.error('Error cargando datos del editor:', err);
        setError('Error al cargar datos del proyecto');
      } finally {
        setLoading(false);
      }
    };

    fetchInitial();
  }, [projectId, isEditing]);

  // Autogenerar código ID cuando cambia el nombre si no ha sido modificado manualmente
  const handleNameChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => {
      const next = { ...prev, name: val };
      if (!isEditing && !manualCodeEdit) {
        const slug = val
          .toUpperCase()
          .replace(/[^A-Z0-9\s]/g, '')
          .trim()
          .split(/\s+/)
          .slice(0, 3)
          .join('-');
        next.id = slug ? `PRJ-${slug}` : '';
      }
      return next;
    });
  };

  const handleAddFeature = (e) => {
    e?.preventDefault();
    const trimmed = newFeatureInput.trim();
    if (!trimmed) return;
    if (formData.features.includes(trimmed)) {
      setNewFeatureInput('');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, trimmed]
    }));
    setNewFeatureInput('');
  };

  const handleRemoveFeature = (feature) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((f) => f !== feature)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Por favor indica el nombre de la plataforma.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      if (isEditing) {
        await projectService.updateProject(projectId, formData);
      } else {
        await projectService.createProject(formData);
      }
      if (onSaved) onSaved(formData);
    } catch (err) {
      console.error('Error guardando proyecto:', err);
      setError(err.message || 'Error al procesar la solicitud');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#6B7280' }}>
        <p style={{ fontSize: '15px', fontWeight: 500 }}>Cargando información del proyecto...</p>
      </div>
    );
  }

  const projectedRevenue = (assignedTenants.length || 1) * Number(formData.price || 0);

  return (
    <div style={{ padding: '24px 36px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header con Navegación y Acciones */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
          borderBottom: '1px solid #E5E7EB',
          paddingBottom: '20px',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #D1D5DB',
              backgroundColor: '#FFFFFF',
              color: '#374151',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <IconArrowLeft size={16} />
            <span>Volver al Catálogo</span>
          </button>

          <div
            style={{
              width: '1px',
              height: '24px',
              backgroundColor: '#E5E7EB'
            }}
          />

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: formData.badgeColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF'
                }}
              >
                <IconLayers size={18} />
              </div>
              <h1
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#111827',
                  margin: 0,
                  letterSpacing: '-0.3px'
                }}
              >
                {isEditing ? `Editar Proyecto: ${formData.name || 'Sin nombre'}` : 'Crear Nueva Plataforma SaaS'}
              </h1>
            </div>
            <p style={{ fontSize: '13px', color: '#6B7280', margin: '3px 0 0 42px' }}>
              {isEditing
                ? 'Configura parámetros de licenciamiento, tarifas comerciales y capacidades incluidas.'
                : 'Define un nuevo sistema para ofrecer en modalidad de alquiler a tus clientes.'}
            </p>
          </div>
        </div>

        {/* Acciones de guardado */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={onBack}
            disabled={saving}
            style={{
              padding: '9px 18px',
              borderRadius: '8px',
              border: '1px solid #D1D5DB',
              backgroundColor: '#FFFFFF',
              color: '#4B5563',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 22px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#4F46E5',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: saving ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(79, 70, 229, 0.35)',
              transition: 'all 0.15s ease'
            }}
          >
            <IconSave size={16} />
            <span>{saving ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Publicar en Catálogo'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '14px 18px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #F87171',
            borderRadius: '8px',
            color: '#991B1B',
            fontSize: '13px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <IconAlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Grid de 2 Columnas Principal */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.7fr) minmax(360px, 1.1fr)',
          gap: '28px',
          alignItems: 'start'
        }}
      >
        {/* Columna Izquierda: Formulario Modular */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Card 1: Identificación y Marca */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
            }}
          >
            <h2
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#111827',
                margin: '0 0 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  backgroundColor: '#EEF2FF',
                  color: '#4F46E5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px'
                }}
              >
                1
              </span>
              Identificación y Marca del Producto
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  Nombre de la Plataforma *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={handleNameChange}
                  placeholder="Ej. NurbanSoft Facturación DGII"
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>
                    Código Técnico (ID) *
                  </label>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => setManualCodeEdit(!manualCodeEdit)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#4F46E5',
                        fontSize: '11px',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {manualCodeEdit ? 'Auto-generar' : 'Editar manualmente'}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.id}
                  disabled={isEditing || !manualCodeEdit}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase() })}
                  placeholder="PRJ-FACTURA"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    backgroundColor: isEditing || !manualCodeEdit ? '#F9FAFB' : '#FFFFFF',
                    color: isEditing ? '#6B7280' : '#111827',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  Nombre Corto / Alias
                </label>
                <input
                  type="text"
                  value={formData.shortName}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  placeholder="Ej. Facturación e-CF"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  Categoría de Negocio
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    boxSizing: 'border-box'
                  }}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selector de Color de Marca */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
                Color Distintivo del Proyecto
              </label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                {COLOR_PALETTE.map((c) => {
                  const isSelected = formData.badgeColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setFormData({ ...formData, badgeColor: c.hex })}
                      title={c.name}
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor: c.hex,
                        border: isSelected ? '3px solid #111827' : '2px solid transparent',
                        outline: isSelected ? '2px solid #FFFFFF' : 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        transition: 'transform 0.1s ease',
                        transform: isSelected ? 'scale(1.08)' : 'scale(1)'
                      }}
                    >
                      {isSelected && <IconCheck size={16} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Descripción comercial */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                Descripción de la Solución
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                placeholder="Explica brevemente el propósito de este sistema y qué problema resuelve a las empresas que lo alquilan..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  fontSize: '13px',
                  border: '1px solid #D1D5DB',
                  borderRadius: '8px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  resize: 'vertical'
                }}
              />
            </div>
          </div>

          {/* Card 2: Precios y Licenciamiento */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
            }}
          >
            <h2
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#111827',
                margin: '0 0 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  backgroundColor: '#ECFDF5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px'
                }}
              >
                2
              </span>
              Tarifas Comerciales y Disponibilidad
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  Canon de Alquiler Mensual *
                </label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#6B7280',
                      fontWeight: 700,
                      fontSize: '14px'
                    }}
                  >
                    $
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px 9px 28px',
                      fontSize: '14px',
                      fontWeight: 700,
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  Moneda
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="USD">USD ($)</option>
                  <option value="DOP">DOP (RD$)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  Estado Operativo
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 600,
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="active">● Activo (Disponible)</option>
                  <option value="beta">⚡ Fase Beta</option>
                  <option value="coming_soon">⏳ Próximamente</option>
                  <option value="inactive">○ Inactivo / Retirado</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 3: Capacidades y Módulos Incluidos */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
            }}
          >
            <h2
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#111827',
                margin: '0 0 8px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  backgroundColor: '#FEF3C7',
                  color: '#D97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px'
                }}
              >
                3
              </span>
              Módulos y Capacidades Incluidas
            </h2>
            <p style={{ fontSize: '12px', color: '#6B7280', margin: '0 0 16px' }}>
              Agrega los submódulos, integraciones o beneficios que incluye esta plataforma.
            </p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <input
                type="text"
                value={newFeatureInput}
                onChange={(e) => setNewFeatureInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddFeature(e)}
                placeholder="Ej. Integración DGII 606/607, Reporte Z fiscal, Arqueo Ciego..."
                style={{
                  flex: 1,
                  padding: '9px 12px',
                  fontSize: '13px',
                  border: '1px solid #D1D5DB',
                  borderRadius: '8px',
                  boxSizing: 'border-box'
                }}
              />
              <button
                type="button"
                onClick={handleAddFeature}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  backgroundColor: '#F3F4F6',
                  border: '1px solid #D1D5DB',
                  borderRadius: '8px',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <IconPlus size={15} />
                <span>Añadir</span>
              </button>
            </div>

            {/* Chips de Features */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {formData.features.map((feat) => (
                <span
                  key={feat}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '20px',
                    backgroundColor: '#F3F4F6',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                    color: '#374151',
                    fontWeight: 500
                  }}
                >
                  <IconCheckCircle size={13} style={{ color: '#059669' }} />
                  <span>{feat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(feat)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '2px',
                      cursor: 'pointer',
                      color: '#9CA3AF',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    title="Remover"
                  >
                    <IconX size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Vista Previa en Vivo & Ficha Técnica */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', position: 'sticky', top: '24px' }}>
          {/* Tarjeta de Previsualización en Vivo */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '12px',
              padding: '20px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#6B7280',
                letterSpacing: '0.8px',
                marginBottom: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#10B981'
                }}
              />
              Vista Previa en Vivo del Catálogo
            </div>

            {/* Simulación de la Card */}
            <div
              style={{
                border: '1px solid #E5E7EB',
                borderRadius: '10px',
                overflow: 'hidden',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
              }}
            >
              {/* Barra de color de acento */}
              <div style={{ height: '5px', backgroundColor: formData.badgeColor }} />

              <div style={{ padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        backgroundColor: formData.badgeColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF'
                      }}
                    >
                      <IconLayers size={18} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#111827', margin: 0 }}>
                        {formData.name || 'Nombre del Proyecto'}
                      </h3>
                      <span style={{ fontSize: '11px', fontFamily: 'monospace', color: '#6B7280' }}>
                        {formData.id || 'PRJ-CODIGO'}
                      </span>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '3px 8px',
                      borderRadius: '12px',
                      backgroundColor: formData.status === 'active' ? '#ECFDF5' : '#FEF3C7',
                      color: formData.status === 'active' ? '#059669' : '#D97706'
                    }}
                  >
                    {formData.status === 'active' ? '● Activo' : '⚡ Beta'}
                  </span>
                </div>

                <p style={{ fontSize: '12px', color: '#4B5563', margin: '0 0 14px', lineHeight: 1.4 }}>
                  {formData.description || 'Sin descripción comercial provista todavía...'}
                </p>

                {/* Precio destacado */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#F9FAFB',
                    marginBottom: '12px'
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Canon de renta:</span>
                  <div>
                    <span style={{ fontSize: '20px', fontWeight: 800, color: '#111827' }}>
                      ${formData.price || 0}
                    </span>
                    <span style={{ fontSize: '11px', color: '#6B7280', marginLeft: '4px' }}>
                      {formData.currency}/mes
                    </span>
                  </div>
                </div>

                {/* Chips de features preview */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {formData.features.slice(0, 3).map((f) => (
                    <span
                      key={f}
                      style={{
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor: '#EEF2FF',
                        color: '#4F46E5'
                      }}
                    >
                      ✓ {f}
                    </span>
                  ))}
                  {formData.features.length > 3 && (
                    <span style={{ fontSize: '11px', padding: '2px 6px', color: '#6B7280' }}>
                      +{formData.features.length - 3} más
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Ficha de Métricas y Rendimiento del Proyecto */}
          {isEditing && (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '12px',
                padding: '20px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
              }}
            >
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#111827', margin: '0 0 14px' }}>
                Impacto Comercial de {formData.shortName || formData.name}
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#F9FAFB' }}>
                  <span style={{ fontSize: '11px', color: '#6B7280', display: 'block' }}>Clientes Activos</span>
                  <strong style={{ fontSize: '18px', fontWeight: 800, color: '#111827' }}>
                    {assignedTenants.length}
                  </strong>
                </div>

                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#F9FAFB' }}>
                  <span style={{ fontSize: '11px', color: '#6B7280', display: 'block' }}>MRR Proyectado</span>
                  <strong style={{ fontSize: '18px', fontWeight: 800, color: '#059669' }}>
                    ${projectedRevenue} <span style={{ fontSize: '11px' }}>USD</span>
                  </strong>
                </div>
              </div>

              {assignedTenants.length > 0 ? (
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: '6px' }}>
                    Empresas con esta plataforma:
                  </span>
                  <div style={{ maxHeight: '140px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {assignedTenants.map((tenant) => (
                      <div
                        key={tenant.id}
                        style={{
                          fontSize: '12px',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          backgroundColor: '#F3F4F6',
                          display: 'flex',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#111827' }}>{tenant.companyName || tenant.fullName}</span>
                        <span style={{ color: '#059669', fontSize: '11px' }}>● Alquilado</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p style={{ fontSize: '12px', color: '#9CA3AF', margin: 0 }}>
                  Aún ningún cliente tiene asignado este proyecto. Puedes asignarlo desde el módulo de Gestión de Clientes.
                </p>
              )}
            </div>
          )}

          {/* Guía Técnica para Conexión de Backends Satélites */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '10px',
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              fontSize: '12px',
              color: '#166534',
              lineHeight: 1.5
            }}
          >
            <strong>🔌 Integración con el Backend Satélite:</strong>
            <p style={{ margin: '4px 0 0' }}>
              Usa el código <code style={{ fontWeight: 700, backgroundColor: '#DCFCE7', padding: '1px 4px', borderRadius: '4px' }}>{formData.id || 'PRJ-CODIGO'}</code> en la variable <code style={{ fontWeight: 700 }}>PROJECT_CODE</code> del backend satélite para consultar el endpoint central <code style={{ fontWeight: 700 }}>/api/license/verify</code> y desactivar advertencias de cobro automáticamente.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
