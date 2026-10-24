import React from "react";
import {
  IconBrand,
  IconDashboard,
  IconCart,
  IconInvoice,
  IconUsers,
  IconSettings,
  IconBarChart,
  IconLifeBuoy,
  IconCreditCard,
  IconLayers,
  IconShield,
  IconTrendingUp,
  IconBriefcase,
} from "./icons/FeatherIcons";

interface SidebarProps {
  activeView?: string;
  onSelectView?: (view: string) => void;
}

export default function Sidebar({
  activeView = "users",
  onSelectView,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sb-brand">
        <div className="sb-mark">
          <IconBrand size={17} color="#fff" />
        </div>
        <div>
          <div className="sb-brand-name">CuadreEnv</div>
          <div className="sb-brand-tag">Panel administrativo</div>
        </div>
      </div>

      {/* Main Panel */}
      <div
        className={`sb-item ${activeView === "analytics" ? "active" : ""}`}
        onClick={() => onSelectView?.("analytics")}
        role="button"
        tabIndex={0}
      >
        <IconTrendingUp size={17} />
        <span>Métricas en Vivo</span>
      </div>

      {/* Commercial Operations Section
      <div className="sb-section">Operaciones comerciales</div>
      <div className="sb-item">
        <IconCart size={17} />
        <span>Ventas</span>
      </div>
      <div className="sb-item">
        <IconInvoice size={17} />
        <span>Facturación &amp; NCF</span>
      </div> */}

      {/* Administration Section */}
      <div className="sb-section">Administración y SaaS</div>
      <div
        className={`sb-item ${activeView === "companies" ? "active" : ""}`}
        onClick={() => onSelectView?.("companies")}
        role="button"
        tabIndex={0}
      >
        <IconBriefcase size={17} />
        <span>Tenant Hub (Empresas)</span>
      </div>

      <div
        className={`sb-item ${activeView === "users" ? "active" : ""}`}
        onClick={() => onSelectView?.("users")}
        role="button"
        tabIndex={0}
      >
        <IconUsers size={17} />
        <span>Gestión de Clientes</span>
      </div>

      <div
        className={`sb-item ${activeView === "projects" ? "active" : ""}`}
        onClick={() => onSelectView?.("projects")}
        role="button"
        tabIndex={0}
      >
        <IconLayers size={17} />
        <span>Catálogo de Proyectos</span>
      </div>

      <div
        className={`sb-item ${activeView === "payments" ? "active" : ""}`}
        onClick={() => onSelectView?.("payments")}
        role="button"
        tabIndex={0}
      >
        <IconCreditCard size={17} />
        <span>Pagos de Clientes</span>
      </div>

      <div
        className={`sb-item ${activeView === "reports" ? "active" : ""}`}
        onClick={() => onSelectView?.("reports")}
        role="button"
        tabIndex={0}
      >
        <IconBarChart size={17} />
        <span>Reportería Total</span>
      </div>

      <div
        className={`sb-item ${activeView === "tickets" ? "active" : ""}`}
        onClick={() => onSelectView?.("tickets")}
        role="button"
        tabIndex={0}
      >
        <IconLifeBuoy size={17} />
        <span>Prospectos &amp; Demos</span>
      </div>

      <div
        className={`sb-item ${activeView === "subscriptions" ? "active" : ""}`}
        onClick={() => onSelectView?.("subscriptions")}
        role="button"
        tabIndex={0}
      >
        <IconCreditCard size={17} />
        <span>Suscripciones</span>
      </div>

      <div
        className={`sb-item ${activeView === "roles" ? "active" : ""}`}
        onClick={() => onSelectView?.("roles")}
        role="button"
        tabIndex={0}
      >
        <IconShield size={17} />
        <span>Roles y Permisos</span>
      </div>

      <div
        className={`sb-item ${activeView === "project-modules" ? "active" : ""}`}
        onClick={() => onSelectView?.("project-modules")}
        role="button"
        tabIndex={0}
      >
        <IconLayers size={17} />
        <span>Módulos de Proyectos</span>
      </div>

      <div
        className={`sb-item ${activeView === "audit" ? "active" : ""}`}
        onClick={() => onSelectView?.("audit")}
        role="button"
        tabIndex={0}
      >
        <IconShield size={17} />
        <span>Auditoría del Sistema</span>
      </div>

      <div
        className={`sb-item ${activeView === "settings" ? "active" : ""}`}
        onClick={() => onSelectView?.("settings")}
        role="button"
        tabIndex={0}
      >
        <IconSettings size={17} />
        <span>Configuración</span>
      </div>
    </aside>
  );
}
