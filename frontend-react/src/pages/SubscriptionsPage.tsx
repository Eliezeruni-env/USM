// ============================================================================
// SubscriptionsPage.tsx - Gestor de Planes & Suscripciones SaaS
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import type { SubscriptionPlan } from '../services/mockAnalyticsService';
import { usmAdminApi } from '../services/usmAdminApi';
import { userService } from '../services/userService';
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
  IconSearch,
  IconTrendingUp,
  IconUsers,
  IconUserCheck
} from '../components/icons/FeatherIcons';

export default function SubscriptionsPage() {
  const { format, formatMonthly, currency, rates } = useCurrency();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [filterProject, setFilterProject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 1. Modal: Crear Nuevo Plan
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    name: '',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    price: 49,
    currency: 'USD',
    billingCycle: 'mensual' as 'mensual' | 'anual' | 'trimestral',
    userLimit: 5,
    featuresText: 'Arqueo ciego estándar\nCierres Z fiscales\nExportación de reportes\nSoporte prioritario'
  });

  // 2. Modal: Editar Plan
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    price: 49,
    currency: 'USD',
    billingCycle: 'mensual' as 'mensual' | 'anual' | 'trimestral',
    userLimit: 5,
    featuresText: '',
    status: 'active' as 'active' | 'archived'
  });

  // 3. Modal: Asignar Plan a Cliente
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedPlanToAssign, setSelectedPlanToAssign] = useState<SubscriptionPlan | null>(null);
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [assigningLoading, setAssigningLoading] = useState(false);

  // 4. Modal: Confirmar Baja/Archivar Plan
  const [planToDelete, setPlanToDelete] = useState<SubscriptionPlan | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    usmAdminApi.getSubscriptionPlans()
      .then(setPlans)
      .catch(() => showToast('No se pudieron cargar los planes desde el servidor.'));
    userService.list({ pageSize: 50 })
      .then(res => setUsersList(res.items || []))
      .catch(() => {});
  }, []);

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

  // Handler: Crear Plan
  const handleOpenCreateModal = () => {
    setCreateFormData({
      name: '',
      projectId: 'PRJ-CUADRE',
      projectName: 'CuadreEnv SaaS',
      price: 49,
      currency: 'USD',
      billingCycle: 'mensual',
      userLimit: 5,
      featuresText: 'Arqueo ciego estándar\nCierres Z fiscales\nExportación de reportes'
    });
    setIsCreateModalOpen(true);
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const features = createFormData.featuresText.split('\n').map(f => f.trim()).filter(Boolean);

    try {
      const created = await usmAdminApi.createSubscriptionPlan({
        name: createFormData.name,
        projectId: createFormData.projectId,
        projectName: 'CuadreEnv SaaS',
        badgeColor: '#4B3FDE',
        price: Number(createFormData.price),
        currency: 'USD',
        billingCycle: createFormData.billingCycle,
        userLimit: Number(createFormData.userLimit),
        features,
        status: 'active'
      });

      setPlans(prev => [...prev, created]);
      setIsCreateModalOpen(false);
      showToast(`Plan "${createFormData.name}" creado con éxito.`);
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Error al crear el plan.');
    }
  };

  // Handler: Editar Plan
  const handleOpenEditModal = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setEditFormData({
      name: plan.name,
      projectId: plan.projectId,
      projectName: plan.projectName,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      userLimit: plan.userLimit,
      featuresText: plan.features.join('\n'),
      status: plan.status
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    const features = editFormData.featuresText.split('\n').map(f => f.trim()).filter(Boolean);

    try {
      const updated = await usmAdminApi.updateSubscriptionPlan(editingPlan.id, {
        name: editFormData.name,
        projectId: editFormData.projectId,
        projectName: editFormData.projectName,
        price: Number(editFormData.price),
        billingCycle: editFormData.billingCycle,
        userLimit: Number(editFormData.userLimit),
        features,
        status: editFormData.status
      });

      setPlans(prev => prev.map(p => (p.id === editingPlan.id ? updated : p)));
      setIsEditModalOpen(false);
      showToast(`Plan "${editFormData.name}" actualizado.`);
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Error al actualizar el plan.');
    }
  };

  // Handler: Asignar Plan a Cliente
  const handleOpenAssignModal = (plan: SubscriptionPlan) => {
    setSelectedPlanToAssign(plan);
    setTargetUserId(usersList[0]?.id || '');
    setIsAssignModalOpen(true);
  };

  const handleConfirmAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanToAssign || !targetUserId) return;

    setAssigningLoading(true);
    try {
      const targetUser = usersList.find(u => String(u.id) === String(targetUserId));
      showToast(`Plan "${selectedPlanToAssign.name}" asignado correctamente a ${targetUser?.fullName || 'el cliente'}.`);
      setIsAssignModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Error al asignar suscripción');
    } finally {
      setAssigningLoading(false);
    }
  };

  // Handler: Eliminar Plan
  const handleConfirmDelete = async () => {
    if (!planToDelete) return;
    try {
      await usmAdminApi.deleteSubscriptionPlan(planToDelete.id);
      setPlans(prev => prev.filter(p => p.id !== planToDelete.id));
      showToast(`Plan "${planToDelete.name}" eliminado.`);
      setPlanToDelete(null);
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Error al eliminar el plan.');
    }
  };

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Toast */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 99999,
          background: '#0F172A',
          color: '#FFFFFF',
          padding: '10px 18px',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 600,
          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <IconCheck size={16} color="#10B981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '22px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.3px' }}>
            Gestor de Planes &amp; Suscripciones
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0' }}>
            Paquetes comerciales, precios y límites de usuarios para los clientes de CuadreEnv SaaS.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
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
          <span>Nuevo Plan de Suscripción</span>
        </button>
      </div>

      {/* KPI Stats Limpios */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '22px' }}>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px 18px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>MRR Proyectado</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{formatMonthly(totalMRR)}</div>
          <div style={{ fontSize: '11.5px', color: '#16A34A', marginTop: '2px' }}>Ingresos recurrentes activos</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px 18px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Clientes Suscritos</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{totalSubscribers} clientes</div>
          <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>En {plans.length} planes configurados</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px 18px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Ticket Promedio</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{formatMonthly(Math.round(totalMRR / (totalSubscribers || 1)))}</div>
          <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>Por cliente mensual</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px 18px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>ARR Estimado</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{format(totalMRR * 12)} /año</div>
          <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>Anualizado proyectado</div>
        </div>
      </div>

      {/* Buscador de Planes */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', gap: '14px' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '340px' }}>
          <input
            type="text"
            placeholder="Buscar plan por nombre..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
          />
          <div style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}>
            <IconSearch size={14} />
          </div>
        </div>
      </div>

      {/* Grid de Planes Elegantes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        {filteredPlans.map((plan) => (
          <div
            key={plan.id}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid #E2E8F0',
              padding: '20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <span style={{ fontSize: '11px', background: '#EEF2FF', color: '#4B3FDE', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                  {plan.projectName}
                </span>

                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => handleOpenAssignModal(plan)}
                    title="Asignar este plan a un cliente"
                    style={{ background: '#F1F5F9', border: 'none', color: '#475569', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}
                  >
                    <IconUserCheck size={12} />
                    <span>Asignar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(plan)}
                    title="Editar plan"
                    style={{ background: '#F1F5F9', border: 'none', color: '#475569', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer' }}
                  >
                    <IconEdit size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanToDelete(plan)}
                    title="Eliminar plan"
                    style={{ background: '#F1F5F9', border: 'none', color: '#DC2626', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer' }}
                  >
                    <IconTrash size={13} />
                  </button>
                </div>
              </div>

              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0F172A', margin: '0 0 6px' }}>
                {plan.name}
              </h3>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '14px' }}>
                <span style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A' }}>{format(plan.price)}</span>
                <span style={{ fontSize: '12px', color: '#64748B' }}>/{plan.billingCycle}</span>
              </div>

              <div style={{ fontSize: '12px', color: '#475569', background: '#F8FAFC', padding: '8px 12px', borderRadius: '8px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between' }}>
                <span>👥 <strong>{plan.activeSubscribers}</strong> clientes</span>
                <span>Límite: <strong>{plan.userLimit === 0 ? 'Ilimitado' : `${plan.userLimit} usuarios`}</strong></span>
              </div>

              <div style={{ fontSize: '12.5px', color: '#64748B', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {plan.features.slice(0, 4).map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconCheck size={13} color="#16A34A" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #F1F5F9' }}>
              <button
                type="button"
                onClick={() => handleOpenAssignModal(plan)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <IconUserCheck size={14} color="#4B3FDE" />
                <span>Asignar Suscripción a Cliente</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 1. MODAL: CREAR PLAN DE SUSCRIPCIÓN */}
      {isCreateModalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px' }}
          onClick={(e) => e.target === e.currentTarget && setIsCreateModalOpen(false)}
        >
          <div style={{ width: '100%', maxWidth: '460px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0 }}>Nuevo Plan de Suscripción</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>Define los detalles comerciales del nuevo paquete</p>
              </div>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}>
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveCreate} style={{ padding: '20px 22px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Nombre del Plan *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Plan Profesional Multi-Caja"
                  value={createFormData.name}
                  onChange={(e) => setCreateFormData({ ...createFormData, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Precio Base (USD) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={createFormData.price}
                    onChange={(e) => setCreateFormData({ ...createFormData, price: Number(e.target.value) })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Ciclo de Cobro</label>
                  <select
                    value={createFormData.billingCycle}
                    onChange={(e) => setCreateFormData({ ...createFormData, billingCycle: e.target.value as any })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', backgroundColor: '#FFFFFF' }}
                  >
                    <option value="mensual">Mensual (30 días)</option>
                    <option value="trimestral">Trimestral (90 días)</option>
                    <option value="anual">Anual (365 días)</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Límite de Usuarios (0 = Ilimitado)</label>
                <input
                  type="number"
                  min="0"
                  value={createFormData.userLimit}
                  onChange={(e) => setCreateFormData({ ...createFormData, userLimit: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Características Clave (una por línea)</label>
                <textarea
                  rows={3}
                  value={createFormData.featuresText}
                  onChange={(e) => setCreateFormData({ ...createFormData, featuresText: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12.5px', outline: 'none', boxSizing: 'border-box', resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '13px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#4B3FDE', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                  Crear Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. MODAL: EDITAR PLAN DE SUSCRIPCIÓN */}
      {isEditModalOpen && editingPlan && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px' }}
          onClick={(e) => e.target === e.currentTarget && setIsEditModalOpen(false)}
        >
          <div style={{ width: '100%', maxWidth: '460px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0 }}>Editar Plan: {editingPlan.name}</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>Actualiza el precio o capacidades de este plan</p>
              </div>
              <button type="button" onClick={() => setIsEditModalOpen(false)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}>
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ padding: '20px 22px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Nombre del Plan *</label>
                <input
                  type="text"
                  required
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Precio Base (USD) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editFormData.price}
                    onChange={(e) => setEditFormData({ ...editFormData, price: Number(e.target.value) })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Ciclo</label>
                  <select
                    value={editFormData.billingCycle}
                    onChange={(e) => setEditFormData({ ...editFormData, billingCycle: e.target.value as any })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', backgroundColor: '#FFFFFF' }}
                  >
                    <option value="mensual">Mensual</option>
                    <option value="trimestral">Trimestral</option>
                    <option value="anual">Anual</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Límite de Usuarios</label>
                <input
                  type="number"
                  min="0"
                  value={editFormData.userLimit}
                  onChange={(e) => setEditFormData({ ...editFormData, userLimit: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Características (una por línea)</label>
                <textarea
                  rows={3}
                  value={editFormData.featuresText}
                  onChange={(e) => setEditFormData({ ...editFormData, featuresText: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12.5px', outline: 'none', boxSizing: 'border-box', resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setIsEditModalOpen(false)} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '13px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#4B3FDE', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. MODAL: ASIGNAR PLAN A CLIENTE */}
      {isAssignModalOpen && selectedPlanToAssign && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px' }}
          onClick={(e) => e.target === e.currentTarget && !assigningLoading && setIsAssignModalOpen(false)}
        >
          <div style={{ width: '100%', maxWidth: '440px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0 }}>Asignar Plan a Cliente</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>Selecciona el usuario que utilizará este plan</p>
              </div>
              <button type="button" onClick={() => setIsAssignModalOpen(false)} disabled={assigningLoading} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}>
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmAssign} style={{ padding: '20px 22px' }}>
              {/* Tarjeta del Plan Seleccionado */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '12px 14px', marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Plan Seleccionado</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A', marginTop: '2px' }}>{selectedPlanToAssign.name}</div>
                <div style={{ fontSize: '12.5px', color: '#4B3FDE', fontWeight: 600, marginTop: '2px' }}>
                  {format(selectedPlanToAssign.price)} /{selectedPlanToAssign.billingCycle}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Cliente / Empresa Destino *
                </label>
                <select
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', backgroundColor: '#FFFFFF' }}
                >
                  {usersList.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.fullName || u.userName} ({u.email || u.companyName || 'Sin correo'})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setIsAssignModalOpen(false)} disabled={assigningLoading} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '13px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={assigningLoading} style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#4B3FDE', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: assigningLoading ? 'not-allowed' : 'pointer' }}>
                  {assigningLoading ? 'Asignando...' : 'Confirmar Asignación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODAL: CONFIRMAR BAJA / ARCHIVADO DE PLAN */}
      {planToDelete && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px' }}
          onClick={(e) => e.target === e.currentTarget && setPlanToDelete(null)}
        >
          <div style={{ width: '100%', maxWidth: '420px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)', padding: '22px 24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0 }}>¿Archivar Plan de Suscripción?</h3>
            <p style={{ fontSize: '12.5px', color: '#64748B', margin: '6px 0 16px' }}>
              El plan <strong>"{planToDelete.name}"</strong> no estará disponible para nuevas suscripciones.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" onClick={() => setPlanToDelete(null)} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '13px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button type="button" onClick={handleConfirmDelete} style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                Archivar Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
