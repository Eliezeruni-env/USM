import React, { useState, useEffect } from 'react';
import { auditService } from '../services/auditService';
import DataPagination from '../components/common/DataPagination';
import {
  IconLock,
  IconShield,
  IconSearch,
  IconRefresh,
  IconDownload,
  IconPrinter,
  IconAlertCircle,
  IconCheck,
  IconEye,
  IconX,
  IconFileText,
  IconClock,
  IconUser,
  IconLayers,
  IconCreditCard,
  IconTrash
} from '../components/icons/FeatherIcons';
import { formatBusinessDate, formatBusinessTime, getBusinessDateString } from '../utils/date.util';

export default function AuditLogsPage() {
  // Estado del bloqueo de seguridad: requiere verificación de credenciales
  const [isUnlocked, setIsUnlocked] = useState(() => {
    return sessionStorage.getItem('cuadreenv_audit_session') === 'verified';
  });

  // Credenciales del desafío
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState(null);

  // Datos de auditoría
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);

  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [entityFilter, setEntityFilter] = useState('all');

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Modal de inspección de detalles del log
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async () => {
    if (!isUnlocked) return;
    setLoading(true);
    try {
      const [logsRes, statsRes] = await Promise.all([
        auditService.getLogs({
          page: currentPage,
          pageSize,
          q: searchQuery || undefined,
          severity: severityFilter !== 'all' ? severityFilter : undefined,
          entityType: entityFilter !== 'all' ? entityFilter : undefined
        }),
        auditService.getStats()
      ]);

      setLogs(logsRes.items || []);
      setTotalItems(logsRes.total || 0);
      setStats(statsRes);
    } catch (err) {
      console.error('Error cargando auditoría:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isUnlocked) {
      fetchLogs();
    }
  }, [isUnlocked, currentPage, pageSize, severityFilter, entityFilter]);

  // Al escribir en el buscador, recargar
  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    setCurrentPage(1);
    fetchLogs();
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!credentials.username || !credentials.password) {
      setVerifyError('Por favor introduce tu usuario y contraseña.');
      return;
    }

    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await auditService.verifyAccess(credentials);
      if (res.success) {
        sessionStorage.setItem('cuadreenv_audit_session', 'verified');
        setIsUnlocked(true);
      } else {
        setVerifyError(res.message || 'Credenciales inválidas.');
      }
    } catch (err) {
      setVerifyError(err.response?.data?.message || err.message || 'Error al validar credenciales de acceso.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLockAudit = () => {
    sessionStorage.removeItem('cuadreenv_audit_session');
    setIsUnlocked(false);
    setCredentials({ username: '', password: '' });
  };

  const handleExportCSV = () => {
    if (logs.length === 0) return;

    const headers = ['ID_Log', 'Accion', 'Entidad', 'Descripcion', 'Ejecutado_Por', 'Email', 'IP', 'Fecha_Hora', 'Severidad', 'Estado'];
    const rows = logs.map((l) => [
      l.id,
      `"${l.actionLabel || l.action}"`,
      l.entityType,
      `"${(l.description || '').replace(/"/g, '""')}"`,
      `"${l.performedBy || ''}"`,
      l.userEmail || '',
      l.ipAddress || '',
      l.timestamp,
      l.severity,
      l.status
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `registro_auditoria_${getBusinessDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getSeverityBadge = (severity, action = '') => {
    const isCritical = severity === 'CRITICAL' || severity === 'HIGH' || action.includes('DELETE');
    const isWarning = severity === 'MEDIUM' || action.includes('SUSPEND') || action.includes('DENIED');

    let bg = '#EEF2FF';
    let color = '#4F46E5';
    let label = 'Info';

    if (isCritical) {
      bg = '#FEF2F2';
      color = '#DC2626';
      label = 'Crítica';
    } else if (isWarning) {
      bg = '#FEF3C7';
      color = '#D97706';
      label = 'Media';
    }

    return (
      <span
        style={{
          padding: '2px 8px',
          borderRadius: '10px',
          backgroundColor: bg,
          color: color,
          fontSize: '11px',
          fontWeight: 700
        }}
      >
        ● {label}
      </span>
    );
  };

  // PANTALLA 1: DESAFÍO DE SEGURIDAD (RE-AUTENTICACIÓN OBLIGATORIA)
  if (!isUnlocked) {
    return (
      <div
        style={{
          minHeight: '75vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E5E7EB',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)',
            overflow: 'hidden'
          }}
        >
          {/* Header con gradiente de seguridad */}
          <div
            style={{
              padding: '32px 28px 24px',
              textAlign: 'center',
              backgroundColor: '#FAF5FF',
              borderBottom: '1px solid #F3E8FF'
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                backgroundColor: '#7C3AED',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(124, 58, 237, 0.35)',
                marginBottom: '16px'
              }}
            >
              <IconLock size={28} />
            </div>

            <h2 style={{ fontSize: '19px', fontWeight: 800, color: '#111827', margin: 0 }}>
              Módulo Protegido de Auditoría
            </h2>
            <p style={{ fontSize: '13px', color: '#6B7280', margin: '8px 0 0', lineHeight: 1.45 }}>
              Para inspeccionar el registro de trazabilidad y mutaciones de clientes y proyectos, confirma tus credenciales de administrador.
            </p>
          </div>

          {/* Formulario de Re-autenticación */}
          <form onSubmit={handleVerifySubmit} style={{ padding: '24px 28px' }}>
            {verifyError && (
              <div
                style={{
                  padding: '10px 14px',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FCA5A5',
                  borderRadius: '8px',
                  color: '#991B1B',
                  fontSize: '12.5px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <IconAlertCircle size={16} />
                <span>{verifyError}</span>
              </div>
            )}

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                Usuario o Correo Administrativo
              </label>
              <input
                type="text"
                autoComplete="username"
                value={credentials.username}
                onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                placeholder="admin o admin@cuadreenv.com"
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '13.5px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                Contraseña de Seguridad
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                placeholder="••••••••"
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '13.5px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={verifying}
              style={{
                width: '100%',
                padding: '11px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#7C3AED',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 700,
                cursor: verifying ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(124, 58, 237, 0.35)',
                transition: 'all 0.15s ease'
              }}
            >
              <IconLock size={16} />
              <span>{verifying ? 'Verificando credenciales...' : 'Desbloquear Registro de Auditoría'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // PANTALLA 2: DASHBOARD AUDITORÍA COMPLETO
  return (
    <div style={{ padding: '24px 36px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header */}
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
                backgroundColor: '#F3E8FF',
                color: '#7C3AED',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconShield size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.4px' }}>
                  Auditoría Global &amp; Trazabilidad
                </h1>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: '#ECFDF5',
                    color: '#059669',
                    fontSize: '11px',
                    fontWeight: 700
                  }}
                >
                  ● Sesión Verificada
                </span>
              </div>
            </div>
          </div>
          <p style={{ fontSize: '13px', color: '#6B7280', margin: '4px 0 0 46px' }}>
            Registro inmutable de mutaciones, creaciones, cobros, eliminaciones e intentos de acceso al sistema.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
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
            <span>{loading ? 'Cargando...' : 'Actualizar'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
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
            <span>Imprimir</span>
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
              backgroundColor: '#7C3AED',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(124, 58, 237, 0.3)'
            }}
          >
            <IconDownload size={15} />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={handleLockAudit}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #FCA5A5',
              backgroundColor: '#FEF2F2',
              color: '#DC2626',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
            title="Bloquear módulo para requerir contraseña de nuevo"
          >
            <IconLock size={14} />
            <span>Bloquear</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}
      >
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px 20px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
            Eventos Registrados
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#111827', marginTop: '8px' }}>
            {stats?.totalLogs || totalItems}
          </div>
          <span style={{ fontSize: '12px', color: '#6B7280' }}>Trazabilidad histórica completa</span>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px 20px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#DC2626', textTransform: 'uppercase' }}>
            Acciones Críticas / Eliminaciones
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#DC2626', marginTop: '8px' }}>
            {stats?.criticalActions || 0}
          </div>
          <span style={{ fontSize: '12px', color: '#DC2626' }}>Eliminaciones y cambios de alta criticidad</span>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px 20px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>
            Eventos en Últimas 24h
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#059669', marginTop: '8px' }}>
            {stats?.eventsToday || 0}
          </div>
          <span style={{ fontSize: '12px', color: '#059669' }}>Actividad reciente en el gestor</span>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px 20px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#7C3AED', textTransform: 'uppercase' }}>
            Operadores Auditados
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#7C3AED', marginTop: '8px' }}>
            {stats?.activeAdmins || 1}
          </div>
          <span style={{ fontSize: '12px', color: '#6B7280' }}>Usuarios y satélites con actividad</span>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '12px',
          padding: '14px 18px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        {/* Buscador */}
        <form onSubmit={handleSearchSubmit} style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por ID, descripción, usuario, email o IP..."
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
        </form>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Filtro por Tipo de Entidad */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Entidad:</span>
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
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
              <option value="all">Todas las entidades</option>
              <option value="USER">Usuarios / Clientes</option>
              <option value="PROJECT">Proyectos SaaS</option>
              <option value="PAYMENT">Pagos &amp; Cobros</option>
              <option value="INVOICE">Facturación</option>
              <option value="SECURITY">Seguridad &amp; Login</option>
              <option value="LICENSE">Satélites</option>
            </select>
          </div>

          {/* Filtro por Criticidad */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Severidad:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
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
              <option value="all">Todas</option>
              <option value="INFO">Informativas</option>
              <option value="MEDIUM">Medias</option>
              <option value="HIGH">Altas</option>
              <option value="CRITICAL">Críticas</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de Logs */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#4B5563', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                <th style={{ padding: '12px 18px', fontWeight: 700 }}>ID Log</th>
                <th style={{ padding: '12px 18px', fontWeight: 700 }}>Acción Realizada</th>
                <th style={{ padding: '12px 18px', fontWeight: 700 }}>Descripción de la Acción</th>
                <th style={{ padding: '12px 18px', fontWeight: 700 }}>Autor / Operador</th>
                <th style={{ padding: '12px 18px', fontWeight: 700 }}>IP &amp; Origen</th>
                <th style={{ padding: '12px 18px', fontWeight: 700 }}>Fecha / Hora</th>
                <th style={{ padding: '12px 18px', fontWeight: 700, textAlign: 'center' }}>Detalles</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#6B7280' }}>
                    Cargando registros de auditoría...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#6B7280' }}>
                    No se encontraron registros de auditoría con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 18px' }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#7C3AED' }}>
                        {log.id}
                      </span>
                    </td>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontWeight: 700, color: '#111827' }}>
                          {log.actionLabel || log.action}
                        </span>
                        {getSeverityBadge(log.severity, log.action)}
                      </div>
                    </td>
                    <td style={{ padding: '12px 18px', maxWidth: '340px' }}>
                      <div style={{ color: '#374151', lineHeight: 1.4 }}>
                        {log.description}
                      </div>
                      {log.entityId && (
                        <span style={{ fontSize: '11px', fontFamily: 'monospace', color: '#6B7280' }}>
                          Ref: {log.entityId}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontWeight: 600, color: '#111827' }}>{log.performedBy}</div>
                      <div style={{ fontSize: '11px', color: '#6B7280' }}>{log.userEmail}</div>
                    </td>
                    <td style={{ padding: '12px 18px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#4B5563' }}>
                        {log.ipAddress}
                      </span>
                    </td>
                    <td style={{ padding: '12px 18px', color: '#4B5563' }}>
                      <div style={{ fontSize: '12px', fontWeight: 600 }}>
                        {formatBusinessDate(log.timestamp)}
                      </div>
                      <div style={{ fontSize: '11px', color: '#9CA3AF' }}>
                        {formatBusinessTime(log.timestamp)}
                      </div>
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#F9FAFB',
                          color: '#374151',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <IconEye size={13} />
                        <span>Ver</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <DataPagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[15, 30, 50, 100]}
        />
      </div>

      {/* Modal de Detalle JSON del Log */}
      {selectedLog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '16px'
          }}
          onClick={(e) => e.target === e.currentTarget && setSelectedLog(null)}
          role="dialog"
        >
          <div
            style={{
              width: '100%',
              maxWidth: '600px',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
              overflow: 'hidden'
            }}
          >
            <div style={{ padding: '20px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#111827' }}>
                  Detalle del Evento de Auditoría: {selectedLog.id}
                </h3>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>
                  {selectedLog.actionLabel} ({selectedLog.action})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer' }}
              >
                <IconX size={18} />
              </button>
            </div>

            <div style={{ padding: '20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <div style={{ marginBottom: '14px', fontSize: '13px' }}>
                <strong>Descripción:</strong> {selectedLog.description}
              </div>
              <div style={{ marginBottom: '14px', fontSize: '13px' }}>
                <strong>Operador:</strong> {selectedLog.performedBy} ({selectedLog.userEmail})
              </div>
              <div style={{ marginBottom: '14px', fontSize: '13px' }}>
                <strong>IP Origen:</strong> {selectedLog.ipAddress}
              </div>
              <div style={{ marginBottom: '14px', fontSize: '13px' }}>
                <strong>Timestamp:</strong> {selectedLog.timestamp}
              </div>

              <strong style={{ fontSize: '12px', textTransform: 'uppercase', color: '#6B7280', display: 'block', marginBottom: '6px' }}>
                Payload / Detalles Técnicos:
              </strong>
              <pre
                style={{
                  backgroundColor: '#1E1E2E',
                  color: '#A6ACCD',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  overflowX: 'auto',
                  margin: 0
                }}
              >
                {JSON.stringify(selectedLog.details, null, 2)}
              </pre>
            </div>

            <div style={{ padding: '16px 20px', borderTop: '1px solid #E5E7EB', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '13px',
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
