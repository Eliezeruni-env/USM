import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode
} from "react";
import { userService } from "../services/userService";
import { projectService } from "../services/projectService";
import { User, ToastNotification } from "../types";

export interface UserFilters {
  q: string;
  role: string;
  active: string;
  companyId: string;
  projectId: string;
}

export interface UserStats {
  total: number;
  active: number;
  inactive: number;
  activeSessionsToday: number;
  deleted?: number;
  [key: string]: any;
}

export interface UserContextType {
  users: User[];
  totalUsers: number;
  totalPages: number;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>> | ((page: any) => void);
  pageSize: number;
  setPageSize: React.Dispatch<React.SetStateAction<number>> | ((size: any) => void);
  userView: string;
  handleUserViewChange: (view: string) => void;
  loading: boolean;
  error: string | null;
  filters: UserFilters;
  stats: UserStats;
  roles: any[];
  companies: any[];
  projects: any[];
  handleFilterChange: (name: string, value: any) => void;
  handleClearFilters: () => void;
  handleToggleStatus: (user: User) => void;
  userToToggleStatus: User | null;
  statusModalOpen: boolean;
  isUpdatingStatus: boolean;
  openStatusModal: (user: User) => void;
  closeStatusModal: () => void;
  confirmToggleStatus: (options: { reason: string; notifyEmail: boolean; notes?: string }) => Promise<void>;
  handleDeleteUser: (user: User) => void;
  userToDelete: User | null;
  isDeletingUser: boolean;
  confirmDeleteUser: () => Promise<void>;
  cancelDeleteUser: () => void;
  fetchUsers: () => Promise<void>;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  modalMode: 'create' | 'edit';
  currentUser: User | null;
  initialUserData: any;
  setInitialUserData: (data: any) => void;
  openCreateModal: (initialData?: any) => void;
  openEditModal: (user: User) => void;
  isResetOpen: boolean;
  setIsResetOpen: (open: boolean) => void;
  userToReset: User | null;
  openResetPasswordModal: (user: User) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  drawerUser: User | null;
  openDetailDrawer: (user: User) => void;
  isModulesModalOpen: boolean;
  setIsModulesModalOpen: (open: boolean) => void;
  userForModules: User | null;
  openModulesModal: (user: User) => void;
  closeModulesModal: () => void;
  isImpersonateOpen: boolean;
  setIsImpersonateOpen: (open: boolean) => void;
  userToImpersonate: User | null;
  openImpersonateModal: (user: User) => void;
  closeImpersonateModal: () => void;
  toasts: ToastNotification[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState(() =>
    Boolean(sessionStorage.getItem("accessToken")),
  );
  const [userView, setUserView] = useState("all");

  // Filtros
  const [filters, setFilters] = useState<UserFilters>({
    q: "",
    role: "Todos los roles",
    active: "Todos",
    companyId: "Todas",
    projectId: "Todos",
  });

  // Estadísticas
  const [stats, setStats] = useState<UserStats>({
    total: 0,
    active: 0,
    inactive: 0,
    activeSessionsToday: 0,
  });

  // Catálogos
  const [roles, setRoles] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>("create");
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [isResetOpen, setIsResetOpen] = useState(false);
  const [userToReset, setUserToReset] = useState<User | null>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerUser, setDrawerUser] = useState<User | null>(null);

  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  // Modal de Señal / Confirmación de Bloqueo o Reactivación
  const [userToToggleStatus, setUserToToggleStatus] = useState<User | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const handleUserViewChange = (view: string) => {
    setUserView(view);
    setPage(1);
    if (view === "all") {
      setFilters((prev) => ({ ...prev, active: "Todos" }));
    } else if (view === "active") {
      setFilters((prev) => ({ ...prev, active: "Activo" }));
    } else if (view === "inactive") {
      setFilters((prev) => ({ ...prev, active: "Inactivo" }));
    } else if (view === "deleted") {
      setFilters((prev) => ({ ...prev, active: "Todos" }));
    }
  };

  const fetchUsers = useCallback(async () => {
    if (!hasSession) return;
    setLoading(true);
    setError(null);
    try {
      let activeFilter: boolean | null = null;
      if (userView === "active") {
        activeFilter = true;
      } else if (userView === "inactive") {
        activeFilter = false;
      } else if (userView === "all") {
        if (filters.active === "Activo") activeFilter = true;
        else if (filters.active === "Inactivo") activeFilter = false;
        else activeFilter = null;
      }

      const params: Record<string, any> = {
        page,
        pageSize,
        q: filters.q || undefined,
        role: filters.role !== "Todos los roles" ? filters.role : undefined,
        companyId: filters.companyId !== "Todas" ? filters.companyId : undefined,
        projectId: filters.projectId !== "Todos" ? filters.projectId : undefined,
      };

      if (activeFilter !== null) {
        params.active = activeFilter;
      }

      const data =
        userView === "deleted"
          ? await userService.listDeleted(params)
          : await userService.list(params);

      const fetchedItems = data.items || [];
      console.log('[USM React FE] Users Loaded with AllowedModulesJson:', fetchedItems.map((u: any) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        AllowedModulesJson: u.AllowedModulesJson,
        allowedModules: u.allowedModules
      })));
      setUsers(fetchedItems);
      setTotalUsers(data.total ?? fetchedItems.length);
      setTotalPages(data.totalPages || 1);

      if (data.stats) {
        setStats(data.stats);
      } else if (userView === "all" && !filters.q && filters.role === "Todos los roles" && filters.companyId === "Todas") {
        const activeCount = fetchedItems.filter((u: any) => u.active === true).length;
        const totalCount = data.total ?? fetchedItems.length;
        const todayStr = new Date().toISOString().slice(0, 10);
        const sessionsToday = fetchedItems.filter((u: any) =>
          typeof u.lastLoginAt === "string" && u.lastLoginAt.startsWith(todayStr)
        ).length;
        setStats((prev) => ({
          ...prev,
          total: totalCount,
          active: activeCount,
          inactive: Math.max(0, totalCount - activeCount),
          activeSessionsToday: sessionsToday,
        }));
      }
    } catch (err: any) {
      setError(err.message || "Error al cargar usuarios");
      showToast(err.message || "Error al cargar usuarios", "error");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, hasSession, userView, showToast]);

  const loadCatalogs = useCallback(async () => {
    if (!hasSession) return;
    try {
      const [r, c, p] = await Promise.all([
        userService.getRoles().catch(() => []),
        userService.getCompanies().catch(() => []),
        projectService.getProjects().catch(() => []),
      ]);
      setRoles(r || []);
      setCompanies(c || []);
      setProjects(p || []);
    } catch (err: any) {
      console.error("Error loading catalogs:", err);
    }
  }, [hasSession]);

  useEffect(() => {
    const handleLogin = () => {
      setHasSession(true);
      fetchUsers();
      loadCatalogs();
    };
    const handleLogout = () => {
      setHasSession(false);
      setUsers([]);
      setTotalUsers(0);
      setTotalPages(1);
      setRoles([]);
      setCompanies([]);
      setProjects([]);
    };

    window.addEventListener("auth:login", handleLogin);
    window.addEventListener("auth:logout", handleLogout);

    if (hasSession) {
      fetchUsers();
      loadCatalogs();
    }

    return () => {
      window.removeEventListener("auth:login", handleLogin);
      window.removeEventListener("auth:logout", handleLogout);
    };
  }, [fetchUsers, loadCatalogs, hasSession]);

  const handleFilterChange = (name: string, value: any) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
    if (name === "active") {
      if (value === "Activo") {
        setUserView("active");
      } else if (value === "Inactivo") {
        setUserView("inactive");
      } else if (value === "Todos" && userView !== "deleted") {
        setUserView("all");
      }
    }
  };

  const handleClearFilters = () => {
    setFilters({
      q: "",
      role: "Todos los roles",
      active: userView === "inactive" ? "Inactivo" : userView === "active" ? "Activo" : "Todos",
      companyId: "Todas",
      projectId: "Todos",
    });
    setPage(1);
  };

  const openStatusModal = (user: User) => {
    setUserToToggleStatus(user);
    setStatusModalOpen(true);
  };

  const closeStatusModal = () => {
    if (!isUpdatingStatus) {
      setStatusModalOpen(false);
      setUserToToggleStatus(null);
    }
  };

  const confirmToggleStatus = async (options: { reason: string; notifyEmail: boolean; notes?: string }) => {
    if (!userToToggleStatus) return;
    setIsUpdatingStatus(true);
    try {
      const targetUser = userToToggleStatus;
      const newStatus = !targetUser.active;
      await userService.toggleStatus(targetUser.id, newStatus, options);
      const leavesCurrentView =
        (userView === "active" && !newStatus) ||
        (userView === "inactive" && newStatus) ||
        (userView === "deleted" && newStatus);
      setUsers(prev =>
        leavesCurrentView
          ? prev.filter(u => u.id !== targetUser.id)
          : prev.map(u => u.id === targetUser.id ? { ...u, active: newStatus, isDeleted: newStatus ? false : u.isDeleted } : u)
      );
      if (drawerUser && drawerUser.id === targetUser.id) {
        setDrawerUser({ ...drawerUser, active: newStatus, isDeleted: newStatus ? false : drawerUser.isDeleted });
      }
      if (!newStatus) {
        showToast(
          `⚠️ Usuario "${targetUser.fullName || targetUser.userName}" DESACTIVADO. Su acceso a CuadreEnv SaaS ha sido revocado y sus sesiones bloqueadas.`,
          "info"
        );
      } else {
        showToast(
          `✅ Usuario "${targetUser.fullName || targetUser.userName}" REACTIVADO. Su acceso a CuadreEnv SaaS ha sido restaurado exitosamente.`,
          "success"
        );
      }
      setStatusModalOpen(false);
      setUserToToggleStatus(null);
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estatus de usuario', "error");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleToggleStatus = (user: User) => {
    openStatusModal(user);
  };

  const handleDeleteUser = (user: User) => {
    setUserToDelete(user);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeletingUser(true);
    try {
      const targetUser = userToDelete;
      await userService.delete(targetUser.id);
      setUsers(prev => prev.filter(u => u.id !== targetUser.id));
      setTotalUsers(prev => Math.max(0, prev - 1));
      if (drawerUser && drawerUser.id === targetUser.id) {
        setIsDrawerOpen(false);
        setDrawerUser(null);
      }
      showToast(`Usuario ${targetUser.fullName} eliminado exitosamente.`);
      setUserToDelete(null);
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message || "Error al eliminar usuario", "error");
    } finally {
      setIsDeletingUser(false);
    }
  };

  const cancelDeleteUser = () => {
    if (!isDeletingUser) {
      setUserToDelete(null);
    }
  };

  const [initialUserData, setInitialUserData] = useState<any>(null);

  const openCreateModal = (initialData?: any) => {
    setInitialUserData(initialData || null);
    setModalMode("create");
    setCurrentUser(null);
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setModalMode("edit");
    setCurrentUser(user);
    setIsModalOpen(true);
  };

  const openResetPasswordModal = (user: User) => {
    setUserToReset(user);
    setIsResetOpen(true);
  };

  const openDetailDrawer = (user: User) => {
    setDrawerUser(user);
    setIsDrawerOpen(true);
  };

  const [isModulesModalOpen, setIsModulesModalOpen] = useState(false);
  const [userForModules, setUserForModules] = useState<User | null>(null);

  const openModulesModal = (user: User) => {
    setUserForModules(user);
    setIsModulesModalOpen(true);
  };

  const closeModulesModal = () => {
    setIsModulesModalOpen(false);
    setUserForModules(null);
  };

  const [isImpersonateOpen, setIsImpersonateOpen] = useState(false);
  const [userToImpersonate, setUserToImpersonate] = useState<User | null>(null);

  const openImpersonateModal = (user: User) => {
    setUserToImpersonate(user);
    setIsImpersonateOpen(true);
  };

  const closeImpersonateModal = () => {
    setIsImpersonateOpen(false);
    setUserToImpersonate(null);
  };

  return (
    <UserContext.Provider
      value={{
        users,
        totalUsers,
        totalPages,
        page,
        setPage,
        pageSize,
        setPageSize,
        userView,
        handleUserViewChange,
        loading,
        error,
        filters,
        stats,
        roles,
        companies,
        projects,
        handleFilterChange,
        handleClearFilters,
        handleToggleStatus,
        userToToggleStatus,
        statusModalOpen,
        isUpdatingStatus,
        openStatusModal,
        closeStatusModal,
        confirmToggleStatus,
        handleDeleteUser,
        userToDelete,
        isDeletingUser,
        confirmDeleteUser,
        cancelDeleteUser,
        fetchUsers,
        isModalOpen,
        setIsModalOpen,
        modalMode,
        currentUser,
        openCreateModal,
        openEditModal,
        initialUserData,
        setInitialUserData,
        isResetOpen,
        setIsResetOpen,
        userToReset,
        openResetPasswordModal,
        isDrawerOpen,
        setIsDrawerOpen,
        drawerUser,
        openDetailDrawer,
        isModulesModalOpen,
        setIsModulesModalOpen,
        userForModules,
        openModulesModal,
        closeModulesModal,
        isImpersonateOpen,
        setIsImpersonateOpen,
        userToImpersonate,
        openImpersonateModal,
        closeImpersonateModal,
        toasts,
        showToast,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUsers = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUsers must be used within a UserProvider");
  }
  return context;
};
