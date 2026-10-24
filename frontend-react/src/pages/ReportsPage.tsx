import React, { useState, useEffect, useMemo } from 'react';
import { reportService } from '../services/reportService';
import { projectService } from '../services/projectService';
import { useCurrency } from '../context/CurrencyContext';
import DataPagination from '../components/common/DataPagination';
import { getBusinessDateString } from '../utils/date.util';
import {
  IconBarChart,
  IconDownload,
  IconRefresh,
  IconDollar,
  IconUsers,
  IconAlertCircle,
  IconCheck,
  IconPrinter,
  IconSearch,
  IconLayers,
  IconCreditCard,
  IconFileText,
  IconCheckCircle
} from '../components/icons/FeatherIcons';

export default function ReportsPage() {
  const { format, formatMonthly, currency } = useCurrency();
  // Tabs: 'clients' | 'payments' | 'projects' | 'debtors'
  const [activeTab, setActiveTab] = useState('clients');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Raw data from server
  const [summaryData, setSummaryData] = useState(null);
  const [clientsList, setClientsList] = useState([]);
  const [paymentsList, setPaymentsList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [availableProjects, setAvailableProjects] = useState([]);

  // Filtros comunes
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProject, setFilterProject] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchAllReports = async () => {
    try {
      setLoading(true);
      const [summary, clientsRes, paymentsRes, projectsRes, allPrj] = await Promise.all([
        reportService.getSummary().catch(() => null),
        reportService.getClientsReport().catch(() => ({ items: [] })),
        reportService.getPayments().catch(() => ({ items: [] })),
        reportService.getProjectsReport().catch(() => ({ items: [] })),
        projectService.getProjects().catch(() => [])
      ]);

      setSummaryData(summary);
      setClientsList(clientsRes.items || []);
      setPaymentsList(paymentsRes.items || []);
      setProjectsList(projectsRes.items || []);
      setAvailableProjects(allPrj || []);
    } catch (err) {
      console.error('Error cargando reportes:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllReports();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAllReports();
  };

  // Reset page when tab or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, filterProject, filterStatus, pageSize]);

  // Lista de deudores calculada (clientes con pago pendiente o en gracia)
  const debtorsList = useMemo(() => {
    return clientsList.filter((c) => {
      const st = String(c.paymentStatus || '').toLowerCase();
      return st.includes('gracia') || st.includes('suspendido') || c.daysOverdue > 0;
    });
  }, [clientsList]);

  // Filtrado reactivo por pestaña
  const filteredData = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    if (activeTab === 'clients') {
      return clientsList.filter((c) => {
        if (filterProject !== 'all' && !c.assignedProjects?.some((p) => p.projectId === filterProject)) {
          return false;
        }
        if (filterStatus !== 'all') {
          const st = String(c.paymentStatus || '').toLowerCase();
          if (filterStatus === 'paid' && !st.includes('al día')) return false;
          if (filterStatus === 'grace' && !st.includes('gracia')) return false;
          if (filterStatus === 'overdue' && !st.includes('suspendido')) return false;
        }
        if (q) {
          const match =
            c.fullName?.toLowerCase().includes(q) ||
            c.email?.toLowerCase().includes(q) ||
            c.companyName?.toLowerCase().includes(q) ||
            c.phoneNumber?.includes(q);
          if (!match) return false;
        }
        return true;
      });
    }

    if (activeTab === 'payments') {
      return paymentsList.filter((p) => {
        if (filterProject !== 'all' && !p.projectIds?.includes(filterProject)) {
          return false;
        }
        if (filterStatus !== 'all' && p.status !== filterStatus) {
          return false;
        }
        if (q) {
          const match =
            p.userName?.toLowerCase().includes(q) ||
            p.userEmail?.toLowerCase().includes(q) ||
            p.companyName?.toLowerCase().includes(q) ||
            p.reference?.toLowerCase().includes(q) ||
            p.id?.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });
    }

    if (activeTab === 'projects') {
      return projectsList.filter((prj) => {
        if (filterProject !== 'all' && prj.id !== filterProject) {
          return false;
        }
        if (filterStatus !== 'all' && prj.status !== filterStatus) {
          return false;
        }
        if (q) {
          const match =
            prj.id?.toLowerCase().includes(q) ||
            prj.name?.toLowerCase().includes(q) ||
            prj.category?.toLowerCase().includes(q) ||
            prj.description?.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });
    }

    if (activeTab === 'debtors') {
      return debtorsList.filter((d) => {
        if (filterProject !== 'all' && !d.assignedProjects?.some((p) => p.projectId === filterProject)) {
          return false;
        }
        if (q) {
          const match =
            d.fullName?.toLowerCase().includes(q) ||
            d.email?.toLowerCase().includes(q) ||
            d.companyName?.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });
    }

    return [];
  }, [activeTab, clientsList, paymentsList, projectsList, debtorsList, searchQuery, filterProject, filterStatus]);

  // Paginación sobre los datos filtrados
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredData.slice(startIndex, startIndex + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Exportar a CSV según la pestaña activa
  const handleExportCSV = () => {
    let headers = [];
    let rows = [];
    const dateStr = getBusinessDateString();

    if (activeTab === 'clients') {
      headers = ['ID', 'Cliente', 'Empresa', 'Email', 'Telefono', 'Proyectos_Asignados', 'Canon_Mensual_USD', 'Estado_Comercial'];
      rows = filteredData.map((c) => [
        c.id,
        `"${c.fullName || ''}"`,
        `"${c.companyName || ''}"`,
        c.email || '',
        `"${c.phoneNumber || ''}"`,
        `"${(c.assignedProjects || []).map((p) => p.projectId).join('; ')}"`,
        c.monthlyFee || 0,
        `"${c.paymentStatus || ''}"`
      ]);
    } else if (activeTab === 'payments') {
      headers = ['ID_Pago', 'Cliente', 'Empresa', 'Monto_USD', 'Metodo', 'Referencia', 'Fecha', 'Proyectos_Cubiertos', 'Estado'];
      rows = filteredData.map((p) => [
        p.id,
        `"${p.userName || ''}"`,
        `"${p.companyName || ''}"`,
        p.amount || 0,
        `"${p.method || ''}"`,
        `"${p.reference || ''}"`,
        p.paymentDate ? p.paymentDate.split('T')[0] : '',
        `"${(p.projectNames || []).join('; ')}"`,
        p.status || ''
      ]);
    } else if (activeTab === 'projects') {
      headers = ['Codigo_Proyecto', 'Nombre', 'Categoria', 'Canon_Alquiler_USD', 'Clientes_Activos', 'MRR_Generado_USD', 'Estado'];
      rows = filteredData.map((pr) => [
        pr.id,
        `"${pr.name || ''}"`,
        `"${pr.category || ''}"`,
        pr.price || 0,
        pr.tenantsCount || 0,
        pr.monthlyRevenue || 0,
        pr.status || ''
      ]);
    } else if (activeTab === 'debtors') {
      headers = ['ID', 'Cliente', 'Empresa', 'Email', 'Telefono', 'Dias_en_Mora', 'Canon_Adeudado_USD', 'Estado_Suspension'];
      rows = filteredData.map((d) => [
        d.id,
        `"${d.fullName || ''}"`,
        `"${d.companyName || ''}"`,
        d.email || '',
        `"${d.phoneNumber || ''}"`,
        d.daysOverdue || 0,
        d.monthlyFee || 0,
        `"${d.paymentStatus || ''}"`
      ]);
    }

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reporte_${activeTab}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const kpis = summaryData?.kpis || {};
  const totalDebtorsCount = debtorsList.length;
  const totalDebtAmount = debtorsList.reduce((acc, d) => acc + Number(d.monthlyFee || 0), 0);

  return (
    <div style={{ padding: '24px 36px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header Ejecutivo */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: '#EEF2FF',
                color: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconBarChart size={20} />
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.4px' }}>
              Centro Maestro de Reportes &amp; Métricas
            </h1>
          </div>
          <p style={{ fontSize: '13px', color: '#6B7280', margin: '4px 0 0 46px' }}>
            Auditoría de clientes, facturación de proyectos en alquiler, control de cobros y análisis de morosidad.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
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
              cursor: 'pointer'
            }}
          >
            <IconRefresh size={15} />
            <span>{refreshing ? 'Actualizando...' : 'Actualizar'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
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
              cursor: 'pointer'
            }}
          >
            <IconPrinter size={15} />
            <span>Imprimir / PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#4F46E5',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)'
            }}
          >
            <IconDownload size={15} />
            <span>Exportar a CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Consolidadas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '16px 20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
              Total Clientes
            </span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
              <IconUsers size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#111827', marginTop: '8px' }}>
            {clientsList.length || kpis.totalUsers || 0}
          </div>
          <span style={{ fontSize: '12px', color: '#059669', fontWeight: 600 }}>
            {clientsList.filter((c) => c.active).length} con licencias activas
          </span>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '16px 20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
              MRR Consolidado
            </span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
              <IconDollar size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#059669', marginTop: '8px' }}>
            {formatMonthly(clientsList.reduce((acc, c) => acc + Number(c.monthlyFee || 0), 0) || kpis.mrr || 0)}
          </div>
          <span style={{ fontSize: '12px', color: '#6B7280' }}>Ingresos mensuales por rentas</span>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '16px 20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
              Proyectos en Oferta
            </span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284C7' }}>
              <IconLayers size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0284C7', marginTop: '8px' }}>
            {projectsList.length || availableProjects.length || 5}
          </div>
          <span style={{ fontSize: '12px', color: '#6B7280' }}>Plataformas SaaS administradas</span>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: totalDebtorsCount > 0 ? '1px solid #FCA5A5' : '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '16px 20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#DC2626', textTransform: 'uppercase' }}>
              Cartera en Mora / Gracia
            </span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626' }}>
              <IconAlertCircle size={16} />
            </div>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#DC2626', marginTop: '8px' }}>
            {totalDebtorsCount} Clientes
          </div>
          <span style={{ fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
            {format(totalDebtAmount)} pendientes
          </span>
        </div>
      </div>

      {/* Selector de Pestañas de Reporte */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid #E5E7EB',
          marginBottom: '20px',
          gap: '8px'
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('clients')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            border: 'none',
            borderBottom: activeTab === 'clients' ? '3px solid #4F46E5' : '3px solid transparent',
            backgroundColor: 'transparent',
            color: activeTab === 'clients' ? '#4F46E5' : '#6B7280',
            fontSize: '14px',
            fontWeight: activeTab === 'clients' ? 700 : 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <IconUsers size={16} />
          <span>1. Listado de Clientes</span>
          <span
            style={{
              padding: '2px 7px',
              borderRadius: '10px',
              backgroundColor: activeTab === 'clients' ? '#EEF2FF' : '#F3F4F6',
              fontSize: '11px',
              fontWeight: 700
            }}
          >
            {clientsList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            border: 'none',
            borderBottom: activeTab === 'payments' ? '3px solid #4F46E5' : '3px solid transparent',
            backgroundColor: 'transparent',
            color: activeTab === 'payments' ? '#4F46E5' : '#6B7280',
            fontSize: '14px',
            fontWeight: activeTab === 'payments' ? 700 : 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <IconCreditCard size={16} />
          <span>2. Listado de Pagos</span>
          <span
            style={{
              padding: '2px 7px',
              borderRadius: '10px',
              backgroundColor: activeTab === 'payments' ? '#EEF2FF' : '#F3F4F6',
              fontSize: '11px',
              fontWeight: 700
            }}
          >
            {paymentsList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            border: 'none',
            borderBottom: activeTab === 'projects' ? '3px solid #4F46E5' : '3px solid transparent',
            backgroundColor: 'transparent',
            color: activeTab === 'projects' ? '#4F46E5' : '#6B7280',
            fontSize: '14px',
            fontWeight: activeTab === 'projects' ? 700 : 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <IconLayers size={16} />
          <span>3. Listado de Proyectos</span>
          <span
            style={{
              padding: '2px 7px',
              borderRadius: '10px',
              backgroundColor: activeTab === 'projects' ? '#EEF2FF' : '#F3F4F6',
              fontSize: '11px',
              fontWeight: 700
            }}
          >
            {projectsList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('debtors')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            border: 'none',
            borderBottom: activeTab === 'debtors' ? '3px solid #DC2626' : '3px solid transparent',
            backgroundColor: 'transparent',
            color: activeTab === 'debtors' ? '#DC2626' : '#6B7280',
            fontSize: '14px',
            fontWeight: activeTab === 'debtors' ? 700 : 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <IconAlertCircle size={16} style={{ color: '#DC2626' }} />
          <span>4. Clientes que no han pagado</span>
          <span
            style={{
              padding: '2px 7px',
              borderRadius: '10px',
              backgroundColor: totalDebtorsCount > 0 ? '#FEF2F2' : '#F3F4F6',
              color: totalDebtorsCount > 0 ? '#DC2626' : '#6B7280',
              fontSize: '11px',
              fontWeight: 700
            }}
          >
            {totalDebtorsCount}
          </span>
        </button>
      </div>

      {/* Barra de Búsqueda y Filtros de la Tabla */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '10px',
          padding: '14px 18px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ position: 'relative', flex: '1', minWidth: '260px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'clients'
                ? 'Buscar por nombre, empresa o correo...'
                : activeTab === 'payments'
                ? 'Buscar por referencia, cliente o método...'
                : activeTab === 'projects'
                ? 'Buscar por código técnico o plataforma...'
                : 'Buscar cliente moroso...'
            }
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              fontSize: '13px',
              border: '1px solid #D1D5DB',
              borderRadius: '8px',
              boxSizing: 'border-box'
            }}
          />
          <div style={{ position: 'absolute', left: '10px', top: '9px', color: '#9CA3AF' }}>
            <IconSearch size={15} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Filtro por Proyecto */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Plataforma:</span>
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              style={{
                padding: '6px 10px',
                fontSize: '12px',
                border: '1px solid #D1D5DB',
                borderRadius: '6px',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontWeight: 600
              }}
            >
              <option value="all">Todas las plataformas</option>
              {availableProjects.map((prj) => (
                <option key={prj.id} value={prj.id}>
                  {prj.shortName || prj.name} ({prj.id})
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Estado */}
          {activeTab !== 'debtors' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Estado:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{
                  padding: '6px 10px',
                  fontSize: '12px',
                  border: '1px solid #D1D5DB',
                  borderRadius: '6px',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontWeight: 600
                }}
              >
                <option value="all">Todos los estados</option>
                {activeTab === 'clients' && (
                  <>
                    <option value="paid">● Al Día</option>
                    <option value="grace">⏳ En Período de Gracia</option>
                    <option value="overdue">🚫 Suspendido / Mora</option>
                  </>
                )}
                {activeTab === 'payments' && (
                  <>
                    <option value="completed">Completados</option>
                    <option value="pending">Pendientes</option>
                  </>
                )}
                {activeTab === 'projects' && (
                  <>
                    <option value="active">Activos</option>
                    <option value="beta">Fase Beta</option>
                  </>
                )}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Contenedor de la Tabla Principal */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}
      >
        {loading ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#6B7280' }}>
            Generando datos de reportería...
          </div>
        ) : filteredData.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#6B7280' }}>
            <IconFileText size={36} color="#9CA3AF" />
            <p style={{ marginTop: '10px', fontSize: '14px', fontWeight: 600, color: '#374151' }}>
              No se encontraron registros con los criterios seleccionados
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              {/* TAB 1: Clientes */}
              {activeTab === 'clients' && (
                <>
                  <thead>
                    <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#4B5563', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Cliente / Empresa</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Contacto</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Proyectos Alquilados</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Canon Total</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Estatus Comercial</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((client) => (
                      <tr key={client.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.1s ease' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#111827' }}>{client.fullName}</div>
                          <div style={{ fontSize: '11px', color: '#6B7280' }}>{client.companyName || 'Sin Empresa'}</div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ color: '#374151' }}>{client.email}</div>
                          <div style={{ fontSize: '11px', color: '#9CA3AF' }}>{client.phoneNumber}</div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {(client.assignedProjects || []).map((p) => (
                              <span
                                key={p.projectId}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  backgroundColor: '#EEF2FF',
                                  color: '#4F46E5',
                                  fontSize: '11px',
                                  fontWeight: 600
                                }}
                              >
                                {p.projectId}
                              </span>
                            ))}
                            {(!client.assignedProjects || client.assignedProjects.length === 0) && (
                              <span style={{ color: '#9CA3AF', fontSize: '12px' }}>Ninguno</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 700, color: '#111827' }}>
                            ${client.monthlyFee} {client.currency}/mes
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor:
                                client.paymentStatus === 'Al Día'
                                  ? '#ECFDF5'
                                  : client.paymentStatus === 'En Gracia'
                                  ? '#FEF3C7'
                                  : '#FEF2F2',
                              color:
                                client.paymentStatus === 'Al Día'
                                  ? '#059669'
                                  : client.paymentStatus === 'En Gracia'
                                  ? '#D97706'
                                  : '#DC2626'
                            }}
                          >
                            {client.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {/* TAB 2: Pagos */}
              {activeTab === 'payments' && (
                <>
                  <thead>
                    <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#4B5563', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>ID Factura / Ref</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Cliente / Empresa</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Proyectos Cubiertos</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Monto</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Método &amp; Fecha</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((payment) => (
                      <tr key={payment.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#4F46E5' }}>
                            {payment.id}
                          </div>
                          <div style={{ fontSize: '11px', color: '#9CA3AF' }}>{payment.reference}</div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontWeight: 600, color: '#111827' }}>{payment.userName}</div>
                          <div style={{ fontSize: '11px', color: '#6B7280' }}>{payment.companyName}</div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontSize: '12px', color: '#374151' }}>
                            {(payment.projectNames || []).join(', ') || payment.planName}
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontSize: '14px', fontWeight: 800, color: '#059669' }}>
                            {format(payment.amount)}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ color: '#374151' }}>{payment.method}</div>
                          <div style={{ fontSize: '11px', color: '#9CA3AF' }}>
                            {payment.paymentDate ? payment.paymentDate.split('T')[0] : 'Reciente'}
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: '10px',
                              backgroundColor: '#ECFDF5',
                              color: '#059669',
                              fontSize: '11px',
                              fontWeight: 700
                            }}
                          >
                            ✓ Completado
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {/* TAB 3: Proyectos */}
              {activeTab === 'projects' && (
                <>
                  <thead>
                    <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#4B5563', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Código &amp; Nombre</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Categoría</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Canon de Renta</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Empresas con Licencia</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>MRR Generado</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Estatus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((prj) => (
                      <tr key={prj.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div
                              style={{
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                backgroundColor: prj.badgeColor || '#4B3FDE'
                              }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, color: '#111827' }}>{prj.name}</div>
                              <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#6B7280' }}>
                                {prj.id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px', color: '#4B5563' }}>{prj.category || 'General'}</td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 700, color: '#111827' }}>
                            ${prj.price} {prj.currency}/mes
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 700, color: '#0284C7' }}>
                            {prj.tenantsCount} empresas
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 800, color: '#059669', fontSize: '14px' }}>
                            {formatMonthly(prj.monthlyRevenue)}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: '10px',
                              backgroundColor: prj.status === 'active' ? '#ECFDF5' : '#FEF3C7',
                              color: prj.status === 'active' ? '#059669' : '#D97706',
                              fontSize: '11px',
                              fontWeight: 700
                            }}
                          >
                            {prj.status === 'active' ? '● Activo' : '⚡ Beta'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {/* TAB 4: Cartera Vencida & Morosos */}
              {activeTab === 'debtors' && (
                <>
                  <thead>
                    <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#DC2626', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Cliente / Empresa Morosa</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Contacto</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Plataformas Afectadas</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Días en Mora</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Canon Adeudado</th>
                      <th style={{ padding: '12px 18px', fontWeight: 700 }}>Estado de Suspensión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((debtor) => (
                      <tr key={debtor.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#111827' }}>{debtor.fullName}</div>
                          <div style={{ fontSize: '11px', color: '#6B7280' }}>{debtor.companyName}</div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ color: '#374151' }}>{debtor.email}</div>
                          <div style={{ fontSize: '11px', color: '#9CA3AF' }}>{debtor.phoneNumber}</div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {(debtor.assignedProjects || []).map((p) => (
                              <span
                                key={p.projectId}
                                style={{
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  backgroundColor: '#FEE2E2',
                                  color: '#DC2626',
                                  fontSize: '11px',
                                  fontWeight: 600
                                }}
                              >
                                {p.projectId}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 700, color: '#DC2626' }}>
                            {debtor.daysOverdue || 14} días
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span style={{ fontWeight: 800, color: '#DC2626', fontSize: '14px' }}>
                            {formatMonthly(debtor.monthlyFee)}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor: debtor.paymentStatus === 'En Gracia' ? '#FEF3C7' : '#FEF2F2',
                              color: debtor.paymentStatus === 'En Gracia' ? '#D97706' : '#DC2626'
                            }}
                          >
                            {debtor.paymentStatus === 'En Gracia'
                              ? '⏳ Período de Gracia (≤5 días)'
                              : '🚫 Bloqueado por Mora (>5 días)'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>
          </div>
        )}

        {/* Paginación Universal */}
        <DataPagination
          currentPage={currentPage}
          totalItems={filteredData.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </div>
    </div>
  );
}
