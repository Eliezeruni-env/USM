import React, { useState, useEffect, useMemo } from 'react';
import { ticketService, LeadItem, LeadStats } from '../services/ticketService';
import { useUsers } from '../context/UserContext';
import {
  IconSearch,
  IconRefresh,
  IconX,
  IconMessageSquare,
  IconUsers,
  IconMail,
  IconMapPin,
  IconCheckCircle,
  IconClock,
  IconExternalLink,
  IconSave,
  IconChevronLeft,
  IconChevronRight,
  IconUserCheck,
  IconSend
} from '../components/icons/FeatherIcons';

// Pipeline comercial
const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string; desc: string }
> = {
  new: {
    label: 'Nuevo',
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
    desc: 'Recién registrado desde la Landing'
  },
  contacted: {
    label: 'Contactado',
    bg: '#FEF3C7',
    text: '#B45309',
    border: '#FDE68A',
    desc: 'Primer contacto realizado'
  },
  qualified: {
    label: 'Calificado',
    bg: '#F3E8FF',
    text: '#7E22CE',
    border: '#E9D5FF',
    desc: 'Interés confirmado y perfil válido'
  },
  proposal: {
    label: 'En Propuesta',
    bg: '#FFEDD5',
    text: '#C2410C',
    border: '#FED7AA',
    desc: 'Demo / Cotización presentada'
  },
  won: {
    label: 'Clientes Convertidos',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
    desc: 'Escalados a usuarios / Clientes activos'
  },
  lost: {
    label: 'Descartado',
    bg: '#F1F5F9',
    text: '#64748B',
    border: '#CBD5E1',
    desc: 'No interesado / No califica'
  }
};

const MODULE_LABELS: Record<string, string> = {
  pos: 'POS Rápido',
  'pos-movil': 'POS Móvil',
  caja: 'Caja & Cuadre',
  fiao: 'Libreta de Fiao',
  cxc: 'Cuentas por Cobrar',
  ncf: 'NCF & DGII',
  inventario: 'Inventario',
  reportes: 'Métricas & Reportes',
  sucursales: 'Multi-Sucursal'
};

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

function formatRole(role?: string | null): string {
  if (!role) return '';
  const r = role.toLowerCase().trim();
  if (r === 'dueno' || r === 'dueño') return 'Dueño';
  if (r === 'gerente') return 'Gerente';
  if (r === 'administrador') return 'Administrador';
  if (r === 'cajero') return 'Cajero';
  if (r === 'encargado') return 'Encargado';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default function TicketsPage() {
  const { openCreateModal } = useUsers();

  const handleCreateUserFromLead = (lead: LeadItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    openCreateModal({
      ...lead,
      leadId: lead.id,
      isLeadDemo: true
    });
  };
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Paginación
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalLeads, setTotalLeads] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedBusinessType, setSelectedBusinessType] = useState<string>('all');

  // Drawer lateral de detalle
  const [activeLead, setActiveLead] = useState<LeadItem | null>(null);
  const [editStatus, setEditStatus] = useState<string>('new');
  const [editNotes, setEditNotes] = useState<string>('');
  const [editAssignedTo, setEditAssignedTo] = useState<string>('');
  const [savingChanges, setSavingChanges] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Modal de Envío de Correo
  const [emailModalLead, setEmailModalLead] = useState<LeadItem | null>(null);
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailMessage, setEmailMessage] = useState<string>('');
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);
  const [emailSuccessMsg, setEmailSuccessMsg] = useState<string | null>(null);
  const [emailErrorMsg, setEmailErrorMsg] = useState<string | null>(null);

  const fetchLeads = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    setApiError(null);
    try {
      const [leadsRes, statsRes] = await Promise.all([
        ticketService.list({
          status: selectedStatus !== 'all' ? selectedStatus : undefined,
          businessType: selectedBusinessType !== 'all' ? selectedBusinessType : undefined,
          search: searchQuery.trim() || undefined,
          page,
          pageSize
        }),
        ticketService.getStats()
      ]);

      const items: LeadItem[] = leadsRes?.items || [];
      setLeads(items);
      setTotalLeads(leadsRes?.total ?? items.length);
      setTotalPages(Math.max(1, leadsRes?.totalPages ?? Math.ceil((leadsRes?.total || 1) / pageSize)));

      if (statsRes) setStats(statsRes);

      // Si el lead activo está abierto, refrescar sus datos
      if (activeLead) {
        const updated = items.find((l) => l.id === activeLead.id);
        if (updated) {
          setActiveLead(updated);
        }
      }
    } catch (err: any) {
      console.error('Error cargando prospectos de la Landing:', err);
      setApiError(
        err?.message ||
          'No se pudo conectar con el servicio de prospectos. Verifica que el servidor de CuadreEnv-Landing esté activo en el puerto 8787.'
      );
    } finally {
      setLoading(false);
      if (isManualRefresh) {
        setTimeout(() => setRefreshing(false), 300);
      }
    }
  };

  // Reset page = 1 when changing search or filters
  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedStatus, selectedBusinessType, pageSize]);

  useEffect(() => {
    fetchLeads();
  }, [page, pageSize, selectedStatus, selectedBusinessType, searchQuery]);

  const handleOpenLeadDrawer = (lead: LeadItem) => {
    setActiveLead(lead);
    setEditStatus(lead.status || 'new');
    setEditNotes(lead.notes || '');
    setEditAssignedTo(lead.assignedTo || '');
    setSaveSuccess(false);
  };

  const handleCloseLeadDrawer = () => {
    setActiveLead(null);
    setSaveSuccess(false);
  };

  const handleSaveLeadChanges = async () => {
    if (!activeLead) return;
    setSavingChanges(true);
    setSaveSuccess(false);
    try {
      const updated = await ticketService.update(activeLead.id, {
        status: editStatus,
        notes: editNotes,
        assignedTo: editAssignedTo
      });
      setSaveSuccess(true);
      setActiveLead((prev: LeadItem | null) =>
        prev
          ? {
              ...prev,
              ...updated,
              status: editStatus as any,
              notes: editNotes,
              assignedTo: editAssignedTo
            }
          : null
      );
      await fetchLeads();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      alert(err?.message || 'Error al actualizar el prospecto');
    } finally {
      setSavingChanges(false);
    }
  };

  // Abrir Modal de Redactar Correo
  const handleOpenEmailModal = (lead: LeadItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEmailModalLead(lead);
    setEmailSubject(`Demostración de CuadreEnv para ${lead.companyName}`);
    setEmailMessage(
      `¡Hola ${lead.fullName}!\n\nTe saludamos cordialmente desde el equipo de CuadreEnv en República Dominicana.\n\nRecibimos con mucho entusiasmo tu solicitud de demostración para "${lead.companyName}"${lead.city ? ` en ${lead.city}` : ''}. Nos encantaría coordinar una sesión virtual o llamada de 15 minutos para mostrarte cómo optimizar tus ventas, cuadres de caja y control de inventario de forma rápida y sin complicaciones.\n\n¿Qué día y hora te vendría mejor esta semana para coordinar la demo?\n\nQuedamos a tu entera disposición.\n\nAtentamente,\nEquipo Comercial — CuadreEnv\nTeléfono / WhatsApp: (809) 000-0000\nhttps://cuadreenv.com`
    );
    setEmailSuccessMsg(null);
    setEmailErrorMsg(null);
  };

  const handleCloseEmailModal = () => {
    setEmailModalLead(null);
    setEmailSuccessMsg(null);
    setEmailErrorMsg(null);
  };

  // Enviar Correo Directo mediante el Backend
  const handleSendDirectEmail = async () => {
    if (!emailModalLead) return;
    if (!emailMessage.trim()) {
      setEmailErrorMsg('Por favor escribe un mensaje para el correo.');
      return;
    }
    setSendingEmail(true);
    setEmailErrorMsg(null);
    setEmailSuccessMsg(null);
    try {
      await ticketService.sendEmail(emailModalLead.id, {
        to: emailModalLead.email,
        subject: emailSubject,
        message: emailMessage
      });
      setEmailSuccessMsg('¡Correo enviado exitosamente al prospecto!');

      // Registrar automáticamente en las notas internas
      const dateNow = new Date().toLocaleString('es-DO');
      const noteAppend = `[${dateNow}] Correo enviado: "${emailSubject}"`;
      const currentNotes = emailModalLead.notes ? `${emailModalLead.notes}\n${noteAppend}` : noteAppend;

      // Si estaba en 'new', avanzar a 'contacted'
      const newStatus = emailModalLead.status === 'new' ? 'contacted' : emailModalLead.status;
      await ticketService.update(emailModalLead.id, {
        notes: currentNotes,
        status: newStatus
      });

      await fetchLeads();
      setTimeout(() => {
        handleCloseEmailModal();
      }, 2000);
    } catch (err: any) {
      setEmailErrorMsg(err?.message || 'Error al enviar el correo. Puedes usar el botón de abrir en Gmail/Outlook.');
    } finally {
      setSendingEmail(false);
    }
  };

  // Construir link mailto para abrir en Gmail/Outlook
  const getMailtoLink = (lead: LeadItem, subject?: string, body?: string) => {
    const s = encodeURIComponent(subject || `Demostración de CuadreEnv para ${lead.companyName}`);
    const b = encodeURIComponent(
      body ||
        `¡Hola ${lead.fullName}!\n\nTe saludamos del equipo de CuadreEnv. Recibimos tu solicitud de demostración para "${lead.companyName}" y nos encantaría coordinar una sesión personalizada.\n\n¿Qué día y hora te vendría bien?\n\nSaludos,\nEquipo CuadreEnv`
    );
    return `mailto:${lead.email}?subject=${s}&body=${b}`;
  };

  // Construir link de WhatsApp con mensaje personalizado
  const getWhatsAppLink = (lead: LeadItem) => {
    let cleanPhone = (lead.phone || '').replace(/\D/g, '');
    if (cleanPhone.length === 10) {
      cleanPhone = '1' + cleanPhone; // RD country code
    }
    const msg = encodeURIComponent(
      `¡Hola ${lead.fullName}! Te saludamos del equipo de CuadreEnv.\n\nRecibimos tu solicitud de demostración para "${lead.companyName}"${lead.city ? ` en ${lead.city}` : ''}. ¿Tienes unos minutos hoy para coordinar la demo del sistema y ver cómo podemos ayudarte?`
    );
    return `https://wa.me/${cleanPhone}?text=${msg}`;
  };

  // Métricas calculadas
  const metrics = useMemo(() => {
    const byStatus = stats?.byStatus || {};
    const total = stats?.total ?? totalLeads;
    const newCount = byStatus['new'] ?? 0;
    const contactedCount = byStatus['contacted'] ?? 0;
    const qualifiedCount = byStatus['qualified'] ?? 0;
    const proposalCount = byStatus['proposal'] ?? 0;
    const wonCount = byStatus['won'] ?? 0;
    return { total, newCount, contactedCount, qualifiedCount, proposalCount, wonCount };
  }, [stats, totalLeads]);

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Encabezado */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1
              style={{
                fontSize: '22px',
                fontWeight: 800,
                color: '#181722',
                margin: 0,
                letterSpacing: '-0.4px'
              }}
            >
              Solicitudes de Demo &amp; Prospectos
            </h1>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: '999px',
                background: '#ECFDF5',
                color: '#059669',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: '#10B981'
                }}
              />
              Landing API Conectada
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--ink-soft)', margin: '4px 0 0' }}>
            Atención comercial de interesados registrados a través del formulario de la Landing Page de CuadreEnv.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn"
            onClick={() => fetchLeads(true)}
            disabled={refreshing}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <IconRefresh
              size={15}
              style={{
                transition: 'transform 0.4s ease',
                transform: refreshing ? 'rotate(180deg)' : 'none'
              }}
            />
            <span>{refreshing ? 'Actualizando...' : 'Refrescar'}</span>
          </button>
        </div>
      </div>

      {/* Alerta de Error de Conexión (si la landing estuviera apagada) */}
      {apiError && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '10px',
            padding: '14px 18px',
            marginBottom: '20px',
            color: '#991B1B',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div>
            <strong>Aviso de conexión con Landing:</strong> {apiError}
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => fetchLeads(true)}
            style={{ fontSize: '12px', padding: '4px 10px' }}
          >
            Reintentar
          </button>
        </div>
      )}

      {/* KPI Cards / Embudo Comercial */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '12px',
          marginBottom: '22px'
        }}
      >
        <div
          style={{
            background: '#fff',
            border: '1px solid var(--line)',
            borderRadius: '12px',
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)', fontWeight: 600 }}>Total Solicitudes</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#181722', marginTop: '4px' }}>
            {metrics.total}
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>Desde el lanzamiento</div>
        </div>

        <div
          style={{
            background: '#EFF6FF',
            border: '1px solid #BFDBFE',
            borderRadius: '12px',
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: '#1E40AF', fontWeight: 600 }}>Nuevos (Sin contactar)</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#1D4ED8', marginTop: '4px' }}>
            {metrics.newCount}
          </div>
          <div style={{ fontSize: '11px', color: '#2563EB', marginTop: '2px' }}>Requieren llamada / WA</div>
        </div>

        <div
          style={{
            background: '#FEF3C7',
            border: '1px solid #FDE68A',
            borderRadius: '12px',
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: '#92400E', fontWeight: 600 }}>Contactados</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#B45309', marginTop: '4px' }}>
            {metrics.contactedCount}
          </div>
          <div style={{ fontSize: '11px', color: '#B45309', marginTop: '2px' }}>En comunicación</div>
        </div>

        <div
          style={{
            background: '#F3E8FF',
            border: '1px solid #E9D5FF',
            borderRadius: '12px',
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: '#6B21A8', fontWeight: 600 }}>Calificados</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#7E22CE', marginTop: '4px' }}>
            {metrics.qualifiedCount}
          </div>
          <div style={{ fontSize: '11px', color: '#7E22CE', marginTop: '2px' }}>Perfil de compra alto</div>
        </div>

        <div
          style={{
            background: '#FFEDD5',
            border: '1px solid #FED7AA',
            borderRadius: '12px',
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: '#9A3412', fontWeight: 600 }}>En Propuesta</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#C2410C', marginTop: '4px' }}>
            {metrics.proposalCount}
          </div>
          <div style={{ fontSize: '11px', color: '#C2410C', marginTop: '2px' }}>Demo / Cotización</div>
        </div>

        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            borderRadius: '12px',
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '11.5px', color: '#065F46', fontWeight: 600 }}>Ganados (Clientes)</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#047857', marginTop: '4px' }}>
            {metrics.wonCount}
          </div>
          <div style={{ fontSize: '11px', color: '#047857', marginTop: '2px' }}>Cierres exitosos</div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--line)',
          borderRadius: '12px',
          padding: '14px 18px',
          marginBottom: '18px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        {/* Buscador */}
        <div style={{ position: 'relative', minWidth: '280px', flex: '1 1 280px' }}>
          <input
            type="text"
            placeholder="Buscar por contacto, empresa, email, teléfono, ciudad..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              fontSize: '13px'
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '10px',
              top: '9px',
              color: 'var(--ink-faint)',
              pointerEvents: 'none'
            }}
          >
            <IconSearch size={15} />
          </div>
        </div>

        {/* Filtro por Tipo de Negocio */}
        <div style={{ minWidth: '200px' }}>
          <select
            value={selectedBusinessType}
            onChange={(e) => setSelectedBusinessType(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              fontSize: '12.5px',
              background: '#fff'
            }}
          >
            <option value="all">Todos los Tipos de Negocio</option>
            <option value="colmado">Colmado / Bodega</option>
            <option value="supermercado">Supermercado / Mini-market</option>
            <option value="ferreteria">Ferretería</option>
            <option value="farmacia">Farmacia</option>
            <option value="restaurante">Restaurante / Bar</option>
            <option value="retail">Tienda / Retail</option>
            <option value="distribuidor">Distribuidora</option>
            <option value="servicios">Servicios</option>
            <option value="otro">Otro Negocio</option>
          </select>
        </div>

        {/* Tabs de Estado Comercial */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedStatus('all')}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: selectedStatus === 'all' ? '1px solid var(--purple)' : '1px solid var(--line)',
              background: selectedStatus === 'all' ? 'var(--purple-soft)' : '#fff',
              color: selectedStatus === 'all' ? 'var(--purple)' : 'var(--ink-soft)'
            }}
          >
            Prospectos Activos ({Math.max(0, metrics.total - metrics.wonCount)})
          </button>
          {Object.entries(STATUS_CONFIG).map(([stKey, cfg]) => {
            const isSelected = selectedStatus === stKey;
            const count = stats?.byStatus?.[stKey] ?? leads.filter((l) => l.status === stKey).length;
            return (
              <button
                key={stKey}
                type="button"
                onClick={() => setSelectedStatus(stKey)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: isSelected ? `1px solid ${cfg.border}` : '1px solid var(--line)',
                  background: isSelected ? cfg.bg : '#fff',
                  color: isSelected ? cfg.text : 'var(--ink-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <span>{cfg.label}</span>
                <span
                  style={{
                    fontSize: '10.5px',
                    padding: '1px 5px',
                    borderRadius: '999px',
                    background: isSelected ? '#fff' : '#F1F5F9'
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Listado de Prospectos (Tabla moderna) */}
      <div
        style={{
          background: '#fff',
          border: '1px solid var(--line)',
          borderRadius: '12px',
          overflow: 'hidden'
        }}
      >
        {loading ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--ink-soft)' }}>
            <IconRefresh
              size={24}
              style={{ animation: 'spin 1s linear infinite', marginBottom: '8px' }}
            />
            <div>Cargando solicitudes de demostración...</div>
          </div>
        ) : leads.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: '#EFF6FF',
                color: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px'
              }}
            >
              <IconUsers size={24} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px', color: '#181722' }}>
              No hay solicitudes registradas con estos filtros
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--ink-soft)', margin: 0 }}>
              {searchQuery || selectedStatus !== 'all' || selectedBusinessType !== 'all'
                ? 'Prueba restableciendo los filtros o el término de búsqueda.'
                : 'Las nuevas solicitudes de demo que los clientes envíen en la Landing Page aparecerán aquí automáticamente.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    EMPRESA &amp; NEGOCIO
                  </th>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    CONTACTO DIRECTO
                  </th>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    MÓDULOS DE INTERÉS
                  </th>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    SISTEMA &amp; PLAZO
                  </th>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    ESTADO COMERCIAL
                  </th>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    FECHA SOLICITUD
                  </th>
                  <th style={{ padding: '12px 18px', fontSize: '11.5px', fontWeight: 700, color: '#64748B', textAlign: 'right' }}>
                    COMUNICACIÓN &amp; ACCIONES
                  </th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const st = STATUS_CONFIG[lead.status] || STATUS_CONFIG['new'];
                  const businessLabel = BUSINESS_TYPE_LABELS[lead.businessType] || lead.businessType || 'Comercio';
                  const dateStr = lead.createdAt
                    ? new Date(lead.createdAt).toLocaleDateString('es-DO', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : 'Hoy';

                  const roleLabel = formatRole(lead.jobRole);

                  return (
                    <tr
                      key={lead.id}
                      style={{
                        borderBottom: '1px solid var(--line)',
                        transition: 'background 0.15s ease',
                        cursor: 'pointer'
                      }}
                      onClick={() => handleOpenLeadDrawer(lead)}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                    >
                      {/* Empresa */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '8px',
                              background: '#EFF6FF',
                              color: '#2563EB',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: '13px',
                              flexShrink: 0
                            }}
                          >
                            {lead.companyName?.charAt(0)?.toUpperCase() || 'C'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#181722' }}>
                              {lead.companyName}
                            </div>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '2px', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontSize: '10.5px',
                                  fontWeight: 600,
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  background: '#F1F5F9',
                                  color: '#475569'
                                }}
                              >
                                {businessLabel}
                              </span>
                              {lead.city && (
                                <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                  <IconMapPin size={11} />
                                  {lead.city}
                                </span>
                              )}
                              {(lead.branches || lead.registers) && (
                                <span style={{ fontSize: '10.5px', color: '#94A3B8' }}>
                                  • {lead.branches || '1'} suc / {lead.registers || '1'} caja(s)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contacto */}
                      <td style={{ padding: '14px 18px' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontWeight: 600, fontSize: '13px', color: '#181722' }}>
                          {lead.fullName}
                          {roleLabel && (
                            <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginLeft: '6px' }}>
                              ({roleLabel})
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
                          <a
                            href={getWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Chatear por WhatsApp con mensaje predeterminado"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11.5px',
                              color: '#059669',
                              fontWeight: 600,
                              textDecoration: 'none',
                              padding: '2px 7px',
                              borderRadius: '4px',
                              background: '#ECFDF5',
                              border: '1px solid #A7F3D0'
                            }}
                          >
                            <span>WhatsApp:</span>
                            <span>{lead.phone}</span>
                            <IconExternalLink size={11} />
                          </a>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                          <button
                            type="button"
                            onClick={(e) => handleOpenEmailModal(lead, e)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              color: '#2563EB',
                              cursor: 'pointer',
                              textDecoration: 'underline',
                              fontSize: '11px'
                            }}
                          >
                            {lead.email}
                          </button>
                        </div>
                      </td>

                      {/* Módulos de interés */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '240px' }}>
                          {Array.isArray(lead.modules) && lead.modules.length > 0 ? (
                            lead.modules.map((m: string) => (
                              <span
                                key={m}
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 600,
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  background: '#EFF6FF',
                                  color: '#2563EB',
                                  border: '1px solid #DBEAFE'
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

                      {/* Sistema actual & Plazo */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                          {lead.currentSystem ? `Usa: ${lead.currentSystem}` : 'Sin sistema previo'}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <IconClock size={11} />
                          <span>Plazo: {lead.timeline || 'Inmediato'}</span>
                        </div>
                      </td>

                      {/* Estado */}
                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            background: st.bg,
                            color: st.text,
                            border: `1px solid ${st.border}`
                          }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              background: st.text
                            }}
                          />
                          {st.label}
                        </span>
                        {lead.assignedTo && (
                          <div style={{ fontSize: '10.5px', color: '#64748B', marginTop: '3px' }}>
                            Asignado: <strong>{lead.assignedTo}</strong>
                          </div>
                        )}
                      </td>

                      {/* Fecha */}
                      <td style={{ padding: '14px 18px', fontSize: '11.5px', color: '#64748B' }}>
                        {dateStr}
                      </td>

                      {/* Acciones */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          <a
                            href={getWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn"
                            title="Contactar vía WhatsApp"
                            style={{
                              padding: '5px 9px',
                              fontSize: '12px',
                              background: '#059669',
                              color: '#fff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'none',
                              borderRadius: '6px'
                            }}
                          >
                            <IconMessageSquare size={13} />
                            <span>WhatsApp</span>
                          </a>

                          <button
                            type="button"
                            className="btn"
                            onClick={(e) => handleOpenEmailModal(lead, e)}
                            title="Enviar correo al prospecto"
                            style={{
                              padding: '5px 9px',
                              fontSize: '12px',
                              background: '#EEF2FF',
                              color: '#4F46E5',
                              border: '1px solid #C7D2FE',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              borderRadius: '6px'
                            }}
                          >
                            <IconMail size={13} />
                            <span>Correo</span>
                          </button>

                          <button
                            type="button"
                            className="btn"
                            onClick={(e) => handleCreateUserFromLead(lead, e)}
                            title="Escalar a Usuario: Crear cuenta en el sistema para este prospecto"
                            style={{
                              padding: '5px 10px',
                              fontSize: '12px',
                              background: '#2563EB',
                              color: '#fff',
                              border: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 1px 3px rgba(37, 99, 235, 0.25)'
                            }}
                          >
                            <IconUserCheck size={13} />
                            <span>+ Crear Usuario</span>
                          </button>

                          <button
                            type="button"
                            className="btn"
                            onClick={() => handleOpenLeadDrawer(lead)}
                            style={{ padding: '5px 10px', fontSize: '12px' }}
                          >
                            Detalles
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Barra de Paginación */}
        {totalLeads > 0 && (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--line)',
              background: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}
          >
            {/* Info de resultados */}
            <div style={{ fontSize: '12.5px', color: '#64748B' }}>
              Mostrando{' '}
              <strong>
                {Math.min((page - 1) * pageSize + 1, totalLeads)} - {Math.min(page * pageSize, totalLeads)}
              </strong>{' '}
              de <strong>{totalLeads}</strong> solicitudes de demo
            </div>

            {/* Controles de Paginación */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              {/* Selector de Tamaño de Página */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748B' }}>
                <span>Por página:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    fontSize: '12px',
                    background: '#fff'
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              {/* Botones Anterior / Siguiente */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  style={{
                    padding: '5px 10px',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    opacity: page <= 1 ? 0.5 : 1
                  }}
                >
                  <IconChevronLeft size={14} />
                  <span>Anterior</span>
                </button>

                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', padding: '0 8px' }}>
                  Página {page} de {totalPages}
                </span>

                <button
                  type="button"
                  className="btn"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  style={{
                    padding: '5px 10px',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    opacity: page >= totalPages ? 0.5 : 1
                  }}
                >
                  <span>Siguiente</span>
                  <IconChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Redactar y Enviar Correo al Prospecto */}
      {emailModalLead && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(3px)',
            padding: '20px'
          }}
          onClick={handleCloseEmailModal}
        >
          <div
            style={{
              width: '580px',
              maxWidth: '100%',
              background: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid var(--line)',
                background: '#F8FAFC',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#181722' }}>
                  Enviar Correo de Demostración
                </h3>
                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                  Para: <strong>{emailModalLead.fullName}</strong> ({emailModalLead.email}) •{' '}
                  {emailModalLead.companyName}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseEmailModal}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: '#64748B'
                }}
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="f-field">
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px', display: 'block' }}>
                  Asunto del Correo:
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--line)',
                    fontSize: '13px',
                    fontWeight: 600
                  }}
                />
              </div>

              <div className="f-field">
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px', display: 'block' }}>
                  Mensaje Personalizado:
                </label>
                <textarea
                  rows={9}
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--line)',
                    fontSize: '13px',
                    fontFamily: 'inherit',
                    lineHeight: 1.5,
                    resize: 'vertical'
                  }}
                />
              </div>

              {emailSuccessMsg && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: '#ECFDF5',
                    color: '#065F46',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <IconCheckCircle size={16} />
                  <span>{emailSuccessMsg}</span>
                </div>
              )}

              {emailErrorMsg && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: '#FEF2F2',
                    color: '#991B1B',
                    fontSize: '12.5px',
                    fontWeight: 600
                  }}
                >
                  {emailErrorMsg}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '16px 24px',
                borderTop: '1px solid var(--line)',
                background: '#FAF9FD',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px'
              }}
            >
              <a
                href={getMailtoLink(emailModalLead, emailSubject, emailMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  textDecoration: 'none',
                  fontSize: '12.5px'
                }}
              >
                <IconExternalLink size={14} />
                <span>Abrir en Gmail / Outlook</span>
              </a>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="btn" onClick={handleCloseEmailModal} disabled={sendingEmail}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={handleSendDirectEmail}
                  disabled={sendingEmail}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    fontWeight: 700
                  }}
                >
                  <IconSend size={14} />
                  <span>{sendingEmail ? 'Enviando correo...' : 'Enviar Correo Directo'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawer Lateral / Modal de Seguimiento Comercial del Lead */}
      {activeLead && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            zIndex: 100,
            display: 'flex',
            justifyContent: 'flex-end',
            backdropFilter: 'blur(3px)'
          }}
          onClick={handleCloseLeadDrawer}
        >
          <div
            style={{
              width: '520px',
              maxWidth: '92vw',
              background: '#fff',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-8px 0 24px rgba(0,0,0,0.15)',
              overflowY: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid var(--line)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                background: '#F8FAFC'
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#2563EB',
                    letterSpacing: '0.5px'
                  }}
                >
                  Lead #{activeLead.id} • Capturado desde Landing Page
                </span>
                <h2 style={{ fontSize: '18px', fontWeight: 800, margin: '4px 0 2px', color: '#181722' }}>
                  {activeLead.companyName}
                </h2>
                <div style={{ fontSize: '12.5px', color: '#64748B' }}>
                  Contacto: <strong>{activeLead.fullName}</strong> ({formatRole(activeLead.jobRole) || 'Interesado'})
                </div>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={handleCloseLeadDrawer}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px'
                }}
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Drawer Body */}
            <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Escalar a Usuario */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #1E3A8A 0%, #1D4ED8 100%)',
                  borderRadius: '12px',
                  padding: '16px 18px',
                  color: '#fff',
                  boxShadow: '0 4px 14px rgba(29, 78, 216, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: 800 }}>
                    <span>🚀</span>
                    <span>Escalar Prospecto a Usuario del Sistema</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#DBEAFE', marginTop: '3px', maxWidth: '320px' }}>
                    Crea su usuario administrador, auto-completa los datos de su empresa y pre-selecciona los módulos que solicitó en la demo.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreateUserFromLead(activeLead)}
                  style={{
                    background: '#FFFFFF',
                    color: '#1D4ED8',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '9px 15px',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <IconUserCheck size={15} />
                  <span>+ Crear Usuario</span>
                </button>
              </div>

              {/* Acciones de Contacto Rápido */}
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  background: '#EFF6FF',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '1px solid #BFDBFE',
                  flexWrap: 'wrap'
                }}
              >
                <a
                  href={getWhatsAppLink(activeLead)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{
                    flex: '1 1 180px',
                    background: '#059669',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    textDecoration: 'none',
                    padding: '9px 12px',
                    fontWeight: 600,
                    fontSize: '13px',
                    borderRadius: '8px'
                  }}
                >
                  <IconMessageSquare size={15} />
                  <span>WhatsApp ({activeLead.phone})</span>
                </a>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleOpenEmailModal(activeLead)}
                  style={{
                    flex: '1 1 140px',
                    background: '#fff',
                    color: '#1E293B',
                    border: '1px solid #CBD5E1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 14px',
                    fontWeight: 600,
                    fontSize: '13px',
                    borderRadius: '8px'
                  }}
                >
                  <IconMail size={15} />
                  <span>Enviar Correo</span>
                </button>
              </div>

              {/* Mensaje original del prospecto (si escribió uno) */}
              {activeLead.message && (
                <div
                  style={{
                    background: '#F8FAFC',
                    border: '1px solid var(--line)',
                    borderRadius: '10px',
                    padding: '14px'
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    Mensaje o Requerimiento del Interesado:
                  </div>
                  <div style={{ fontSize: '13px', color: '#1E293B', fontStyle: 'italic', lineHeight: 1.5 }}>
                    "{activeLead.message}"
                  </div>
                </div>
              )}

              {/* Ficha Comercial del Negocio */}
              <div>
                <h4 style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569', margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Ficha Técnica del Negocio
                </h4>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    background: '#fff',
                    border: '1px solid var(--line)',
                    borderRadius: '10px',
                    padding: '14px'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Tipo de Negocio</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#181722', marginTop: '2px' }}>
                      {BUSINESS_TYPE_LABELS[activeLead.businessType] || activeLead.businessType}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Ciudad / Ubicación</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#181722', marginTop: '2px' }}>
                      {activeLead.city || 'No especificada'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Sucursales / Cajas</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#181722', marginTop: '2px' }}>
                      {activeLead.branches || '1'} sucursal(es) • {activeLead.registers || '1'} caja(s)
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>RNC</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#181722', marginTop: '2px' }}>
                      {activeLead.rnc || 'Consumidor Final / Sin RNC'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Sistema Actual</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#181722', marginTop: '2px' }}>
                      {activeLead.currentSystem || 'Ninguno'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Plazo de Compra</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#181722', marginTop: '2px' }}>
                      {activeLead.timeline || 'Inmediato'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Módulos de Interés */}
              <div>
                <h4 style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569', margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Módulos Solicitados
                </h4>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {Array.isArray(activeLead.modules) && activeLead.modules.length > 0 ? (
                    activeLead.modules.map((m: string) => (
                      <span
                        key={m}
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: '6px',
                          background: '#EFF6FF',
                          color: '#2563EB',
                          border: '1px solid #BFDBFE'
                        }}
                      >
                        ✓ {MODULE_LABELS[m] || m}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '12px', color: '#64748B' }}>Solución CuadreEnv completa</span>
                  )}
                </div>
              </div>

              {/* Panel de Seguimiento Comercial */}
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid var(--line)',
                  borderRadius: '12px',
                  padding: '16px'
                }}
              >
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#181722', margin: '0 0 12px' }}>
                  Seguimiento Comercial &amp; Estado
                </h4>

                <div className="f-field" style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px', display: 'block' }}>
                    Estado en el Embudo de Ventas:
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--line)',
                      fontSize: '13px',
                      fontWeight: 600,
                      background: '#fff'
                    }}
                  >
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>
                        {cfg.label} — {cfg.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="f-field" style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px', display: 'block' }}>
                    Asesor Asignado:
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Juan Pérez (Ventas)"
                    value={editAssignedTo}
                    onChange={(e) => setEditAssignedTo(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--line)',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div className="f-field">
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px', display: 'block' }}>
                    Bitácora / Notas Internas:
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Escribe detalles de llamadas, cotizaciones enviadas, acuerdos de precios o fechas de demo..."
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--line)',
                      fontSize: '13px',
                      fontFamily: 'inherit',
                      resize: 'vertical'
                    }}
                  />
                </div>

                {saveSuccess && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      background: '#ECFDF5',
                      color: '#065F46',
                      fontSize: '12px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <IconCheckCircle size={14} />
                    <span>¡Cambios comerciales guardados exitosamente!</span>
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer */}
            <div
              style={{
                padding: '16px 24px',
                borderTop: '1px solid var(--line)',
                background: '#fff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={handleCloseLeadDrawer}
                disabled={savingChanges}
              >
                Cerrar
              </button>

              <button
                type="button"
                className="btn primary"
                onClick={handleSaveLeadChanges}
                disabled={savingChanges}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 18px',
                  fontWeight: 700
                }}
              >
                <IconSave size={15} />
                <span>{savingChanges ? 'Guardando...' : 'Guardar Seguimiento'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
