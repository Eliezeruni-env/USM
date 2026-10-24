import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { useUsers } from '../context/UserContext';
import { IconX, IconCheck, IconExternalLink, IconCopy, IconShield } from './icons/FeatherIcons';

interface ImpersonateModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any | null;
}

export default function ImpersonateModal({ isOpen, onClose, user }: ImpersonateModalProps) {
  const { showToast } = useUsers();
  const [loading, setLoading] = useState(false);
  const [sessionData, setSessionData] = useState<{
    token: string;
    clientLaunchUrl: string;
    user: any;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    if (isOpen && user?.id) {
      setLoading(true);
      setSessionData(null);
      setCopiedLink(false);
      setCopiedToken(false);

      authService.impersonateUser(user.id)
        .then((res) => {
          if (res?.success) {
            setSessionData({
              token: res.token || res.accessToken,
              clientLaunchUrl: res.clientLaunchUrl || `https://pos.cuadreenv.com?impersonate_token=${res.token}`,
              user: res.user || user
            });
          } else {
            showToast(res?.message || 'Error generando sesión de impersonación.', 'error');
            onClose();
          }
        })
        .catch((err) => {
          showToast(err?.response?.data?.message || err?.message || 'Error al impersonar usuario.', 'error');
          onClose();
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const handleLaunchSession = () => {
    if (!sessionData?.clientLaunchUrl) return;
    window.open(sessionData.clientLaunchUrl, '_blank', 'noopener,noreferrer');
    showToast('Abriendo CuadreEnv POS con sesión de impersonación...', 'success');
  };

  const handleCopyLaunchUrl = () => {
    if (!sessionData?.clientLaunchUrl) return;
    navigator.clipboard.writeText(sessionData.clientLaunchUrl);
    setCopiedLink(true);
    showToast('¡Enlace de acceso directo 1-Click copiado!', 'success');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyToken = () => {
    if (!sessionData?.token) return;
    navigator.clipboard.writeText(sessionData.token);
    setCopiedToken(true);
    showToast('¡Token Bearer copiado al portapapeles!', 'success');
    setTimeout(() => setCopiedToken(false), 2500);
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 10000 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '560px',
          width: '94%',
          background: '#FFFFFF',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
        }}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #4338CA 0%, #312E81 100%)',
            padding: '20px 24px',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px'
              }}
            >
              👤
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>
                Impersonación ("Login As")
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#E0E7FF' }}>
                Acceso de Soporte Técnico y Diagnóstico en Tiempo Real
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              padding: '6px'
            }}
          >
            <IconX size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '36px 0', color: '#6366F1' }}>
              <div style={{ fontSize: '32px', marginBottom: '10px' }}>⏳</div>
              <div style={{ fontWeight: 700, fontSize: '14px' }}>Generando sesión de soporte seguro...</div>
              <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>Firmando credenciales y registrando en auditoría</div>
            </div>
          ) : sessionData ? (
            <div>
              {/* Target User Info Banner */}
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '18px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '15px', color: '#0F172A' }}>
                      {user.fullName || user.userName || user.email}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                      {user.email} • <span style={{ fontWeight: 600, color: '#4338CA' }}>{user.role || 'Usuario'}</span>
                    </div>
                  </div>
                  <div
                    style={{
                      background: '#EEF2FF',
                      border: '1px solid #C7D2FE',
                      color: '#4338CA',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontWeight: 700
                    }}
                  >
                    🏢 {user.companyName || `Empresa #${user.companyId || 1}`}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '12px',
                    paddingTop: '10px',
                    borderTop: '1px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '11.5px',
                    color: '#15803D'
                  }}
                >
                  <IconShield size={13} color="#15803D" />
                  <span>Sesión generada con privilegios del cliente (válida por 4 horas).</span>
                </div>
              </div>

              {/* Botón Principal: Abrir POS */}
              <button
                type="button"
                onClick={handleLaunchSession}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '14px 20px',
                  fontSize: '14px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
                  marginBottom: '12px',
                  transition: 'all 0.15s ease'
                }}
              >
                <IconExternalLink size={17} />
                <span>🚀 Abrir CuadreEnv POS como este Usuario</span>
              </button>

              {/* Acciones Secundarias */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handleCopyLaunchUrl}
                  style={{
                    background: copiedLink ? '#DCFCE7' : '#F1F5F9',
                    color: copiedLink ? '#15803D' : '#334155',
                    border: copiedLink ? '1px solid #86EFAC' : '1px solid #CBD5E1',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  {copiedLink ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  <span>{copiedLink ? '¡Enlace Copiado!' : 'Copiar Enlace Directo'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyToken}
                  style={{
                    background: copiedToken ? '#DCFCE7' : '#F1F5F9',
                    color: copiedToken ? '#15803D' : '#334155',
                    border: copiedToken ? '1px solid #86EFAC' : '1px solid #CBD5E1',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  {copiedToken ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  <span>{copiedToken ? '¡Token Copiado!' : 'Copiar Token Bearer'}</span>
                </button>
              </div>

              {/* Trazabilidad y Seguridad */}
              <div
                style={{
                  marginTop: '16px',
                  padding: '10px 12px',
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#92400E',
                  lineHeight: '1.4'
                }}
              >
                🔒 <strong>Auditoría activa:</strong> Esta acción fue registrada con tu firma de Master Owner. Cualquier operación realizada se identificará con la marca <code>isImpersonated: true</code>.
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
