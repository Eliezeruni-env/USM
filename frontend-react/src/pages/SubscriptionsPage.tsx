import React, { useState, useMemo } from 'react';
import { mockAnalyticsService, SubscriptionPlan } from '../services/mockAnalyticsService';
import { useCurrency } from '../context/CurrencyContext';
import {
  IconCreditCard,
  IconPlus,
  IconCheck,
  IconX,
  IconDollar,
  IconLayers,
  IconEdit,
  IconTrash,
  IconShield,
  IconSearch,
  IconTrendingUp,
  IconUsers
} from '../components/icons/FeatherIcons';

export default function SubscriptionsPage() {
  const { format, formatMonthly, currency, rates } = useCurrency();
  const [plans, setPlans] = useState<SubscriptionPlan[]>(() => mockAnalyticsService.getSubscriptions());
  const [filterProject, setFilterProject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Modal de Crear / Editar
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    badgeColor: '#4B3FDE',
    price: 49,
    currency: 'USD',
    billingCycle: 'mensual' as 'mensual' | 'anual' | 'trimestral',
    userLimit: 5,
    featuresText: 'Arqueo ciego estándar\nCierres Z fiscales\nExportación de reportes\nSoporte prioritario',
    status: 'active' as 'active' | 'archived'
  });

  const filteredPlans = useMemo(() => {
    return plans.filter(p => {
      const matchProj = filterProject === 'all' || p.projectId === filterProject || p.projectId === 'ALL';
      const matchQuery = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.projectName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchProj && matchQuery;
    });
  }, [plans, filterProject, searchQuery]);

  const totalMRR = useMemo(() => {
    return plans.reduce((sum, p) => sum + (p.price * p.activeSubscribers), 0);
  }, [plans]);

  const totalSubscribers = useMemo(() => {
    return plans.reduce((sum, p) => sum + p.activeSubscribers, 0);
  }, [plans]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setFormData({
      name: '',
      projectId: 'PRJ-CUADRE',
      projectName: 'CuadreEnv SaaS',
      badgeColor: '#4B3FDE',
      price: 49,
      currency: 'USD',
      billingCycle: 'mensual',
      userLimit: 5,
      featuresText: 'Arqueo ciego estándar\nCierres Z fiscales\nExportación de reportes',
      status: 'active'
    });
    setIsModalOpen(true);
  };

  const openEditModal = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      projectId: plan.projectId,
      projectName: plan.projectName,
      badgeColor: plan.badgeColor,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      userLimit: plan.userLimit,
      featuresText: plan.features.join('\n'),
      status: plan.status
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const features = formData.featuresText.split('\n').map(f => f.trim()).filter(Boolean);

    const projectNamesMap: Record<string, { name: string; color: string }> = {
      'PRJ-CUADRE': { name: 'CuadreEnv SaaS', color: '#4B3FDE' },
      'PRJ-FACTURA': { name: 'Facturación DGII', color: '#0EA5E9' },
      'PRJ-POS': { name: 'NurbanSoft POS', color: '#10B981' },
      'PRJ-ALMACEN': { name: 'Almacén Central', color: '#F59E0B' },
      'PRJ-CRM': { name: 'Detp CRM', color: '#EC4899' },
      'ALL': { name: 'Todos los Proyectos', color: '#8B5CF6' }
    };

    const projInfo = projectNamesMap[formData.projectId] || { name: 'Proyecto', color: '#4B3FDE' };

    // Standardize price to base USD so it converts seamlessly across DOP/EUR/USD in the whole app
    const normalizedPriceUSD = formData.currency === 'DOP'
      ? Number((formData.price / (rates.DOP || 60.5)).toFixed(2))
      : formData.currency === 'EUR'
      ? Number((formData.price / (rates.EUR || 0.92)).toFixed(2))
      : Number(formData.price);

    if (editingPlan) {
      mockAnalyticsService.updateSubscription(editingPlan.id, {
        name: formData.name,
        projectId: formData.projectId,
        projectName: projInfo.name,
        badgeColor: projInfo.color,
        price: normalizedPriceUSD,
        currency: 'USD',
        billingCycle: formData.billingCycle,
        userLimit: Number(formData.userLimit),
        features,
        status: formData.status
      });
    } else {
      mockAnalyticsService.createSubscription({
        name: formData.name,
        projectId: formData.projectId,
        projectName: projInfo.name,
        badgeColor: projInfo.color,
        price: normalizedPriceUSD,
        currency: 'USD',
        billingCycle: formData.billingCycle,
        userLimit: Number(formData.userLimit),
        features,
        status: formData.status
      });
    }

    setPlans(mockAnalyticsService.getSubscriptions());
    setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('¿Deseas archivar o eliminar este plan de suscripción?')) {
      mockAnalyticsService.deleteSubscription(id);
      setPlans(mockAnalyticsService.getSubscriptions());
    }
  };

  return (
    <div className="content subscriptions-page">
      <div className="crumbs">
        <a href="#home">Home</a>
        <span className="sep">/</span>
        <span>Suscripciones &amp; Planes de Proyectos</span>
      </div>

      <div className="page-head">
        <div>
          <h1>Gestor de Planes &amp; Suscripciones</h1>
          <p>Configura los paquetes comerciales, precios, límites y características para todos los proyectos del ecosistema</p>
        </div>

        <button type="button" className="btn primary" onClick={openCreateModal}>
          <IconPlus size={15} />
          <span>Nuevo Plan de Suscripción</span>
        </button>
      </div>

      {/* KPI Cards de Suscripciones */}
      <div className="analytics-kpi-grid">
        <div className="analytics-card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">MRR Proyectado</span>
            <span className="kpi-icon-badge gold"><IconDollar size={15} /></span>
          </div>
          <div className="kpi-value text-gold">{formatMonthly(totalMRR)}</div>
          <div className="kpi-sub positive">
            <IconTrendingUp size={13} />
            <span>Ingresos recurrentes activos</span>
          </div>
        </div>

        <div className="analytics-card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Clientes Suscritos</span>
            <span className="kpi-icon-badge"><IconUsers size={15} /></span>
          </div>
          <div className="kpi-value">{totalSubscribers.toLocaleString()}</div>
          <div className="kpi-sub positive">
            <span>En {plans.length} planes configurados</span>
          </div>
        </div>

        <div className="analytics-card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Ticket Promedio</span>
            <span className="kpi-icon-badge"><IconCreditCard size={15} /></span>
          </div>
          <div className="kpi-value">{formatMonthly(Math.round(totalMRR / (totalSubscribers || 1)))}</div>
          <div className="kpi-sub positive">
            <span>Por cliente mensual</span>
          </div>
        </div>

        <div className="analytics-card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">ARR Estimado</span>
            <span className="kpi-icon-badge"><IconTrendingUp size={15} /></span>
          </div>
          <div className="kpi-value">{format(totalMRR * 12)} /año</div>
          <div className="kpi-sub positive">
            <span>Anualizado consolidado</span>
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="sub-filters-bar">
        <div className="sub-search-input">
          <IconSearch size={15} color="#64748B" />
          <input
            type="text"
            placeholder="Buscar plan por nombre o proyecto..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="project-filter-select">
          <IconLayers size={14} color="#64748B" />
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            aria-label="Filtrar por proyecto"
          >
            <option value="all">Todos los Proyectos</option>
            <option value="PRJ-CUADRE">CuadreEnv SaaS</option>
            <option value="PRJ-FACTURA">Facturación DGII</option>
            <option value="PRJ-POS">NurbanSoft POS</option>
            <option value="PRJ-ALMACEN">Almacén Central</option>
            <option value="PRJ-CRM">Detp CRM</option>
            <option value="ALL">Planes Suite Global</option>
          </select>
        </div>
      </div>

      {/* Grid de Tarjetas de Planes */}
      <div className="plans-grid">
        {filteredPlans.map((plan) => (
          <div key={plan.id} className={`plan-card ${plan.status === 'archived' ? 'archived' : ''}`}>
            <div className="plan-card-top">
              <div className="plan-project-tag" style={{ background: `${plan.badgeColor}20`, color: plan.badgeColor, borderColor: plan.badgeColor }}>
                <IconLayers size={12} />
                <span>{plan.projectName}</span>
              </div>
              <div className="plan-actions">
                <button type="button" className="btn-icon" onClick={() => openEditModal(plan)} title="Editar plan">
                  <IconEdit size={14} />
                </button>
                <button type="button" className="btn-icon delete" onClick={() => handleDelete(plan.id)} title="Eliminar plan">
                  <IconTrash size={14} />
                </button>
              </div>
            </div>

            <h3 className="plan-title">{plan.name}</h3>

            <div className="plan-price-row">
              <span className="price-number">{format(plan.price)}</span>
              <span className="price-cycle">/{plan.billingCycle}</span>
            </div>

            <div className="plan-metrics-badge">
              <IconUsers size={13} />
              <span><strong>{plan.activeSubscribers}</strong> clientes activos ({formatMonthly(plan.price * plan.activeSubscribers)})</span>
            </div>

            <div className="plan-user-limit">
              <span>Límite de usuarios: <strong>{plan.userLimit === 0 ? 'Ilimitados' : `Hasta ${plan.userLimit} personas`}</strong></span>
            </div>

            <div className="plan-divider"></div>

            <div className="plan-features-list">
              <div className="features-head">Características incluidas:</div>
              {plan.features.map((feat, i) => (
                <div key={i} className="feature-item">
                  <span className="check-icon"><IconCheck size={13} color="#10B981" /></span>
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Modal de Crear / Editar Plan con Estilo Premium CuadreEnv */}
      {isModalOpen && (
        <div
          className="panel-backdrop"
          onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="panel" style={{ width: '560px', maxWidth: '95vw', maxHeight: '92vh', overflowY: 'auto' }}>
            <div className="panel-head">
              <div>
                <h2>{editingPlan ? 'Editar Plan de Suscripción' : 'Nuevo Plan de Suscripción'}</h2>
                <p>Configura precios, límites de usuarios y capacidades para los proyectos del ecosistema</p>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={() => setIsModalOpen(false)}
              >
                <IconX size={14} />
              </button>
            </div>

            <form onSubmit={handleSave} className="panel-body">
              {/* Nombre del Plan */}
              <div className="f-field">
                <label>Nombre del Plan Comercial *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Plan Profesional Multi-Caja"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{ fontWeight: 600 }}
                />
              </div>

              {/* Proyecto y Ciclo de Cobro */}
              <div className="form-grid" style={{ marginTop: '12px' }}>
                <div className="f-field">
                  <label>Proyecto Vinculado *</label>
                  <select
                    value={formData.projectId}
                    onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  >
                    <option value="PRJ-CUADRE">CuadreEnv SaaS</option>
                    <option value="PRJ-FACTURA">Facturación DGII</option>
                    <option value="PRJ-POS">NurbanSoft POS</option>
                    <option value="PRJ-ALMACEN">Almacén Central</option>
                    <option value="PRJ-CRM">Detp CRM</option>
                    <option value="ALL">Todos los Proyectos (Suite Global)</option>
                  </select>
                </div>

                <div className="f-field">
                  <label>Ciclo de Cobro</label>
                  <select
                    value={formData.billingCycle}
                    onChange={(e) => setFormData({ ...formData, billingCycle: e.target.value as any })}
                  >
                    <option value="mensual">Mensual (30 días)</option>
                    <option value="trimestral">Trimestral (90 días)</option>
                    <option value="anual">Anual (365 días)</option>
                  </select>
                </div>
              </div>

              {/* Moneda, Precio y Límite de Usuarios */}
              <div className="form-grid" style={{ marginTop: '12px' }}>
                <div className="f-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ margin: 0 }}>Precio del Plan *</label>
                    <div style={{ display: 'flex', gap: '3px' }}>
                      {(['DOP', 'USD', 'EUR'] as const).map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            if (formData.currency !== c) {
                              // Convert existing value between currencies smoothly
                              let newPrice = formData.price;
                              if (formData.currency === 'USD' && c === 'DOP') newPrice = Math.round(formData.price * rates.DOP);
                              else if (formData.currency === 'DOP' && c === 'USD') newPrice = Number((formData.price / rates.DOP).toFixed(2));
                              else if (c === 'EUR' && formData.currency === 'USD') newPrice = Number((formData.price * rates.EUR).toFixed(2));
                              else if (c === 'USD' && formData.currency === 'EUR') newPrice = Number((formData.price / rates.EUR).toFixed(2));
                              setFormData({ ...formData, currency: c, price: newPrice });
                            }
                          }}
                          style={{
                            padding: '2px 7px',
                            fontSize: '11px',
                            fontWeight: formData.currency === c ? 700 : 500,
                            borderRadius: '5px',
                            border: formData.currency === c ? '1px solid #4B3FDE' : '1px solid #E2E8F0',
                            background: formData.currency === c ? '#EEF2FF' : '#FFF',
                            color: formData.currency === c ? '#4B3FDE' : '#64748B',
                            cursor: 'pointer'
                          }}
                        >
                          {c === 'DOP' ? '🇩🇴 DOP' : c === 'USD' ? '💵 USD' : '💶 EUR'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <span style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#4B3FDE',
                      fontWeight: 800,
                      fontSize: '13px'
                    }}>
                      {formData.currency === 'DOP' ? 'RD$' : formData.currency === 'EUR' ? '€' : '$'}
                    </span>
                    <input
                      type="number"
                      required
                      min="0"
                      step={formData.currency === 'DOP' ? '10' : '1'}
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                      style={{ paddingLeft: formData.currency === 'DOP' ? '46px' : '30px', fontWeight: 700 }}
                    />
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', display: 'block' }}>
                    {formData.currency === 'DOP'
                      ? `≈ $${(formData.price / (rates.DOP || 60.5)).toFixed(2)} USD (Tasa RD$ ${rates.DOP.toFixed(2)})`
                      : formData.currency === 'USD'
                      ? `≈ RD$ ${(formData.price * (rates.DOP || 60.5)).toLocaleString('es-DO', { minimumFractionDigits: 2 })} DOP (Tasa ${rates.DOP.toFixed(2)})`
                      : `≈ $${(formData.price / (rates.EUR || 0.92)).toFixed(2)} USD`}
                  </span>
                </div>

                <div className="f-field">
                  <label>Límite de Usuarios / Cuentas</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="ej. 5"
                    value={formData.userLimit}
                    onChange={(e) => setFormData({ ...formData, userLimit: Number(e.target.value) })}
                  />
                  <span className="f-hint" style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                    Cantidad máxima de asientos concurrentes
                  </span>
                </div>
              </div>

              {/* Características */}
              <div className="f-field" style={{ marginTop: '12px' }}>
                <label>Características Incluidas (una por línea)</label>
                <textarea
                  rows={4}
                  value={formData.featuresText}
                  onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                  placeholder="Arqueo ciego estándar&#10;Cierres Z fiscales&#10;Exportación de reportes"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontFamily: 'inherit',
                    fontSize: '13px',
                    lineHeight: '1.5',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Preview de la Tarjeta */}
              <div style={{
                background: '#F8FAFC',
                border: '1px dashed #CBD5E1',
                borderRadius: '10px',
                padding: '12px 16px',
                marginTop: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Vista Previa</span>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>{formData.name || 'Nombre del Plan'}</div>
                  <div style={{ fontSize: '12px', color: '#4B3FDE', fontWeight: 600 }}>Hasta {formData.userLimit || 1} personas • Ciclo {formData.billingCycle}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A' }}>
                    {formData.currency === 'DOP'
                      ? `RD$ ${(formData.price || 0).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`
                      : formData.currency === 'EUR'
                      ? `€ ${(formData.price || 0).toFixed(2)}`
                      : `$${(formData.price || 0).toFixed(2)} USD`
                    }
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>/{formData.billingCycle}</span>
                </div>
              </div>

              {/* Footer de Botones */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <IconCheck size={15} />
                  <span>{editingPlan ? 'Guardar Cambios' : 'Crear Plan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
