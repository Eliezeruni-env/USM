import React, { useState, useEffect, useRef } from 'react';
import { ticketService, LeadItem } from '../services/ticketService';
import { IconBell, IconX, IconMessageSquare, IconExternalLink, IconCheck } from './icons/FeatherIcons';

export function playDemoChime(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    // Tone 1: 587.33 Hz (D5) - Campana suave
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.3, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    // Tone 2: 880.00 Hz (A5) - Brillo armónico
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.1);
    gain2.gain.setValueAtTime(0, now + 0.1);
    gain2.gain.linearRampToValueAtTime(0.35, now + 0.13);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.6);

    // Tone 3: 1174.66 Hz (D6) - Eco sutil
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(1174.66, now + 0.22);
    gain3.gain.setValueAtTime(0, now + 0.22);
    gain3.gain.linearRampToValueAtTime(0.2, now + 0.25);
    gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now + 0.22);
    osc3.stop(now + 0.7);
  } catch (err) {
    console.warn('Audio demo notification error:', err);
  }
}

interface DemoNotificationBellProps {
  onSelectView?: (view: string) => void;
}

export default function DemoNotificationBell({ onSelectView }: DemoNotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastLead, setToastLead] = useState<LeadItem | null>(null);
  const [soundTested, setSoundTested] = useState(false);

  const lastKnownMaxIdRef = useRef<number | null>(null);
  const isFirstLoadRef = useRef(true);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Cerrar popover al hacer clic afuera
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Consulta y Detección de Nuevos Leads en Tiempo Real (Polling cada 8s)
  const checkNewLeads = async () => {
    try {
      const res = await ticketService.list({ pageSize: 10 });
      const items: LeadItem[] = res?.items || [];
      setLeads(items);

      if (items.length === 0) return;

      const currentMaxId = Math.max(...items.map((l) => l.id));

      if (isFirstLoadRef.current) {
        // Primera carga: registrar el ID más alto conocido
        isFirstLoadRef.current = false;
        const storedSeenId = Number(localStorage.getItem('cuadre_last_seen_demo_id') || '0');
        lastKnownMaxIdRef.current = Math.max(currentMaxId, storedSeenId);

        // Contar cuántos no han sido vistos
        const unread = items.filter((l) => l.id > storedSeenId && l.status === 'new').length;
        setUnreadCount(unread);
        return;
      }

      // Si llegó un nuevo lead con ID superior al conocido
      if (lastKnownMaxIdRef.current != null && currentMaxId > lastKnownMaxIdRef.current) {
        const brandNewLeads = items.filter((l) => l.id > (lastKnownMaxIdRef.current || 0));
        const latestNewLead = brandNewLeads[0] || items[0];

        // 🔔 Emitir sonido de campana en tiempo real
        playDemoChime();

        // Mostrar notificación flotante Toast
        setToastLead(latestNewLead);
        setTimeout(() => {
          setToastLead((curr) => (curr?.id === latestNewLead.id ? null : curr));
        }, 7000);

        // Actualizar contador y referencia
        setUnreadCount((prev) => prev + brandNewLeads.length);
        lastKnownMaxIdRef.current = currentMaxId;
      }
    } catch (err) {
      // Ignorar errores silenciosos de polling
    }
  };

  useEffect(() => {
    checkNewLeads();
    const interval = setInterval(checkNewLeads, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleOpen = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState && unreadCount > 0) {
      // Marcar como vistos
      if (leads.length > 0) {
        const maxId = Math.max(...leads.map((l) => l.id));
        localStorage.setItem('cuadre_last_seen_demo_id', String(maxId));
      }
      setUnreadCount(0);
    }
  };

  const handleTestSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    playDemoChime();
    setSoundTested(true);
    setTimeout(() => setSoundTested(false), 2000);
  };

  const handleItemClick = (lead: LeadItem) => {
    setIsOpen(false);
    onSelectView?.('tickets');
  };

  const handleMarkAllAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (leads.length > 0) {
      const maxId = Math.max(...leads.map((l) => l.id));
      localStorage.setItem('cuadre_last_seen_demo_id', String(maxId));
    }
    setUnreadCount(0);
  };

  const formatTimeAgo = (dateStr: string) => {
    if (!dateStr) return 'Hoy';
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffSec < 60) return 'Hace unos segundos';
    if (diffSec < 3600) return `Hace ${Math.floor(diffSec / 60)} min`;
    if (diffSec < 86400) return `Hace ${Math.floor(diffSec / 3600)} h`;
    return date.toLocaleDateString('es-DO', { day: 'numeric', month: 'short' });
  };

  return (
    <div style={{ position: 'relative' }} ref={popoverRef}>
      {/* Botón de la Campanita */}
      <button
        type="button"
        onClick={handleToggleOpen}
        title="Solicitudes de Demo en Vivo (Notificaciones)"
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '36px',
          height: '36px',
          borderRadius: '9px',
          background: isOpen ? '#EEECFD' : '#FAF9FD',
          border: isOpen ? '1px solid #C4B5FD' : '1px solid #E2E8F0',
          color: unreadCount > 0 ? '#4F46E5' : '#64748B',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        <IconBell size={18} />

        {/* Badge de contador con animación si hay nuevas */}
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-3px',
              right: '-3px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '999px',
              background: '#E11D48',
              color: '#fff',
              fontSize: '10px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 0 2px #fff, 0 2px 4px rgba(225, 29, 72, 0.4)',
              animation: 'pulse 1.8s infinite'
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Desplegable */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            width: '380px',
            maxWidth: '92vw',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
            zIndex: 1000,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeIn 0.15s ease'
          }}
        >
          {/* Header del Popover */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid #F1F5F9',
              background: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#181722' }}>
                Solicitudes de Demo
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: '999px',
                  background: '#EFF6FF',
                  color: '#2563EB'
                }}
              >
                {leads.length}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={handleTestSound}
                title="Probar sonido de notificación"
                style={{
                  background: soundTested ? '#ECFDF5' : '#fff',
                  border: soundTested ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                  color: soundTested ? '#059669' : '#475569',
                  borderRadius: '6px',
                  padding: '3px 7px',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px'
                }}
              >
                <span>🔔</span>
                <span>{soundTested ? 'Sonó ✓' : 'Probar'}</span>
              </button>

              <button
                type="button"
                onClick={handleMarkAllAsRead}
                title="Marcar todas como vistas"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6366F1',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '3px 6px'
                }}
              >
                Marcar leídas
              </button>
            </div>
          </div>

          {/* Listado de Demos */}
          <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
            {leads.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center', color: '#64748B' }}>
                <IconBell size={24} style={{ color: '#CBD5E1', marginBottom: '8px' }} />
                <div style={{ fontSize: '13px', fontWeight: 600 }}>Sin solicitudes aún</div>
                <div style={{ fontSize: '11.5px', color: '#94A3B8', marginTop: '2px' }}>
                  Cuando alguien pida una demo en la landing sonará aquí.
                </div>
              </div>
            ) : (
              leads.slice(0, 8).map((lead) => {
                const isNew = lead.status === 'new';
                return (
                  <div
                    key={lead.id}
                    onClick={() => handleItemClick(lead)}
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #F1F5F9',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                      background: isNew ? '#FBFDFF' : '#FFFFFF'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#F8FAFC')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = isNew ? '#FBFDFF' : '#FFFFFF')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 700, fontSize: '13px', color: '#1E293B' }}>
                          {lead.companyName}
                        </span>
                        {isNew && (
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              background: '#2563EB'
                            }}
                          />
                        )}
                      </div>
                      <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                        {formatTimeAgo(lead.createdAt)}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: '#475569', marginBottom: '4px' }}>
                      <strong>{lead.fullName}</strong> • {lead.phone}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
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
                        {lead.businessType || 'Comercio'}
                      </span>

                      {lead.city && (
                        <span style={{ fontSize: '10.5px', color: '#64748B' }}>
                          📍 {lead.city}
                        </span>
                      )}

                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          marginLeft: 'auto',
                          background: isNew ? '#EFF6FF' : '#ECFDF5',
                          color: isNew ? '#1D4ED8' : '#047857'
                        }}
                      >
                        {isNew ? 'Nueva Demo' : lead.status}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer del Popover */}
          <div
            style={{
              padding: '10px 16px',
              borderTop: '1px solid #F1F5F9',
              background: '#FAF9FD',
              textAlign: 'center'
            }}
          >
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onSelectView?.('tickets');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#4F46E5',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span>Ver todas en Prospectos &amp; Demos</span>
              <span>→</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Toast Alert cuando llega un demo en tiempo real */}
      {toastLead && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#FFFFFF',
            border: '1px solid #BFDBFE',
            borderRadius: '12px',
            padding: '16px 20px',
            boxShadow: '0 12px 32px rgba(37, 99, 235, 0.2)',
            zIndex: 9999,
            maxWidth: '380px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              flexShrink: 0
            }}
          >
            🔔
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#181722', marginBottom: '2px' }}>
              ¡Nueva Solicitud de Demo!
            </div>
            <div style={{ fontSize: '12.5px', color: '#334155', lineHeight: 1.4 }}>
              <strong>{toastLead.fullName}</strong> de <strong>{toastLead.companyName}</strong> ({toastLead.city || 'RD'}) acaba de solicitar una demostración.
            </div>
            <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  setToastLead(null);
                  onSelectView?.('tickets');
                }}
                style={{ padding: '4px 10px', fontSize: '12px' }}
              >
                Ver Solicitud
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setToastLead(null)}
                style={{ padding: '4px 8px', fontSize: '12px' }}
              >
                Cerrar
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setToastLead(null)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#94A3B8',
              padding: '2px'
            }}
          >
            <IconX size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
