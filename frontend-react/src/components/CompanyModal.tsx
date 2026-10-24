import React, { useState, useEffect } from 'react';
import { CompanyDto, companyService } from '../services/companyService';
import { useUsers } from '../context/UserContext';
import { IconX, IconCheck } from './icons/FeatherIcons';

interface CompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyToEdit?: CompanyDto | null;
  onSuccess: (savedCompany: CompanyDto) => void;
}

const PLAN_PRESETS = [
  { name: 'CuadreEnv SaaS Básico', price: 29, maxTerminals: 1, maxEmployees: 3, desc: '1 caja, hasta 3 usuarios' },
  { name: 'CuadreEnv SaaS Pro', price: 79, maxTerminals: 2, maxEmployees: 10, desc: '2 cajas, hasta 10 usuarios' },
  { name: 'CuadreEnv SaaS Enterprise', price: 199, maxTerminals: 10, maxEmployees: 50, desc: 'Multi-sucursal, hasta 10 cajas' }
];

export default function CompanyModal({ isOpen, onClose, companyToEdit, onSuccess }: CompanyModalProps) {
  const { showToast } = useUsers();
  const isEditing = Boolean(companyToEdit);

  const [formData, setFormData] = useState({
    name: '',
    rnc: '',
    address: '',
    phone: '',
    email: '',
    planName: 'CuadreEnv SaaS Pro',
    planPrice: 79,
    maxEmployees: 10,
    maxTerminals: 2,
    expirationDate: '',
    active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (companyToEdit) {
      const expDate = companyToEdit.expirationDate
        ? (companyToEdit.expirationDate.includes('T') ? companyToEdit.expirationDate.split('T')[0] : companyToEdit.expirationDate)
        : '';
      setFormData({
        name: companyToEdit.name || '',
        rnc: companyToEdit.rnc || '',
        address: companyToEdit.address || '',
        phone: companyToEdit.phone || '',
        email: companyToEdit.email || '',
        planName: companyToEdit.planName || companyToEdit.plan?.name || 'CuadreEnv SaaS Pro',
        planPrice: Number(companyToEdit.planPrice || companyToEdit.plan?.price) || 79,
        maxEmployees: companyToEdit.maxEmployees !== undefined && companyToEdit.maxEmployees !== null ? Number(companyToEdit.maxEmployees) : 10,
        maxTerminals: companyToEdit.maxTerminals !== undefined && companyToEdit.maxTerminals !== null ? Number(companyToEdit.maxTerminals) : 2,
        expirationDate: expDate,
        active: companyToEdit.active !== false
      });
    } else {
      setFormData({
        name: '',
        rnc: '',
        address: 'Av. Winston Churchill #45, Santo Domingo',
        phone: '809-555-0100',
        email: '',
        planName: 'CuadreEnv SaaS Pro',
        planPrice: 79,
        maxEmployees: 10,
        maxTerminals: 2,
        expirationDate: '',
        active: true
      });
    }
    setErrors({});
  }, [companyToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'El nombre de la empresa es obligatorio.';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      let saved: CompanyDto;
      if (isEditing && companyToEdit?.id) {
        saved = await companyService.update(companyToEdit.id, formData);
        showToast(`Empresa "${saved.name || formData.name}" actualizada con éxito.`);
      } else {
        saved = await companyService.create(formData);
        showToast(`Empresa "${saved.name || formData.name}" creada con éxito.`);
      }
      onSuccess(saved);
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Error al guardar la empresa.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 9999 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '620px',
          width: '95%',
          borderRadius: '16px',
          overflow: 'hidden',
          background: '#ffffff',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#F8FAFC'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🏢</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0F172A' }}>
                {isEditing ? `Editar Empresa: ${companyToEdit?.name}` : 'Registrar Nueva Empresa / Tenant'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>
                Configura los datos fiscales y el plan SaaS contratado para esta organización.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#64748B',
              padding: '6px'
            }}
          >
            <IconX size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Nombre Comercial */}
          <div className="f-field">
            <label style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>
              Razón Social / Nombre Comercial <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <input
              type="text"
              placeholder="Ej. Distribuidora Los Ángeles, SRL"
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: errors.name ? '1.5px solid #EF4444' : '1px solid #CBD5E1',
                fontSize: '13.5px'
              }}
            />
            {errors.name && <span style={{ fontSize: '11.5px', color: '#EF4444', marginTop: '3px' }}>{errors.name}</span>}
          </div>

          {/* RNC y Teléfono */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="f-field">
              <label style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>RNC / Cédula Fiscal</label>
              <input
                type="text"
                placeholder="1-31-12345-6"
                value={formData.rnc}
                onChange={(e) => setFormData({ ...formData, rnc: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
              />
            </div>
            <div className="f-field">
              <label style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>Teléfono Principal</label>
              <input
                type="text"
                placeholder="809-555-0100"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
              />
            </div>
          </div>

          {/* Email y Dirección */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="f-field">
              <label style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>Correo Electrónico Comercial</label>
              <input
                type="email"
                placeholder="administracion@empresa.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
              />
            </div>
            <div className="f-field">
              <label style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>Dirección / Ciudad</label>
              <input
                type="text"
                placeholder="Santo Domingo, DN"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13.5px' }}
              />
            </div>
          </div>

          {/* Planes SaaS Contratados */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '8px' }}>
              Plan SaaS Contratado para esta Empresa
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {PLAN_PRESETS.map((p) => {
                const isSelected = formData.planName === p.name;
                return (
                  <div
                    key={p.name}
                    onClick={() => setFormData({
                      ...formData,
                      planName: p.name,
                      planPrice: p.price,
                      maxTerminals: p.maxTerminals,
                      maxEmployees: p.maxEmployees
                    })}
                    style={{
                      border: isSelected ? '2px solid #4B3FDE' : '1px solid #CBD5E1',
                      background: isSelected ? '#EEECFD' : '#F8FAFC',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: isSelected ? '#3229A8' : '#1E293B' }}>
                        {p.name.replace('CuadreEnv SaaS ', '')}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#4B3FDE' }}>
                        ${p.price}/m
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                      {p.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Límites de Recursos & Expiración */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#0F172A', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>⚡ Límites de Recursos & Licenciamiento (Tenant Hub)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div className="f-field">
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>
                  👥 Máx. Empleados
                </label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={formData.maxEmployees}
                  onChange={(e) => setFormData({ ...formData, maxEmployees: Math.max(1, parseInt(e.target.value) || 1) })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                />
                <span style={{ fontSize: '10.5px', color: '#64748B' }}>Usuarios autorizados</span>
              </div>
              <div className="f-field">
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>
                  🖥️ Máx. Cajas / Terminales
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.maxTerminals}
                  onChange={(e) => setFormData({ ...formData, maxTerminals: Math.max(1, parseInt(e.target.value) || 1) })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                />
                <span style={{ fontSize: '10.5px', color: '#64748B' }}>Cajas activas simultáneas</span>
              </div>
              <div className="f-field">
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>
                  📅 Fecha de Vencimiento
                </label>
                <input
                  type="date"
                  value={formData.expirationDate}
                  onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '12.5px' }}
                />
                <span style={{ fontSize: '10.5px', color: '#64748B' }}>Opcional (corte mensual)</span>
              </div>
            </div>
          </div>

          {/* Estado de la Empresa */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                style={{ accentColor: '#10B981', width: '16px', height: '16px' }}
              />
              <span>Empresa activa y operativa en CuadreEnv SaaS</span>
            </label>
          </div>

          {/* Footer Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px', paddingTop: '16px', borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#475569',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                background: '#4B3FDE',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <IconCheck size={16} />
              <span>{submitting ? 'Guardando...' : (isEditing ? 'Actualizar Empresa' : 'Crear Empresa')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
