import React, { useState, useEffect } from "react";
import { useUsers } from "../context/UserContext";
import { useCurrency } from "../context/CurrencyContext";
import { userService } from "../services/userService";
import { projectService } from "../services/projectService";
import { ticketService } from "../services/ticketService";
import { roleService } from "../services/roleService";
import {
  IconX,
  IconCheck,
  IconRefresh,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconKey,
} from "./icons/FeatherIcons";
import {
  CUADRE_ENV_MENU_CATALOG,
  CUADRE_ENV_ALL_ITEMS,
  CUADRE_ENV_PRESETS,
  DEFAULT_ROLE_MODULES,
  resolveMenuItemAssignment,
  ModulePreset,
} from "../constants/modules.constant";

const DEFAULT_PROJECTS = [
  {
    id: "PRJ-CUADRE",
    name: "CuadreEnv SaaS",
    shortName: "CuadreEnv",
    price: 49,
    description: "Control de caja, arqueo ciego y cierres Z",
  },
];

const CITY_PRESETS: Record<
  string,
  { lat: number; lng: number; country: string }
> = {
  "Santo Domingo": {
    lat: 18.4861,
    lng: -69.9312,
    country: "República Dominicana",
  },
  "Santiago de los Caballeros": {
    lat: 19.4517,
    lng: -70.697,
    country: "República Dominicana",
  },
  "Punta Cana": {
    lat: 18.5601,
    lng: -68.3725,
    country: "República Dominicana",
  },
  "La Romana": { lat: 18.4273, lng: -68.9728, country: "República Dominicana" },
  "Puerto Plata": {
    lat: 19.7934,
    lng: -70.6884,
    country: "República Dominicana",
  },
  "San Cristóbal": {
    lat: 18.4167,
    lng: -70.1,
    country: "República Dominicana",
  },
  "San Pedro de Macorís": {
    lat: 18.4539,
    lng: -69.3086,
    country: "República Dominicana",
  },
  "La Vega": { lat: 19.222, lng: -70.5296, country: "República Dominicana" },
  Higüey: { lat: 18.615, lng: -68.7079, country: "República Dominicana" },
  Miami: { lat: 25.7617, lng: -80.1918, country: "Estados Unidos" },
  Madrid: { lat: 40.4168, lng: -3.7038, country: "España" },
};

// Generador de contraseña aleatoria segura
function generateSecurePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789#@$%";
  let pass = "";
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
    showToast,
    initialUserData,
    setInitialUserData,
  } = useUsers();

  const { format, formatMonthly, currency } = useCurrency();

  const [availableProjects, setAvailableProjects] =
    useState<any[]>(DEFAULT_PROJECTS);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([
    "PRJ-CUADRE",
  ]);
  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>([]);
  const [unsupportedModuleIds, setUnsupportedModuleIds] = useState<string[]>(
    [],
  );
  const [isDetectingIP, setIsDetectingIP] = useState(false);
  const [isNewCompanyMode, setIsNewCompanyMode] = useState(false);
  const [newCompanyRnc, setNewCompanyRnc] = useState("");

  const [formData, setFormData] = useState<any>({
    firstName: "",
    lastName: "",
    identification: "",
    birthDate: "",
    gender: "Femenino",
    phoneNumber: "",
    email: "",
    userName: "",
    password: "",
    role: "Admin",
    canCreateEmployees: true,
    companyId: 0,
    companyName: "",
    address: "Av. Winston Churchill #45, Piantini",
    city: "Santo Domingo",
    country: "República Dominicana",
    ipAddress: "179.52.144.82",
    latitude: 18.4861,
    longitude: -69.9312,
    operatingLocation: "Santo Domingo - Terminal Principal",
    assignedProjects: [] as any[],
    plan: {
      name: "CuadreEnv SaaS",
      price: 49,
      currency: "USD",
      billingCycle: "mensual",
      status: "paid",
    },
  });

  const [companySearch, setCompanySearch] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<any>(null);
  const [showCredPassword, setShowCredPassword] = useState(true);
  const [copiedCredPassword, setCopiedCredPassword] = useState(false);
  const [copiedWhatsAppMsg, setCopiedWhatsAppMsg] = useState(false);

  const matchedPresetModal = CUADRE_ENV_PRESETS.find((p) => {
    const expected = !formData.canCreateEmployees
      ? p.moduleIds.filter((m) => m !== "users")
      : p.moduleIds;
    return (
      expected.length === selectedModuleIds.length &&
      expected.every((id) => selectedModuleIds.includes(id))
    );
  });

  const handleApplyPresetInModal = (preset: ModulePreset) => {
    let mods = [...preset.moduleIds];
    if (!formData.canCreateEmployees) {
      mods = mods.filter((m) => m !== "users");
    }
    setSelectedModuleIds(mods);
    showToast(
      `Plantilla "${preset.name}" seleccionada (${mods.length} módulos).`,
      "info",
    );
  };

  const generateWhatsAppMessage = (creds: any): string => {
    if (!creds) return "";
    const loginUrl = "https://pos.cuadreenv.com";
    const roleName =
      creds.role === "Admin" ? "Administrador de Empresa" : creds.role;
    const personalModel = creds.canCreateEmployees
      ? "Empresa con Empleados"
      : "Usuario Único (Sin empleados)";

    return (
      `¡Hola *${creds.fullName}*! 👋\n\n` +
      `Te damos la bienvenida a *CuadreEnv SaaS*. El acceso para tu empresa *${creds.companyName}* ha sido configurado exitosamente:\n\n` +
      `🌐 *Enlace de Inicio:* ${loginUrl}\n` +
      `👤 *Usuario / Correo:* ${creds.email}\n` +
      `🔑 *Contraseña Temporal:* ${creds.password}\n` +
      `🏢 *Nivel / Perfil:* ${roleName} (${personalModel})\n` +
      `📦 *Módulos Activados:* ${creds.modulesCount} módulos (${creds.presetName || "SaaS"})\n\n` +
      `⚠️ *Nota de seguridad:* Te sugerimos cambiar tu contraseña temporal en tu primer inicio de sesión desde tu perfil personal.\n\n` +
      `¡Estamos a tu orden para cualquier consulta! 🚀`
    );
  };

  const handleCopyWhatsAppMessage = () => {
    if (!createdCredentials) return;
    const text = generateWhatsAppMessage(createdCredentials);
    navigator.clipboard.writeText(text);
    setCopiedWhatsAppMsg(true);
    showToast(
      "¡Mensaje copiado al portapapeles! Listo para pegar en WhatsApp.",
      "success",
    );
    setTimeout(() => setCopiedWhatsAppMsg(false), 2500);
  };

  const handleOpenDirectWhatsApp = () => {
    if (!createdCredentials) return;
    const cleanPhone = (createdCredentials.phoneNumber || "").replace(
      /\D/g,
      "",
    );
    const text = generateWhatsAppMessage(createdCredentials);
    const url = cleanPhone
      ? `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setInitialUserData(null);
    setCreatedCredentials(null);
    setCopiedCredPassword(false);
    setCopiedWhatsAppMsg(false);
  };

  // Cargar catálogo de proyectos de la plataforma
  useEffect(() => {
    projectService
      .getProjects()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setAvailableProjects(list);
        }
      })
      .catch(() => {});
  }, []);

  const handleAutoDetectIP = async () => {
    setIsDetectingIP(true);
    try {
      const res = await fetch("https://ipapi.co/json/")
        .then((r) => r.json())
        .catch(() => null);
      if (res && res.ip) {
        const detectedCity = res.city || "Santo Domingo";
        const detectedCountry = res.country_name || "República Dominicana";
        const detectedLat = Number(res.latitude) || 18.4861;
        const detectedLng = Number(res.longitude) || -69.9312;
        const detectedOrg = res.org || "Claro / Altice";
        setFormData((prev) => ({
          ...prev,
          ipAddress: res.ip,
          city: detectedCity,
          country: detectedCountry,
          latitude: detectedLat,
          longitude: detectedLng,
          operatingLocation: `${detectedCity} • ${detectedOrg}`,
        }));
        showToast(
          `IP y Ubicación detectadas: ${res.ip} (${detectedCity}, ${detectedCountry})`,
          "success",
        );
        return;
      }
      const ipify = await fetch("https://api.ipify.org?format=json")
        .then((r) => r.json())
        .catch(() => null);
      if (ipify && ipify.ip) {
        setFormData((prev) => ({
          ...prev,
          ipAddress: ipify.ip,
          operatingLocation: `${prev.city || "Santo Domingo"} (IP: ${ipify.ip})`,
        }));
        showToast(`IP pública detectada: ${ipify.ip}`, "success");
      } else {
        setFormData((prev) => ({ ...prev, ipAddress: "179.52.144.82" }));
        showToast("IP asignada por defecto de red: 179.52.144.82", "info");
      }
    } catch {
      setFormData((prev) => ({ ...prev, ipAddress: "179.52.144.82" }));
      showToast("IP asignada: 179.52.144.82 (República Dominicana)", "info");
    } finally {
      setIsDetectingIP(false);
    }
  };

  const handleCityChange = (newCity: string) => {
    const preset = CITY_PRESETS[newCity];
    setFormData((prev) => ({
      ...prev,
      city: newCity,
      country: preset ? preset.country : prev.country,
      latitude: preset ? preset.lat : prev.latitude,
      longitude: preset ? preset.lng : prev.longitude,
      operatingLocation: preset
        ? `${newCity} - Terminal Principal`
        : prev.operatingLocation,
    }));
  };

  // Inicializar formulario al abrir modal
  useEffect(() => {
    if (modalMode === "edit" && currentUser) {
      const userPrjIds =
        currentUser.assignedProjects && currentUser.assignedProjects.length > 0
          ? currentUser.assignedProjects.map((p) => p.projectId)
          : ["PRJ-CUADRE"];
      setSelectedProjectIds(userPrjIds);

      let resolvedFirstName = currentUser.firstName || "";
      let resolvedLastName = currentUser.lastName || "";
      if ((!resolvedFirstName || !resolvedLastName) && currentUser.fullName) {
        const parts = currentUser.fullName.trim().split(" ");
        resolvedFirstName = resolvedFirstName || parts[0] || "";
        resolvedLastName = resolvedLastName || parts.slice(1).join(" ") || "";
      }

      const effectiveRole =
        currentUser.role ||
        (currentUser.isSuperUser || currentUser.role === "SuperAdmin"
          ? "SuperAdmin"
          : "Admin");

      const resolvedCanCreate =
        currentUser.canCreateEmployees !== undefined
          ? Boolean(currentUser.canCreateEmployees)
          : (currentUser as any).CanCreateEmployees !== undefined
            ? (currentUser as any).CanCreateEmployees === 1 ||
              (currentUser as any).CanCreateEmployees === true
            : true;

      setFormData({
        firstName: resolvedFirstName,
        lastName: resolvedLastName,
        identification: currentUser.identification || "",
        birthDate: currentUser.birthDate
          ? currentUser.birthDate.split("T")[0]
          : "",
        gender: currentUser.gender || "Femenino",
        phoneNumber: currentUser.phoneNumber || "",
        email: currentUser.email || "",
        userName: currentUser.userName || currentUser.email || "",
        password: "",
        role: effectiveRole,
        canCreateEmployees: resolvedCanCreate,
        companyId:
          currentUser.companyId !== undefined ? currentUser.companyId : 0,
        companyName: currentUser.companyName || "",
        address: currentUser.address || "Av. Winston Churchill #45, Piantini",
        city: currentUser.city || "Santo Domingo",
        country: currentUser.country || "República Dominicana",
        ipAddress: currentUser.ipAddress || "179.52.144.82",
        latitude: currentUser.latitude || 18.4861,
        longitude: currentUser.longitude || -69.9312,
        operatingLocation:
          currentUser.operatingLocation || "Santo Domingo - Terminal Principal",
        assignedProjects: currentUser.assignedProjects || [],
        plan: currentUser.plan || {
          name: "Pro",
          price: 79,
          currency: "USD",
          billingCycle: "mensual",
          status: "paid",
        },
      });
      const defaultCompId = currentUser.companyId || companies[0]?.id || 1;
      const defaultCompName =
        currentUser.companyName ||
        companies.find((c) => c.id === defaultCompId)?.name ||
        "CuadreEnv, SRL";
      setCompanySearch(defaultCompName);
      setIsNewCompanyMode(false);
      setNewCompanyRnc("");
      const rawMods =
        currentUser.allowedModules ??
        currentUser.modules ??
        currentUser.AllowedModules ??
        currentUser.AllowedModulesJson ??
        currentUser.allowedModuleJson ??
        currentUser.allowedModulesJson;
      const assignment = resolveMenuItemAssignment(rawMods);
      const filteredMods = !resolvedCanCreate
        ? assignment.itemIds.filter((id) => id !== "users")
        : assignment.itemIds;
      setSelectedModuleIds(filteredMods);
      setUnsupportedModuleIds(assignment.unsupportedIds);
      setErrors({});
    } else {
      const defaultCompId = companies[0]?.id || 1;
      const defaultCompName = companies[0]?.name || "CuadreEnv, SRL";

      // Si viene con datos iniciales (ej. desde una solicitud de demo / lead)
      if (initialUserData) {
        let initFirst = "";
        let initLast = "";
        if (initialUserData.fullName) {
          const parts = String(initialUserData.fullName).trim().split(" ");
          initFirst = parts[0] || "";
          initLast = parts.slice(1).join(" ") || "";
        } else if (initialUserData.name) {
          initFirst = String(initialUserData.name);
        }

        const initialEmail = initialUserData.email || "";
        const initialPhone = initialUserData.phone || initialUserData.phoneNumber || "";
        const initialCompany = initialUserData.companyName || initialUserData.company || "";
        const initialRnc = initialUserData.rnc || "";
        const initialCity = initialUserData.city || "Santo Domingo";

        let initialUserName = "";
        if (initialEmail) {
          initialUserName = initialEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
        } else if (initFirst) {
          initialUserName = initFirst.toLowerCase().replace(/[^a-z0-9]/g, "");
        } else {
          initialUserName = "admin";
        }

        const cityPreset = CITY_PRESETS[initialCity] || CITY_PRESETS["Santo Domingo"] || {
          lat: 18.4861,
          lng: -69.9312,
          country: "República Dominicana"
        };

        let initModules = [...(DEFAULT_ROLE_MODULES["Admin"] || [])];
        if (Array.isArray(initialUserData.modules) && initialUserData.modules.length > 0) {
          const set = new Set<string>(['dashboard', 'mobile-pos', 'profile']);
          initialUserData.modules.forEach((mod: string) => {
            const m = String(mod).toLowerCase();
            if (m.includes('pos') || m.includes('vent')) {
              set.add('sales');
              set.add('mobile-pos');
              set.add('billing');
            }
            if (m.includes('caj')) {
              set.add('cash-register');
            }
            if (m.includes('fiao') || m.includes('credit')) {
              set.add('receivables');
              set.add('credit-notes');
              set.add('customers');
            }
            if (m.includes('ncf') || m.includes('factur')) {
              set.add('billing');
              set.add('billing-reports-dgii');
            }
            if (m.includes('inventari') || m.includes('almac')) {
              set.add('products');
              set.add('inventory-stock');
              set.add('products-settings');
            }
            if (m.includes('report') || m.includes('metric')) {
              set.add('metrics');
              set.add('billing-reports-dgii');
            }
            if (m.includes('user') || m.includes('emplead') || m.includes('person')) {
              set.add('users');
            }
            if (m.includes('sucursal') || m.includes('branch')) {
              set.add('company-settings');
              set.add('inventory-warehouses');
              set.add('inventory-transfers');
            }
          });
          initModules = Array.from(set);
        }

        if (initialCompany) {
          setIsNewCompanyMode(true);
          setCompanySearch(initialCompany);
          setNewCompanyRnc(initialRnc);
        } else {
          setIsNewCompanyMode(false);
          setCompanySearch(defaultCompName);
          setNewCompanyRnc("");
        }

        setSelectedProjectIds(["PRJ-CUADRE"]);
        setSelectedModuleIds(initModules);
        setUnsupportedModuleIds([]);

        setFormData({
          firstName: initFirst,
          lastName: initLast,
          identification: "",
          birthDate: "",
          gender: "Femenino",
          phoneNumber: initialPhone,
          email: initialEmail,
          userName: initialUserName,
          password: generateSecurePassword(),
          role: "Admin",
          canCreateEmployees: initModules.includes("users"),
          companyId: 0,
          companyName: initialCompany,
          address: `${initialCity}, República Dominicana`,
          city: initialCity,
          country: cityPreset ? cityPreset.country : "República Dominicana",
          ipAddress: "179.52.144.82",
          latitude: cityPreset ? cityPreset.lat : 18.4861,
          longitude: cityPreset ? cityPreset.lng : -69.9312,
          operatingLocation: `${initialCity} - Sucursal Principal`,
          assignedProjects: [
            {
              projectId: "PRJ-CUADRE",
              projectName: "CuadreEnv SaaS",
              price: 49,
              status: "active",
              assignedAt: new Date().toISOString(),
            },
          ],
          plan: {
            name: "CuadreEnv SaaS",
            price: 49,
            currency: "USD",
            billingCycle: "mensual",
            status: "paid",
          },
        });
        setErrors({});
      } else {
        setSelectedProjectIds(["PRJ-CUADRE"]);
        setSelectedModuleIds(DEFAULT_ROLE_MODULES["Admin"] || []);
        setUnsupportedModuleIds([]);
        setIsNewCompanyMode(false);
        setNewCompanyRnc("");
        setFormData({
          firstName: "",
          lastName: "",
          identification: "",
          birthDate: "",
          gender: "Femenino",
          phoneNumber: "",
          email: "",
          userName: "",
          password: generateSecurePassword(),
          role: "Admin",
          canCreateEmployees: true,
          companyId: defaultCompId,
          companyName: defaultCompName,
          address: "Av. Winston Churchill #45, Piantini",
          city: "Santo Domingo",
          country: "República Dominicana",
          ipAddress: "179.52.144.82",
          latitude: 18.4861,
          longitude: -69.9312,
          operatingLocation: "Santo Domingo - Terminal Principal",
          assignedProjects: [
            {
              projectId: "PRJ-CUADRE",
              projectName: "CuadreEnv SaaS",
              price: 49,
              status: "active",
              assignedAt: new Date().toISOString(),
            },
          ],
          plan: {
            name: "CuadreEnv SaaS",
            price: 49,
            currency: "USD",
            billingCycle: "mensual",
            status: "paid",
          },
        });
        setCompanySearch(defaultCompName);
        setErrors({});
      }
    }
  }, [modalMode, currentUser, isModalOpen, initialUserData]);

  const handleToggleModule = (modId: string) => {
    setSelectedModuleIds((prev) => {
      const isSelected = prev.includes(modId);
      if (isSelected) {
        if (modId === "users") {
          handleChange("canCreateEmployees", false);
        }
        return prev.filter((id) => id !== modId);
      } else {
        if (modId === "users") {
          handleChange("canCreateEmployees", true);
        }
        return [...prev, modId];
      }
    });
  };

  const handleToggleSectionModules = (
    sectionItems: any[],
    selectAll: boolean,
  ) => {
    const itemIds = sectionItems.map((i) => i.id);
    if (itemIds.includes("users")) {
      handleChange("canCreateEmployees", selectAll);
    }
    setSelectedModuleIds((prev) => {
      if (selectAll) {
        return Array.from(new Set([...prev, ...itemIds]));
      } else {
        return prev.filter((id) => !itemIds.includes(id));
      }
    });
  };

  const handleSelectAllModules = () => {
    setSelectedModuleIds(CUADRE_ENV_ALL_ITEMS.map((i) => i.id));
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
        showToast("Debes asignar al menos un proyecto al cliente.", "error");
        return;
      }
      nextIds = selectedProjectIds.filter((id) => id !== projectId);
    } else {
      nextIds = [...selectedProjectIds, projectId];
    }
    setSelectedProjectIds(nextIds);

    const totalPrjPrice = nextIds.reduce((sum, id) => {
      const p = availableProjects.find((x) => x.id === id);
      return sum + (p ? Number(p.price || 0) : 0);
    }, 0);

    const updatedProjects = nextIds.map((id) => {
      const existing = (currentUser?.assignedProjects || []).find(
        (p) => p.projectId === id,
      );
      if (existing) return existing;
      const p = availableProjects.find((x) => x.id === id);
      return {
        projectId: id,
        projectName: p?.name || id,
        price: p?.price || 0,
        status: formData.plan?.status === "paid" ? "active" : "pending",
        assignedAt: new Date().toISOString(),
      };
    });

    setFormData((prev) => ({
      ...prev,
      assignedProjects: updatedProjects,
      projectIds: nextIds,
      plan: {
        ...prev.plan,
        price: totalPrjPrice,
        name:
          nextIds.length > 1
            ? `Multi-Proyecto (${nextIds.length})`
            : availableProjects.find((x) => x.id === nextIds[0])?.shortName ||
              "Pro",
      },
    }));
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleGeneratePassword = () => {
    setFormData((prev) => ({ ...prev, password: generateSecurePassword() }));
  };

  const validate = async () => {
    const errs: Record<string, string> = {};
    const fName = formData.firstName.trim();
    const lName = formData.lastName.trim();

    if (!fName && !lName) {
      errs.firstName = "El nombre es obligatorio.";
    } else if (!fName) {
      errs.firstName = "El nombre es obligatorio.";
    }

    if (!formData.email.trim()) {
      errs.email = "El correo electrónico es obligatorio.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = "Formato de correo inválido.";
    }

    if (!formData.userName.trim() && !formData.email.trim()) {
      errs.userName = "El nombre de usuario es obligatorio.";
    }

    if (modalMode === "create") {
      if (!formData.password || formData.password.length < 8) {
        errs.password = "La contraseña debe tener al menos 8 caracteres.";
      }
    } else if (
      modalMode === "edit" &&
      formData.password &&
      formData.password.trim() !== ""
    ) {
      if (formData.password.trim().length < 8) {
        errs.password = "La nueva contraseña debe tener al menos 8 caracteres.";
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
      // Permitir guardar como '*' si es SuperAdmin o Admin con todos los módulos seleccionados.
      const isPlatformSuper =
        formData.role === "SuperAdmin" ||
        formData.role === "Admin" ||
        formData.isSuperUser === true ||
        (currentUser &&
          (currentUser.role === "SuperAdmin" ||
            currentUser.role === "Admin" ||
            (currentUser as any).isSuperUser));

      const isAllSelected =
        selectedModuleIds.length === CUADRE_ENV_ALL_ITEMS.length &&
        CUADRE_ENV_ALL_ITEMS.every((item) =>
          selectedModuleIds.includes(item.id),
        ) &&
        formData.canCreateEmployees;
      let modulesToSave: string[] = [];
      if (isAllSelected) {
        modulesToSave = ["*"];
      } else {
        // Guardar solo los IDs de items seleccionados (limpio, sin duplicados)
        modulesToSave = Array.from(new Set(selectedModuleIds));
      }

      if (!formData.canCreateEmployees) {
        modulesToSave = modulesToSave.filter((m) => m !== "users");
      }

      const fullNameResolved =
        `${formData.firstName || ""} ${formData.lastName || ""}`.trim() ||
        formData.email;

      let resolvedCompId = formData.companyId;
      let resolvedCompName = formData.companyName;
      let resolvedCompRnc = "";

      if (isNewCompanyMode) {
        resolvedCompId = null;
        resolvedCompName =
          companySearch.trim() || `${formData.firstName || "Mi"} Empresa`;
        resolvedCompRnc = newCompanyRnc.trim();
      } else {
        resolvedCompId = Number(formData.companyId) || 1;
        const matched = companies.find((c) => c.id === resolvedCompId);
        resolvedCompName =
          matched?.name || formData.companyName || "CuadreEnv, SRL";
        resolvedCompRnc = matched?.rnc || "";
      }

      const payload = {
        ...formData,
        canCreateEmployees: Boolean(formData.canCreateEmployees),
        CanCreateEmployees: formData.canCreateEmployees ? 1 : 0,
        fullName: fullNameResolved,
        companyId: resolvedCompId,
        companyName: resolvedCompName,
        companyRnc: resolvedCompRnc,
        projectIds: selectedProjectIds,
        allowedModules: modulesToSave,
        modules: modulesToSave,
        allowedModuleJson: JSON.stringify(modulesToSave),
        allowedModulesJson: JSON.stringify(modulesToSave),
        AllowedModulesJson: JSON.stringify(modulesToSave),
        permissions: currentUser?.permissions || (currentUser as any)?.Permissions || (currentUser as any)?.PermissionsJson,
        Permissions: currentUser?.permissions || (currentUser as any)?.Permissions || (currentUser as any)?.PermissionsJson,
        assignedProjects:
          formData.assignedProjects && formData.assignedProjects.length > 0
            ? formData.assignedProjects
            : selectedProjectIds.map((id) => {
                const existing = (currentUser?.assignedProjects || []).find(
                  (p) => p.projectId === id,
                );
                if (existing) return existing;
                const p = availableProjects.find((x) => x.id === id);
                return {
                  projectId: id,
                  projectName: p?.name || id,
                  price: p?.price || 0,
                  status:
                    formData.plan?.status === "paid" ? "active" : "pending",
                  assignedAt: new Date().toISOString(),
                };
              }),
      };
      ["identification", "birthDate", "gender", "phoneNumber"].forEach(
        (field) => {
          if (payload[field] === "") delete payload[field];
        },
      );
      if (modalMode === "edit") {
        if (!formData.password || !formData.password.trim()) {
          delete payload.password;
        } else {
          payload.password = formData.password.trim();
        }
      }

      if (modalMode === "create") {
        await userService.create(payload);
        showToast(
          "Usuario creado exitosamente con sus proyectos y empresa asignados.",
          "success",
        );

        // Si este usuario fue escalado desde una solicitud de Demo (Lead)
        if (initialUserData && (initialUserData.id || initialUserData.leadId)) {
          const leadId = initialUserData.leadId || initialUserData.id;
          try {
            await ticketService.update(leadId, {
              status: "won",
              notes: `Usuario creado en USM: ${payload.email} (${fullNameResolved}) para la empresa ${resolvedCompName}. Módulos: ${modulesToSave.join(', ')}`
            });
            showToast("Prospecto escalado: Estado actualizado a 'Ganado (Won)'.", "success");
          } catch (leadErr) {
            console.error("Error al actualizar lead escalado:", leadErr);
          }
        }

        setCreatedCredentials({
          fullName: fullNameResolved,
          email: formData.email,
          userName: formData.userName || formData.email,
          password: formData.password || "(Contraseña asignada)",
          companyName: resolvedCompName,
          companyRnc: resolvedCompRnc,
          role: formData.role,
          canCreateEmployees: Boolean(formData.canCreateEmployees),
          phoneNumber: formData.phoneNumber || "",
          modulesCount: modulesToSave.includes("*")
            ? CUADRE_ENV_ALL_ITEMS.length
            : modulesToSave.length,
          presetName: matchedPresetModal?.name || "Personalizado",
          isFromLead: Boolean(initialUserData?.id || initialUserData?.leadId),
        });
        fetchUsers();
        return;
      } else {
        await userService.update(currentUser.id, payload);
        showToast("Usuario y proyectos actualizados exitosamente.", "success");
        setIsModalOpen(false);
        fetchUsers();
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const [availableCustomRoles, setAvailableCustomRoles] = useState<any[]>([]);
  useEffect(() => {
    roleService.getRoles().then(setAvailableCustomRoles).catch(() => setAvailableCustomRoles([]));
  }, []);
  const roleOptions = [
    {
      id: "Admin",
      name: "Admin de Empresa (Tenant Owner)",
      desc: "Administrador de empresa en CuadreEnv SaaS. Acceso total a los módulos contratados.",
    },
    {
      id: "Supervisor",
      name: "Supervisor de Operaciones",
      desc: "Supervisión de operaciones, arqueo de caja, auditoría e inventario.",
    },
    {
      id: "Cajero",
      name: "Cajero",
      desc: "Operación diaria de caja registradora, turnos y ventas rápidas.",
    },
    {
      id: "Vendedor",
      name: "Vendedor",
      desc: "Gestión comercial de ventas, clientes y catálogo de productos.",
    },
    ...availableCustomRoles
      .filter(
        (r) =>
          ![
            "Admin",
            "SuperAdmin",
            "SuperAdmin General",
            "Admin de Empresa (Tenant Owner)",
            "Supervisor",
            "Supervisor de Operaciones",
            "Cajero",
            "Vendedor",
          ].includes(r.name),
      )
      .map((r) => ({
        id: r.name,
        name: r.name,
        desc: `${r.description || "Rol personalizado"} (${r.modules?.length || 0} módulos asignados)`,
      })),
  ];

  return (
    <div
      className="overlay"
      onClick={(e) => e.target === e.currentTarget && handleCloseModal()}
      role="dialog"
      aria-modal="true"
    >
      {createdCredentials ? (
        <div
          className="panel"
          style={{ maxWidth: "640px", width: "100%", margin: "auto" }}
        >
          {/* Header Ficha Entrega */}
          <div
            className="panel-head"
            style={{ background: "#F0FDF4", borderBottom: "1px solid #BBF7D0" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  background: "#DCFCE7",
                  color: "#16A34A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                }}
              >
                ✅
              </div>
              <div>
                <h3
                  className="panel-title"
                  style={{
                    color: "#166534",
                    margin: 0,
                    fontSize: "17px",
                    fontWeight: 800,
                  }}
                >
                  ¡Usuario Creado Exitosamente!
                </h3>
                <p
                  className="panel-desc"
                  style={{
                    color: "#15803D",
                    margin: "2px 0 0",
                    fontSize: "12px",
                  }}
                >
                  Ficha Oficial de Entrega de Acceso & Credenciales para el
                  Cliente
                </p>
              </div>
            </div>
            <button
              type="button"
              className="panel-close"
              onClick={handleCloseModal}
              aria-label="Cerrar modal"
            >
              <IconX size={14} />
            </button>
          </div>

          <div className="panel-body" style={{ padding: "20px 24px" }}>
            {createdCredentials.isFromLead && (
              <div
                style={{
                  padding: "11px 15px",
                  borderRadius: "8px",
                  background: "#ECFDF5",
                  border: "1px solid #A7F3D0",
                  color: "#065F46",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "18px" }}>🎯</span>
                <div>
                  <strong>¡Prospecto de Demo Escalado a Usuario Activo!</strong>
                  <div style={{ fontSize: "11.5px", color: "#047857", marginTop: "2px" }}>
                    La solicitud fue marcada como «Ganado (Won)» y la empresa ya cuenta con sus credenciales y módulos listos.
                  </div>
                </div>
              </div>
            )}
            {/* Resumen de Cuenta */}
            <div
              style={{
                background: "#0F172A",
                borderRadius: "12px",
                padding: "16px",
                color: "#F8FAFC",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "12px",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "10px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: 700,
                      color: "#38BDF8",
                    }}
                  >
                    {createdCredentials.fullName}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#94A3B8",
                      marginTop: "2px",
                    }}
                  >
                    🏢 {createdCredentials.companyName}{" "}
                    {createdCredentials.companyRnc
                      ? `• RNC: ${createdCredentials.companyRnc}`
                      : ""}
                  </div>
                </div>
                <span
                  style={{
                    background: "#10B98125",
                    color: "#34D399",
                    border: "1px solid #10B981",
                    padding: "3px 8px",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  {createdCredentials.role} (
                  {createdCredentials.canCreateEmployees
                    ? "👥 Con equipo"
                    : "👤 Usuario Único"}
                  )
                </span>
              </div>

              {/* Credenciales Row */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "12px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#94A3B8",
                      textTransform: "uppercase",
                      fontWeight: 600,
                    }}
                  >
                    Usuario / Correo
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#FFFFFF",
                      marginTop: "2px",
                      wordBreak: "break-all",
                    }}
                  >
                    {createdCredentials.email}
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#94A3B8",
                      textTransform: "uppercase",
                      fontWeight: 600,
                    }}
                  >
                    Contraseña Asignada
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      marginTop: "2px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: 800,
                        color: "#FCD34D",
                        letterSpacing: showCredPassword ? "0.5px" : "2px",
                        fontFamily: "monospace",
                      }}
                    >
                      {showCredPassword
                        ? createdCredentials.password
                        : "••••••••••••"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCredPassword(!showCredPassword)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#94A3B8",
                        cursor: "pointer",
                        padding: 0,
                      }}
                      title="Alternar visibilidad"
                    >
                      {showCredPassword ? (
                        <IconEyeOff size={14} />
                      ) : (
                        <IconEye size={14} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          createdCredentials.password,
                        );
                        setCopiedCredPassword(true);
                        setTimeout(() => setCopiedCredPassword(false), 2000);
                      }}
                      style={{
                        background: "#334155",
                        border: "1px solid #475569",
                        borderRadius: "5px",
                        color: "#F8FAFC",
                        padding: "2px 6px",
                        fontSize: "11px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      {copiedCredPassword ? (
                        <>
                          <IconCheck size={11} color="#10B981" /> Copiado
                        </>
                      ) : (
                        <>
                          <IconCopy size={11} /> Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: "12px",
                  paddingTop: "10px",
                  borderTop: "1px solid #334155",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "11.5px",
                  color: "#CBD5E1",
                }}
              >
                <span>
                  📦 Módulos:{" "}
                  <strong>
                    {createdCredentials.modulesCount} módulos SaaS
                  </strong>{" "}
                  ({createdCredentials.presetName})
                </span>
                <span>
                  🌐 <strong>pos.cuadreenv.com</strong>
                </span>
              </div>
            </div>

            {/* Mensaje listo para WhatsApp */}
            <div style={{ marginBottom: "16px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "6px",
                }}
              >
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#0F172A",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <span>📲 Mensaje Formateado para WhatsApp:</span>
                </span>
                <span style={{ fontSize: "11px", color: "#64748B" }}>
                  Listo para enviar al cliente
                </span>
              </div>
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #CBD5E1",
                  borderRadius: "8px",
                  padding: "12px",
                  fontSize: "12px",
                  lineHeight: "1.5",
                  color: "#334155",
                  fontFamily: "system-ui, -apple-system, sans-serif",
                  whiteSpace: "pre-wrap",
                }}
              >
                {generateWhatsAppMessage(createdCredentials)}
              </div>
            </div>

            {/* Botones de acción principales */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleCopyWhatsAppMessage}
                style={{
                  flex: 1,
                  background: copiedWhatsAppMsg ? "#16A34A" : "#25D366",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  padding: "11px 16px",
                  fontSize: "13px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 3px 10px rgba(37, 211, 102, 0.35)",
                  transition: "all 0.15s ease",
                }}
              >
                {copiedWhatsAppMsg ? (
                  <>
                    <IconCheck size={16} />
                    <span>¡Mensaje Copiado al Portapapeles!</span>
                  </>
                ) : (
                  <>
                    <IconCopy size={16} />
                    <span>📲 Copiar Mensaje para WhatsApp</span>
                  </>
                )}
              </button>

              {createdCredentials.phoneNumber && (
                <button
                  type="button"
                  onClick={handleOpenDirectWhatsApp}
                  style={{
                    background: "#075E54",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "11px 14px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    transition: "all 0.15s ease",
                  }}
                  title="Abrir chat directo en WhatsApp"
                >
                  <span>🟢 Abrir Chat</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCloseModal}
                style={{
                  background: "#F1F5F9",
                  color: "#475569",
                  border: "1px solid #CBD5E1",
                  borderRadius: "8px",
                  padding: "11px 16px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cerrar y Continuar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="panel">
          {/* Header */}
          <div className="panel-head">
            <div>
              <h2>
                {modalMode === "create"
                  ? "Nuevo Usuario / Administrador de Empresa"
                  : "Editar Usuario"}
              </h2>
              <p>
                {modalMode === "create"
                  ? "Registra un Administrador de Empresa (Tenant Owner) o colaborador para CuadreEnv SaaS"
                  : `Modifica los datos y credenciales de ${currentUser?.fullName || currentUser?.name || "usuario"}`}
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
            <div
              style={{
                background: "#F0FDF4",
                border: "1px solid #BBF7D0",
                borderRadius: "10px",
                padding: "11px 14px",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <span style={{ fontSize: "20px" }}>🏢</span>
              <div
                style={{
                  fontSize: "12px",
                  color: "#166534",
                  lineHeight: "1.4",
                }}
              >
                <strong>Arquitectura Multi-Tenant CuadreEnv:</strong> Desde USM
                registras las cuentas de{" "}
                <strong>Administrador de Empresa (Tenant Owner)</strong>. Los
                roles operativos internos (Cajeros, Vendedores, Supervisores)
                son creados y asignados directamente dentro de CuadreEnv SaaS
                por el Administrador de cada empresa.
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
                    onChange={(e) => handleChange("firstName", e.target.value)}
                    aria-label="Nombre del usuario"
                  />
                  {errors.firstName && (
                    <div className="err-msg">{errors.firstName}</div>
                  )}
                </div>

                <div className="f-field">
                  <label htmlFor="f-lastname">Apellido</label>
                  <input
                    id="f-lastname"
                    type="text"
                    placeholder="Ej. Ferreira"
                    value={formData.lastName}
                    onChange={(e) => handleChange("lastName", e.target.value)}
                    aria-label="Apellido del usuario"
                  />
                  {errors.lastName && (
                    <div className="err-msg">{errors.lastName}</div>
                  )}
                </div>

                <div className="f-field">
                  <label htmlFor="f-ident">Cédula / identificación</label>
                  <input
                    id="f-ident"
                    type="text"
                    placeholder="000-0000000-0"
                    value={formData.identification}
                    onChange={(e) =>
                      handleChange("identification", e.target.value)
                    }
                    aria-label="Cédula o identificación"
                  />
                </div>

                <div className="f-field">
                  <label htmlFor="f-birthdate">Fecha de nacimiento</label>
                  <input
                    id="f-birthdate"
                    type="date"
                    value={formData.birthDate}
                    onChange={(e) => handleChange("birthDate", e.target.value)}
                    aria-label="Fecha de nacimiento"
                  />
                </div>

                <div className="f-field">
                  <label htmlFor="f-gender">Género</label>
                  <select
                    id="f-gender"
                    value={formData.gender}
                    onChange={(e) => handleChange("gender", e.target.value)}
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
                    onChange={(e) =>
                      handleChange("phoneNumber", e.target.value)
                    }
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
                    onChange={(e) => handleChange("email", e.target.value)}
                    aria-label="Correo electrónico"
                  />
                  {errors.email && (
                    <div className="err-msg">{errors.email}</div>
                  )}
                </div>

                <div className="f-field">
                  <label htmlFor="f-username">Nombre de usuario</label>
                  <input
                    id="f-username"
                    type="text"
                    placeholder="wendy.ferreira"
                    value={formData.userName}
                    onChange={(e) => handleChange("userName", e.target.value)}
                    aria-label="Nombre de usuario para inicio de sesión"
                  />
                  {errors.userName && (
                    <div className="err-msg">{errors.userName}</div>
                  )}
                </div>
              </div>

              {/* Contraseña (Creación o Actualización) */}
              <div className="form-grid full" style={{ marginTop: "14px" }}>
                <div className="f-field">
                  <label htmlFor="f-password">
                    {modalMode === "create"
                      ? "Contraseña inicial"
                      : "Cambiar contraseña (opcional)"}
                  </label>
                  <div className="gen-pass">
                    <input
                      id="f-password"
                      type="text"
                      value={formData.password}
                      placeholder={
                        modalMode === "edit"
                          ? "Dejar en blanco para conservar la actual"
                          : "Mínimo 8 caracteres"
                      }
                      onChange={(e) => handleChange("password", e.target.value)}
                      aria-label={
                        modalMode === "create"
                          ? "Contraseña inicial generada"
                          : "Nueva contraseña del usuario"
                      }
                    />
                    <button
                      type="button"
                      className="gen-btn"
                      title="Generar nueva contraseña segura"
                      onClick={handleGeneratePassword}
                      aria-label="Generar nueva contraseña aleatoria"
                    >
                      <IconRefresh size={16} />
                    </button>
                  </div>
                  <div className="f-hint">
                    {modalMode === "create"
                      ? "Se enviará por email al usuario. Deberá cambiarla en su primer acceso."
                      : "Si ingresas una contraseña nueva (mínimo 8 caracteres), se actualizará en la base de datos y se revocarán las sesiones activas del usuario."}
                  </div>
                  {errors.password && (
                    <div className="err-msg">{errors.password}</div>
                  )}
                </div>
              </div>
            </div>

            {/* ROL Y ASIGNACIÓN */}
            <div className="form-section">
              <div className="form-section-title">Rol y asignación</div>
              <div className="role-picker">
                {roleOptions.map((opt) => (
                  <div
                    key={opt.id}
                    className={`role-opt ${formData.role === opt.id ? "selected" : ""}`}
                    onClick={() => {
                      handleChange("role", opt.id);
                      if (DEFAULT_ROLE_MODULES[opt.id]) {
                        setSelectedModuleIds(DEFAULT_ROLE_MODULES[opt.id]);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleChange("role", opt.id);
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

              {/* MODELO DE PERSONAL: USUARIO ÚNICO VS EMPRESA CON EMPLEADOS */}
              <div
                style={{
                  marginTop: "16px",
                  background: "#F8FAFC",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #E2E8F0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <label
                    style={{
                      margin: 0,
                      fontWeight: 700,
                      fontSize: "13px",
                      color: "#1E293B",
                    }}
                  >
                    👥 Modelo de Personal & Gestión de Empleados
                  </label>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "5px",
                      background: formData.canCreateEmployees
                        ? "#DCFCE7"
                        : "#EEF2FF",
                      color: formData.canCreateEmployees
                        ? "#166534"
                        : "#3730A3",
                      border: formData.canCreateEmployees
                        ? "1px solid #BBF7D0"
                        : "1px solid #C7D2FE",
                    }}
                  >
                    {formData.canCreateEmployees
                      ? "👥 Empresa con Empleados"
                      : "👤 Usuario Único"}
                  </span>
                </div>
                <p
                  style={{
                    margin: "0 0 12px 0",
                    fontSize: "11.5px",
                    color: "#64748B",
                    lineHeight: "1.4",
                  }}
                >
                  Configura si este usuario operará de forma individual sin
                  equipo de trabajo o si podrá registrar empleados para su
                  empresa.
                </p>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "10px",
                  }}
                >
                  <div
                    onClick={() => {
                      handleChange("canCreateEmployees", false);
                      setSelectedModuleIds((prev) =>
                        prev.filter((m) => m !== "users"),
                      );
                    }}
                    style={{
                      border: !formData.canCreateEmployees
                        ? "2px solid #4B3FDE"
                        : "1px solid #CBD5E1",
                      background: !formData.canCreateEmployees
                        ? "#EEECFD"
                        : "#FFFFFF",
                      borderRadius: "8px",
                      padding: "12px",
                      cursor: "pointer",
                      transition: "all 0.12s ease",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "13px",
                        color: !formData.canCreateEmployees
                          ? "#3229A8"
                          : "#1E293B",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>👤 Usuario Único</span>
                      <span
                        style={{
                          fontSize: "10px",
                          background: "#E2E8F0",
                          padding: "1px 5px",
                          borderRadius: "4px",
                          color: "#475569",
                        }}
                      >
                        Sin Empleados
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#64748B",
                        marginTop: "4px",
                      }}
                    >
                      Usuario individual para usar el sistema.{" "}
                      <strong>No puede crear ni registrar empleados</strong>; el
                      módulo de Usuarios se desactiva.
                    </div>
                  </div>

                  <div
                    onClick={() => {
                      handleChange("canCreateEmployees", true);
                      setSelectedModuleIds((prev) =>
                        prev.includes("users") ? prev : [...prev, "users"],
                      );
                    }}
                    style={{
                      border: formData.canCreateEmployees
                        ? "2px solid #16A34A"
                        : "1px solid #CBD5E1",
                      background: formData.canCreateEmployees
                        ? "#F0FDF4"
                        : "#FFFFFF",
                      borderRadius: "8px",
                      padding: "12px",
                      cursor: "pointer",
                      transition: "all 0.12s ease",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "13px",
                        color: formData.canCreateEmployees
                          ? "#15803D"
                          : "#1E293B",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>👥 Empresa con Empleados</span>
                      <span
                        style={{
                          fontSize: "10px",
                          background: "#DCFCE7",
                          padding: "1px 5px",
                          borderRadius: "4px",
                          color: "#166534",
                        }}
                      >
                        Multi-usuario
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#64748B",
                        marginTop: "4px",
                      }}
                    >
                      Empresa u organización comercial.{" "}
                      <strong>Permite registrar empleados</strong>, cajeros y
                      supervisores para su empresa.
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="form-grid full"
                style={{
                  marginTop: "16px",
                  background: "#F8F9FA",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #E5E7EB",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                  }}
                >
                  <label
                    style={{
                      margin: 0,
                      fontWeight: 700,
                      fontSize: "13px",
                      color: "#1F2937",
                    }}
                  >
                    🏢 Asignación de Empresa / Tenant
                  </label>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      style={{
                        padding: "4px 10px",
                        fontSize: "11.5px",
                        borderRadius: "6px",
                        fontWeight: 600,
                        cursor: "pointer",
                        border: "1px solid",
                        borderColor: !isNewCompanyMode ? "#4B3FDE" : "#D1D5DB",
                        background: !isNewCompanyMode ? "#4B3FDE" : "#FFF",
                        color: !isNewCompanyMode ? "#FFF" : "#374151",
                      }}
                      onClick={() => {
                        setIsNewCompanyMode(false);
                        if (companies.length > 0) {
                          const defaultComp = companies[0];
                          handleChange("companyId", defaultComp.id);
                          handleChange("companyName", defaultComp.name);
                          setCompanySearch(defaultComp.name);
                        }
                      }}
                    >
                      🏢 Empresa Existente
                    </button>
                    <button
                      type="button"
                      style={{
                        padding: "4px 10px",
                        fontSize: "11.5px",
                        borderRadius: "6px",
                        fontWeight: 600,
                        cursor: "pointer",
                        border: "1px solid",
                        borderColor: isNewCompanyMode ? "#059669" : "#D1D5DB",
                        background: isNewCompanyMode ? "#059669" : "#FFF",
                        color: isNewCompanyMode ? "#FFF" : "#374151",
                      }}
                      onClick={() => {
                        setIsNewCompanyMode(true);
                        handleChange("companyId", null);
                        setCompanySearch("");
                      }}
                    >
                      ➕ Nueva Empresa
                    </button>
                  </div>
                </div>

                {!isNewCompanyMode ? (
                  <div>
                    <label
                      htmlFor="f-company-select"
                      style={{
                        fontSize: "12px",
                        color: "#4B5563",
                        marginBottom: "6px",
                        display: "block",
                      }}
                    >
                      Seleccione la empresa a la que pertenece este usuario:
                    </label>
                    <select
                      id="f-company-select"
                      value={formData.companyId || companies[0]?.id || 1}
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        const matched = companies.find((c) => c.id === id);
                        if (matched) {
                          handleChange("companyId", matched.id);
                          handleChange("companyName", matched.name);
                          setCompanySearch(matched.name);
                        }
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "1px solid #D1D5DB",
                        background: "#FFF",
                        fontSize: "13px",
                      }}
                    >
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} (ID: {c.id}) {c.rnc ? `· RNC: ${c.rnc}` : ""}{" "}
                          {c.planName ? `· Plan: ${c.planName}` : ""}
                        </option>
                      ))}
                    </select>

                    {/* Chips de selección rápida */}
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flexWrap: "wrap",
                        marginTop: "10px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          color: "#6B7280",
                          alignSelf: "center",
                        }}
                      >
                        Accesos rápidos:
                      </span>
                      {companies.slice(0, 4).map((c) => (
                        <span
                          key={c.id}
                          style={{
                            fontSize: "11px",
                            padding: "2px 8px",
                            borderRadius: "12px",
                            background:
                              formData.companyId === c.id
                                ? "#4B3FDE"
                                : "#E5E7EB",
                            color:
                              formData.companyId === c.id ? "#FFF" : "#374151",
                            cursor: "pointer",
                            fontWeight: formData.companyId === c.id ? 600 : 400,
                          }}
                          onClick={() => {
                            setCompanySearch(c.name);
                            handleChange("companyId", c.id);
                            handleChange("companyName", c.name);
                          }}
                        >
                          {c.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <label
                        htmlFor="f-new-company-name"
                        style={{
                          fontSize: "12px",
                          color: "#4B5563",
                          marginBottom: "4px",
                          display: "block",
                        }}
                      >
                        Nombre de la Nueva Empresa *
                      </label>
                      <input
                        id="f-new-company-name"
                        type="text"
                        placeholder="Ej. Comercializadora Santiago, SRL"
                        value={companySearch}
                        onChange={(e) => {
                          setCompanySearch(e.target.value);
                          handleChange("companyName", e.target.value);
                        }}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #10B981",
                          fontSize: "13px",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="f-new-company-rnc"
                        style={{
                          fontSize: "12px",
                          color: "#4B5563",
                          marginBottom: "4px",
                          display: "block",
                        }}
                      >
                        RNC / Identificación Fiscal
                      </label>
                      <input
                        id="f-new-company-rnc"
                        type="text"
                        placeholder="Ej. 131-98765-4"
                        value={newCompanyRnc}
                        onChange={(e) => setNewCompanyRnc(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #D1D5DB",
                          fontSize: "13px",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        gridColumn: "1 / -1",
                        fontSize: "11.5px",
                        color: "#047857",
                        background: "#ECFDF5",
                        padding: "8px 12px",
                        borderRadius: "6px",
                      }}
                    >
                      ✨ Se creará automáticamente la nueva empresa en la base
                      de datos de CuadreEnv y este usuario quedará asignado como
                      administrador principal de su propio tenant.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* UBICACIÓN DE OPERACIÓN DEL SISTEMA Y GEOLOCALIZACIÓN */}
            <div className="form-section">
              <div
                className="form-section-title"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <span>📍</span>
                  <span>Ubicación de Operación &amp; Georreferenciación</span>
                </span>
                <button
                  type="button"
                  onClick={handleAutoDetectIP}
                  disabled={isDetectingIP}
                  style={{
                    background: "#EEECFD",
                    border: "1px solid #C7D2FE",
                    color: "#4B3FDE",
                    borderRadius: "6px",
                    padding: "5px 12px",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    cursor: isDetectingIP ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <span>⚡</span>
                  <span>
                    {isDetectingIP
                      ? "Detectando IP..."
                      : "Autodetectar mi IP & Ubicación"}
                  </span>
                </button>
              </div>
              <p
                style={{
                  fontSize: "12px",
                  color: "#64748B",
                  margin: "4px 0 14px 0",
                }}
              >
                Indica la dirección física y terminal donde el usuario operará
                este proyecto. Esta información se mapeará en el radar en tiempo
                real.
              </p>

              <div className="form-grid">
                <div className="f-field">
                  <label htmlFor="f-address">
                    Dirección de Operación / Sucursal
                  </label>
                  <input
                    id="f-address"
                    type="text"
                    placeholder="Ej. Av. Winston Churchill #45, Piantini"
                    value={formData.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                  />
                </div>

                <div className="f-field">
                  <label htmlFor="f-city">Ciudad / Región</label>
                  <select
                    id="f-city"
                    value={formData.city}
                    onChange={(e) => handleCityChange(e.target.value)}
                  >
                    {Object.keys(CITY_PRESETS).map((city) => (
                      <option key={city} value={city}>
                        {city} ({CITY_PRESETS[city].country})
                      </option>
                    ))}
                    <option value="Otra Ciudad">
                      Otra Ciudad (Personalizada)
                    </option>
                  </select>
                </div>

                <div className="f-field">
                  <label htmlFor="f-country">País</label>
                  <input
                    id="f-country"
                    type="text"
                    placeholder="República Dominicana"
                    value={formData.country}
                    onChange={(e) => handleChange("country", e.target.value)}
                  />
                </div>

                <div className="f-field">
                  <label htmlFor="f-ip">
                    Dirección IP Detectada / Asignada
                  </label>
                  <input
                    id="f-ip"
                    type="text"
                    placeholder="179.52.144.82"
                    value={formData.ipAddress}
                    onChange={(e) => handleChange("ipAddress", e.target.value)}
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
                    onChange={(e) =>
                      handleChange("latitude", Number(e.target.value))
                    }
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
                    onChange={(e) =>
                      handleChange("longitude", Number(e.target.value))
                    }
                  />
                </div>
              </div>

              {/* Radar / Mini Mapa de Ubicación */}
              <div
                style={{
                  marginTop: "12px",
                  padding: "12px 14px",
                  borderRadius: "8px",
                  background: "#0F172A",
                  color: "#F8FAFC",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <span style={{ fontSize: "18px" }}>📡</span>
                  <div>
                    <div
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 700,
                        color: "#38BDF8",
                      }}
                    >
                      Punto de Operación en Radar:{" "}
                      {formData.city || "Santo Domingo"},{" "}
                      {formData.country || "DO"}
                    </div>
                    <div style={{ fontSize: "11px", color: "#94A3B8" }}>
                      IP: {formData.ipAddress || "179.52.144.82"} • Coordenadas:
                      [{Number(formData.latitude || 18.4861).toFixed(4)},{" "}
                      {Number(formData.longitude || -69.9312).toFixed(4)}]
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    background: "#10B98120",
                    border: "1px solid #10B981",
                    color: "#10B981",
                    padding: "3px 8px",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  ● Nodo Georreferenciado
                </span>
              </div>
            </div>

            {/* PROYECTOS SAAS ASIGNADOS (PLATAFORMAS EN ALQUILER) */}
            <div className="form-section">
              <div
                className="form-section-title"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>
                  🚀 Plataformas SaaS Asignadas (Proyectos en Alquiler)
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#4B3FDE",
                    fontWeight: 700,
                  }}
                >
                  {selectedProjectIds.length}{" "}
                  {selectedProjectIds.length === 1
                    ? "proyecto seleccionado"
                    : "proyectos seleccionados"}
                </span>
              </div>
              <p
                style={{
                  fontSize: "12px",
                  color: "#615F72",
                  margin: "4px 0 10px",
                }}
              >
                Elige los proyectos a los que este cliente tendrá acceso. Puedes
                asignarle múltiples sistemas; el canon de alquiler mensual se
                calculará automáticamente.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "10px",
                }}
              >
                {availableProjects.map((prj) => {
                  const isSelected = selectedProjectIds.includes(prj.id);
                  return (
                    <div
                      key={prj.id}
                      onClick={() => handleToggleProject(prj.id)}
                      style={{
                        border: isSelected
                          ? "2px solid #4B3FDE"
                          : "1px solid #E7E6EF",
                        background: isSelected ? "#F5F3FF" : "#FFFFFF",
                        borderRadius: "10px",
                        padding: "11px 12px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginBottom: "4px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              style={{
                                accentColor: "#4B3FDE",
                                width: "15px",
                                height: "15px",
                                cursor: "pointer",
                              }}
                            />
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "13px",
                                color: isSelected ? "#3229A8" : "#181722",
                              }}
                            >
                              {prj.shortName || prj.name}
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color: isSelected ? "#4B3FDE" : "#615F72",
                              background: isSelected ? "#EEECFD" : "#F1F0F5",
                              padding: "2px 7px",
                              borderRadius: "6px",
                            }}
                          >
                            {formatMonthly(prj.price)}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: "11px",
                            color: "#615F72",
                            lineHeight: "1.3",
                            paddingLeft: "23px",
                          }}
                        >
                          {prj.description || prj.name}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  marginTop: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "12px",
                    color: "#475569",
                    fontWeight: 500,
                  }}
                >
                  Canon total mensual por alquiler de plataformas:
                </span>
                <span
                  style={{
                    fontSize: "13.5px",
                    fontWeight: 800,
                    color: "#4B3FDE",
                  }}
                >
                  {formatMonthly(formData.plan?.price || 0)}
                </span>
              </div>
            </div>

            {/* MÓDULOS Y NAVEGACIÓN PERMITIDA EN CUADREENV SAAS (28 MÓDULOS CANÓNICOS) */}
            <div
              className="form-section"
              style={{
                border: "1px solid #C7D2FE",
                background: "#FAF5FF",
                borderRadius: "12px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginBottom: "8px",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <span style={{ fontSize: "18px" }}>🧭</span>
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: "15px",
                      color: "#31269B",
                    }}
                  >
                    Módulos y Navegación Permitida en CuadreEnv SaaS
                  </span>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: "12px",
                      fontSize: "11px",
                      fontWeight: 700,
                      background: "#EEECFD",
                      color: "#4B3FDE",
                    }}
                  >
                    {selectedModuleIds.length} de {CUADRE_ENV_ALL_ITEMS.length}{" "}
                    activos
                  </span>
                </div>

                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={handleSelectAllModules}
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11.5px",
                      fontWeight: 600,
                      color: "#0F172A",
                      cursor: "pointer",
                    }}
                  >
                    ✅ Marcar Todos
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAllModules}
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11.5px",
                      fontWeight: 600,
                      color: "#64748B",
                      cursor: "pointer",
                    }}
                  >
                    Limpiar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetRoleModules("Administrador")}
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #CBD5E1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#0F172A",
                      cursor: "pointer",
                    }}
                    title="Asignar todos los módulos estándar de Administrador"
                  >
                    👑 Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetRoleModules("Cajero")}
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #CBD5E1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#0F172A",
                      cursor: "pointer",
                    }}
                    title="Módulos de POS, Caja, Cobros y Productos para Cajero"
                  >
                    💵 Cajero
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetRoleModules("Vendedor")}
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #CBD5E1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#0F172A",
                      cursor: "pointer",
                    }}
                    title="Módulos de Ventas, Clientes y Facturación para Vendedor"
                  >
                    🛒 Vendedor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetRoleModules("Almacenista")}
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #CBD5E1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#0F172A",
                      cursor: "pointer",
                    }}
                    title="Módulos de Inventario, Entradas, Salidas y Almacenes"
                  >
                    📦 Almacén
                  </button>
                </div>
              </div>

              {/* Presets de Módulos (Planes SaaS) */}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "10px 12px",
                  marginBottom: "12px",
                }}
              >
                <div
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 700,
                    color: "#334155",
                    marginBottom: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "6px",
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span>
                      Plantillas Rápidas (Aplica la configuración con 1 clic):
                    </span>
                  </span>
                  {matchedPresetModal && (
                    <span
                      style={{
                        background: matchedPresetModal.bg,
                        color: matchedPresetModal.color,
                        border: `1px solid ${matchedPresetModal.border}`,
                        padding: "2px 7px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      Plan: {matchedPresetModal.name}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: "8px",
                  }}
                >
                  {CUADRE_ENV_PRESETS.map((preset) => {
                    const isSelected = matchedPresetModal?.id === preset.id;
                    const count = !formData.canCreateEmployees
                      ? preset.moduleIds.filter((m) => m !== "users").length
                      : preset.moduleIds.length;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPresetInModal(preset)}
                        style={{
                          padding: "7px 9px",
                          borderRadius: "8px",
                          border: "1.5px solid",
                          borderColor: isSelected ? preset.color : "#E2E8F0",
                          background: isSelected ? preset.bg : "#F8FAFC",
                          cursor: "pointer",
                          textAlign: "left",
                          transition: "all 0.15s ease",
                        }}
                        title={preset.description}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "2px",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "11.5px",
                              fontWeight: 700,
                              color: preset.color,
                            }}
                          >
                            {preset.badge}
                          </span>
                          <span
                            style={{
                              fontSize: "10.5px",
                              color: "#64748B",
                              fontWeight: 600,
                            }}
                          >
                            {count} mods
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: "10.5px",
                            color: "#475569",
                            lineHeight: 1.2,
                          }}
                        >
                          {preset.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {unsupportedModuleIds.length > 0 && (
                <div
                  role="alert"
                  style={{
                    padding: "10px 12px",
                    marginBottom: "12px",
                    borderRadius: "8px",
                    border: "1px solid #FCD34D",
                    background: "#FFFBEB",
                    color: "#92400E",
                    fontSize: "12px",
                  }}
                >
                  La asignación guardada contiene IDs fuera del catálogo actual
                  ({unsupportedModuleIds.join(", ")}). Al guardar, se
                  reemplazará por los módulos seleccionados.
                </div>
              )}

              <p
                style={{
                  fontSize: "12px",
                  color: "#64748B",
                  margin: "0 0 14px 0",
                }}
              >
                Elige con precisión cuáles de los módulos y rutas del SaaS podrá
                ver y operar este usuario. Al iniciar sesión en CuadreEnv, el
                menú lateral y las rutas responderán dinámicamente a esta
                configuración sin datos hardcodeados.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                {CUADRE_ENV_MENU_CATALOG.map((sec) => {
                  const secItemIds = sec.items.map((i) => i.id);
                  const activeInSection = secItemIds.filter((id) =>
                    selectedModuleIds.includes(id),
                  ).length;
                  const allSecSelected = activeInSection === sec.items.length;

                  return (
                    <div
                      key={sec.section}
                      style={{
                        background: "#FFFFFF",
                        border: "1px solid #E2E8F0",
                        borderRadius: "10px",
                        padding: "12px 14px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "10px",
                          paddingBottom: "6px",
                          borderBottom: "1px solid #F1F5F9",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 800,
                              fontSize: "13px",
                              color: "#1E293B",
                            }}
                          >
                            {sec.section}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              color: "#64748B",
                              fontWeight: 600,
                            }}
                          >
                            ({activeInSection} de {sec.items.length})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleSectionModules(
                              sec.items,
                              !allSecSelected,
                            )
                          }
                          style={{
                            background: "none",
                            border: "none",
                            color: "#4B3FDE",
                            fontSize: "11.5px",
                            fontWeight: 700,
                            cursor: "pointer",
                            padding: "2px 6px",
                          }}
                        >
                          {allSecSelected
                            ? "Deseleccionar sección"
                            : "Seleccionar sección"}
                        </button>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fill, minmax(210px, 1fr))",
                          gap: "8px",
                        }}
                      >
                        {sec.items.map((item) => {
                          const isChecked = selectedModuleIds.includes(item.id);
                          return (
                            <div
                              key={item.id}
                              onClick={() => handleToggleModule(item.id)}
                              style={{
                                border: isChecked
                                  ? "1.5px solid #4B3FDE"
                                  : "1px solid #E2E8F0",
                                background: isChecked
                                  ? "#F5F3FF"
                                  : "#F8FAFC",
                                borderRadius: "8px",
                                padding: "8px 10px",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "flex-start",
                                gap: "8px",
                                transition: "all 0.12s ease",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                readOnly
                                style={{
                                  accentColor: "#4B3FDE",
                                  width: "16px",
                                  height: "16px",
                                  marginTop: "2px",
                                  pointerEvents: "none",
                                }}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: "4px",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      minWidth: 0,
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontWeight: 700,
                                        fontSize: "12px",
                                        color: isChecked
                                          ? "#3229A8"
                                          : "#334155",
                                        whiteSpace: "nowrap",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                      }}
                                    >
                                      {item.name}
                                    </span>
                                  </div>
                                  <span
                                    style={{
                                      fontSize: "9.5px",
                                      padding: "1px 5px",
                                      borderRadius: "4px",
                                      background: isChecked
                                        ? "#EEECFD"
                                        : "#E2E8F0",
                                      color: isChecked ? "#4B3FDE" : "#64748B",
                                      fontFamily: "monospace",
                                    }}
                                  >
                                    {item.route}
                                  </span>
                                </div>
                                <p
                                  style={{
                                    fontSize: "10.5px",
                                    color: "#64748B",
                                    margin: "2px 0 0 0",
                                    lineHeight: "1.25",
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden",
                                  }}
                                >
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

            <div className="form-section">
              <div className="form-section-title">
                Plan de facturación y ciclo
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                  gap: "10px",
                  marginTop: "8px",
                }}
              >
                {[
                  { name: "Básico", price: 29, desc: "1 caja, 3 usuarios" },
                  {
                    name: "Pro",
                    price: 79,
                    desc: "3 cajas, 10 usuarios, NCF ilimitado",
                    badge: "Popular",
                  },
                  {
                    name: "Enterprise",
                    price: 199,
                    desc: "Cajas ilimitadas, multi-sucursal",
                    badge: "Completo",
                  },
                  {
                    name: "Personalizado",
                    price: 0,
                    desc: "Tarifa o ciclo a la medida",
                  },
                ].map((p) => {
                  const isSelected = formData.plan?.name === p.name;
                  return (
                    <div
                      key={p.name}
                      onClick={() => {
                        const newPrice =
                          p.name === "Personalizado"
                            ? customPrice || 0
                            : p.price;
                        handleChange("plan", {
                          ...formData.plan,
                          name: p.name,
                          price: Number(newPrice),
                        });
                      }}
                      style={{
                        border: isSelected
                          ? "2px solid #4B3FDE"
                          : "1px solid #E7E6EF",
                        background: isSelected ? "#EEECFD" : "#FFFFFF",
                        borderRadius: "10px",
                        padding: "12px 10px",
                        cursor: "pointer",
                        position: "relative",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {p.badge && (
                        <span
                          style={{
                            position: "absolute",
                            top: "-8px",
                            right: "8px",
                            background: "#4B3FDE",
                            color: "#fff",
                            fontSize: "9.5px",
                            padding: "1px 6px",
                            borderRadius: "6px",
                            fontWeight: 700,
                          }}
                        >
                          {p.badge}
                        </span>
                      )}
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: "13.5px",
                          color: isSelected ? "#3229A8" : "#181722",
                        }}
                      >
                        {p.name}
                      </div>
                      <div
                        style={{
                          fontSize: "16px",
                          fontWeight: 800,
                          color: "#181722",
                          margin: "4px 0 2px",
                        }}
                      >
                        {p.name === "Personalizado"
                          ? customPrice
                            ? formatMonthly(Number(customPrice))
                            : "A convenir"
                          : formatMonthly(p.price)}
                      </div>
                      <div style={{ fontSize: "11px", color: "#615F72" }}>
                        {p.desc}
                      </div>
                    </div>
                  );
                })}
              </div>

              {formData.plan?.name === "Personalizado" && (
                <div className="form-grid" style={{ marginTop: "12px" }}>
                  <div className="f-field">
                    <label htmlFor="f-custom-price">
                      Precio personalizado ($)
                    </label>
                    <input
                      id="f-custom-price"
                      type="number"
                      min="0"
                      placeholder="Ej. 150"
                      value={customPrice}
                      onChange={(e) => {
                        setCustomPrice(e.target.value);
                        handleChange("plan", {
                          ...formData.plan,
                          price: Number(e.target.value),
                        });
                      }}
                    />
                  </div>
                  <div className="f-field">
                    <label htmlFor="f-cycle">Ciclo de facturación</label>
                    <select
                      id="f-cycle"
                      value={formData.plan?.billingCycle || "mensual"}
                      onChange={(e) =>
                        handleChange("plan", {
                          ...formData.plan,
                          billingCycle: e.target.value,
                        })
                      }
                    >
                      <option value="mensual">Mensual</option>
                      <option value="trimestral">Trimestral</option>
                      <option value="anual">Anual (-15% descuento)</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="form-grid" style={{ marginTop: "12px" }}>
                <div className="f-field">
                  <label htmlFor="f-plan-status">Estado de pago inicial</label>
                  <select
                    id="f-plan-status"
                    value={formData.plan?.status || "paid"}
                    onChange={(e) =>
                      handleChange("plan", {
                        ...formData.plan,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="paid">
                      ✅ Pagado al registrar (Activar inmediatamente)
                    </option>
                    <option value="pending">
                      ⏳ Pendiente de pago (Período de gracia)
                    </option>
                  </select>
                  <div className="f-hint">
                    Estos detalles serán notificados al cliente automáticamente
                    por correo electrónico vía SMTP.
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
              aria-label={
                modalMode === "create" ? "Crear usuario" : "Guardar cambios"
              }
            >
              <IconCheck size={16} />
              <span>
                {submitting
                  ? "Guardando..."
                  : modalMode === "create"
                    ? "Crear usuario"
                    : "Guardar cambios"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
