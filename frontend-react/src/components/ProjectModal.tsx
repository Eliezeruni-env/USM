import React, { useState, useEffect } from 'react';
import {
  IconX,
  IconCheck,
  IconLayers,
  IconPlus,
  IconTrash
} from './icons/FeatherIcons';

const COLOR_PALETTES = [
  { name: 'Índigo Cuadre', color: '#4B3FDE' },
  { name: 'Cielo Digital', color: '#0EA5E9' },
  { name: 'Esmeralda', color: '#10B981' },
  { name: 'Ámbar Cálido', color: '#F59E0B' },
  { name: 'Rosa Fucsia', color: '#EC4899' },
  { name: 'Violeta Real', color: '#8B5CF6' },
  { name: 'Turquesa', color: '#14B8A6' }
];

const CATEGORIES = [
  'Caja & Cuadre',
  'Facturación DGII',
  'Punto de Venta POS',
  'Almacén & Inventario',
  'CRM & Clientes',
  'Nómina & Recursos Humanos',
  'Contabilidad & Finanzas',
  'General'
];

export default function ProjectModal({ isOpen, onClose, onSave, projectToEdit = null }) {
  const isEditing = Boolean(projectToEdit);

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
    features: ['Acceso Cloud 24/7', 'Copias de seguridad diarias', 'Soporte prioritario']
  });

  const [newFeature, setNewFeature] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (projectToEdit) {
      setFormData({
        id: projectToEdit.id || '',
        name: projectToEdit.name || '',
        shortName: projectToEdit.shortName || projectToEdit.name || '',
        description: projectToEdit.description || '',
        price: projectToEdit.price || 49,
        currency: projectToEdit.currency || 'USD',
        billingCycle: projectToEdit.billingCycle || 'mensual',
        category: projectToEdit.category || 'General',
        badgeColor: projectToEdit.badgeColor || '#4B3FDE',
        status: projectToEdit.status || 'active',
        features: Array.isArray(projectToEdit.features) && projectToEdit.features.length > 0
          ? [...projectToEdit.features]
          : ['Acceso Cloud 24/7', 'Copias de seguridad diarias', 'Soporte prioritario']
      });
    } else {
      setFormData({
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
        features: ['Acceso Cloud 24/7', 'Copias de seguridad diarias', 'Soporte prioritario']
      });
    }
    setError('');
    setNewFeature('');
  }, [projectToEdit, isOpen]);

  if (!isOpen) return null;

  const handleNameChange = (e) => {
    const name = e.target.value;
    if (!isEditing && (!formData.id || formData.id.startsWith('PRJ-'))) {
      const code = `PRJ-${name.trim().slice(0, 7).toUpperCase().replace(/[^A-Z0-9]/g, '')}`;
      setFormData(prev => ({
        ...prev,
        name,
        shortName: prev.shortName || name,
        id: code
      }));
    } else {
      setFormData(prev => ({ ...prev, name }));
    }
  };

  const handleAddFeature = () => {
    if (!newFeature.trim()) return;
    if (formData.features.includes(newFeature.trim())) return;
    setFormData(prev => ({
      ...prev,
      features: [...prev.features, newFeature.trim()]
    }));
    setNewFeature('');
  };

  const handleRemoveFeature = (index) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('El nombre del proyecto es obligatorio.');
      return;
    }
    if (Number(formData.price) <= 0) {
      setError('El canon mensual debe ser un valor mayor a cero.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await onSave(formData, isEditing ? projectToEdit.id : null);
      onClose();
    } catch (err) {
      setError(err.message || 'Error al guardar el proyecto.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="dialog-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className="dialog" style={{ width: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="dialog-head" style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: formData.badgeColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: `0 4px 12px ${formData.badgeColor}40`
            }}>
              <IconLayers size={20} color="#fff" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0F172A' }}>
                {isEditing ? `Editar ${projectToEdit.name}` : 'Crear Nuevo Proyecto en Alquiler'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>
                {isEditing ? 'Modifica tarifas, módulos y parámetros comerciales' : 'Registra una nueva plataforma SaaS para ofrecer en alquiler a tus clientes'}
              </p>
            </div>
          </div>
          <button type="button" className="panel-close" onClick={onClose} aria-label="Cerrar modal">
            <IconX size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="dialog-body" style={{ padding: '20px 0 10px' }}>
          {error && (
            <div style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px' }}>
              {error}
            </div>
          )}

          {/* Fila 1: Nombre y Código */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div className="f-field">
              <label htmlFor="prj-name" style={{ fontWeight: 600, fontSize: '12.5px' }}>Nombre de la Plataforma *</label>
              <input
                id="prj-name"
                type="text"
                placeholder="Ej. Sistema de Nómina y RRHH"
                value={formData.name}
                onChange={handleNameChange}
                required
                autoFocus
              />
            </div>

            <div className="f-field">
              <label htmlFor="prj-id" style={{ fontWeight: 600, fontSize: '12.5px' }}>Código Técnico (ID) *</label>
              <input
                id="prj-id"
                type="text"
                placeholder="PRJ-NOMINA"
                value={formData.id}
                onChange={(e) => setFormData(p => ({ ...p, id: e.target.value.toUpperCase() }))}
                disabled={isEditing}
                required
                style={{ fontFamily: 'monospace', textTransform: 'uppercase', background: isEditing ? '#F8FAFC' : '#fff' }}
              />
            </div>
          </div>

          {/* Fila 2: Nombre Corto y Categoría */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div className="f-field">
              <label htmlFor="prj-shortname" style={{ fontWeight: 600, fontSize: '12.5px' }}>Nombre Corto / Alias</label>
              <input
                id="prj-shortname"
                type="text"
                placeholder="Ej. Nómina Cloud"
                value={formData.shortName}
                onChange={(e) => setFormData(p => ({ ...p, shortName: e.target.value }))}
              />
            </div>

            <div className="f-field">
              <label htmlFor="prj-category" style={{ fontWeight: 600, fontSize: '12.5px' }}>Categoría de Negocio</label>
              <select
                id="prj-category"
                value={formData.category}
                onChange={(e) => setFormData(p => ({ ...p, category: e.target.value }))}
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Fila 3: Precio, Moneda y Estado */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div className="f-field">
              <label htmlFor="prj-price" style={{ fontWeight: 600, fontSize: '12.5px' }}>Canon de Alquiler *</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  id="prj-price"
                  type="number"
                  min="1"
                  step="0.5"
                  value={formData.price}
                  onChange={(e) => setFormData((p: any) => ({ ...p, price: Number(e.target.value) || 0 }))}
                  required
                />
                <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>/mes</span>
              </div>
            </div>

            <div className="f-field">
              <label htmlFor="prj-currency" style={{ fontWeight: 600, fontSize: '12.5px' }}>Moneda</label>
              <select
                id="prj-currency"
                value={formData.currency}
                onChange={(e) => setFormData(p => ({ ...p, currency: e.target.value }))}
              >
                <option value="USD">USD ($)</option>
                <option value="DOP">DOP (RD$)</option>
              </select>
            </div>

            <div className="f-field">
              <label htmlFor="prj-status" style={{ fontWeight: 600, fontSize: '12.5px' }}>Estatus</label>
              <select
                id="prj-status"
                value={formData.status}
                onChange={(e) => setFormData(p => ({ ...p, status: e.target.value }))}
              >
                <option value="active">● Activo (Disponible)</option>
                <option value="beta">● En Beta / Pruebas</option>
                <option value="coming_soon">● Próximamente</option>
              </select>
            </div>
          </div>

          {/* Paleta de Color */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '8px' }}>
              Color Distintivo del Proyecto
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {COLOR_PALETTES.map(p => (
                <button
                  key={p.color}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, badgeColor: p.color }))}
                  title={p.name}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: p.color,
                    border: formData.badgeColor === p.color ? '3px solid #0F172A' : '2px solid transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: formData.badgeColor === p.color ? '0 0 0 2px #fff inset' : 'none'
                  }}
                >
                  {formData.badgeColor === p.color && <IconCheck size={14} color="#fff" />}
                </button>
              ))}
            </div>
          </div>

          {/* Descripción */}
          <div className="f-field" style={{ marginBottom: '16px' }}>
            <label htmlFor="prj-desc" style={{ fontWeight: 600, fontSize: '12.5px' }}>Descripción Comercial</label>
            <textarea
              id="prj-desc"
              rows={2}
              placeholder="Explica qué problemas resuelve este sistema para el cliente..."
              value={formData.description}
              onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
              style={{ width: '100%', borderRadius: '8px', padding: '8px 12px', border: '1px solid #CBD5E1', fontSize: '13px' }}
            />
          </div>

          {/* Módulos y Funcionalidades Incluidas */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px' }}>
              Módulos / Capacidades Incluidas
            </label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <input
                type="text"
                placeholder="Ej. Integración DGII 606/607..."
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddFeature())}
                style={{ flex: 1, padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              />
              <button
                type="button"
                className="btn"
                onClick={handleAddFeature}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
              >
                <IconPlus size={14} />
                <span>Añadir</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {formData.features.map((feat, idx) => (
                <span
                  key={idx}
                  style={{
                    background: '#F1F5F9',
                    border: '1px solid #E2E8F0',
                    color: '#334155',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>✓ {feat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(idx)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#94A3B8', display: 'flex' }}
                    title="Eliminar"
                  >
                    <IconX size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Live Preview Card */}
          <div style={{
            background: '#F8FAFC',
            border: '1px dashed #CBD5E1',
            borderRadius: '12px',
            padding: '14px',
            marginBottom: '10px'
          }}>
            <div style={{ fontSize: '11px', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px', marginBottom: '8px' }}>
              Vista Previa en el Catálogo:
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: formData.badgeColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                  <IconLayers size={16} color="#fff" />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '14px', color: '#0F172A' }}>
                    {formData.name || 'Nombre del Proyecto'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    {formData.id || 'PRJ-CODE'} • {formData.category}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>
                  ${formData.price || 49}
                </span>
                <span style={{ fontSize: '11px', color: '#64748B' }}> {formData.currency}/mes</span>
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #E2E8F0' }}>
            <button type="button" className="btn" onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button
              type="submit"
              className="btn primary"
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <IconCheck size={16} />
              <span>{loading ? 'Guardando...' : (isEditing ? 'Guardar Cambios' : 'Crear Proyecto')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
