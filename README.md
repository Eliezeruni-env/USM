# CuadreEnv — Módulo de Gestión de Usuarios (User Management)

Este repositorio contiene la solución completa de **User Management** para CuadreEnv dividida en tres componentes:

---

## 📂 Estructura del Proyecto

```text
USM/
├── dotnet-onion/                    # Archivos para el Backend .NET (Capa Onion)
│   ├── Domain/Users/User.cs        # Entidad con DateTime? LastLoginAt
│   ├── BusinessLogic/Dtos/         # UserListDto, UserDetailDto, CreateUserRequest, etc.
│   ├── BusinessLogic/Services/     # IUserManagementService y UserManagementService
│   ├── crud-onion/Controllers/     # UserManagementController (Rutas protegidas por [RequireRole("Admin")])
│   ├── DataAccess/Migrations/      # Migración AddUserLastLoginAt con Up() y Down()
│   └── README.md                   # Guía de inyección DI y comandos PowerShell
│
├── express-api/                     # Microservicio / API Gateway en Express
│   ├── server.js                   # Servidor Express (Puerto 5000)
│   ├── controllers/users.controller.js
│   ├── services/dotnetProxy.service.js # Adaptador y mock store con los 18 usuarios del diseño
│   ├── routes/users.routes.js      # Endpoints CRUD, /status, /reset-password, /roles, /companies
│   ├── middleware/auth.js          # JWT & RBAC Middleware
│   └── openapi.yaml                # Contrato OpenAPI 3.0
│
└── frontend-react/                  # Aplicación Frontend React 18 + Vite (Puerto 3000)
    ├── src/
    │   ├── styles/                 # Paleta de colores exacta (#14131F, #4B3FDE, #1D9E75)
    │   ├── context/UserContext.jsx # Estado global, filtros dinámicos, paginación
    │   ├── services/api.js         # Axios con interceptores JWT
    │   ├── components/             # Sidebar, Topbar, StatCards, FilterPanel, UserTable, Modales
    │   └── pages/UsersPage.jsx     # Vista principal idéntica al diseño
```

---

## 🚀 Cómo Ejecutar Localmente

### 1. Iniciar la API Express (Backend / Adapter)
```bash
cd express-api
npm install
npm start
```
> La API quedará escuchando en `http://localhost:5000/api/users`

### 2. Iniciar el Frontend React 18
```bash
cd frontend-react
npm install
npm run dev
```
> Abre tu navegador en `http://localhost:3000`

---

## 🔍 Revisión de la Migración EF Core (Método Up)

Tal como se solicita en el protocolo de desarrollo de CuadreEnv, el método `Up()` de la migración para añadir `LastLoginAt` es el siguiente:

```csharp
protected override void Up(MigrationBuilder migrationBuilder)
{
    migrationBuilder.AddColumn<DateTime>(
        name: "LastLoginAt",
        table: "Users",
        type: "datetime2",
        nullable: true);
}
```

Para aplicar a SQL Server tras aprobación:
```powershell
dotnet ef database update -p DataAccess -s crud-onion --context OnionDbContext
```
