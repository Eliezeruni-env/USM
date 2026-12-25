import React, { useEffect, useState } from "react";
import { UserProvider } from "./context/UserContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import UsersPage from "./pages/UsersPage";
import CompaniesPage from "./pages/CompaniesPage";
import ProjectsPage from "./pages/ProjectsPage";
import PaymentsPage from "./pages/PaymentsPage";
import ReportsPage from "./pages/ReportsPage";
import TicketsPage from "./pages/TicketsPage";
import ProjectEditorPage from "./pages/ProjectEditorPage";
import LoginModal from "./components/LoginModal";
import AuditLogsPage from "./pages/AuditLogsPage";
import RealtimeAnalyticsPage from "./pages/RealtimeAnalyticsPage";
import SubscriptionsPage from "./pages/SubscriptionsPage";
import RolesPermissionsPage from "./pages/RolesPermissionsPage";
import ProjectModulesPage from "./pages/ProjectModulesPage";
import SettingsPage from "./pages/SettingsPage";
import UserModal from "./components/UserModal";
import UserModulesModal from "./components/UserModulesModal";
import CommandPalette from "./components/CommandPalette";
import { authService } from "./services/authService";

function clearStaleSession(): boolean {
  if (sessionStorage.getItem("cuadreenv_explicit_logout") === "1") {
    return false;
  }

  const token = sessionStorage.getItem("accessToken");
  const user = sessionStorage.getItem("cuadreenv_user");

  if (!token || token.trim() === "") {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("cuadreenv_user");
    return false;
  }

  return true;
}

import CriticalErrorBanner from "./components/common/CriticalErrorBanner";

function UserManagementApp() {
  const [authenticated, setAuthenticated] = useState<boolean>(() => clearStaleSession());
  const [activeView, setActiveView] = useState<string>('users');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [criticalError, setCriticalError] = useState<string | null>(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    const handleOpenEvent = () => setIsCommandPaletteOpen(true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open:command-palette', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open:command-palette', handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    const handleCritical = (e: any) => setCriticalError(e.detail?.message || 'Error de conexiÃ³n crÃ­tico.');
    window.addEventListener('system:critical-error', handleCritical);
    return () => window.removeEventListener('system:critical-error', handleCritical);
  }, []);

  useEffect(() => {
    const handleAuthLogout = () => setAuthenticated(false);
    window.addEventListener("auth:logout", handleAuthLogout);
    if (authenticated) {
      window.dispatchEvent(new Event("auth:login"));
    } else {
      const isExplicitLogout = sessionStorage.getItem("cuadreenv_explicit_logout") === "1";
      const hasRemoteApi = Boolean((import.meta.env.VITE_API_URL as string | undefined)?.trim());
      if (!hasRemoteApi && !isExplicitLogout && !sessionStorage.getItem("accessToken")) {
        authService.login({ email: 'admin@cuadre.com', username: 'admin', password: 'admin123' })
          .then(() => setAuthenticated(true))
          .catch(() => {});
      }
    }
    return () => window.removeEventListener("auth:logout", handleAuthLogout);
  }, [authenticated]);

  if (!authenticated) {
    return (
      <LoginModal
        isOpen
        onClose={() => {}}
        onLoginSuccess={() => setAuthenticated(true)}
      />
    );
  }

  return (
    <div className="app">
      <Sidebar
        activeView={activeView.startsWith('project-') && activeView !== 'project-modules' ? 'projects' : activeView}
        onSelectView={(view: string) => {
          setSelectedProjectId(null);
          setActiveView(view);
        }}
      />
      <div className="main">
        <Topbar onLogout={() => setAuthenticated(false)} onSelectView={(view: string) => setActiveView(view)} />
        {criticalError && (
          <CriticalErrorBanner
            message={criticalError}
            onDismiss={() => setCriticalError(null)}
            onRetry={() => window.location.reload()}
          />
        )}
        {activeView === 'companies' && <CompaniesPage />}
        {activeView === 'users' && <UsersPage />}
        {activeView === 'projects' && (
          <ProjectsPage
            onNavigateToCreate={() => setActiveView('project-new')}
            onNavigateToEdit={(id: string) => {
              setSelectedProjectId(id);
              setActiveView('project-edit');
            }}
          />
        )}
        {activeView === 'project-new' && (
          <ProjectEditorPage
            mode="create"
            onBack={() => setActiveView('projects')}
            onSaved={() => setActiveView('projects')}
          />
        )}
        {activeView === 'project-edit' && (
          <ProjectEditorPage
            mode="edit"
            projectId={selectedProjectId}
            onBack={() => setActiveView('projects')}
            onSaved={() => setActiveView('projects')}
          />
        )}
        {activeView === 'payments' && <PaymentsPage />}
        {activeView === 'reports' && <ReportsPage />}
        {activeView === 'tickets' && <TicketsPage />}
        {activeView === 'analytics' && <RealtimeAnalyticsPage />}
        {activeView === 'subscriptions' && <SubscriptionsPage />}
        {activeView === 'roles' && <RolesPermissionsPage />}
        {activeView === 'project-modules' && <ProjectModulesPage />}
        {activeView === 'audit' && <AuditLogsPage />}
        {activeView === 'settings' && <SettingsPage />}
      </div>
      <UserModal />
      <UserModulesModal />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectView={(v) => {
          setSelectedProjectId(null);
          setActiveView(v);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <CurrencyProvider>
      <UserProvider>
        <UserManagementApp />
      </UserProvider>
    </CurrencyProvider>
  );
}

