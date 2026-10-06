import React, { useState, useEffect } from 'react';
import { paymentService } from '../services/paymentService';
import { userService } from '../services/userService';
import { useCurrency } from '../context/CurrencyContext';
import SendInvoiceModal from '../components/SendInvoiceModal';
import DataPagination from '../components/common/DataPagination';
import {
  IconCreditCard,
  IconSearch,
  IconRefresh,
  IconDownload,
  IconPlus,
  IconCheck,
  IconX,
  IconAlertCircle,
  IconEye,
  IconDollar
} from '../components/icons/FeatherIcons';

export default function PaymentsPage() {
  const { format, formatMonthly, currency, convert, activeConfig } = useCurrency();
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'grace' | 'blocked'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);


  // Modal para ver detalles del recibo/pago
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [invoiceModalUser, setInvoiceModalUser] = useState(null);

  // Modal para registrar nuevo pago
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [targetUser, setTargetUser] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'Transferencia Bancaria (Banco BHD)',
    reference: '',
    periodCovered: 'Septiembre 2026',
    notes: '',
    targetScope: 'all',
    projectId: ''
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = async () => {
    try {
      const [payRes, usersRes] = await Promise.all([
        paymentService.getAllPayments(),
        userService.list({ pageSize: 100 })
      ]);
      setPayments(payRes || []);
      setUsers(usersRes.items || []);
    } catch (err) {
      console.error('Error cargando pagos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenRecordPayment = (user = null) => {
    const selected = user || users[0] || null;
    setTargetUser(selected);
    const assigned = selected?.assignedProjects || [];
    const rawPrice = Number(selected?.plan?.amountOwed || selected?.plan?.price || 79);
    const convertedAmount = currency === 'USD' ? rawPrice : convert(rawPrice, currency);
    setPaymentForm({
      amount: String(Math.round(convertedAmount * 100) / 100),
      method: 'Transferencia Bancaria (Banco BHD)',
      reference: `DEP-${Math.floor(100000 + Math.random() * 900000)}`,
      periodCovered: `Mes actual (${selected?.plan?.name || 'SaaS'})`,
      notes: selected?.plan?.accessBlocked ? 'Pago de reactivación por suspensión de morosidad' : 'Pago regular',
      targetScope: 'all',
      projectId: assigned[0]?.projectId || ''
    });
    setShowPaymentModal(true);
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!targetUser || !paymentForm.amount) return;

    setSubmittingPayment(true);
    try {
      const res = await paymentService.recordPayment(targetUser.id, {
        amount: Number(paymentForm.amount),
        currency: currency,
        method: paymentForm.method,
        reference: paymentForm.reference || `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
        periodCovered: paymentForm.periodCovered,
        notes: paymentForm.notes,
        targetScope: paymentForm.targetScope,
        projectIds: paymentForm.targetScope === 'single' && paymentForm.projectId ? [paymentForm.projectId] : undefined
      });
      showToast(`¡Pago de ${activeConfig.symbol} ${res.amount} ${res.currency || currency} registrado con éxito! La cuenta y sus proyectos han sido actualizados.`);
      setShowPaymentModal(false);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Error registrando cobro', 'error');
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Clientes con morosidad
  const blockedClients = users.filter(u => u.plan?.accessBlocked || u.plan?.status === 'blocked' || (u.plan?.daysOverdue > 5));
  const graceClients = users.filter(u => u.plan?.status === 'grace' || (u.plan?.daysOverdue > 0 && u.plan?.daysOverdue <= 5));

  // Filtrado de pagos
  const filteredPayments = payments.filter(p => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const match =
        p.id.toLowerCase().includes(q) ||
        p.userName.toLowerCase().includes(q) ||
        p.companyName.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 9999,
          background: toastMessage.type === 'error' ? '#B4372B' : '#1D9E75',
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
          <IconCheck size={16} />
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#181722', margin: 0, letterSpacing: '-0.4px' }}>
            Control de Pagos y Suscripciones SaaS
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--ink-soft)', margin: '4px 0 0' }}>
            Historial de cobros realizados, período de gracia de 5 días y reactivación inmediata de clientes bloqueados.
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
            onClick={() => handleOpenRecordPayment()}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <IconPlus size={15} />
            <span>Registrar Cobro Manual</span>
          </button>
        </div>
      </div>

      {/* Tarjetas de Salud de Cobranzas y Regla de 5 Días */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAF9 100%)',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', color: 'var(--ink-faint)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Total Cobrado Acumulado
            </span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#E6F4EA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconDollar size={18} color="#0F6E56" />
            </div>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F6E56', marginTop: '10px' }}>
            {format(payments.reduce((acc, p) => acc + Number(p.amount || 0), 0))}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-soft)', marginTop: '4px' }}>
            {payments.length} transacciones procesadas con éxito
          </div>
        </div>

        {/* Período de Gracia (Días 1 a 5) */}
        <div style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFDF7 100%)',
          border: '1px solid #FDE68A',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: '0 2px 8px rgba(245,158,11,0.05)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', color: '#92400E', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Período de Gracia (≤ 5 días)
            </span>
            <span style={{ background: '#FEF3C7', color: '#92400E', fontSize: '11px', padding: '3px 8px', borderRadius: '12px', fontWeight: 700 }}>
              Próximo a Bloqueo
            </span>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#92400E', marginTop: '10px' }}>
            {graceClients.length} Clientes
          </div>
          <div style={{ fontSize: '12.5px', color: '#B45309', marginTop: '4px' }}>
            Acceso temporal activo mientras transcurre el plazo legal
          </div>
        </div>

        {/* Bloqueados por Morosidad (> 5 días) */}
        <div style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #FFF5F5 100%)',
          border: '1px solid #FECACA',
          borderRadius: '16px',
          padding: '20px',
          boxShadow: '0 2px 8px rgba(220,38,38,0.05)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', color: '#991B1B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Bloqueados por Mora (&gt; 5 días)
            </span>
            <span style={{ background: '#FEE2E2', color: '#991B1B', fontSize: '11px', padding: '3px 8px', borderRadius: '12px', fontWeight: 700 }}>
              Servicio Suspendido
            </span>
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#991B1B', marginTop: '10px' }}>
            {blockedClients.length} Clientes Bloqueados
          </div>
          <div style={{ fontSize: '12.5px', color: '#B91C1C', marginTop: '4px', fontWeight: 600 }}>
            El sistema les impide el inicio de sesión hasta recibir el pago
          </div>
        </div>
      </div>

      {/* SECCIÓN ESPECIAL: RADAR DE GRACIA Y BLOQUEO AUTOMÁTICO */}
      {(blockedClients.length > 0 || graceClients.length > 0) && (
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '22px',
          marginBottom: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.04)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconAlertCircle size={20} color="#DC2626" />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '15px', color: '#0F172A' }}>
                  Control de Suspensión por Falta de Pago (Regla de 5 Días de Gracia)
                </div>
                <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '2px' }}>
                  Al vencer una factura, el cliente tiene hasta 5 días de prórroga; al 6to día el acceso al SaaS queda bloqueado en el login.
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '14px' }}>
            {/* Clientes Bloqueados */}
            {blockedClients.map(c => (
              <div
                key={c.id}
                style={{
                  border: '1px solid #FECACA',
                  background: '#FEF2F2',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px',
                  boxShadow: '0 1px 4px rgba(220,38,38,0.04)'
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ background: '#DC2626', color: '#fff', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', letterSpacing: '0.5px' }}>
                      BLOQUEADO
                    </span>
                    <strong style={{ fontSize: '13.5px', color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.fullName || c.email}>
                      {c.fullName || c.email}
                    </strong>
                  </div>
                  <div style={{ fontSize: '12px', color: '#475569' }}>
                    {c.companyName} • Plan {c.plan?.name} (${c.plan?.amountOwed || c.plan?.price} USD)
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#B91C1C', fontWeight: 700, marginTop: '4px' }}>
                    ⚠️ {c.plan?.daysOverdue || 14} días en mora (Acceso denegado en login)
                  </div>
                </div>

                <button
                  type="button"
                  className="btn primary"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '8px 14px',
                    background: '#0F766E',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    cursor: 'pointer'
                  }}
                  onClick={() => handleOpenRecordPayment(c)}
                >
                  <IconCheck size={14} />
                  <span>Cobrar y Reactivar</span>
                </button>
              </div>
            ))}

            {/* Clientes en Gracia */}
            {graceClients.map(c => (
              <div
                key={c.id}
                style={{
                  border: '1px solid #FDE68A',
                  background: '#FFFBEB',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px',
                  boxShadow: '0 1px 4px rgba(245,158,11,0.04)'
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ background: '#D97706', color: '#fff', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', letterSpacing: '0.5px' }}>
                      EN GRACIA
                    </span>
                    <strong style={{ fontSize: '13.5px', color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.fullName || c.email}>
                      {c.fullName || c.email}
                    </strong>
                  </div>
                  <div style={{ fontSize: '12px', color: '#475569' }}>
                    {c.companyName} • Plan {c.plan?.name} (${c.plan?.amountOwed || c.plan?.price} USD)
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#B45309', fontWeight: 700, marginTop: '4px' }}>
                    ⏳ Vencido hace {c.plan?.daysOverdue || 3} días (Quedan {c.plan?.graceDaysRemaining || 2} días para bloqueo)
                  </div>
                </div>

                <button
                  type="button"
                  className="btn"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '8px 14px',
                    borderColor: '#D97706',
                    color: '#92400E',
                    background: '#FEF3C7',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    cursor: 'pointer'
                  }}
                  onClick={() => handleOpenRecordPayment(c)}
                >
                  <IconDollar size={14} />
                  <span>Cobrar Ahora</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtro y Buscador */}
      <div style={{
        background: '#fff',
        border: '1px solid var(--line)',
        borderRadius: '12px',
        padding: '14px 18px',
        marginBottom: '16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative', width: '350px' }}>
          <input
            type="text"
            placeholder="Buscar por ID, cliente, empresa o referencia..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              fontSize: '13px'
            }}
          />
          <div style={{ position: 'absolute', left: '10px', top: '9px', color: 'var(--ink-faint)' }}>
            <IconSearch size={15} />
          </div>
        </div>

        <div style={{ fontSize: '13px', color: 'var(--ink-soft)' }}>
          Mostrando <strong>{filteredPayments.length}</strong> pagos registrados
        </div>
      </div>

      {/* Tabla de Pagos Realizados */}
      <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: '14px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FAF9FD', borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--ink-faint)', fontSize: '11.5px' }}>
              <th style={{ padding: '12px 16px' }}>RECIBO / ID</th>
              <th style={{ padding: '12px 16px' }}>CLIENTE / EMPRESA</th>
              <th style={{ padding: '12px 16px' }}>PLAN Y PERÍODO</th>
              <th style={{ padding: '12px 16px' }}>MÉTODO &amp; REF</th>
              <th style={{ padding: '12px 16px' }}>FECHA</th>
              <th style={{ padding: '12px 16px' }}>MONTO</th>
              <th style={{ padding: '12px 16px' }}>ESTADO</th>
              <th style={{ padding: '12px 16px', textAlign: 'center' }}>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: 'var(--ink-soft)' }}>
                  No se encontraron pagos registrados con ese criterio.
                </td>
              </tr>
            ) : (
              filteredPayments
                .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                .map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--line-soft)', transition: 'background 0.15s ease' }}>
                  <td style={{ padding: '12px 16px', fontFamily: 'JetBrains Mono', fontSize: '12.5px', fontWeight: 700, color: '#4B3FDE' }}>
                    {p.id}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 700, color: '#181722' }}>{p.userName}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>{p.companyName}</div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ background: '#EEECFD', color: '#3229A8', padding: '2px 8px', borderRadius: '4px', fontSize: '11.5px', fontWeight: 700 }}>
                      {p.planName}
                    </span>
                    {p.projectNames && p.projectNames.length > 0 && (
                      <div style={{ fontSize: '11px', color: '#4B3FDE', fontWeight: 600, marginTop: '3px' }}>
                        {p.projectNames.join(' + ')}
                      </div>
                    )}
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)', marginTop: '2px' }}>
                      {p.periodCovered || 'Período regular'}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--ink-soft)' }}>
                    <div>{p.method}</div>
                    <div style={{ fontSize: '11px', color: 'var(--ink-faint)', fontFamily: 'JetBrains Mono' }}>
                      Ref: {p.reference}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--ink-soft)', fontSize: '12px' }}>
                    {new Date(p.paymentDate).toLocaleDateString('es-DO', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 800, color: '#181722', fontSize: '14px' }}>
                    {format(p.amount)}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '14px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: p.status === 'completed' ? '#E3F5EE' : '#F1F0F5',
                      color: p.status === 'completed' ? '#0F6E56' : '#615F72'
                    }}>
                      ● {p.status === 'completed' ? 'Pagado & Verificado' : p.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '5px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="Ver Comprobante Oficial"
                      onClick={() => setSelectedPayment(p)}
                    >
                      <IconEye size={13} />
                      <span>Ver Recibo</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <DataPagination
          currentPage={currentPage}
          totalItems={filteredPayments.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 25, 50]}
        />
      </div>

      {/* MODAL / MOCK: DETALLE DEL PAGO Y RECIBO OFICIAL */}
      {selectedPayment && (
        <div
          className="overlay"
          onClick={(e) => e.target === e.currentTarget && setSelectedPayment(null)}
          role="dialog"
        >
          <div className="panel" style={{ width: '520px', maxWidth: '95vw' }}>
            <div className="panel-head">
              <div>
                <h2>Comprobante de Pago Oficial</h2>
                <p>Recibo de suscripción emitido por CuadreEnv SaaS</p>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={() => setSelectedPayment(null)}
              >
                <IconX size={14} />
              </button>
            </div>

            {/* Recibo Formateado */}
            <div className="panel-body" style={{ padding: '24px' }}>
              <div style={{
                border: '1px solid #E2E1EC',
                borderRadius: '12px',
                padding: '24px',
                background: '#FAF9FE',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Sello de Pagado */}
                <div style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  border: '2px dashed #1D9E75',
                  color: '#1D9E75',
                  padding: '4px 12px',
                  borderRadius: '8px',
                  fontWeight: 900,
                  fontSize: '12px',
                  letterSpacing: '1px',
                  transform: 'rotate(-5deg)'
                }}>
                  ✓ PAGADO
                </div>

                {/* Brand */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#4B3FDE' }}>
                    CuadreEnv, SRL
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>
                    RNC: 1-30-12345-6 • Santo Domingo, República Dominicana
                  </div>
                </div>

                <div style={{ height: '1px', background: '#E7E6EF', margin: '14px 0' }} />

                {/* Datos del Cliente y Recibo */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12.5px' }}>
                  <div>
                    <span style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11px' }}>RECIBIDO DE:</span>
                    <strong>{selectedPayment.userName}</strong>
                    <div style={{ color: 'var(--ink-soft)' }}>{selectedPayment.companyName}</div>
                    <div style={{ color: 'var(--ink-soft)' }}>{selectedPayment.userEmail}</div>
                  </div>

                  <div>
                    <span style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11px' }}>DETALLES DEL RECIBO:</span>
                    <div><strong>No. Recibo:</strong> {selectedPayment.id}</div>
                    <div><strong>Fecha:</strong> {new Date(selectedPayment.paymentDate).toLocaleDateString('es-DO')}</div>
                    <div><strong>Ref. Bancaria:</strong> {selectedPayment.reference}</div>
                  </div>
                </div>

                <div style={{ height: '1px', background: '#E7E6EF', margin: '16px 0' }} />

                {/* Concepto y Plan */}
                <div style={{ background: '#fff', border: '1px solid #E7E6EF', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '13px' }}>
                    <span>Suscripción Plan {selectedPayment.planName}</span>
                    <span>{format(selectedPayment.amount)}</span>
                  </div>
                  {selectedPayment.projectNames && selectedPayment.projectNames.length > 0 && (
                    <div style={{ fontSize: '12px', color: '#4B3FDE', fontWeight: 600, marginTop: '4px' }}>
                      🚀 Plataformas cubiertas: {selectedPayment.projectNames.join(', ')}
                    </div>
                  )}
                  <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)', marginTop: '4px' }}>
                    Período: {selectedPayment.periodCovered || 'Mensualidad corriente'}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--ink-faint)', marginTop: '2px' }}>
                    Forma de pago: {selectedPayment.method}
                  </div>
                  {selectedPayment.notes && (
                    <div style={{ fontSize: '11px', color: '#4B3FDE', marginTop: '4px', fontStyle: 'italic' }}>
                      Nota: {selectedPayment.notes}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '10px', borderTop: '1px solid #E7E6EF' }}>
                  <div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>
                    Total Liquidado
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: '#181722' }}>
                    {format(selectedPayment.amount)}
                  </div>
                </div>
              </div>
            </div>

            <div className="panel-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4B3FDE', borderColor: '#4B3FDE' }}
                onClick={() => {
                  const u = users.find(x => x.id === selectedPayment.userId) || {
                    id: selectedPayment.userId,
                    fullName: selectedPayment.userName,
                    email: selectedPayment.userEmail,
                    companyName: selectedPayment.companyName,
                    assignedProjects: (selectedPayment.projectIds || []).map((id, idx) => ({
                      projectId: id,
                      projectName: selectedPayment.projectNames?.[idx] || id,
                      price: selectedPayment.amount
                    })),
                    plan: { price: selectedPayment.amount, currency: selectedPayment.currency, status: 'paid' }
                  };
                  setInvoiceModalUser(u);
                }}
              >
                <span>✉️ Enviar Factura por Gmail</span>
              </button>

              <button
                type="button"
                className="btn primary"
                onClick={() => setSelectedPayment(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR COBRO MANUAL */}
      {showPaymentModal && (
        <div
          className="overlay"
          onClick={(e) => e.target === e.currentTarget && setShowPaymentModal(false)}
          role="dialog"
        >
          <div className="panel" style={{ width: '560px', maxWidth: '95vw' }}>
            <div className="panel-head">
              <div>
                <h2>Registrar Cobro de Cliente</h2>
                <p>Aplica un pago al cliente y actualiza su estado de cuenta</p>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={() => setShowPaymentModal(false)}
              >
                <IconX size={14} />
              </button>
            </div>

            <form className="panel-body" onSubmit={handleSubmitPayment}>
              {/* Selector Limpio de Cliente */}
              <div className="f-field">
                <label style={{ fontWeight: 700, color: '#0F172A' }}>Cliente a acreditar</label>
                <select
                  value={targetUser?.id || ''}
                  onChange={(e) => {
                    const u = users.find(x => x.id === parseInt(e.target.value));
                    setTargetUser(u || null);
                    if (u?.plan?.price) {
                      const rawPrice = Number(u.plan.amountOwed || u.plan.price);
                      const conv = currency === 'USD' ? rawPrice : convert(rawPrice, currency);
                      setPaymentForm(prev => ({ ...prev, amount: String(Math.round(conv * 100) / 100) }));
                    }
                  }}
                  required
                  style={{
                    padding: '10px 12px',
                    fontSize: '14px',
                    borderRadius: '8px',
                    border: '1.5px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    fontWeight: 600
                  }}
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.fullName || u.userName} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Informacion Segregada del Cliente (Autorellenada) */}
              {targetUser && (
                <div style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  marginTop: '12px',
                  marginBottom: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div className="f-field" style={{ margin: 0 }}>
                      <label style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                        🏢 Empresa / Organización
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={targetUser.companyName || 'Sin Empresa (SaaS Onboarding)'}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          color: '#1E293B',
                          fontWeight: 600,
                          fontSize: '13px',
                          padding: '8px 10px',
                          borderRadius: '6px'
                        }}
                      />
                    </div>

                    <div className="f-field" style={{ margin: 0 }}>
                      <label style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                        📦 Plan Actual Contratado
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={`Plan ${targetUser.plan?.name || 'Estándar'} • ${format(targetUser.plan?.price || 0)}`}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          color: '#4B3FDE',
                          fontWeight: 700,
                          fontSize: '13px',
                          padding: '8px 10px',
                          borderRadius: '6px'
                        }}
                      />
                    </div>
                  </div>

                  {/* Estado de Acceso y Proyectos Incluidos */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 700 }}>Estatus actual:</span>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 800,
                        backgroundColor: targetUser.plan?.accessBlocked ? '#FEE2E2' : (targetUser.plan?.status === 'grace' ? '#FEF3C7' : '#DCFCE7'),
                        color: targetUser.plan?.accessBlocked ? '#DC2626' : (targetUser.plan?.status === 'grace' ? '#B45309' : '#16A34A')
                      }}>
                        {targetUser.plan?.accessBlocked ? '🚫 BLOQUEADO POR MOROSIDAD' : (targetUser.plan?.status === 'grace' ? '⏳ EN PERÍODO DE GRACIA' : '✅ ACTIVO AL DÍA')}
                      </span>
                    </div>

                    {targetUser.assignedProjects && targetUser.assignedProjects.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>Proyectos:</span>
                        {targetUser.assignedProjects.map((p: any) => (
                          <span key={p.projectId} style={{
                            background: '#EEECFD',
                            color: '#4B3FDE',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '4px'
                          }}>
                            {p.projectName || p.name || p.projectId}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {targetUser?.plan?.accessBlocked && (
                    <div style={{
                      background: '#FFF5F5',
                      border: '1px solid #FECACA',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '12px',
                      color: '#B91C1C',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <span>⚠️</span>
                      <span>Cliente bloqueado por mora. Al registrar y confirmar este cobro, su acceso al sistema y plataformas será DESBLOQUEADO de inmediato.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Selector de Scope / Proyecto */}
              <div className="f-field" style={{ marginTop: '10px' }}>
                <label>Aplicar cobro a</label>
                <select
                  value={paymentForm.targetScope}
                  onChange={(e) => {
                    const scope = e.target.value;
                    setPaymentForm(prev => {
                      if (scope === 'all') {
                        const rawPrice = Number(targetUser?.plan?.price || 0);
                        const conv = currency === 'USD' ? rawPrice : convert(rawPrice, currency);
                        return {
                          ...prev,
                          targetScope: 'all',
                          amount: String(Math.round(conv * 100) / 100)
                        };
                      } else {
                        const firstPrj = targetUser?.assignedProjects?.[0];
                        const rawPrice = Number(firstPrj?.price || 0);
                        const conv = currency === 'USD' ? rawPrice : convert(rawPrice, currency);
                        return {
                          ...prev,
                          targetScope: 'single',
                          projectId: firstPrj?.projectId || '',
                          amount: String(Math.round(conv * 100) / 100)
                        };
                      }
                    });
                  }}
                >
                  <option value="all">🌟 Todos los proyectos asignados ({format(targetUser?.plan?.price || 0)})</option>
                  <option value="single">🎯 Un proyecto individual</option>
                </select>
              </div>

              {paymentForm.targetScope === 'single' && targetUser?.assignedProjects?.length > 0 && (
                <div className="f-field" style={{ marginTop: '10px' }}>
                  <label>Seleccionar proyecto específico</label>
                  <select
                    value={paymentForm.projectId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      const prj = targetUser.assignedProjects.find(p => p.projectId === pid);
                      const rawPrice = Number(prj?.price || 0);
                      const conv = currency === 'USD' ? rawPrice : convert(rawPrice, currency);
                      setPaymentForm(prev => ({
                        ...prev,
                        projectId: pid,
                        amount: String(Math.round(conv * 100) / 100)
                      }));
                    }}
                  >
                    {targetUser.assignedProjects.map(p => (
                      <option key={p.projectId} value={p.projectId}>
                        {p.projectName || p.name} — {format(p.price || 0)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-grid" style={{ marginTop: '10px' }}>
                <div className="f-field">
                  <label>Monto a cobrar ({activeConfig.symbol} {currency})</label>
                  <input
                    type="number"
                    min="1"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    required
                  />
                </div>

                <div className="f-field">
                  <label>Método de Pago</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                  >
                    <option value="Transferencia Bancaria (Banco BHD)">Transferencia Bancaria (BHD)</option>
                    <option value="Transferencia Bancaria (Banreservas)">Transferencia Bancaria (Banreservas)</option>
                    <option value="Tarjeta de Crédito (Visa/Mastercard)">Tarjeta de Crédito</option>
                    <option value="Efectivo en Caja">Efectivo en Caja</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div className="form-grid" style={{ marginTop: '10px' }}>
                <div className="f-field">
                  <label>No. de Referencia / Comprobante</label>
                  <input
                    type="text"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    placeholder="DEP-884102"
                    required
                  />
                </div>

                <div className="f-field">
                  <label>Período cubierto</label>
                  <input
                    type="text"
                    value={paymentForm.periodCovered}
                    onChange={(e) => setPaymentForm({ ...paymentForm, periodCovered: e.target.value })}
                    placeholder="Septiembre 2026"
                  />
                </div>
              </div>

              <div className="f-field" style={{ marginTop: '10px' }}>
                <label>Notas adicionales</label>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  placeholder="Cobro de mensualidad confirmado por contabilidad"
                />
              </div>

              <div className="panel-footer" style={{ padding: '16px 0 0', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowPaymentModal(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn primary"
                  disabled={submittingPayment}
                >
                  {submittingPayment ? 'Procesando...' : 'Confirmar y Aplicar Pago'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoiceModalUser && (
        <SendInvoiceModal
          isOpen={Boolean(invoiceModalUser)}
          onClose={() => setInvoiceModalUser(null)}
          user={invoiceModalUser}
          onSuccess={() => {
            showToast(`Factura enviada exitosamente a ${invoiceModalUser.email}`);
          }}
        />
      )}
    </div>
  );
}
