import React, { useState, useEffect, useMemo } from 'react';
import { CompanyDto, companyService } from '../services/companyService';
import { ticketService, LeadItem } from '../services/ticketService';
import CompanyModal from '../components/CompanyModal';
import { useUsers } from '../context/UserContext';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconRefresh,
  IconUsers,
  IconX,
  IconMessageSquare,
  IconExternalLink,
  IconUserCheck,
  IconCheckCircle
} from '../components/icons/FeatherIcons';

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  colmado: 'Colmado / Bodega',
  supermercado: 'Supermercado / Mini-market',
  ferreteria: 'Ferretería',
  farmacia: 'Farmacia',
  restaurante: 'Restaurante / Bar',
  retail: 'Tienda / Retail',
  distribuidor: 'Distribuidora',
  servicios: 'Servicios',
  otro: 'Otro Negocio'
};

const MODULE_LABELS: Record<string, string> = {
  pos: 'POS Rápido',
  'pos-movil': 'POS Móvil',
  caja: 'Caja & Cuadre',
  fiao: 'Libreta de Fiao',
  cxc: 'CxC',
  ncf: 'NCF',
  inventario: 'Inventario',
  reportes: 'Métricas'
};

export default function CompaniesPage() {
  const { showToast, openCreateModal } = useUsers();

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [demoLeads, setDemoLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'companies' | 'demos' | 'all'>('companies');

  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlan, setFilterPlan] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [companyToEdit, setCompanyToEdit] = useState<CompanyDto | null>(null);
  const [convertingLeadId, setConvertingLeadId] = useState<number | null>(null);

  // Modal para ver empleados de una empresa
  const [selectedCompanyUsers, setSelectedCompanyUsers] = useState<any[] | null>(null);
  const [selectedCompanyName, setSelectedCompanyName] = useState<string>('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const [companiesData, leadsRes] = await Promise.all([
        companyService.list(),
        ticketService.list({ pageSize: 50 }).catch(() => null)
      ]);
      setCompanies(companiesData || []);
      if (leadsRes && leadsRes.items) {
        setDemoLeads(leadsRes.items);
      }
    } catch (err: any) {
      showToast(err.message || 'Error al cargar las empresas.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleOpenCreate = () => {
    setConvertingLeadId(null);
    setCompanyToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (comp: CompanyDto) => {
    setConvertingLeadId(null);
    setCompanyToEdit(comp);
    setIsModalOpen(true);
  };

  // Convertir Lead / Demo en Empresa oficial (Tenant)
  const handleConvertLeadToCompany = (lead: LeadItem) => {
    setConvertingLeadId(lead.id);
    const mockCompany: any = {
      id: 0,
      name: lead.companyName,
      rnc: lead.rnc || '',
      address: lead.city || '',
      phone: lead.phone,
      email: lead.email,
      planName: 'CuadreEnv SaaS Pro',
      planPrice: 79,
      maxEmployees: 10,
      maxTerminals: Number(lead.registers) || 2,
      active: true
    };
    setCompanyToEdit(mockCompany);
    setIsModalOpen(true);
  };

  const handleCompanyModalSuccess = async (savedCompany: CompanyDto) => {
    setIsModalOpen(false);
    if (convertingLeadId) {
      try {
        await ticketService.update(convertingLeadId, {
          status: 'won',
          notes: `Convertido exitosamente a Tenant en el sistema (ID Empresa: #${savedCompany.id})`
        });
        showToast(`¡Prospecto convertido con éxito en la empresa "${savedCompany.name}"!`);
      } catch (e) {
        showToast(`Empresa "${savedCompany.name}" creada con éxito.`);
      }
      setConvertingLeadId(null);
    } else {
      showToast(`Empresa guardada exitosamente.`);
    }
    fetchCompanies();
  };

  const handleDeleteCompany = async (comp: CompanyDto) => {
    if (
      !window.confirm(
        `¿Estás seguro de suspender la empresa "${comp.name}"? Los usuarios vinculados a esta empresa perderán acceso temporal.`
      )
    ) {
      return;
    }
    try {
      await companyService.delete(comp.id);
      showToast(`Empresa "${comp.name}" suspendida exitosamente.`);
      fetchCompanies();
    } catch (err: any) {
      showToast(err.message || 'Error al suspender la empresa.', 'error');
    }
  };

  const handleViewUsers = async (comp: CompanyDto) => {
    setSelectedCompanyName(comp.name);
    setLoadingUsers(true);
    try {
      const users = await companyService.getUsers(comp.id);
      setSelectedCompanyUsers(users || []);
    } catch (err: any) {
      showToast(err.message || 'Error al consultar empleados de la empresa.', 'error');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleToggleStatus = async (comp: CompanyDto) => {
    const nextActive = comp.active === false;
    const actionText = nextActive ? 'reactivar' : 'suspender';
    if (
      !window.confirm(
        `¿Estás seguro de ${actionText} la empresa "${comp.name}"?${
          !nextActive ? '\n\n⚠️ Todas las sesiones activas de terminales y usuarios se revocarán de inmediato.' : ''
        }`
      )
    ) {
      return;
    }
    try {
      await companyService.toggleStatus(comp.id, nextActive);
      showToast(`Empresa "${comp.name}" ${nextActive ? 'reactivada' : 'suspendida'} con éxito.`);
      fetchCompanies();
    } catch (err: any) {
      showToast(err.message || `Error al ${actionText} la empresa.`, 'error');
    }
  };

  // Filtrado de Empresas
  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const matchesSearch =
        (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.rnc || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.address || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesPlan =
        filterPlan === 'all' ||
        (c.planName || c.plan?.name || '').toLowerCase().includes(filterPlan.toLowerCase());

      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'active' ? c.active !== false : c.active === false);

      return matchesSearch && matchesPlan && matchesStatus;
    });
  }, [companies, searchTerm, filterPlan, filterStatus]);

  // Filtrado de Demos
  const filteredDemos = useMemo(() => {
    return demoLeads.filter((l) => {
      const q = searchTerm.toLowerCase();
      return (
        (l.companyName || '').toLowerCase().includes(q) ||
        (l.fullName || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.city || '').toLowerCase().includes(q)
      );
    });
  }, [demoLeads, searchTerm]);

  // Estadísticas
  const stats = useMemo(() => {
    const total = companies.length;
    const activeCount = companies.filter((c) => c.active !== false).length;
    const totalMrr = companies.reduce((acc, c) => acc + (Number(c.planPrice || c.plan?.price) || 0), 0);
    const totalUsers = companies.reduce((acc, c) => acc + (Number(c.userCount) || 0), 0);
    const totalTerminals = companies.reduce((acc, c) => acc + (Number(c.activeTerminalsCount) || 0), 0);
    const totalDemos = demoLeads.length;
    return { total, activeCount, totalMrr, totalUsers, totalTerminals, totalDemos };
  }, [companies, demoLeads]);

  const getWhatsAppLink = (lead: LeadItem) => {
    let cleanPhone = (lead.phone || '').replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = '1' + cleanPhone;
    const msg = encodeURIComponent(
      `¡Hola ${lead.fullName}! Te escribimos de CuadreEnv respecto a tu solicitud de demo para "${lead.companyName}".`
    );
    return `https://wa.me/${cleanPhone}?text=${msg}`;
  };

  return (
    <div className="page-container" style={{ padding: '24px 32px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '22px',
              fontWeight: 800,
              color: '#0F172A',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}
          >
            <span>🏢</span> Tenant Hub (Gestión por Empresa)
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748B' }}>
            Aislamiento multi-empresa, límites contratados de empleados/terminales y control central de licencias SaaS.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={fetchCompanies}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#475569',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <IconRefresh size={16} />
            <span>Refrescar</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              background: '#4B3FDE',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(75, 63, 222, 0.25)'
            }}
          >
            <IconPlus size={16} />
            <span>+ Nueva Empresa</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '14px',
          marginBottom: '22px'
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            padding: '16px 18px',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
            Total Empresas
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
            {stats.total}
          </div>
          <div style={{ fontSize: '11px', color: '#10B981', fontWeight: 600, marginTop: '3px' }}>
            ● {stats.activeCount} activas y operando
          </div>
        </div>

        <div
          onClick={() => setActiveTab('demos')}
          style={{
            background: activeTab === 'demos' ? '#EFF6FF' : '#FFFFFF',
            padding: '16px 18px',
            borderRadius: '12px',
            border: activeTab === 'demos' ? '1px solid #93C5FD' : '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          title="Click para ver las solicitudes de demo en el listado"
        >
          <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#2563EB', textTransform: 'uppercase' }}>
            📥 Solicitudes de Demo
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#1D4ED8', marginTop: '4px' }}>
            {stats.totalDemos}
          </div>
          <div style={{ fontSize: '11px', color: '#3B82F6', fontWeight: 600, marginTop: '3px' }}>
            Prospectos de la Landing →
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            padding: '16px 18px',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
            Ingresos Mensuales (MRR)
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#4B3FDE', marginTop: '4px' }}>
            ${stats.totalMrr.toLocaleString()} USD
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '3px' }}>Facturación recurrente mensual</div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            padding: '16px 18px',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
            Empleados Asignados
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>
            {stats.totalUsers}
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '3px' }}>Usuarios creados en empresas</div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            padding: '16px 18px',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
            Terminales Activas
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
            {stats.totalTerminals}
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '3px' }}>Cajas operando en tiempo real</div>
        </div>
      </div>

      {/* Segmented Tab Selector (Empresas vs Demos vs Todo) */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '16px',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('companies')}
          style={{
            padding: '8px 16px',
            borderRadius: '9px',
            border: activeTab === 'companies' ? '1px solid #4B3FDE' : '1px solid #E2E8F0',
            background: activeTab === 'companies' ? '#4B3FDE' : '#FFFFFF',
            color: activeTab === 'companies' ? '#FFFFFF' : '#475569',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span>🏢</span>
          <span>Empresas Registradas ({companies.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('demos')}
          style={{
            padding: '8px 16px',
            borderRadius: '9px',
            border: activeTab === 'demos' ? '1px solid #2563EB' : '1px solid #E2E8F0',
            background: activeTab === 'demos' ? '#2563EB' : '#FFFFFF',
            color: activeTab === 'demos' ? '#FFFFFF' : '#475569',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span>📥</span>
          <span>Solicitudes de Demo ({demoLeads.length})</span>
          {demoLeads.filter((l) => l.status === 'new').length > 0 && (
            <span
              style={{
                fontSize: '10px',
                padding: '1px 6px',
                borderRadius: '999px',
                background: activeTab === 'demos' ? '#fff' : '#EFF6FF',
                color: activeTab === 'demos' ? '#2563EB' : '#1D4ED8',
                fontWeight: 800
              }}
            >
              {demoLeads.filter((l) => l.status === 'new').length} nuevas
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('all')}
          style={{
            padding: '8px 14px',
            borderRadius: '9px',
            border: activeTab === 'all' ? '1px solid #0F172A' : '1px solid #E2E8F0',
            background: activeTab === 'all' ? '#0F172A' : '#FFFFFF',
            color: activeTab === 'all' ? '#FFFFFF' : '#475569',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span>Vista Combinada ({companies.length + demoLeads.length})</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          background: '#FFFFFF',
          padding: '14px 18px',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          marginBottom: '16px',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          flexWrap: 'wrap'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flex: 1,
            minWidth: '220px',
            background: '#F8FAFC',
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid #E2E8F0'
          }}
        >
          <IconSearch size={16} color="#64748B" />
          <input
            type="text"
            placeholder={
              activeTab === 'demos'
                ? 'Buscar en solicitudes de demo por empresa, contacto, ciudad o teléfono...'
                : 'Buscar por nombre, RNC o dirección...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px' }}
          />
        </div>

        {activeTab !== 'demos' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>Plan:</span>
              <select
                value={filterPlan}
                onChange={(e) => setFilterPlan(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '12.5px',
                  background: '#fff'
                }}
              >
                <option value="all">Todos los Planes</option>
                <option value="básico">Básico ($29)</option>
                <option value="pro">Pro ($79)</option>
                <option value="enterprise">Enterprise ($199)</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>Estado:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '12.5px',
                  background: '#fff'
                }}
              >
                <option value="all">Todos los Estados</option>
                <option value="active">Activas</option>
                <option value="inactive">Suspendidas</option>
              </select>
            </div>
          </>
        )}
      </div>

      {/* SECCIÓN 1: SOLICITUDES DE DEMO (Si está en pestaña 'demos' o 'all') */}
      {(activeTab === 'demos' || activeTab === 'all') && (
        <div style={{ marginBottom: activeTab === 'all' ? '28px' : '0' }}>
          {activeTab === 'all' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#1E40AF' }}>
                📥 Solicitudes de Demo &amp; Prospectos ({filteredDemos.length})
              </h3>
              <span style={{ fontSize: '11px', color: '#64748B' }}>
                Interesados registrados desde la Landing Page de CuadreEnv
              </span>
            </div>
          )}

          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #BFDBFE',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(37, 99, 235, 0.06)'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#EFF6FF', borderBottom: '1px solid #BFDBFE', color: '#1E40AF', fontWeight: 700 }}>
                  <th style={{ padding: '12px 18px' }}>TIPO</th>
                  <th style={{ padding: '12px 18px' }}>EMPRESA &amp; NEGOCIO</th>
                  <th style={{ padding: '12px 18px' }}>CONTACTO / TELÉFONO</th>
                  <th style={{ padding: '12px 18px' }}>INTERÉS / MÓDULOS</th>
                  <th style={{ padding: '12px 18px' }}>SUCURSALES &amp; CAJAS</th>
                  <th style={{ padding: '12px 18px' }}>FECHA SOLICITUD</th>
                  <th style={{ padding: '12px 18px' }}>ESTADO</th>
                  <th style={{ padding: '12px 18px', textAlign: 'right' }}>ACCIONES DE ONBOARDING</th>
                </tr>
              </thead>
              <tbody>
                {filteredDemos.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                      No se encontraron solicitudes de demo pendientes.
                    </td>
                  </tr>
                ) : (
                  filteredDemos.map((lead) => {
                    const isNew = lead.status === 'new';
                    const businessLabel =
                      BUSINESS_TYPE_LABELS[lead.businessType] || lead.businessType || 'Comercio';
                    const dateStr = lead.createdAt
                      ? new Date(lead.createdAt).toLocaleDateString('es-DO', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'Hoy';

                    return (
                      <tr
                        key={lead.id}
                        style={{
                          borderBottom: '1px solid #F1F5F9',
                          background: isNew ? '#FBFDFF' : '#FFFFFF',
                          transition: 'background 0.12s ease'
                        }}
                      >
                        <td style={{ padding: '14px 18px' }}>
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '4px',
                              background: '#DBEAFE',
                              color: '#1D4ED8'
                            }}
                          >
                            DEMO #{lead.id}
                          </span>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '13.5px' }}>
                            {lead.companyName}
                          </div>
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '2px' }}>
                            <span
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 600,
                                padding: '1px 5px',
                                borderRadius: '4px',
                                background: '#F1F5F9',
                                color: '#475569'
                              }}
                            >
                              {businessLabel}
                            </span>
                            {lead.city && (
                              <span style={{ fontSize: '11px', color: '#64748B' }}>📍 {lead.city}</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 600, color: '#334155' }}>{lead.fullName}</div>
                          <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                            {lead.phone} • {lead.email}
                          </div>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '180px' }}>
                            {Array.isArray(lead.modules) && lead.modules.length > 0 ? (
                              lead.modules.map((m: string) => (
                                <span
                                  key={m}
                                  style={{
                                    fontSize: '9.5px',
                                    fontWeight: 700,
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    background: '#EFF6FF',
                                    color: '#2563EB'
                                  }}
                                >
                                  {MODULE_LABELS[m] || m}
                                </span>
                              ))
                            ) : (
                              <span style={{ fontSize: '11px', color: '#94A3B8' }}>Solución completa</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '14px 18px', fontSize: '12px', color: '#334155', fontWeight: 600 }}>
                          {lead.branches || '1'} suc • {lead.registers || '1'} caja(s)
                        </td>
                        <td style={{ padding: '14px 18px', fontSize: '11.5px', color: '#64748B' }}>
                          {dateStr}
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: isNew ? '#EFF6FF' : '#ECFDF5',
                              color: isNew ? '#1D4ED8' : '#047857'
                            }}
                          >
                            {lead.status === 'won' ? '✓ Convertido' : isNew ? 'Nueva Demo' : lead.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                            <a
                              href={getWhatsAppLink(lead)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn"
                              title="Chatear por WhatsApp"
                              style={{
                                background: '#ECFDF5',
                                border: '1px solid #A7F3D0',
                                color: '#047857',
                                padding: '5px 8px',
                                borderRadius: '6px',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                fontSize: '11.5px',
                                fontWeight: 700
                              }}
                            >
                              <IconMessageSquare size={13} />
                              <span>WhatsApp</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => openCreateModal({ ...lead, leadId: lead.id, isLeadDemo: true })}
                              style={{
                                background: '#2563EB',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '5px 10px',
                                color: '#FFFFFF',
                                fontWeight: 700,
                                fontSize: '11.5px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)'
                              }}
                              title="Crear usuario y acceso oficial en el sistema a partir de esta demo"
                            >
                              <IconUserCheck size={13} />
                              <span>+ Crear Usuario</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleConvertLeadToCompany(lead)}
                              style={{
                                background: '#4B3FDE',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '5px 10px',
                                color: '#FFFFFF',
                                fontWeight: 700,
                                fontSize: '11.5px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(75, 63, 222, 0.25)'
                              }}
                              title="Crear Tenant oficial en la base de datos a partir de esta demo"
                            >
                              <IconPlus size={13} />
                              <span>+ Crear Tenant</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECCIÓN 2: EMPRESAS REGISTRADAS / TENANTS (Si está en pestaña 'companies' o 'all') */}
      {(activeTab === 'companies' || activeTab === 'all') && (
        <div>
          {activeTab === 'all' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                🏢 Tenants Activos en el Sistema ({filteredCompanies.length})
              </h3>
              <span style={{ fontSize: '11px', color: '#64748B' }}>
                Empresas dadas de alta con base de datos y licencias activas
              </span>
            </div>
          )}

          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: 700 }}>
                  <th style={{ padding: '12px 18px' }}>ID</th>
                  <th style={{ padding: '12px 18px' }}>Empresa / Tenant</th>
                  <th style={{ padding: '12px 18px' }}>RNC Fiscal</th>
                  <th style={{ padding: '12px 18px' }}>Plan SaaS</th>
                  <th style={{ padding: '12px 18px' }}>👥 Empleados (Límite)</th>
                  <th style={{ padding: '12px 18px' }}>🖥️ Cajas / Terminales</th>
                  <th style={{ padding: '12px 18px' }}>📅 Vencimiento</th>
                  <th style={{ padding: '12px 18px' }}>Estatus</th>
                  <th style={{ padding: '12px 18px', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
                      {loading ? 'Cargando empresas...' : 'No se encontraron empresas registradas con estos filtros.'}
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map((c) => {
                    const planName = c.planName || c.plan?.name || 'CuadreEnv SaaS Pro';
                    const planPrice = Number(c.planPrice || c.plan?.price) || 79;
                    const maxEmployees =
                      c.maxEmployees !== undefined && c.maxEmployees !== null ? Number(c.maxEmployees) : 10;
                    const userCount = Number(c.userCount) || 0;
                    const isEmployeeLimitFull = userCount >= maxEmployees;
                    const maxTerminals =
                      c.maxTerminals !== undefined && c.maxTerminals !== null ? Number(c.maxTerminals) : 2;
                    const activeTerminals = Number(c.activeTerminalsCount) || 0;
                    const expDateStr = c.expirationDate
                      ? c.expirationDate.includes('T')
                        ? c.expirationDate.split('T')[0]
                        : c.expirationDate
                      : null;

                    return (
                      <tr
                        key={c.id}
                        style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.12s ease' }}
                      >
                        <td
                          style={{
                            padding: '14px 18px',
                            fontWeight: 700,
                            color: '#64748B',
                            fontFamily: 'monospace'
                          }}
                        >
                          #{c.id}
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '8px',
                                background: '#EEECFD',
                                color: '#4B3FDE',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '14px'
                              }}
                            >
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#0F172A' }}>{c.name}</div>
                              <div style={{ fontSize: '11px', color: '#64748B' }}>
                                {c.address || c.email || 'Sin dirección'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td
                          style={{
                            padding: '14px 18px',
                            fontFamily: 'monospace',
                            fontWeight: 600,
                            color: '#334155'
                          }}
                        >
                          {c.rnc || <span style={{ color: '#94A3B8' }}>Sin RNC</span>}
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#F1F5F9',
                              padding: '3px 9px',
                              borderRadius: '6px'
                            }}
                          >
                            <span style={{ fontWeight: 700, color: '#334155' }}>
                              {planName.replace('CuadreEnv SaaS ', '')}
                            </span>
                            <span style={{ color: '#4B3FDE', fontWeight: 800, fontSize: '12px' }}>
                              ${planPrice}/m
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <button
                            type="button"
                            onClick={() => handleViewUsers(c)}
                            style={{
                              background: isEmployeeLimitFull ? '#FEF2F2' : '#F8FAFC',
                              border: isEmployeeLimitFull ? '1px solid #FECACA' : '1px solid #E2E8F0',
                              color: isEmployeeLimitFull ? '#DC2626' : '#1E293B',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              fontSize: '12px'
                            }}
                            title={
                              isEmployeeLimitFull
                                ? 'Límite de empleados alcanzado'
                                : 'Ver y gestionar empleados'
                            }
                          >
                            <IconUsers size={13} color={isEmployeeLimitFull ? '#DC2626' : '#4B3FDE'} />
                            <span>
                              {userCount} / {maxEmployees} emp.
                            </span>
                            {isEmployeeLimitFull && (
                              <span
                                style={{
                                  background: '#DC2626',
                                  color: '#fff',
                                  fontSize: '9.5px',
                                  padding: '1px 4px',
                                  borderRadius: '4px',
                                  fontWeight: 800
                                }}
                              >
                                LLENO
                              </span>
                            )}
                          </button>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              background: '#F0FDF4',
                              border: '1px solid #DCFCE7',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              color: '#166534',
                              fontWeight: 700
                            }}
                          >
                            <span>🖥️ {activeTerminals} / {maxTerminals} cajas</span>
                          </div>
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          {expDateStr ? (
                            <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                              📅 {expDateStr}
                            </span>
                          ) : (
                            <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                              ♾️ Sin límite
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '14px 18px' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(c)}
                            style={{
                              background: c.active !== false ? '#DCFCE7' : '#FEE2E2',
                              color: c.active !== false ? '#15803D' : '#B91C1C',
                              border: 'none',
                              borderRadius: '12px',
                              padding: '4px 10px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                            title={
                              c.active !== false
                                ? 'Click para suspender empresa (revoca sesiones)'
                                : 'Click para reactivar empresa'
                            }
                          >
                            <span>{c.active !== false ? '● Activa' : '● Suspendida'}</span>
                          </button>
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(c)}
                              style={{
                                background: '#F1F5F9',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '6px 8px',
                                color: '#475569',
                                cursor: 'pointer'
                              }}
                              title="Editar Límites y Plan del Tenant"
                            >
                              <IconEdit size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCompany(c)}
                              style={{
                                background: '#FEE2E2',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '6px 8px',
                                color: '#EF4444',
                                cursor: 'pointer'
                              }}
                              title="Suspender Empresa y Revocar Sesiones"
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Empresa */}
      <CompanyModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setConvertingLeadId(null);
        }}
        companyToEdit={companyToEdit}
        onSuccess={handleCompanyModalSuccess}
      />

      {/* Modal Ver Empleados de la Empresa */}
      {selectedCompanyUsers !== null && (
        <div className="modal-backdrop" style={{ zIndex: 9999 }}>
          <div
            className="modal-content"
            style={{
              maxWidth: '580px',
              width: '90%',
              borderRadius: '16px',
              background: '#fff',
              padding: '0',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#F8FAFC'
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>
                  👥 Empleados de: {selectedCompanyName}
                </h4>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748B' }}>
                  Usuarios con acceso activo a este tenant en CuadreEnv SaaS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompanyUsers(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <IconX size={18} />
              </button>
            </div>

            <div style={{ padding: '20px', maxHeight: '60vh', overflowY: 'auto' }}>
              {loadingUsers ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#64748B' }}>
                  Consultando usuarios...
                </div>
              ) : selectedCompanyUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#64748B' }}>
                  Aún no hay usuarios vinculados a esta empresa.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedCompanyUsers.map((u: any) => (
                    <div
                      key={u.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13px', color: '#0F172A' }}>
                          {u.fullName || u.email}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748B' }}>{u.email}</div>
                      </div>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: '#EEECFD',
                          color: '#4B3FDE'
                        }}
                      >
                        {u.role || 'Admin'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setSelectedCompanyUsers(null)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  background: '#fff',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
