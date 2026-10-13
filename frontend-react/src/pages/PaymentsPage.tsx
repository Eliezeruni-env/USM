// ============================================================================
// PaymentsPage.tsx - Control de Pagos y Suscripciones SaaS (Estilo Limpio)
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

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
  IconPlus,
  IconCheck,
  IconX,
  IconAlertCircle,
  IconEye,
  IconDollar,
  IconLock
} from '../components/icons/FeatherIcons';

export default function PaymentsPage() {
  const { format, currency, convert, activeConfig } = useCurrency();
  const [payments, setPayments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'grace' | 'blocked'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modales
  const [selectedPayment, setSelectedPayment] = useState<any | null>(null);
  const [invoiceModalUser, setInvoiceModalUser] = useState<any | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [targetUser, setTargetUser] = useState<any | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'Transferencia Bancaria (Banco BHD)',
    reference: '',
    periodCovered: 'Mes en curso',
    notes: '',
    targetScope: 'all',
    projectId: ''
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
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

  const handleOpenRecordPayment = (user: any = null) => {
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

  const handleSubmitPayment = async (e: React.FormEvent) => {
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
      showToast(`Pago de ${activeConfig.symbol} ${res.amount} ${res.currency || currency} registrado exitosamente.`);
      setShowPaymentModal(false);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Error registrando cobro');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const blockedClients = users.filter(u => u.plan?.accessBlocked || u.plan?.status === 'blocked' || (u.plan?.daysOverdue > 5));
  const graceClients = users.filter(u => u.plan?.status === 'grace' || (u.plan?.daysOverdue > 0 && u.plan?.daysOverdue <= 5));

  const filteredPayments = payments.filter(p => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const match =
        (p.id || '').toLowerCase().includes(q) ||
        (p.userName || '').toLowerCase().includes(q) ||
        (p.companyName || '').toLowerCase().includes(q) ||
        (p.reference || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const totalCollected = payments.reduce((acc, p) => acc + Number(p.amount || 0), 0);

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
            Control de Cobros &amp; Pagos SaaS
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0' }}>
            Registro de cobros recibidos, control de morosidad y reactivación inmediata de licencias.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={loadData}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <IconRefresh size={14} />
            <span>Refrescar</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenRecordPayment()}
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
            <span>Registrar Cobro Manual</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Limpias */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '22px' }}>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '18px 20px' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Total Cobrado Acumulado</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>{format(totalCollected)}</div>
          <div style={{ fontSize: '12px', color: '#16A34A', marginTop: '2px' }}>{payments.length} cobros procesados</div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'grace' ? 'all' : 'grace')}
          style={{
            backgroundColor: statusFilter === 'grace' ? '#FFFBEB' : '#FFFFFF',
            borderRadius: '12px',
            border: statusFilter === 'grace' ? '1.5px solid #F59E0B' : '1px solid #E2E8F0',
            padding: '18px 20px',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#92400E', fontWeight: 600, textTransform: 'uppercase' }}>Período de Gracia (≤ 5 días)</span>
            <span style={{ fontSize: '11px', background: '#FEF3C7', color: '#92400E', padding: '2px 8px', borderRadius: '10px', fontWeight: 700 }}>
              {graceClients.length}
            </span>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#92400E', marginTop: '6px' }}>{graceClients.length} Clientes</div>
          <div style={{ fontSize: '12px', color: '#B45309', marginTop: '2px' }}>Acceso temporal antes de bloqueo</div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'blocked' ? 'all' : 'blocked')}
          style={{
            backgroundColor: statusFilter === 'blocked' ? '#FEF2F2' : '#FFFFFF',
            borderRadius: '12px',
            border: statusFilter === 'blocked' ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
            padding: '18px 20px',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#991B1B', fontWeight: 600, textTransform: 'uppercase' }}>Suspendidos por Mora</span>
            <span style={{ fontSize: '11px', background: '#FEE2E2', color: '#991B1B', padding: '2px 8px', borderRadius: '10px', fontWeight: 700 }}>
              {blockedClients.length}
            </span>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#991B1B', marginTop: '6px' }}>{blockedClients.length} Clientes</div>
          <div style={{ fontSize: '12px', color: '#DC2626', marginTop: '2px' }}>Acceso bloqueado en el login</div>
        </div>
      </div>

      {/* Clientes que requieren atención (Filtrados Limpiamente) */}
      {(statusFilter === 'blocked' || statusFilter === 'grace' || (blockedClients.length > 0 && statusFilter === 'all')) && (
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          padding: '16px 20px',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>
              {statusFilter === 'grace' ? 'Clientes en Período de Gracia' : 'Clientes Bloqueados por Falta de Pago'}
            </span>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                style={{ background: 'none', border: 'none', color: '#4B3FDE', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}
              >
                Ver todos los pagos
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(statusFilter === 'grace' ? graceClients : blockedClients).slice(0, 4).map(c => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0'
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>
                    {c.fullName || c.userName} <span style={{ color: '#64748B', fontWeight: 400 }}>({c.companyName || 'Sin Empresa'})</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                    Plan {c.plan?.name || 'SaaS'} • Adeuda: <strong>${c.plan?.amountOwed || c.plan?.price || 79} USD</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenRecordPayment(c)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#16A34A',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <IconDollar size={13} />
                  <span>Cobrar y Reactivar</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Buscador y Tabla de Transacciones */}
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        padding: '14px 18px',
        marginBottom: '14px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <input
            type="text"
            placeholder="Buscar por ID, cliente o referencia..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '7px 12px 7px 30px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12.5px', outline: 'none', boxSizing: 'border-box' }}
          />
          <div style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}>
            <IconSearch size={14} />
          </div>
        </div>

        <div style={{ fontSize: '12.5px', color: '#64748B' }}>
          Mostrando <strong>{filteredPayments.length}</strong> pagos
        </div>
      </div>

      {/* Tabla Limpia */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#64748B', fontSize: '11.5px', textTransform: 'uppercase' }}>
              <th style={{ padding: '12px 16px' }}>Recibo / ID</th>
              <th style={{ padding: '12px 16px' }}>Cliente</th>
              <th style={{ padding: '12px 16px' }}>Plan</th>
              <th style={{ padding: '12px 16px' }}>Método / Ref</th>
              <th style={{ padding: '12px 16px' }}>Fecha</th>
              <th style={{ padding: '12px 16px' }}>Monto</th>
              <th style={{ padding: '12px 16px' }}>Estado</th>
              <th style={{ padding: '12px 16px', textAlign: 'center' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                  No se encontraron pagos registrados.
                </td>
              </tr>
            ) : (
              filteredPayments
                .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                .map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 16px', fontFamily: 'JetBrains Mono', fontSize: '12px', fontWeight: 600, color: '#4B3FDE' }}>
                      {p.id}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{p.userName}</div>
                      <div style={{ fontSize: '11.5px', color: '#64748B' }}>{p.companyName}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: '11.5px', background: '#F1F5F9', color: '#334155', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                        {p.planName}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#475569', fontSize: '12px' }}>
                      <div>{p.method}</div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', fontFamily: 'JetBrains Mono' }}>{p.reference}</div>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748B', fontSize: '12px' }}>
                      {new Date(p.paymentDate).toLocaleDateString('es-DO', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0F172A' }}>
                      {format(p.amount)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: '11px', background: '#DCFCE7', color: '#166534', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
                        Pagado
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedPayment(p)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          background: '#FFFFFF',
                          color: '#334155',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <IconEye size={12} />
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

      {/* Modal Registrar Cobro Manual */}
      {showPaymentModal && targetUser && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px' }}
          onClick={(e) => e.target === e.currentTarget && !submittingPayment && setShowPaymentModal(false)}
        >
          <div style={{ width: '100%', maxWidth: '460px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: 0 }}>Registrar Cobro de Suscripción</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>Cliente: {targetUser.fullName || targetUser.userName}</p>
              </div>
              <button type="button" onClick={() => setShowPaymentModal(false)} disabled={submittingPayment} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}>
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} style={{ padding: '20px 22px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Monto Recibido ({currency}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '14px', fontWeight: 700, outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Método de Pago</label>
                <select
                  value={paymentForm.method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', backgroundColor: '#FFFFFF' }}
                >
                  <option value="Transferencia Bancaria (Banco BHD)">Transferencia Bancaria (Banco BHD)</option>
                  <option value="Transferencia Banreservas">Transferencia Banreservas</option>
                  <option value="Tarjeta de Crédito (Visa / Mastercard)">Tarjeta de Crédito (Visa / Mastercard)</option>
                  <option value="Efectivo / Caja">Efectivo / Caja</option>
                </select>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Número de Referencia / Comprobante</label>
                <input
                  type="text"
                  placeholder="ej. DEP-98214"
                  value={paymentForm.reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Notas de Registro</label>
                <input
                  type="text"
                  placeholder="Detalles adicionales..."
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12.5px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setShowPaymentModal(false)} disabled={submittingPayment} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '13px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={submittingPayment} style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#4B3FDE', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: submittingPayment ? 'not-allowed' : 'pointer' }}>
                  {submittingPayment ? 'Registrando...' : 'Confirmar Cobro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detalle de Recibo */}
      {selectedPayment && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px' }}
          onClick={(e) => e.target === e.currentTarget && setSelectedPayment(null)}
        >
          <div style={{ width: '100%', maxWidth: '440px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#16A34A', background: '#DCFCE7', padding: '2px 8px', borderRadius: '10px' }}>
                  PAGO VERIFICADO
                </span>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0F172A', margin: '6px 0 0' }}>
                  Recibo {selectedPayment.id}
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedPayment(null)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}>
                <IconX size={16} />
              </button>
            </div>

            <div style={{ backgroundColor: '#F8FAFC', borderRadius: '10px', padding: '14px', border: '1px solid #E2E8F0', marginBottom: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div>
                <span style={{ color: '#64748B', fontSize: '12px', display: 'block' }}>Cliente:</span>
                <strong style={{ color: '#0F172A' }}>{selectedPayment.userName}</strong> ({selectedPayment.companyName})
              </div>
              <div>
                <span style={{ color: '#64748B', fontSize: '12px', display: 'block' }}>Plan y Período:</span>
                <span style={{ color: '#0F172A' }}>{selectedPayment.planName} • {selectedPayment.periodCovered || 'Período regular'}</span>
              </div>
              <div>
                <span style={{ color: '#64748B', fontSize: '12px', display: 'block' }}>Método &amp; Referencia:</span>
                <span style={{ color: '#0F172A' }}>{selectedPayment.method} (Ref: {selectedPayment.reference})</span>
              </div>
              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, color: '#0F172A' }}>Monto Pagado:</span>
                <span style={{ fontSize: '18px', fontWeight: 800, color: '#16A34A' }}>{format(selectedPayment.amount)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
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
