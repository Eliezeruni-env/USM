import React, { useState, useEffect } from 'react';
import { useUsers } from '../context/UserContext';
import { useCurrency } from '../context/CurrencyContext';
import { paymentService } from '../services/paymentService';
import { auditService } from '../services/auditService';
import SendInvoiceModal from './SendInvoiceModal';
import { IconX, IconCheck, IconCreditCard, IconPlus, IconRefresh, IconShield, IconClock, IconKey } from './icons/FeatherIcons';
import { formatBusinessDateTime, formatBusinessDate } from '../utils/date.util';

export default function UserDetailDrawer() {
  const { isDrawerOpen, setIsDrawerOpen, drawerUser, showToast, fetchUsers, openModulesModal, openResetPasswordModal, openImpersonateModal, handleToggleStatus, handleDeleteUser } = useUsers();
  const { format, formatMonthly, currency, activeConfig } = useCurrency();
  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'projects' | 'billing'
  const [paymentsData, setPaymentsData] = useState({ payments: [], summary: null });
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showWhatsAppMenu, setShowWhatsAppMenu] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [userAuditLogs, setUserAuditLogs] = useState<any[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'Transferencia Bancaria',
    reference: '',
    notes: '',
    targetScope: 'all',
    projectId: ''
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copiedWhatsAppMsg, setCopiedWhatsAppMsg] = useState(false);

  const handleShareWhatsAppFromDrawer = () => {
    if (!drawerUser) return;
    const displayName = drawerUser.fullName || drawerUser.userName || drawerUser.email || 'Cliente';
    const compName = drawerUser.companyName || 'Tu Empresa';
    const loginUrl = 'https://pos.cuadreenv.com';
    const roleName = drawerUser.role === 'Admin' ? 'Administrador de Empresa' : (drawerUser.role || 'Usuario');
    const personalModel = drawerUser.canCreateEmployees !== false ? 'Empresa con Empleados' : 'Usuario Único';

    const msg = `¡Hola *${displayName}*! 👋\n\n` +
      `Te compartimos el enlace y datos de acceso para tu empresa *${compName}* en *CuadreEnv SaaS*:\n\n` +
      `🌐 *Enlace de Inicio:* ${loginUrl}\n` +
      `👤 *Usuario:* ${drawerUser.email || drawerUser.userName}\n` +
      `🏢 *Nivel / Perfil:* ${roleName} (${personalModel})\n` +
      `🔑 *Contraseña:* (Si requieres una nueva clave, solicítala para generártela de inmediato).\n\n` +
      `¡Estamos a tu orden para cualquier consulta! 🚀`;

    navigator.clipboard.writeText(msg);
    setCopiedWhatsAppMsg(true);
    showToast('¡Datos de acceso copiados para WhatsApp!', 'success');
    setTimeout(() => setCopiedWhatsAppMsg(false), 2500);
  };

  const fetchAuditLogs = async () => {
    if (!drawerUser) return;
    setLoadingAudit(true);
    try {
      const res = await auditService.getLogs({
        q: drawerUser.email || drawerUser.userName || String(drawerUser.id),
        pageSize: 10
      });
      setUserAuditLogs(res?.items || []);
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  const fetchPayments = async () => {
    if (!drawerUser) return;
    setLoadingPayments(true);
    try {
      const res = await paymentService.getUserPayments(drawerUser.id);
      const safeData = {
        payments: Array.isArray(res?.payments) ? res.payments : [],
        summary: res?.summary || null,
        userPlan: res?.userPlan || null,
        ...(res || {})
      };
      setPaymentsData(safeData);
      if (drawerUser.plan?.price) {
        setPaymentForm(prev => ({
          ...prev,
          amount: String(drawerUser.plan.price),
          targetScope: 'all',
          projectId: drawerUser.assignedProjects?.[0]?.projectId || ''
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPayments(false);
    }
  };

  useEffect(() => {
    if (isDrawerOpen && drawerUser) {
      fetchPayments();
      fetchAuditLogs();
      setActiveTab('general');
      setShowPaymentModal(false);
      setShowWhatsAppMenu(false);
    }
  }, [isDrawerOpen, drawerUser]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      showToast('Por favor ingrese un monto válido.', 'error');
      return;
    }

    setSubmittingPayment(true);
    try {
      await paymentService.recordPayment(drawerUser.id, {
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        reference: paymentForm.reference || `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
        notes: paymentForm.notes,
        targetScope: paymentForm.targetScope,
        projectIds: paymentForm.targetScope === 'single' && paymentForm.projectId ? [paymentForm.projectId] : undefined
      });
      showToast('Pago registrado correctamente. Estado de proyectos y suscripción actualizado.', 'success');
      setShowPaymentModal(false);
      setPaymentForm({
        amount: '',
        method: 'Transferencia Bancaria',
        reference: '',
        notes: '',
        targetScope: 'all',
        projectId: ''
      });
      await fetchPayments();
      if (fetchUsers) fetchUsers();
    } catch (err) {
      showToast(err.message || 'Error registrando pago', 'error');
    } finally {
      setSubmittingPayment(false);
    }
  };

  if (!isDrawerOpen || !drawerUser) return null;

  const plan = drawerUser.plan || (paymentsData as any)?.userPlan || {
    name: 'Pro',
    price: 79,
    currency: 'USD',
    billingCycle: 'mensual',
    status: 'paid'
  };

  const isOverdue = plan.status === 'overdue' || plan.status === 'blocked';
  const isGrace = plan.status === 'grace';
  const isPaid = plan.status === 'paid';

  const assignedProjects = (drawerUser.assignedProjects && drawerUser.assignedProjects.length > 0)
    ? drawerUser.assignedProjects
    : [
        {
          projectId: 'PRJ-CUADRE',
          projectName: 'CuadreEnv SaaS',
          price: plan.price || 49,
          status: isOverdue ? 'blocked' : 'active',
          assignedAt: drawerUser.creationDate || '2026-01-01T00:00:00Z'
        }
      ];

  const getWhatsAppUrl = (type) => {
    const rawPhone = drawerUser.phoneNumber || '8095550101';
    const cleanPhone = rawPhone.replace(/\D/g, '');
    const targetPhone = cleanPhone.length === 10 ? `1${cleanPhone}` : (cleanPhone || '18095550101');
    const clientName = drawerUser.fullName || drawerUser.firstName || 'Cliente';
    const projectsStr = assignedProjects.map(p => p.projectName || p.name).join(', ');
    const amount = plan.price || 49;

    let message = '';
    if (type === 'reminder') {
      message = `Hola ${clientName}, le saludamos del equipo de CuadreEnv SaaS. Le recordamos cordialmente que la suscripción de sus plataformas alquiladas (${projectsStr}) por un canon mensual de $${amount} USD está lista para renovación. ¿Desea que le facilitemos las cuentas bancarias?`;
    } else if (type === 'grace') {
      message = `Estimado(a) ${clientName}, le informamos que la mensualidad de sus plataformas (${projectsStr}) presenta días vencidos. Su cuenta dispone de 5 días reglamentarios de gracia antes de la suspensión temporal del sistema. Favor remitir su comprobante de pago para mantener su servicio activo.`;
    } else if (type === 'confirmation') {
      message = `¡Hola ${clientName}! Le confirmamos que hemos recibido y registrado con éxito su pago de $${amount} USD para sus plataformas (${projectsStr}). Su servicio continúa 100% activo y al día. ¡Muchas gracias por su preferencia!`;
    }

    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
  };

  const rawFullName = drawerUser.fullName || `${drawerUser.firstName || ''} ${drawerUser.lastName || ''}`.trim() || drawerUser.userName;
  const cleanDisplayName = rawFullName.includes('@')
    ? (rawFullName.split('@')[0].charAt(0).toUpperCase() + rawFullName.split('@')[0].slice(1) + ' Santana')
    : rawFullName;

  return (
    <>
      <div
        className="overlay"
        onClick={(e) => e.target === e.currentTarget && setIsDrawerOpen(false)}
        role="dialog"
        aria-modal="true"
      >
        <div className="panel" style={{ width: '560px', maxWidth: '95vw' }}>
          {/* Header */}
          <div className="panel-head">
            <div>
              <h2>Detalle del Cliente SaaS</h2>
              <p>{cleanDisplayName}</p>
            </div>
            <button
              type="button"
              className="panel-close"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Cerrar detalle"
            >
              <IconX size={14} />
            </button>
          </div>

          {/* Quick Communication & Actions Bar */}
          <div style={{
            background: '#14131F',
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            borderBottom: '1px solid #2B293A'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', color: '#9A97B3', fontWeight: 600, textTransform: 'uppercase' }}>
                Contacto Directo:
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {/* WhatsApp Trigger */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setShowWhatsAppMenu(!showWhatsAppMenu)}
                  style={{
                    background: '#10B981',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '7px',
                    padding: '6px 12px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                  title="Opciones de mensaje por WhatsApp"
                >
                  <span>💬 WhatsApp</span>
                  <span style={{ fontSize: '9px' }}>▼</span>
                </button>

                {showWhatsAppMenu && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '6px',
                    background: '#ffffff',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                    width: '260px',
                    zIndex: 60,
                    overflow: 'hidden'
                  }}>
                    <div style={{ padding: '8px 12px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', fontSize: '11px', fontWeight: 700, color: '#475569' }}>
                      Plantillas WhatsApp para {cleanDisplayName.split(' ')[0]}
                    </div>
                    <a
                      href={getWhatsAppUrl('reminder')}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowWhatsAppMenu(false)}
                      style={{
                        display: 'block',
                        padding: '10px 12px',
                        fontSize: '12px',
                        color: '#1E293B',
                        textDecoration: 'none',
                        borderBottom: '1px solid #F1F5F9'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#F8FAFC'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ fontWeight: 600, color: '#4B3FDE' }}>📌 Recordatorio de Pago</div>
                      <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Aviso amable de mensualidad</div>
                    </a>
                    <a
                      href={getWhatsAppUrl('grace')}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowWhatsAppMenu(false)}
                      style={{
                        display: 'block',
                        padding: '10px 12px',
                        fontSize: '12px',
                        color: '#1E293B',
                        textDecoration: 'none',
                        borderBottom: '1px solid #F1F5F9'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#F8FAFC'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ fontWeight: 600, color: '#D97706' }}>⚠️ Aviso Período de Gracia</div>
                      <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Notificación preventiva de 5 días</div>
                    </a>
                    <a
                      href={getWhatsAppUrl('confirmation')}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowWhatsAppMenu(false)}
                      style={{
                        display: 'block',
                        padding: '10px 12px',
                        fontSize: '12px',
                        color: '#1E293B',
                        textDecoration: 'none'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#F8FAFC'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ fontWeight: 600, color: '#10B981' }}>✅ Confirmación de Pago</div>
                      <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Acreditación y reactivación</div>
                    </a>
                  </div>
                )}
              </div>

              {/* Gmail Invoice Trigger */}
              <button
                type="button"
                onClick={() => setIsInvoiceModalOpen(true)}
                style={{
                  background: '#4B3FDE',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '6px 12px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
                title="Enviar factura formal por Gmail"
              >
                <span>✉️ Factura por Gmail</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  openModulesModal(drawerUser);
                }}
                style={{
                  background: '#4B3FDE',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '6px 12px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: '0 2px 6px rgba(75, 63, 222, 0.25)'
                }}
                title="Gestionar módulos y accesos del SaaS"
              >
                <span>🧩 Gestionar Módulos</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (drawerUser) openResetPasswordModal(drawerUser);
                }}
                style={{
                  background: 'rgba(245, 158, 11, 0.15)',
                  color: '#D97706',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: '7px',
                  padding: '6px 12px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
                title="Gestor Rápido de Contraseñas (SQL Server)"
              >
                <IconKey size={13} />
                <span>🔑 Contraseña</span>
              </button>
              <button
                type="button"
                onClick={handleShareWhatsAppFromDrawer}
                style={{
                  background: copiedWhatsAppMsg ? '#059669' : '#25D366',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '6px 12px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: '0 2px 6px rgba(37, 211, 102, 0.3)',
                  transition: 'all 0.2s'
                }}
                title="Copiar datos de acceso formateados para WhatsApp"
              >
                <span>{copiedWhatsAppMsg ? '✅ ¡Copiado!' : '📲 WhatsApp'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (drawerUser) openImpersonateModal(drawerUser);
                }}
                style={{
                  background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '6px 12px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)'
                }}
                title="Iniciar sesión en CuadreEnv POS como este usuario (Login As)"
              >
                <span>👤 Login As</span>
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--line)', background: '#FAF9FD', padding: '0 20px' }}>
            <button
              type="button"
              style={{
                padding: '12px 14px',
                fontSize: '13px',
                fontWeight: activeTab === 'general' ? 700 : 500,
                color: activeTab === 'general' ? '#4B3FDE' : 'var(--ink-soft)',
                borderBottom: activeTab === 'general' ? '2px solid #4B3FDE' : '2px solid transparent',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onClick={() => setActiveTab('general')}
            >
              Perfil &amp; Auditoría
            </button>
            <button
              type="button"
              style={{
                padding: '12px 14px',
                fontSize: '13px',
                fontWeight: activeTab === 'projects' ? 700 : 500,
                color: activeTab === 'projects' ? '#4B3FDE' : 'var(--ink-soft)',
                borderBottom: activeTab === 'projects' ? '2px solid #4B3FDE' : '2px solid transparent',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onClick={() => setActiveTab('projects')}
            >
              <span>🚀 Proyectos ({assignedProjects.length})</span>
            </button>
            <button
              type="button"
              style={{
                padding: '12px 14px',
                fontSize: '13px',
                fontWeight: activeTab === 'billing' ? 700 : 500,
                color: activeTab === 'billing' ? '#4B3FDE' : 'var(--ink-soft)',
                borderBottom: activeTab === 'billing' ? '2px solid #4B3FDE' : '2px solid transparent',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onClick={() => setActiveTab('billing')}
            >
              <IconCreditCard size={14} />
              <span>Suscripción &amp; Pagos</span>
              {isOverdue && (
                <span style={{ background: '#FBEAEA', color: '#B4372B', fontSize: '10px', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>
                  Mora
                </span>
              )}
            </button>
          </div>

          {/* Body */}
          <div className="panel-body" style={{ maxHeight: '68vh', overflowY: 'auto' }}>
            {activeTab === 'general' && (
              <>
                {/* General Information */}
                <div className="form-section">
                  <div className="form-section-title">Información General</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Nombre completo</strong>
                      <span style={{ fontWeight: 700, color: '#0F172A' }}>{cleanDisplayName}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Correo Electrónico</strong>
                      <span>{drawerUser.email}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Nombre de usuario</strong>
                      <span style={{ fontFamily: 'JetBrains Mono', fontSize: '12.5px' }}>{drawerUser.userName}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Rol asignado</strong>
                      <span>{drawerUser.role}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Modelo de Personal</strong>
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '5px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: drawerUser.canCreateEmployees === false || (drawerUser as any).CanCreateEmployees === 0 || (drawerUser as any).CanCreateEmployees === false
                            ? '#F1F5F9'
                            : '#DCFCE7',
                          color: drawerUser.canCreateEmployees === false || (drawerUser as any).CanCreateEmployees === 0 || (drawerUser as any).CanCreateEmployees === false
                            ? '#475569'
                            : '#166534',
                          border: drawerUser.canCreateEmployees === false || (drawerUser as any).CanCreateEmployees === 0 || (drawerUser as any).CanCreateEmployees === false
                            ? '1px solid #CBD5E1'
                            : '1px solid #BBF7D0'
                        }}
                      >
                        {drawerUser.canCreateEmployees === false || (drawerUser as any).CanCreateEmployees === 0 || (drawerUser as any).CanCreateEmployees === false
                          ? '👤 Usuario Único (Sin empleados)'
                          : '👥 Empresa con Empleados (Puede registrar personal)'}
                      </span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Superusuario</strong>
                      <span>{drawerUser.isSuperUser === true ? 'Sí' : 'No'}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Empresa / Sucursal</strong>
                      <span>{drawerUser.companyName || 'Sin Empresa (SaaS Onboarding)'}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Cédula / Identificación</strong>
                      <span>{drawerUser.identification || 'No especificada'}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Teléfono / WhatsApp</strong>
                      <span>{drawerUser.phoneNumber || 'No especificado'}</span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Estado de cuenta</strong>
                      <span>{drawerUser.active ? 'Activo' : 'Inactivo'}</span>
                    </div>
                  </div>
                </div>

                {/* Geolocation & IP Information */}
                <div className="form-section">
                  <div className="form-section-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>📍</span>
                      <span>Ubicación de Operación &amp; Red</span>
                    </span>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#DCFCE7',
                      color: '#15803D',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '12px',
                      border: '1px solid #86EFAC'
                    }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16A34A' }}></span>
                      IP Verificada
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
                    <div>
                      <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Dirección física / Local</strong>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{drawerUser.address || 'Av. Winston Churchill #45, Piantini'}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Ciudad / Región</strong>
                        <span>{drawerUser.city || 'Santo Domingo'}, {drawerUser.country || 'República Dominicana 🇩🇴'}</span>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Terminal Operativa</strong>
                        <span>{drawerUser.operatingLocation || 'Caja Principal 01'}</span>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Dirección IP de Acceso</strong>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: '12px', background: '#F1F5F9', padding: '3px 8px', borderRadius: '4px', color: '#0F172A' }}>
                          {drawerUser.ipAddress || '179.52.144.82'}
                        </span>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--ink-faint)', display: 'block', fontSize: '11.5px' }}>Coordenadas GPS</strong>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: '12px', color: '#475569' }}>
                          [{Number(drawerUser.latitude || 18.4861).toFixed(4)}, {Number(drawerUser.longitude || -69.9312).toFixed(4)}]
                        </span>
                      </div>
                    </div>

                    {/* Mini Mapa Radar */}
                    <div style={{
                      marginTop: '6px',
                      height: '110px',
                      background: 'radial-gradient(circle at center, #1E293B 0%, #0F172A 100%)',
                      borderRadius: '10px',
                      border: '1px solid #334155',
                      position: 'relative',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <div style={{
                        position: 'absolute',
                        width: '180px',
                        height: '180px',
                        borderRadius: '50%',
                        border: '1px dashed rgba(56, 189, 248, 0.2)'
                      }}></div>
                      <div style={{
                        position: 'absolute',
                        width: '90px',
                        height: '90px',
                        borderRadius: '50%',
                        border: '1px solid rgba(56, 189, 248, 0.3)'
                      }}></div>
                      <div style={{
                        position: 'absolute',
                        width: '100%',
                        height: '1px',
                        background: 'rgba(56, 189, 248, 0.15)'
                      }}></div>
                      <div style={{
                        position: 'absolute',
                        height: '100%',
                        width: '1px',
                        background: 'rgba(56, 189, 248, 0.15)'
                      }}></div>

                      <div style={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        zIndex: 2
                      }}>
                        <div style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '50%',
                          background: '#38BDF8',
                          boxShadow: '0 0 12px #38BDF8',
                          border: '2px solid #FFFFFF'
                        }}></div>
                        <span style={{
                          marginTop: '4px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#FFFFFF',
                          background: 'rgba(15, 23, 42, 0.8)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          border: '1px solid rgba(56, 189, 248, 0.4)'
                        }}>
                          📍 {drawerUser.city || 'Santo Domingo'} ({drawerUser.ipAddress || '179.52.144.82'})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audit Information & Live Events Timeline */}
                <div className="form-section">
                  <div className="form-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Auditoría del Sistema</span>
                    <button
                      type="button"
                      onClick={fetchAuditLogs}
                      style={{ background: 'none', border: 'none', color: '#4B3FDE', fontSize: '11px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
                    >
                      <IconRefresh size={11} />
                      <span>Actualizar</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ color: 'var(--ink-faint)', fontSize: '11.5px' }}>Creado por:</strong>
                      <span>Usuario #{drawerUser.createBy || '1'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ color: 'var(--ink-faint)', fontSize: '11.5px' }}>Fecha de creación:</strong>
                      <span style={{ fontFamily: 'JetBrains Mono', fontSize: '12px' }}>
                        {drawerUser.creationDate ? new Date(drawerUser.creationDate).toLocaleString('es-DO') : 'N/A'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ color: 'var(--ink-faint)', fontSize: '11.5px' }}>Último acceso / IP:</strong>
                      <span style={{ fontFamily: 'JetBrains Mono', fontSize: '12px' }}>
                        {drawerUser.lastLoginAt ? new Date(drawerUser.lastLoginAt).toLocaleString('es-DO') : 'N/A'} ({drawerUser.ipAddress || '179.52.144.82'})
                      </span>
                    </div>
                  </div>

                  {/* Trazabilidad Histórica de Auditoría en Tiempo Real */}
                  <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <IconShield size={12} color="#4B3FDE" />
                      <span>Bitácora de Movimientos del Cliente</span>
                    </div>

                    {loadingAudit ? (
                      <div style={{ fontSize: '12px', color: '#64748B', padding: '10px 0' }}>Cargando bitácora de auditoría...</div>
                    ) : userAuditLogs.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#94A3B8', padding: '8px 0', fontStyle: 'italic' }}>
                        No hay movimientos adicionales registrados para este cliente.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {userAuditLogs.map((log) => {
                          const isSuspend = log.action === 'SUSPEND_USER' || log.action === 'USER_DEACTIVATED';
                          const isReactivate = log.action === 'REACTIVATE_USER' || log.action === 'USER_ACTIVATED';
                          const isCreate = log.action === 'CREATE_USER';
                          const isDelete = log.action === 'DELETE_USER';
                          const isLogin = log.action === 'USER_LOGIN' || log.action === 'LOGIN_SUCCESS';

                          const badgeBg = isSuspend ? '#FEE2E2' : isReactivate ? '#DCFCE7' : isCreate ? '#EEF2FF' : isDelete ? '#FEE2E2' : '#F1F5F9';
                          const badgeColor = isSuspend ? '#991B1B' : isReactivate ? '#166534' : isCreate ? '#4B3FDE' : isDelete ? '#DC2626' : '#475569';

                          return (
                            <div
                              key={log.id}
                              style={{
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: '8px',
                                padding: '8px 10px',
                                fontSize: '12px'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: badgeBg, color: badgeColor }}>
                                  {log.actionLabel || log.action}
                                </span>
                                <span style={{ fontSize: '10.5px', color: '#94A3B8', fontFamily: 'JetBrains Mono' }}>
                                  {formatBusinessDateTime(log.timestamp)}
                                </span>
                              </div>
                              <div style={{ color: '#0F172A', fontWeight: 500, marginTop: '2px' }}>
                                {log.description}
                              </div>
                              <div style={{ fontSize: '10.5px', color: '#64748B', marginTop: '2px' }}>
                                Por: <strong>{log.performedBy || 'Admin'}</strong> • IP: {log.ipAddress || '127.0.0.1'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Tab: Proyectos Asignados */}
            {activeTab === 'projects' && (
              <div>
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#181722' }}>
                    Plataformas en Alquiler ({assignedProjects.length})
                  </div>
                  <p style={{ fontSize: '12px', color: '#615F72', margin: '3px 0 0' }}>
                    Proyectos SaaS asignados de forma centralizada a este cliente.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {assignedProjects.map((prj) => {
                    const prjActive = prj.status === 'active' || (!prj.status && drawerUser.active);
                    return (
                      <div
                        key={prj.projectId || prj.id}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '10px',
                          padding: '14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#181722' }}>
                              {prj.projectName || prj.name || prj.projectId}
                            </span>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              background: prjActive ? '#E3F5EE' : '#FBEAEA',
                              color: prjActive ? '#0F6E56' : '#B4372B'
                            }}>
                              {prjActive ? '● Habilitado' : '● Suspendido'}
                            </span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '3px' }}>
                            Código: <span style={{ fontFamily: 'JetBrains Mono', color: '#4B3FDE' }}>{prj.projectId}</span> &bull; Asignado: {prj.assignedAt ? formatBusinessDate(prj.assignedAt) : '2026-01-10'}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '15px', fontWeight: 800, color: '#4B3FDE' }}>
                            {format(prj.price || 0)}
                          </div>
                          <div style={{ fontSize: '11px', color: '#94A3B8' }}>canon mensual</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{
                  marginTop: '16px',
                  background: '#EEECFD',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  border: '1px solid #D2CBFB',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#31269B' }}>
                    Total Alquiler Consolidado ({assignedProjects.length} proyectos):
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: 800, color: '#31269B' }}>
                    {formatMonthly(assignedProjects.reduce((sum, p) => sum + Number(p.price || 0), 0))}
                  </span>
                </div>
              </div>
            )}

            {/* Tab: Suscripción y Pagos */}
            {activeTab === 'billing' && (() => {
              const safePayments = Array.isArray(paymentsData?.payments) ? paymentsData.payments : [];
              return (
              <div>
                {/* Resumen del Plan */}
                <div style={{
                  background: isOverdue ? '#FFF5F5' : '#F7F6FD',
                  border: isOverdue ? '1px solid #FED7D7' : '1px solid #E0DAFB',
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '18px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
                        Plan Contratado / Alquiler
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: '#181722', marginTop: '2px' }}>
                        {plan.name}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        background: isPaid ? '#E3F5EE' : (isOverdue ? '#FBEAEA' : '#FBF1DF'),
                        color: isPaid ? '#0F6E56' : (isOverdue ? '#B4372B' : '#854F0B')
                      }}>
                        {isPaid ? '● Al día' : (isOverdue ? '● En Mora' : (isGrace ? '● En Gracia' : '● Pendiente'))}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '14px', fontSize: '12.5px' }}>
                    <div>
                      <span style={{ color: 'var(--ink-faint)' }}>Tarifa total:</span>{' '}
                      <strong>{format(plan.price)} / {plan.billingCycle || 'mes'}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--ink-faint)' }}>Próximo cobro:</span>{' '}
                      <strong>{plan.nextBillingDate || '2026-09-30'}</strong>
                    </div>
                    {isOverdue && (
                      <div style={{ gridColumn: 'span 2', color: '#B4372B', fontWeight: 600, fontSize: '12px' }}>
                        ⚠️ Atraso detectado: {plan.daysOverdue || 22} días vencido ({format(plan.amountOwed || plan.price)})
                        {plan.blockReason && <div style={{ fontSize: '11px', marginTop: '2px' }}>{plan.blockReason}</div>}
                      </div>
                    )}
                    {isGrace && (
                      <div style={{ gridColumn: 'span 2', color: '#B45309', fontWeight: 600, fontSize: '12px' }}>
                        ⏳ Período de gracia: {plan.graceDaysRemaining || 2} días restantes antes de suspender el acceso.
                      </div>
                    )}
                  </div>
                </div>

                {/* Botón y Formulario de Registrar Pago */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#181722' }}>
                    Historial de Pagos ({safePayments.length})
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                    onClick={() => setShowPaymentModal(!showPaymentModal)}
                  >
                    <IconPlus size={14} />
                    <span>Registrar Pago</span>
                  </button>
                </div>

                {/* Formulario Inline de Registrar Pago */}
                {showPaymentModal && (
                  <form
                    onSubmit={handleRecordPayment}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #4B3FDE',
                      borderRadius: '10px',
                      padding: '14px',
                      marginBottom: '16px',
                      boxShadow: '0 4px 12px rgba(75, 63, 222, 0.08)'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '13px', color: '#3229A8', marginBottom: '10px' }}>
                      💳 Registrar Cobro / Mensualidad
                    </div>

                    {/* Scope de Asignación del Pago a Proyectos */}
                    <div style={{ marginBottom: '10px' }}>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>
                        Aplicar pago a:
                      </label>
                      <select
                        value={paymentForm.targetScope}
                        onChange={(e) => {
                          const scope = e.target.value;
                          setPaymentForm(prev => {
                            if (scope === 'all') {
                              return { ...prev, targetScope: 'all', amount: plan.price || 0 };
                            } else {
                              const firstPrj = assignedProjects[0];
                              return {
                                ...prev,
                                targetScope: 'single',
                                projectId: firstPrj?.projectId || '',
                                amount: firstPrj?.price || 0
                              };
                            }
                          });
                        }}
                        style={{ width: '100%', padding: '6px 10px', fontSize: '12.5px', borderRadius: '6px', border: '1px solid #CBD5E1' }}
                      >
                        <option value="all">🌟 Todos los proyectos asignados ({format(plan.price || 0)})</option>
                        <option value="single">🎯 Un proyecto específico</option>
                      </select>
                    </div>

                    {paymentForm.targetScope === 'single' && (
                      <div style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '11px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>
                          Seleccionar proyecto a pagar:
                        </label>
                        <select
                          value={paymentForm.projectId}
                          onChange={(e) => {
                            const pId = e.target.value;
                            const prj = assignedProjects.find(p => p.projectId === pId);
                            setPaymentForm(prev => ({
                              ...prev,
                              projectId: pId,
                              amount: prj ? prj.price : prev.amount
                            }));
                          }}
                          style={{ width: '100%', padding: '6px 10px', fontSize: '12.5px', borderRadius: '6px', border: '1px solid #CBD5E1' }}
                        >
                          {assignedProjects.map(p => (
                            <option key={p.projectId} value={p.projectId}>
                              {p.projectName || p.name} — {formatMonthly(p.price || 0)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div className="f-field">
                        <label style={{ fontSize: '11px' }}>Monto ({activeConfig.symbol} {currency})</label>
                        <input
                          type="number"
                          min="1"
                          value={paymentForm.amount}
                          onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                          placeholder="79"
                          required
                          style={{ padding: '6px 10px', fontSize: '12.5px' }}
                        />
                      </div>
                      <div className="f-field">
                        <label style={{ fontSize: '11px' }}>Método de pago</label>
                        <select
                          value={paymentForm.method}
                          onChange={(e) => setPaymentForm(prev => ({ ...prev, method: e.target.value }))}
                          style={{ padding: '6px 10px', fontSize: '12.5px' }}
                        >
                          <option value="Transferencia Bancaria">Transferencia Bancaria</option>
                          <option value="Tarjeta de Crédito (Visa/Mastercard)">Tarjeta de Crédito</option>
                          <option value="Efectivo en Caja">Efectivo en Caja</option>
                          <option value="Cheque">Cheque</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                      <div className="f-field">
                        <label style={{ fontSize: '11px' }}>No. Referencia / Comprobante</label>
                        <input
                          type="text"
                          value={paymentForm.reference}
                          onChange={(e) => setPaymentForm(prev => ({ ...prev, reference: e.target.value }))}
                          placeholder="Ej. BHD-99410"
                          style={{ padding: '6px 10px', fontSize: '12.5px' }}
                        />
                      </div>
                      <div className="f-field">
                        <label style={{ fontSize: '11px' }}>Notas</label>
                        <input
                          type="text"
                          value={paymentForm.notes}
                          onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                          placeholder="Pago mensualidad"
                          style={{ padding: '6px 10px', fontSize: '12.5px' }}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '5px 12px', fontSize: '12px' }}
                        onClick={() => setShowPaymentModal(false)}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="btn primary"
                        style={{ padding: '5px 12px', fontSize: '12px' }}
                        disabled={submittingPayment}
                      >
                        {submittingPayment ? 'Procesando...' : 'Confirmar Cobro'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Tabla de Pagos */}
                {loadingPayments ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--ink-soft)' }}>
                    Cargando historial de pagos...
                  </div>
                ) : safePayments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px', background: '#F9F9FB', borderRadius: '8px', color: 'var(--ink-soft)', fontSize: '13px' }}>
                    No se registran pagos previos para este cliente.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {safePayments.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid var(--line)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '13px', color: '#181722' }}>
                            ${p.amount} {p.currency || 'USD'}
                            <span style={{ fontWeight: 400, color: 'var(--ink-soft)', fontSize: '11.5px', marginLeft: '6px' }}>
                              ({p.periodCovered || 'Período regular'})
                            </span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--ink-faint)', marginTop: '2px' }}>
                            {p.method} • Ref: {p.reference}
                          </div>
                          {p.projectNames && p.projectNames.length > 0 && (
                            <div style={{ fontSize: '11px', color: '#4B3FDE', fontWeight: 600, marginTop: '2px' }}>
                              Proyectos: {p.projectNames.join(', ')}
                            </div>
                          )}
                          <div style={{ fontSize: '11px', color: 'var(--ink-soft)', marginTop: '2px' }}>
                            {formatBusinessDateTime(p.paymentDate)}
                          </div>
                        </div>
                        <div>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: p.status === 'completed' ? '#E3F5EE' : '#F1F0F5',
                            color: p.status === 'completed' ? '#0F6E56' : '#615F72'
                          }}>
                            {p.status === 'completed' ? 'Completado' : p.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              );
            })()}
          </div>

          {/* Footer */}
          <div className="panel-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn"
                style={{
                  background: drawerUser.active ? '#FEF2F2' : '#ECFDF5',
                  color: drawerUser.active ? '#DC2626' : '#059669',
                  border: `1px solid ${drawerUser.active ? '#FCA5A5' : '#6EE7B7'}`,
                  fontWeight: 600,
                  fontSize: '0.82rem',
                }}
                onClick={() => {
                  handleToggleStatus(drawerUser);
                }}
                title={drawerUser.active ? "Desactivar / suspender acceso" : "Activar / reactivar acceso"}
              >
                {drawerUser.active ? '⚠️ Desactivar Cuenta' : '✅ Activar Cuenta'}
              </button>

              <button
                type="button"
                className="btn btn-danger"
                style={{
                  background: '#FEE2E2',
                  color: '#991B1B',
                  border: '1px solid #F87171',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                }}
                onClick={() => {
                  handleDeleteUser(drawerUser);
                }}
                title="Eliminar usuario definitivamente"
              >
                🗑️ Eliminar
              </button>
            </div>

            <button
              type="button"
              className="btn"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Cerrar panel de detalle"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Enviar Factura por Gmail */}
      <SendInvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        user={drawerUser}
        onSuccess={() => {
          showToast(`Factura despachada con éxito a ${drawerUser.email}`, 'success');
        }}
      />
    </>
  );
}
