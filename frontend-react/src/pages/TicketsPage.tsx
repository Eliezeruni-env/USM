import React, { useState, useEffect } from 'react';
import { ticketService } from '../services/ticketService';
import {
  IconLifeBuoy,
  IconPlus,
  IconSearch,
  IconRefresh,
  IconCheck,
  IconX,
  IconSend,
  IconAlertCircle,
  IconMessageSquare
} from '../components/icons/FeatherIcons';

export default function TicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Drawer / Detalle del ticket seleccionado
  const [activeTicket, setActiveTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Modal para reportar nuevo problema
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTicketForm, setNewTicketForm] = useState({
    title: '',
    description: '',
    category: 'Facturación / NCF',
    priority: 'Media',
    userName: 'Admin Operaciones',
    companyName: 'CuadreEnv, SRL'
  });
  const [creatingTicket, setCreatingTicket] = useState(false);

  const fetchTickets = async () => {
    try {
      const res = await ticketService.list({
        status: selectedStatus,
        priority: selectedPriority,
        category: selectedCategory,
        q: searchQuery
      });
      setTickets(res.items || []);
      if (activeTicket) {
        const updated = (res.items || []).find(t => t.id === activeTicket.id);
        if (updated) setActiveTicket(updated);
      }
    } catch (err) {
      console.error('Error cargando tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [selectedStatus, selectedPriority, selectedCategory, searchQuery]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicketForm.title || !newTicketForm.description) return;

    setCreatingTicket(true);
    try {
      await ticketService.create(newTicketForm);
      setShowCreateModal(false);
      setNewTicketForm({
        title: '',
        description: '',
        category: 'Facturación / NCF',
        priority: 'Media',
        userName: 'Admin Operaciones',
        companyName: 'CuadreEnv, SRL'
      });
      fetchTickets();
    } catch (err) {
      alert(err.message || 'Error al reportar ticket');
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyMessage.trim() || !activeTicket) return;

    setSendingReply(true);
    try {
      await ticketService.addResponse(activeTicket.id, {
        message: replyMessage.trim(),
        sender: 'Soporte CuadreEnv',
        senderType: 'admin'
      });
      setReplyMessage('');
      fetchTickets();
    } catch (err) {
      alert(err.message || 'Error al enviar respuesta');
    } finally {
      setSendingReply(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!activeTicket) return;
    try {
      await ticketService.update(activeTicket.id, { status: newStatus });
      fetchTickets();
    } catch (err) {
      alert(err.message || 'Error al actualizar estado');
    }
  };

  const priorityColors = {
    'Crítica': { bg: '#FBEAEA', text: '#B4372B' },
    'Alta': { bg: '#FBF1DF', text: '#854F0B' },
    'Media': { bg: '#EEECFD', text: '#3229A8' },
    'Baja': { bg: '#F1F0F5', text: '#615F72' }
  };

  const statusColors = {
    'Abierto': { bg: '#FBEAEA', text: '#B4372B' },
    'En Proceso': { bg: '#FBF1DF', text: '#854F0B' },
    'Resuelto': { bg: '#E3F5EE', text: '#0F6E56' },
    'Cerrado': { bg: '#F1F0F5', text: '#615F72' }
  };

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#181722', margin: 0, letterSpacing: '-0.4px' }}>
            Centro de Soporte y Quejas (HelpDesk)
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--ink-soft)', margin: '4px 0 0' }}>
            Atención de incidencias, errores de comprobantes y quejas reportadas por los clientes desde el SaaS.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn"
            onClick={fetchTickets}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <IconRefresh size={15} />
            <span>Refrescar</span>
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => setShowCreateModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <IconPlus size={15} />
            <span>+ Reportar Problema</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{
        background: '#fff',
        border: '1px solid var(--line)',
        borderRadius: '12px',
        padding: '14px 18px',
        marginBottom: '20px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '14px',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', minWidth: '260px', flex: '1 1 260px' }}>
          <input
            type="text"
            placeholder="Buscar por título, empresa, ticket..."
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
          <div style={{ position: 'absolute', left: '10px', top: '9px', color: 'var(--ink-faint)' }}>
            <IconSearch size={15} />
          </div>
        </div>

        {/* Status Pills */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['all', 'Abierto', 'En Proceso', 'Resuelto', 'Cerrado'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStatus(st)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                background: selectedStatus === st ? '#4B3FDE' : '#F1F0F5',
                color: selectedStatus === st ? '#fff' : 'var(--ink-soft)',
                transition: 'all 0.15s ease'
              }}
            >
              {st === 'all' ? 'Todos los Estados' : st}
            </button>
          ))}
        </div>

        {/* Category & Priority Selectors */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--line)', fontSize: '12.5px' }}
          >
            <option value="all">Todas las Categorías</option>
            <option value="Facturación / NCF">Facturación / NCF</option>
            <option value="Caja y Cuadre">Caja y Cuadre</option>
            <option value="Planes y Pagos">Planes y Pagos</option>
            <option value="General">General</option>
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--line)', fontSize: '12.5px' }}
          >
            <option value="all">Todas las Prioridades</option>
            <option value="Crítica">Crítica</option>
            <option value="Alta">Alta</option>
            <option value="Media">Media</option>
            <option value="Baja">Baja</option>
          </select>
        </div>
      </div>

      {/* Tickets List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--ink-soft)' }}>
          Cargando solicitudes de soporte...
        </div>
      ) : tickets.length === 0 ? (
        <div style={{
          background: '#fff',
          border: '1px solid var(--line)',
          borderRadius: '14px',
          padding: '48px',
          textAlign: 'center'
        }}>
          <IconCheck size={36} color="#1D9E75" />
          <h3 style={{ margin: '12px 0 4px', fontSize: '16px', color: '#181722' }}>
            No hay quejas ni tickets pendientes
          </h3>
          <p style={{ color: 'var(--ink-soft)', fontSize: '13px', margin: 0 }}>
            Todos los incidentes han sido solventados o no coinciden con los filtros aplicados.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {tickets.map((t) => {
            const prioStyle = priorityColors[t.priority] || priorityColors['Media'];
            const statStyle = statusColors[t.status] || statusColors['Abierto'];

            return (
              <div
                key={t.id}
                onClick={() => setActiveTicket(t)}
                style={{
                  background: '#fff',
                  border: '1px solid var(--line)',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: activeTicket?.id === t.id ? '0 0 0 2px #4B3FDE' : 'none'
                }}
              >
                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#EEECFD',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#4B3FDE',
                    fontWeight: 700,
                    fontSize: '13px',
                    flexShrink: 0
                  }}>
                    {t.ticketNumber}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: prioStyle.bg,
                        color: prioStyle.text
                      }}>
                        {t.priority}
                      </span>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                        background: '#F1F0F5',
                        color: 'var(--ink-soft)'
                      }}>
                        {t.category}
                      </span>
                      <span style={{ fontSize: '11.5px', color: 'var(--ink-faint)' }}>
                        Reportado por <strong>{t.userName}</strong> ({t.companyName})
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '14.5px', color: '#181722' }}>
                      {t.title}
                    </div>
                    <div style={{
                      fontSize: '12.5px',
                      color: 'var(--ink-soft)',
                      marginTop: '3px',
                      maxWidth: '750px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {t.description}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '14px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    background: statStyle.bg,
                    color: statStyle.text
                  }}>
                    ● {t.status}
                  </span>
                  <div style={{ fontSize: '11px', color: 'var(--ink-faint)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <IconMessageSquare size={13} />
                    <span>{t.responses?.length || 1} respuestas</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Drawer de Resolución y Conversación */}
      {activeTicket && (
        <div
          className="overlay"
          onClick={(e) => e.target === e.currentTarget && setActiveTicket(null)}
          role="dialog"
        >
          <div className="panel" style={{ width: '560px', maxWidth: '95vw' }}>
            <div className="panel-head">
              <div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '2px' }}>
                  <span style={{ fontWeight: 800, color: '#4B3FDE' }}>{activeTicket.ticketNumber}</span>
                  <span style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>• {activeTicket.category}</span>
                </div>
                <h2 style={{ fontSize: '16px' }}>{activeTicket.title}</h2>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={() => setActiveTicket(null)}
              >
                <IconX size={14} />
              </button>
            </div>

            {/* Acciones de Estado del Ticket */}
            <div style={{
              background: '#FAF9FD',
              borderBottom: '1px solid var(--line)',
              padding: '12px 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>
                Estado actual: <strong>{activeTicket.status}</strong>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                {activeTicket.status !== 'En Proceso' && activeTicket.status !== 'Resuelto' && (
                  <button
                    type="button"
                    className="btn"
                    style={{ fontSize: '11.5px', padding: '4px 8px' }}
                    onClick={() => handleUpdateStatus('En Proceso')}
                  >
                    Tomar caso (En proceso)
                  </button>
                )}
                {activeTicket.status !== 'Resuelto' && (
                  <button
                    type="button"
                    className="btn primary"
                    style={{ fontSize: '11.5px', padding: '4px 8px', background: '#1D9E75' }}
                    onClick={() => handleUpdateStatus('Resuelto')}
                  >
                    Marcar Resuelto
                  </button>
                )}
                {activeTicket.status !== 'Cerrado' && (
                  <button
                    type="button"
                    className="btn"
                    style={{ fontSize: '11.5px', padding: '4px 8px' }}
                    onClick={() => handleUpdateStatus('Cerrado')}
                  >
                    Cerrar
                  </button>
                )}
              </div>
            </div>

            {/* Historial de la Conversación */}
            <div className="panel-body" style={{ maxHeight: '55vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Reporte Inicial del Cliente */}
              <div style={{ background: '#F8F8FC', border: '1px solid var(--line)', borderRadius: '10px', padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--ink-soft)', marginBottom: '4px' }}>
                  <strong>{activeTicket.userName} ({activeTicket.companyName})</strong>
                  <span>{new Date(activeTicket.createdAt).toLocaleString('es-DO')}</span>
                </div>
                <div style={{ fontSize: '13px', color: '#181722', lineHeight: '1.4' }}>
                  {activeTicket.description}
                </div>
              </div>

              {/* Mensajes de respuesta posteriores */}
              {activeTicket.responses?.slice(1).map((resp) => {
                const isAdmin = resp.senderType === 'admin';
                return (
                  <div
                    key={resp.id}
                    style={{
                      background: isAdmin ? '#EEECFD' : '#FFFFFF',
                      border: isAdmin ? '1px solid #D2CBFB' : '1px solid var(--line)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      alignSelf: isAdmin ? 'flex-end' : 'flex-start',
                      maxWidth: '90%'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: isAdmin ? '#3229A8' : 'var(--ink-soft)', marginBottom: '4px', gap: '14px' }}>
                      <strong>{resp.sender}</strong>
                      <span style={{ fontSize: '10.5px' }}>{new Date(resp.timestamp).toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#181722', lineHeight: '1.4' }}>
                      {resp.message}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Caja de Respuesta */}
            <form
              onSubmit={handleSendReply}
              style={{
                padding: '16px 20px',
                borderTop: '1px solid var(--line)',
                background: '#FFFFFF',
                display: 'flex',
                gap: '8px'
              }}
            >
              <input
                type="text"
                placeholder="Escribe una respuesta para el cliente..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--line)',
                  fontSize: '13px'
                }}
              />
              <button
                type="submit"
                className="btn primary"
                disabled={sendingReply || !replyMessage.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 14px' }}
              >
                <IconSend size={14} />
                <span>{sendingReply ? 'Enviando...' : 'Responder'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reportar Nuevo Problema */}
      {showCreateModal && (
        <div
          className="overlay"
          onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}
          role="dialog"
        >
          <div className="panel" style={{ width: '480px' }}>
            <div className="panel-head">
              <div>
                <h2>Reportar Queja o Problema</h2>
                <p>Ingresa los detalles del fallo reportado por el cliente</p>
              </div>
              <button
                type="button"
                className="panel-close"
                onClick={() => setShowCreateModal(false)}
              >
                <IconX size={14} />
              </button>
            </div>

            <form className="panel-body" onSubmit={handleCreateTicket}>
              <div className="f-field">
                <label>Título del problema</label>
                <input
                  type="text"
                  placeholder="Ej. Descuadre en corte Z al final del día"
                  value={newTicketForm.title}
                  onChange={(e) => setNewTicketForm({ ...newTicketForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-grid" style={{ marginTop: '10px' }}>
                <div className="f-field">
                  <label>Categoría</label>
                  <select
                    value={newTicketForm.category}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, category: e.target.value })}
                  >
                    <option value="Facturación / NCF">Facturación / NCF</option>
                    <option value="Caja y Cuadre">Caja y Cuadre</option>
                    <option value="Planes y Pagos">Planes y Pagos</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div className="f-field">
                  <label>Prioridad</label>
                  <select
                    value={newTicketForm.priority}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, priority: e.target.value })}
                  >
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                    <option value="Crítica">Crítica</option>
                  </select>
                </div>
              </div>

              <div className="form-grid" style={{ marginTop: '10px' }}>
                <div className="f-field">
                  <label>Cliente / Usuario</label>
                  <input
                    type="text"
                    value={newTicketForm.userName}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, userName: e.target.value })}
                    required
                  />
                </div>

                <div className="f-field">
                  <label>Empresa</label>
                  <input
                    type="text"
                    value={newTicketForm.companyName}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, companyName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="f-field" style={{ marginTop: '10px' }}>
                <label>Descripción detallada del incidente</label>
                <textarea
                  rows={4}
                  placeholder="Describe qué estaba haciendo el usuario, qué mensaje de error apareció y cómo afecta la operación..."
                  value={newTicketForm.description}
                  onChange={(e) => setNewTicketForm({ ...newTicketForm, description: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--line)',
                    fontFamily: 'inherit',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div className="panel-footer" style={{ padding: '16px 0 0', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn primary"
                  disabled={creatingTicket}
                >
                  {creatingTicket ? 'Guardando...' : 'Crear Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
