import React, { useState, useEffect } from 'react';
import { useUsers } from '../context/UserContext';
import { useCurrency } from '../context/CurrencyContext';
import { userService } from '../services/userService';
import { projectService } from '../services/projectService';
import { mockAnalyticsService } from '../services/mockAnalyticsService';
import { IconX, IconCheck, IconRefresh } from './icons/FeatherIcons';
import {
  CUADRE_ENV_MENU_CATALOG,
  CUADRE_ENV_ALL_ITEMS,
  DEFAULT_ROLE_MODULES,
  resolveMenuItemAssignment
} from '../constants/modules.constant';

const DEFAULT_PROJECTS = [
  { id: 'PRJ-CUADRE', name: 'CuadreEnv SaaS', shortName: 'CuadreEnv', price: 49, description: 'Control de caja, arqueo ciego y cierres Z' }
];

const CITY_PRESETS: Record<string, { lat: number; lng: number; country: string }> = {
  'Santo Domingo': { lat: 18.4861, lng: -69.9312, country: 'República Dominicana' },
  'Santiago de los Caballeros': { lat: 19.4517, lng: -70.6970, country: 'República Dominicana' },
  'Punta Cana': { lat: 18.5601, lng: -68.3725, country: 'República Dominicana' },
  'La Romana': { lat: 18.4273, lng: -68.9728, country: 'República Dominicana' },
  'Puerto Plata': { lat: 19.7934, lng: -70.6884, country: 'República Dominicana' },
  'San Cristóbal': { lat: 18.4167, lng: -70.1000, country: 'República Dominicana' },
  'San Pedro de Macorís': { lat: 18.4539, lng: -69.3086, country: 'República Dominicana' },
  'La Vega': { lat: 19.2220, lng: -70.5296, country: 'República Dominicana' },
  'Higüey': { lat: 18.6150, lng: -68.7079, country: 'República Dominicana' },
  'Miami': { lat: 25.7617, lng: -80.1918, country: 'Estados Unidos' },
  'Madrid': { lat: 40.4168, lng: -3.7038, country: 'España' }
};

// Generador de contraseña aleatoria segura
function generateSecurePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789#@$%';
  let pass = '';
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

export default function UserModal() {
  const {
    isModalOpen,
    setIsModalOpen,
    modalMode,
    currentUser,
    companies,
    fetchUsers,
    showToast
  } = useUsers();

  const { format, formatMonthly, currency } = useCurrency();

  const [availableProjects, setAvailableProjects] = useState<any[]>(DEFAULT_PROJECTS);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(['PRJ-CUADRE']);
  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>([]);
  const [unsupportedModuleIds, setUnsupportedModuleIds] = useState<string[]>([]);
  const [isDetectingIP, setIsDetectingIP] = useState(false);

  const [formData, setFormData] = useState<any>({
    firstName: '',
    lastName: '',
    identification: '',
    birthDate: '',
    gender: 'Femenino',
    phoneNumber: '',
    email: '',
    userName: '',
    password: '',
    role: 'Admin',
    companyId: 0,
    companyName: '',
    address: 'Av. Winston Churchill #45, Piantini',
    city: 'Santo Domingo',
    country: 'República Dominicana',
    ipAddress: '179.52.144.82',
    latitude: 18.4861,
    longitude: -69.9312,
    operatingLocation: 'Santo Domingo - Terminal Principal',
    assignedProjects: [] as any[],
    plan: {
      name: 'CuadreEnv SaaS',
      price: 49,
      currency: 'USD',
      billingCycle: 'mensual',
      status: 'paid'
    }
  });

  const [companySearch, setCompanySearch] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Cargar catálogo de proyectos de la plataforma
  useEffect(() => {
    projectService.getProjects()
      .then(list => {
        if (Array.isArray(list) && list.length > 0) {
          setAvailableProjects(list);
        }
      })
      .catch(() => {});
  }, []);

  const handleAutoDetectIP = async () => {
    setIsDetectingIP(true);
    try {
      const res = await fetch('https://ipapi.co/json/').then(r => r.json()).catch(() => null);
      if (res && res.ip) {
        const detectedCity = res.city || 'Santo Domingo';
        const detectedCountry = res.country_name || 'República Dominicana';
        const detectedLat = Number(res.latitude) || 18.4861;
        const detectedLng = Number(res.longitude) || -69.9312;
        const detectedOrg = res.org || 'Claro / Altice';
        setFormData(prev => ({
          ...prev,
          ipAddress: res.ip,
          city: detectedCity,
          country: detectedCountry,
          latitude: detectedLat,
          longitude: detectedLng,
          operatingLocation: `${detectedCity} • ${detectedOrg}`
        }));
        showToast(`IP y Ubicación detectadas: ${res.ip} (${detectedCity}, ${detectedCountry})`, 'success');
        return;
      }
      const ipify = await fetch('https://api.ipify.org?format=json').then(r => r.json()).catch(() => null);
      if (ipify && ipify.ip) {
        setFormData(prev => ({
          ...prev,
          ipAddress: ipify.ip,
          operatingLocation: `${prev.city || 'Santo Domingo'} (IP: ${ipify.ip})`
        }));
        showToast(`IP pública detectada: ${ipify.ip}`, 'success');
      } else {
        setFormData(prev => ({ ...prev, ipAddress: '179.52.144.82' }));
        showToast('IP asignada por defecto de red: 179.52.144.82', 'info');
      }
    } catch {
      setFormData(prev => ({ ...prev, ipAddress: '179.52.144.82' }));
      showToast('IP asignada: 179.52.144.82 (República Dominicana)', 'info');
    } finally {
      setIsDetectingIP(false);
    }
  };

  const handleCityChange = (newCity: string) => {
    const preset = CITY_PRESETS[newCity];
    setFormData(prev => ({
      ...prev,
      city: newCity,
      country: preset ? preset.country : prev.country,
      latitude: preset ? preset.lat : prev.latitude,
      longitude: preset ? preset.lng : prev.longitude,
      operatingLocation: preset ? `${newCity} - Terminal Principal` : prev.operatingLocation
    }));
  };

  // Inicializar formulario al abrir modal
  useEffect(() => {
    if (modalMode === 'edit' && currentUser) {
      const userPrjIds = (currentUser.assignedProjects && currentUser.assignedProjects.length > 0)
        ? currentUser.assignedProjects.map(p => p.projectId)
        : ['PRJ-CUADRE'];
      setSelectedProjectIds(userPrjIds);

      let resolvedFirstName = currentUser.firstName || '';
      let resolvedLastName = currentUser.lastName || '';
      if ((!resolvedFirstName || !resolvedLastName) && currentUser.fullName) {
        const parts = currentUser.fullName.trim().split(' ');
        resolvedFirstName = resolvedFirstName || parts[0] || '';
        resolvedLastName = resolvedLastName || parts.slice(1).join(' ') || '';
      }

      const effectiveRole = currentUser.role || ((currentUser.isSuperUser || currentUser.role === 'SuperAdmin')
        ? 'SuperAdmin'
        : 'Admin');

      setFormData({
        firstName: resolvedFirstName,
        lastName: resolvedLastName,
        identification: currentUser.identification || '',
        birthDate: currentUser.birthDate ? currentUser.birthDate.split('T')[0] : '',
        gender: currentUser.gender || 'Femenino',
        phoneNumber: currentUser.phoneNumber || '',
        email: currentUser.email || '',
        userName: currentUser.userName || currentUser.email || '',
        password: '',
        role: effectiveRole,
        companyId: currentUser.companyId !== undefined ? currentUser.companyId : 0,
        companyName: currentUser.companyName || '',
        address: currentUser.address || 'Av. Winston Churchill #45, Piantini',
        city: currentUser.city || 'Santo Domingo',
        country: currentUser.country || 'República Dominicana',
        ipAddress: currentUser.ipAddress || '179.52.144.82',
        latitude: currentUser.latitude || 18.4861,
        longitude: currentUser.longitude || -69.9312,
        operatingLocation: currentUser.operatingLocation || 'Santo Domingo - Terminal Principal',
        assignedProjects: currentUser.assignedProjects || [],
        plan: currentUser.plan || {
          name: 'Pro',
          price: 79,
          currency: 'USD',
          billingCycle: 'mensual',
          status: 'paid'
        }
      });
      setCompanySearch(currentUser.companyName || (currentUser.companyId === 0 ? 'Sin Empresa (SaaS Onboarding)' : ''));
      const rawMods = currentUser.allowedModules ?? currentUser.modules ??
        currentUser.AllowedModules ?? currentUser.AllowedModulesJson ??
        currentUser.allowedModuleJson ?? currentUser.allowedModulesJson;
      const assignment = resolveMenuItemAssignment(rawMods);
      setSelectedModuleIds(assignment.itemIds);
      setUnsupportedModuleIds(assignment.unsupportedIds);
      setErrors({});
    } else {
      setSelectedProjectIds(['PRJ-CUADRE']);
      setSelectedModuleIds(DEFAULT_ROLE_MODULES['Admin'] || []);
      setUnsupportedModuleIds([]);
      setFormData({
        firstName: '',
        lastName: '',
        identification: '',
        birthDate: '',
        gender: 'Femenino',
        phoneNumber: '',
        email: '',
        userName: '',
        password: generateSecurePassword(),
        role: 'Admin',
        companyId: 0,
        companyName: '',
        address: 'Av. Winston Churchill #45, Piantini',
        city: 'Santo Domingo',
        country: 'República Dominicana',
        ipAddress: '179.52.144.82',
        latitude: 18.4861,
        longitude: -69.9312,
        operatingLocation: 'Santo Domingo - Terminal Principal',
        assignedProjects: [
          {
            projectId: 'PRJ-CUADRE',
            projectName: 'CuadreEnv SaaS',
            price: 49,
            status: 'active',
            assignedAt: new Date().toISOString()
          }
        ],
        plan: {
          name: 'CuadreEnv SaaS',
          price: 49,
          currency: 'USD',
          billingCycle: 'mensual',
          status: 'paid'
        }
      });
      setCompanySearch('⚡ Sin Empresa (SaaS Onboarding)');
      setErrors({});
    }
  }, [modalMode, currentUser, isModalOpen]);

  const handleToggleModule = (modId: string) => {
    setSelectedModuleIds(prev =>
      prev.includes(modId) ? prev.filter(id => id !== modId) : [...prev, modId]
    );
  };

  const handleToggleSectionModules = (sectionItems: any[], selectAll: boolean) => {
    const itemIds = sectionItems.map(i => i.id);
    setSelectedModuleIds(prev => {
      if (selectAll) {
        return Array.from(new Set([...prev, ...itemIds]));
      } else {
        return prev.filter(id => !itemIds.includes(id));
      }
    });
  };

  const handleSelectAllModules = () => {
    setSelectedModuleIds(CUADRE_ENV_ALL_ITEMS.map(i => i.id));
  };

  const handleDeselectAllModules = () => {
    setSelectedModuleIds([]);
  };

  const handleResetRoleModules = (roleName: string) => {
    const defaultMods = DEFAULT_ROLE_MODULES[roleName] || [];
    setSelectedModuleIds(defaultMods);
  };

  if (!isModalOpen) return null;

  const handleToggleProject = (projectId) => {
    let nextIds;
    if (selectedProjectIds.includes(projectId)) {
      if (selectedProjectIds.length === 1) {
        showToast('Debes asignar al menos un proyecto al cliente.', 'error');
        return;
      }
      nextIds = selectedProjectIds.filter(id => id !== projectId);
    } else {
      nextIds = [...selectedProjectIds, projectId];
    }
    setSelectedProjectIds(nextIds);

    const totalPrjPrice = nextIds.reduce((sum, id) => {
      const p = availableProjects.find(x => x.id === id);
      return sum + (p ? Number(p.price || 0) : 0);
    }, 0);

    const updatedProjects = nextIds.map(id => {
      const existing = (currentUser?.assignedProjects || []).find(p => p.projectId === id);
      if (existing) return existing;
      const p = availableProjects.find(x => x.id === id);
      return {
        projectId: id,
        projectName: p?.name || id,
        price: p?.price || 0,
        status: formData.plan?.status === 'paid' ? 'active' : 'pending',
        assignedAt: new Date().toISOString()
      };
    });

    setFormData(prev => ({
      ...prev,
      assignedProjects: updatedProjects,
      projectIds: nextIds,
      plan: {
        ...prev.plan,
        price: totalPrjPrice,
        name: nextIds.length > 1 ? `Multi-Proyecto (${nextIds.length})` : (availableProjects.find(x => x.id === nextIds[0])?.shortName || 'Pro')
      }
    }));
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleGeneratePassword = () => {
    setFormData(prev => ({ ...prev, password: generateSecurePassword() }));
  };

  const validate = async () => {
    const errs: Record<string, string> = {};
    const fName = formData.firstName.trim();
    const lName = formData.lastName.trim();

    if (!fName && !lName) {
      errs.firstName = 'El nombre es obligatorio.';
    } else if (!fName) {
      errs.firstName = 'El nombre es obligatorio.';
    }

    if (!formData.email.trim()) {
      errs.email = 'El correo electrónico es obligatorio.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Formato de correo inválido.';
    }

    if (!formData.userName.trim() && !formData.email.trim()) {
      errs.userName = 'El nombre de usuario es obligatorio.';
    }

    if (modalMode === 'create') {
      if (!formData.password || formData.password.length < 8) {
        errs.password = 'La contraseña debe tener al menos 8 caracteres.';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isValid = await validate();
    if (!isValid) return;

    setSubmitting(true);
    try {
      // Si seleccionó todos los módulos disponibles, guardar como '*' (acceso total)
      const isAllSelected =
        selectedModuleIds.length === CUADRE_ENV_ALL_ITEMS.length &&
        CUADRE_ENV_ALL_ITEMS.every((item) => selectedModuleIds.includes(item.id));
      let modulesToSave: string[] = [];
      if (isAllSelected) {
        modulesToSave = ['*'];
      } else {
        // Guardar solo los IDs de items seleccionados (limpio, sin duplicados)
        modulesToSave = Array.from(new Set(selectedModuleIds));
      }

      const fullNameResolved = `${formData.firstName || ''} ${formData.lastName || ''}`.trim() || formData.email;

      const payload = {
        ...formData,
        fullName: fullNameResolved,
        projectIds: selectedProjectIds,
        allowedModules: modulesToSave,
        modules: modulesToSave,
        allowedModuleJson: JSON.stringify(modulesToSave),
        allowedModulesJson: JSON.stringify(modulesToSave),
        AllowedModulesJson: JSON.stringify(modulesToSave),
        assignedProjects: formData.assignedProjects && formData.assignedProjects.length > 0
          ? formData.assignedProjects
          : selectedProjectIds.map(id => {
              const existing = (currentUser?.assignedProjects || []).find(p => p.projectId === id);
              if (existing) return existing;
              const p = availableProjects.find(x => x.id === id);
              return {
                projectId: id,
                projectName: p?.name || id,
                price: p?.price || 0,
                status: formData.plan?.status === 'paid' ? 'active' : 'pending',
                assignedAt: new Date().toISOString()
              };
            })
      };
      ['identification', 'birthDate', 'gender', 'phoneNumber', 'companyId'].forEach((field) => {
        if (payload[field] === '') delete payload[field];
      });
      if (modalMode === 'edit' && !payload.password) delete payload.password;

      if (modalMode === 'create') {
        await userService.create(payload);
        showToast('Usuario creado exitosamente con sus proyectos SaaS asignados.');
      } else {
        await userService.update(currentUser.id, payload);
        showToast('Usuario y proyectos actualizados exitosamente.');
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const availableCustomRoles = mockAnalyticsService.getRoles();
  const roleOptions = [
    {
      id: 'Admin',
      name: 'Admin de Empresa (Tenant Owner)',
      desc: 'Administrador de empresa en CuadreEnv SaaS. Acceso total a los módulos contratados.'
    },
    {
      id: 'Supervisor',
      name: 'Supervisor de Operaciones',
      desc: 'Supervisión de operaciones, arqueo de caja, auditoría e inventario.'
    },
    {
      id: 'Cajero',
      name: 'Cajero',
      desc: 'Operación diaria de caja registradora, turnos y ventas rápidas.'
    },
    {
      id: 'Vendedor',
      name: 'Vendedor',
      desc: 'Gestión comercial de ventas, clientes y catálogo de productos.'
    },
    ...availableCustomRoles
      .filter(r => !['Admin', 'SuperAdmin', 'SuperAdmin General', 'Admin de Empresa (Tenant Owner)', 'Supervisor', 'Supervisor de Operaciones', 'Cajero', 'Vendedor'].includes(r.name))
      .map(r => ({
        id: r.name,
        name: r.name,
        desc: `${r.description || 'Rol personalizado'} (${r.modules?.length || 0} módulos asignados)`
      }))
  ];

  return (
    <div
      className="overlay"
      onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}
      role="dialog"
      aria-modal="true"
    >
      <div className="panel">
        {/* Header */}
        <div className="panel-head">
          <div>
            <h2>{modalMode === 'create' ? 'Nuevo Usuario / Administrador de Empresa' : 'Editar Usuario'}</h2>
            <p>
              {modalMode === 'create'
                ? 'Registra un Administrador de Empresa (Tenant Owner) o colaborador para CuadreEnv SaaS'
                : `Modifica los datos y credenciales de ${currentUser?.fullName || currentUser?.name || 'usuario'}`}
            </p>
          </div>
          <button
            type="button"
            className="panel-close"
            onClick={() => setIsModalOpen(false)}
            aria-label="Cerrar modal"
          >
            <IconX size={14} />
          </button>
        </div>

        {/* Body Form */}
        <form className="panel-body" onSubmit={handleSubmit}>
          {/* BANNER INFORMATIVO MULTI-TENANT */}
          <div style={{
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '10px',
            padding: '11px 14px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span style={{ fontSize: '20px' }}>🏢</span>
            <div style={{ fontSize: '12px', color: '#166534', lineHeight: '1.4' }}>
              <strong>Arquitectura Multi-Tenant CuadreEnv:</strong> Desde USM registras las cuentas de <strong>Administrador de Empresa (Tenant Owner)</strong>. Los roles operativos internos (Cajeros, Vendedores, Supervisores) son creados y asignados directamente dentro de CuadreEnv SaaS por el Administrador de cada empresa.
            </div>
          </div>

          {/* DATOS PERSONALES */}
          <div className="form-section">
            <div className="form-section-title">Datos personales</div>
            <div className="form-grid">
              <div className="f-field">
                <label htmlFor="f-name">Nombre</label>
                <input
                  id="f-name"
                  type="text"
                  placeholder="Ej. Wendy"
                  value={formData.firstName}
                  onChange={(e) => handleChange('firstName', e.target.value)}
                  aria-label="Nombre del usuario"
                />
                {errors.firstName && <div className="err-msg">{errors.firstName}</div>}
              </div>

              <div className="f-field">
                <label htmlFor="f-lastname">Apellido</label>
                <input
                  id="f-lastname"
                  type="text"
                  placeholder="Ej. Ferreira"
                  value={formData.lastName}
                  onChange={(e) => handleChange('lastName', e.target.value)}
                  aria-label="Apellido del usuario"
                />
                {errors.lastName && <div className="err-msg">{errors.lastName}</div>}
              </div>

              <div className="f-field">
                <label htmlFor="f-ident">Cédula / identificación</label>
                <input
                  id="f-ident"
                  type="text"
                  placeholder="000-0000000-0"
                  value={formData.identification}
                  onChange={(e) => handleChange('identification', e.target.value)}
                  aria-label="Cédula o identificación"
                />
              </div>

              <div className="f-field">
                <label htmlFor="f-birthdate">Fecha de nacimiento</label>
                <input
                  id="f-birthdate"
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => handleChange('birthDate', e.target.value)}
                  aria-label="Fecha de nacimiento"
                />
              </div>

              <div className="f-field">
                <label htmlFor="f-gender">Género</label>
                <select
                  id="f-gender"
                  value={formData.gender}
                  onChange={(e) => handleChange('gender', e.target.value)}
                  aria-label="Género"
                >
                  <option value="Femenino">Femenino</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>

              <div className="f-field">
                <label htmlFor="f-phone">Teléfono</label>
                <input
                  id="f-phone"
                  type="text"
                  placeholder="(809) 000-0000"
                  value={formData.phoneNumber}
                  onChange={(e) => handleChange('phoneNumber', e.target.value)}
                  aria-label="Teléfono de contacto"
                />
              </div>
            </div>
          </div>

          {/* ACCESO AL SISTEMA */}
          <div className="form-section">
            <div className="form-section-title">Acceso al sistema</div>
            <div className="form-grid">
              <div className="f-field">
                <label htmlFor="f-email">Email</label>
                <input
                  id="f-email"
                  type="email"
                  placeholder="usuario@cuadreenv.com"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  aria-label="Correo electrónico"
                />
                {errors.email && <div className="err-msg">{errors.email}</div>}
              </div>

              <div className="f-field">
                <label htmlFor="f-username">Nombre de usuario</label>
                <input
                  id="f-username"
                  type="text"
                  placeholder="wendy.ferreira"
                  value={formData.userName}
                  onChange={(e) => handleChange('userName', e.target.value)}
                  aria-label="Nombre de usuario para inicio de sesión"
                />
                {errors.userName && <div className="err-msg">{errors.userName}</div>}
              </div>
            </div>

            {/* Contraseña inicial (solo en modo creación) */}
            {modalMode === 'create' && (
              <div className="form-grid full" style={{ marginTop: '14px' }}>
                <div className="f-field">
                  <label htmlFor="f-password">Contraseña inicial</label>
                  <div className="gen-pass">
                    <input
                      id="f-password"
                      type="text"
                      value={formData.password}
                      onChange={(e) => handleChange('password', e.target.value)}
                      aria-label="Contraseña inicial generada"
                    />
                    <button
                      type="button"
                      className="gen-btn"
                      title="Generar nueva contraseña"
                      onClick={handleGeneratePassword}
                      aria-label="Generar nueva contraseña aleatoria"
                    >
                      <IconRefresh size={16} />
                    </button>
                  </div>
                  <div className="f-hint">
                    Se enviará por email al usuario. Deberá cambiarla en su primer acceso.
                  </div>
                  {errors.password && <div className="err-msg">{errors.password}</div>}
                </div>
              </div>
            )}
          </div>

          {/* ROL Y ASIGNACIÓN */}
          <div className="form-section">
            <div className="form-section-title">Rol y asignación</div>
            <div className="role-picker">
              {roleOptions.map((opt) => (
                <div
                  key={opt.id}
                  className={`role-opt ${formData.role === opt.id ? 'selected' : ''}`}
                  onClick={() => {
                    handleChange('role', opt.id);
                    if (DEFAULT_ROLE_MODULES[opt.id]) {
                      setSelectedModuleIds(DEFAULT_ROLE_MODULES[opt.id]);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleChange('role', opt.id);
                      if (DEFAULT_ROLE_MODULES[opt.id]) {
                        setSelectedModuleIds(DEFAULT_ROLE_MODULES[opt.id]);
                      }
                    }
                  }}
                  aria-label={`Seleccionar rol ${opt.name}`}
                >
                  <div className="name">{opt.name}</div>
                  <div className="desc">{opt.desc}</div>
                </div>
              ))}
            </div>

            <div className="form-grid full" style={{ marginTop: '14px' }}>
              <div className="f-field">
                <label htmlFor="f-company-text">Empresa / Sucursal (Búsqueda asistida o nueva)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="f-company-text"
                    type="text"
                    list="companies-datalist"
                    placeholder="Escribe el nombre de la empresa o selecciona una sugerencia..."
                    value={companySearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCompanySearch(val);
                      const matched = companies.find(c => c.name.toLowerCase() === val.toLowerCase());
                      if (matched) {
                        handleChange('companyId', matched.id);
                        handleChange('companyName', matched.name);
                      } else if (val.includes('Sin Empresa') || val === '0') {
                        handleChange('companyId', 0);
                        handleChange('companyName', '');
                        handleChange('role', 'Admin');
                      } else {
                        handleChange('companyId', null);
                        handleChange('companyName', val);
                      }
                    }}
                    aria-label="Empresa o sucursal de asignación"
                  />
                  <datalist id="companies-datalist">
                    <option value="⚡ Sin Empresa (SaaS Onboarding)" />
                    {companies.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
                
                {/* Sugerencias Rápidas / Chips */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                  <span
                    style={{
                      fontSize: '11.5px',
                      padding: '3px 9px',
                      borderRadius: '12px',
                      background: formData.companyId === 0 ? '#4B3FDE' : '#F1F0F5',
                      color: formData.companyId === 0 ? '#fff' : '#615F72',
                      cursor: 'pointer',
                      fontWeight: 600
                    }}
                    onClick={() => {
                      setCompanySearch('⚡ Sin Empresa (SaaS Onboarding)');
                      handleChange('companyId', 0);
                      handleChange('companyName', '');
                      handleChange('role', 'Admin');
                    }}
                  >
                    ⚡ Sin Empresa (Onboarding)
                  </span>
                  {companies.slice(0, 3).map(c => (
                    <span
                      key={c.id}
                      style={{
                        fontSize: '11.5px',
                        padding: '3px 9px',
                        borderRadius: '12px',
                        background: formData.companyId === c.id ? '#4B3FDE' : '#F1F0F5',
                        color: formData.companyId === c.id ? '#fff' : '#615F72',
                        cursor: 'pointer'
                      }}
                      onClick={() => {
                        setCompanySearch(c.name);
                        handleChange('companyId', c.id);
                        handleChange('companyName', c.name);
                      }}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>

                {Number(formData.companyId) === 0 && (
                  <div className="f-hint" style={{ color: '#4B3FDE', marginTop: '6px' }}>
                    💡 Al iniciar sesión por primera vez, este usuario será dirigido obligatoriamente a registrar su empresa antes de acceder al resto del sistema.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* UBICACIÓN DE OPERACIÓN DEL SISTEMA Y GEOLOCALIZACIÓN */}
          <div className="form-section">
            <div className="form-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📍</span>
                <span>Ubicación de Operación &amp; Georreferenciación</span>
              </span>
              <button
                type="button"
                onClick={handleAutoDetectIP}
                disabled={isDetectingIP}
                style={{
                  background: '#EEECFD',
                  border: '1px solid #C7D2FE',
                  color: '#4B3FDE',
                  borderRadius: '6px',
                  padding: '5px 12px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: isDetectingIP ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <span>⚡</span>
                <span>{isDetectingIP ? 'Detectando IP...' : 'Autodetectar mi IP & Ubicación'}</span>
              </button>
            </div>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 14px 0' }}>
              Indica la dirección física y terminal donde el usuario operará este proyecto. Esta información se mapeará en el radar en tiempo real.
            </p>

            <div className="form-grid">
              <div className="f-field">
                <label htmlFor="f-address">Dirección de Operación / Sucursal</label>
                <input
                  id="f-address"
                  type="text"
                  placeholder="Ej. Av. Winston Churchill #45, Piantini"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                />
              </div>

              <div className="f-field">
                <label htmlFor="f-city">Ciudad / Región</label>
                <select
                  id="f-city"
                  value={formData.city}
                  onChange={(e) => handleCityChange(e.target.value)}
                >
                  {Object.keys(CITY_PRESETS).map(city => (
                    <option key={city} value={city}>{city} ({CITY_PRESETS[city].country})</option>
                  ))}
                  <option value="Otra Ciudad">Otra Ciudad (Personalizada)</option>
                </select>
              </div>

              <div className="f-field">
                <label htmlFor="f-country">País</label>
                <input
                  id="f-country"
                  type="text"
                  placeholder="República Dominicana"
                  value={formData.country}
                  onChange={(e) => handleChange('country', e.target.value)}
                />
              </div>

              <div className="f-field">
                <label htmlFor="f-ip">Dirección IP Detectada / Asignada</label>
                <input
                  id="f-ip"
                  type="text"
                  placeholder="179.52.144.82"
                  value={formData.ipAddress}
                  onChange={(e) => handleChange('ipAddress', e.target.value)}
                />
              </div>

              <div className="f-field">
                <label htmlFor="f-lat">Latitud GPS</label>
                <input
                  id="f-lat"
                  type="number"
                  step="0.0001"
                  placeholder="18.4861"
                  value={formData.latitude}
                  onChange={(e) => handleChange('latitude', Number(e.target.value))}
                />
              </div>

              <div className="f-field">
                <label htmlFor="f-lng">Longitud GPS</label>
                <input
                  id="f-lng"
                  type="number"
                  step="0.0001"
                  placeholder="-69.9312"
                  value={formData.longitude}
                  onChange={(e) => handleChange('longitude', Number(e.target.value))}
                />
              </div>
            </div>

            {/* Radar / Mini Mapa de Ubicación */}
            <div style={{
              marginTop: '12px',
              padding: '12px 14px',
              borderRadius: '8px',
              background: '#0F172A',
              color: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '18px' }}>📡</span>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#38BDF8' }}>
                    Punto de Operación en Radar: {formData.city || 'Santo Domingo'}, {formData.country || 'DO'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                    IP: {formData.ipAddress || '179.52.144.82'} • Coordenadas: [{Number(formData.latitude || 18.4861).toFixed(4)}, {Number(formData.longitude || -69.9312).toFixed(4)}]
                  </div>
                </div>
              </div>

              <span style={{
                background: '#10B98120',
                border: '1px solid #10B981',
                color: '#10B981',
                padding: '3px 8px',
                borderRadius: '12px',
                fontSize: '11px',
                fontWeight: 700
              }}>
                ● Nodo Georreferenciado
              </span>
            </div>
          </div>

          {/* PROYECTOS SAAS ASIGNADOS (PLATAFORMAS EN ALQUILER) */}
          <div className="form-section">
            <div className="form-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>🚀 Plataformas SaaS Asignadas (Proyectos en Alquiler)</span>
              <span style={{ fontSize: '12px', color: '#4B3FDE', fontWeight: 700 }}>
                {selectedProjectIds.length} {selectedProjectIds.length === 1 ? 'proyecto seleccionado' : 'proyectos seleccionados'}
              </span>
            </div>
            <p style={{ fontSize: '12px', color: '#615F72', margin: '4px 0 10px' }}>
              Elige los proyectos a los que este cliente tendrá acceso. Puedes asignarle múltiples sistemas; el canon de alquiler mensual se calculará automáticamente.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              {availableProjects.map((prj) => {
                const isSelected = selectedProjectIds.includes(prj.id);
                return (
                  <div
                    key={prj.id}
                    onClick={() => handleToggleProject(prj.id)}
                    style={{
                      border: isSelected ? '2px solid #4B3FDE' : '1px solid #E7E6EF',
                      background: isSelected ? '#F5F3FF' : '#FFFFFF',
                      borderRadius: '10px',
                      padding: '11px 12px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            style={{ accentColor: '#4B3FDE', width: '15px', height: '15px', cursor: 'pointer' }}
                          />
                          <span style={{ fontWeight: 700, fontSize: '13px', color: isSelected ? '#3229A8' : '#181722' }}>
                            {prj.shortName || prj.name}
                          </span>
                        </div>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: isSelected ? '#4B3FDE' : '#615F72',
                          background: isSelected ? '#EEECFD' : '#F1F0F5',
                          padding: '2px 7px',
                          borderRadius: '6px'
                        }}>
                          {formatMonthly(prj.price)}
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#615F72', lineHeight: '1.3', paddingLeft: '23px' }}>
                        {prj.description || prj.name}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              padding: '8px 12px',
              marginTop: '10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '12px', color: '#475569', fontWeight: 500 }}>
                Canon total mensual por alquiler de plataformas:
              </span>
              <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#4B3FDE' }}>
                {formatMonthly(formData.plan?.price || 0)}
              </span>
            </div>
          </div>

          {/* MÓDULOS Y NAVEGACIÓN PERMITIDA EN CUADREENV SAAS (28 MÓDULOS CANÓNICOS) */}
          <div className="form-section" style={{ border: '1px solid #C7D2FE', background: '#FAF5FF', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px' }}>🧭</span>
                <span style={{ fontWeight: 800, fontSize: '15px', color: '#31269B' }}>
                  Módulos y Navegación Permitida en CuadreEnv SaaS
                </span>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: '#EEECFD',
                  color: '#4B3FDE'
                }}>
                  {selectedModuleIds.length} de {CUADRE_ENV_ALL_ITEMS.length} activos
                </span>
              </div>

              {/* Botones de acción rápida */}
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={handleSelectAllModules}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#0F172A',
                    cursor: 'pointer'
                  }}
                >
                  ✅ Marcar Todos
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAllModules}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#64748B',
                    cursor: 'pointer'
                  }}
                >
                  Limpiar
                </button>
                <button
                  type="button"
                  onClick={() => handleResetRoleModules(formData.role)}
                  style={{
                    background: '#EEECFD',
                    border: '1px solid #C7D2FE',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#4B3FDE',
                    cursor: 'pointer'
                  }}
                >
                  🔄 Según Rol ({formData.role})
                </button>
              </div>
            </div>

            {unsupportedModuleIds.length > 0 && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  marginBottom: '12px',
                  borderRadius: '8px',
                  border: '1px solid #FCD34D',
                  background: '#FFFBEB',
                  color: '#92400E',
                  fontSize: '12px'
                }}
              >
                La asignación guardada contiene IDs fuera del catálogo actual ({unsupportedModuleIds.join(', ')}).
                Al guardar, se reemplazará por los módulos seleccionados.
              </div>
            )}

            <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 14px 0' }}>
              Elige con precisión cuáles de los módulos y rutas del SaaS podrá ver y operar este usuario. Al iniciar sesión en CuadreEnv, el menú lateral y las rutas responderán dinámicamente a esta configuración sin datos hardcodeados.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {CUADRE_ENV_MENU_CATALOG.map((sec) => {
                const secItemIds = sec.items.map(i => i.id);
                const activeInSection = secItemIds.filter(id => selectedModuleIds.includes(id)).length;
                const allSecSelected = activeInSection === sec.items.length;

                return (
                  <div
                    key={sec.section}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', paddingBottom: '6px', borderBottom: '1px solid #F1F5F9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, fontSize: '13px', color: '#1E293B' }}>
                          {sec.section}
                        </span>
                        <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
                          ({activeInSection} de {sec.items.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSectionModules(sec.items, !allSecSelected)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#4B3FDE',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '2px 6px'
                        }}
                      >
                        {allSecSelected ? 'Deseleccionar sección' : 'Seleccionar sección'}
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '8px' }}>
                      {sec.items.map((item) => {
                        const isChecked = selectedModuleIds.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            onClick={() => handleToggleModule(item.id)}
                            style={{
                              border: isChecked ? '1.5px solid #4B3FDE' : '1px solid #E2E8F0',
                              background: isChecked ? '#F5F3FF' : '#F8FAFC',
                              borderRadius: '8px',
                              padding: '8px 10px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '8px',
                              transition: 'all 0.12s ease'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              style={{
                                accentColor: '#4B3FDE',
                                width: '15px',
                                height: '15px',
                                marginTop: '2px',
                                cursor: 'pointer'
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                                <span style={{ fontWeight: 700, fontSize: '12px', color: isChecked ? '#3229A8' : '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {item.name}
                                </span>
                                <span style={{
                                  fontSize: '9.5px',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  background: isChecked ? '#EEECFD' : '#E2E8F0',
                                  color: isChecked ? '#4B3FDE' : '#64748B',
                                  fontFamily: 'monospace'
                                }}>
                                  {item.route}
                                </span>
                              </div>
                              <p style={{ fontSize: '10.5px', color: '#64748B', margin: '2px 0 0 0', lineHeight: '1.25', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {item.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* PLAN Y PRECIO SAAS */}
          <div className="form-section">
            <div className="form-section-title">Plan de facturación y ciclo</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginTop: '8px' }}>
              {[
                { name: 'Básico', price: 29, desc: '1 caja, 3 usuarios' },
                { name: 'Pro', price: 79, desc: '3 cajas, 10 usuarios, NCF ilimitado', badge: 'Popular' },
                { name: 'Enterprise', price: 199, desc: 'Cajas ilimitadas, multi-sucursal', badge: 'Completo' },
                { name: 'Personalizado', price: 0, desc: 'Tarifa o ciclo a la medida' }
              ].map((p) => {
                const isSelected = formData.plan?.name === p.name;
                return (
                  <div
                    key={p.name}
                    onClick={() => {
                      const newPrice = p.name === 'Personalizado' ? (customPrice || 0) : p.price;
                      handleChange('plan', {
                        ...formData.plan,
                        name: p.name,
                        price: Number(newPrice)
                      });
                    }}
                    style={{
                      border: isSelected ? '2px solid #4B3FDE' : '1px solid #E7E6EF',
                      background: isSelected ? '#EEECFD' : '#FFFFFF',
                      borderRadius: '10px',
                      padding: '12px 10px',
                      cursor: 'pointer',
                      position: 'relative',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {p.badge && (
                      <span style={{
                        position: 'absolute',
                        top: '-8px',
                        right: '8px',
                        background: '#4B3FDE',
                        color: '#fff',
                        fontSize: '9.5px',
                        padding: '1px 6px',
                        borderRadius: '6px',
                        fontWeight: 700
                      }}>
                        {p.badge}
                      </span>
                    )}
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: isSelected ? '#3229A8' : '#181722' }}>
                      {p.name}
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#181722', margin: '4px 0 2px' }}>
                      {p.name === 'Personalizado' ? (customPrice ? formatMonthly(Number(customPrice)) : 'A convenir') : formatMonthly(p.price)}
                    </div>
                    <div style={{ fontSize: '11px', color: '#615F72' }}>{p.desc}</div>
                  </div>
                );
              })}
            </div>

            {formData.plan?.name === 'Personalizado' && (
              <div className="form-grid" style={{ marginTop: '12px' }}>
                <div className="f-field">
                  <label htmlFor="f-custom-price">Precio personalizado ($)</label>
                  <input
                    id="f-custom-price"
                    type="number"
                    min="0"
                    placeholder="Ej. 150"
                    value={customPrice}
                    onChange={(e) => {
                      setCustomPrice(e.target.value);
                      handleChange('plan', { ...formData.plan, price: Number(e.target.value) });
                    }}
                  />
                </div>
                <div className="f-field">
                  <label htmlFor="f-cycle">Ciclo de facturación</label>
                  <select
                    id="f-cycle"
                    value={formData.plan?.billingCycle || 'mensual'}
                    onChange={(e) => handleChange('plan', { ...formData.plan, billingCycle: e.target.value })}
                  >
                    <option value="mensual">Mensual</option>
                    <option value="trimestral">Trimestral</option>
                    <option value="anual">Anual (-15% descuento)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="form-grid" style={{ marginTop: '12px' }}>
              <div className="f-field">
                <label htmlFor="f-plan-status">Estado de pago inicial</label>
                <select
                  id="f-plan-status"
                  value={formData.plan?.status || 'paid'}
                  onChange={(e) => handleChange('plan', { ...formData.plan, status: e.target.value })}
                >
                  <option value="paid">✅ Pagado al registrar (Activar inmediatamente)</option>
                  <option value="pending">⏳ Pendiente de pago (Período de gracia)</option>
                </select>
                <div className="f-hint">
                  Estos detalles serán notificados al cliente automáticamente por correo electrónico vía SMTP.
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="panel-footer">
          <button
            type="button"
            className="btn"
            onClick={() => setIsModalOpen(false)}
            aria-label="Cancelar y cerrar modal"
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={handleSubmit}
            disabled={submitting}
            aria-label={modalMode === 'create' ? 'Crear usuario' : 'Guardar cambios'}
          >
            <IconCheck size={16} />
            <span>
              {submitting
                ? 'Guardando...'
                : modalMode === 'create'
                ? 'Crear usuario'
                : 'Guardar cambios'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
