-- ============================================================================
-- SCRIPT 05: SISTEMA RBAC MULTI-TENANT, CATÁLOGO CANÓNICO DE MÓDULOS Y ROLES
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

USE [sqldb_usm_prod];
GO

-- 1. Catálogo Oficial de Módulos del SaaS CuadreEnv
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Modules' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Modules (
        Code NVARCHAR(50) PRIMARY KEY CLUSTERED, -- 'sales', 'inventory', 'cashregister', etc.
        Name NVARCHAR(100) NOT NULL,
        Description NVARCHAR(250) NULL,
        FrontendRoutes NVARCHAR(500) NULL,
        DisplayOrder INT NOT NULL DEFAULT 0,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 2. Compatibilidad si la tabla Permissions ya existía con esquema heredado (Module en vez de ModuleCode)
IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Permissions' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'ModuleCode')
        ALTER TABLE dbo.Permissions ADD ModuleCode AS [Module];
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'PermissionToken')
        ALTER TABLE dbo.Permissions ADD PermissionToken AS ([Module] + '.' + [Action]);

    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'CreationDate' AND default_object_id = 0)
        ALTER TABLE dbo.Permissions ADD CONSTRAINT DF_Permissions_CreationDate DEFAULT SYSUTCDATETIME() FOR CreationDate;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'Active' AND default_object_id = 0)
        ALTER TABLE dbo.Permissions ADD CONSTRAINT DF_Permissions_Active DEFAULT 1 FOR Active;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'IsDeleted' AND default_object_id = 0)
        ALTER TABLE dbo.Permissions ADD CONSTRAINT DF_Permissions_IsDeleted DEFAULT 0 FOR IsDeleted;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'CreateBy' AND default_object_id = 0)
        ALTER TABLE dbo.Permissions ADD CONSTRAINT DF_Permissions_CreateBy DEFAULT 'system' FOR CreateBy;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Permissions') AND name = 'ModifiedBy' AND default_object_id = 0)
        ALTER TABLE dbo.Permissions ADD CONSTRAINT DF_Permissions_ModifiedBy DEFAULT 'system' FOR ModifiedBy;
END;
GO

-- 2. Catálogo de Permisos Granulares (Acción por Módulo)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Permissions' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Permissions (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        ModuleCode NVARCHAR(50) NOT NULL,
        Action NVARCHAR(50) NOT NULL, -- 'view', 'create', 'edit', 'delete', 'approve', 'export'
        Description NVARCHAR(200) NULL,
        PermissionToken AS (LOWER(ModuleCode) + ':' + LOWER(Action)) PERSISTED,
        CONSTRAINT FK_Permissions_Modules FOREIGN KEY (ModuleCode) REFERENCES dbo.Modules(Code) ON DELETE CASCADE,
        CONSTRAINT UQ_Permissions_Module_Action UNIQUE (ModuleCode, Action)
    );

    CREATE NONCLUSTERED INDEX IX_Permissions_Token ON dbo.Permissions(PermissionToken);
END;
GO

-- 3. Tabla de Roles Multi-Tenant
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Roles' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Roles (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        CompanyId INT NOT NULL DEFAULT 0, -- 0 = Rol de Sistema Global, >0 = Rol Personalizado Aislado por Tenant
        Name NVARCHAR(100) NOT NULL,
        Description NVARCHAR(250) NULL,
        Color NVARCHAR(30) NOT NULL DEFAULT '#4B3FDE',
        IsSystemRole BIT NOT NULL DEFAULT 0, -- 1 para Admin/SuperAdmin/Roles Base, 0 para personalizados
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT UQ_Roles_Company_Name UNIQUE (CompanyId, Name)
    );

    CREATE NONCLUSTERED INDEX IX_Roles_CompanyId ON dbo.Roles(CompanyId) INCLUDE (Name, IsSystemRole);
END;
ELSE
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'Color')
        ALTER TABLE dbo.Roles ADD Color NVARCHAR(30) NOT NULL CONSTRAINT DF_Roles_Color DEFAULT '#4B3FDE';

    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'CreatedAt' AND default_object_id = 0)
        ALTER TABLE dbo.Roles ADD CONSTRAINT DF_Roles_CreatedAt DEFAULT SYSUTCDATETIME() FOR CreatedAt;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'CreationDate' AND default_object_id = 0)
        ALTER TABLE dbo.Roles ADD CONSTRAINT DF_Roles_CreationDate DEFAULT SYSUTCDATETIME() FOR CreationDate;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'Active' AND default_object_id = 0)
        ALTER TABLE dbo.Roles ADD CONSTRAINT DF_Roles_Active DEFAULT 1 FOR Active;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'IsDeleted' AND default_object_id = 0)
        ALTER TABLE dbo.Roles ADD CONSTRAINT DF_Roles_IsDeleted DEFAULT 0 FOR IsDeleted;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'CreateBy' AND default_object_id = 0)
        ALTER TABLE dbo.Roles ADD CONSTRAINT DF_Roles_CreateBy DEFAULT 'system' FOR CreateBy;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roles') AND name = 'ModifiedBy' AND default_object_id = 0)
        ALTER TABLE dbo.Roles ADD CONSTRAINT DF_Roles_ModifiedBy DEFAULT 'system' FOR ModifiedBy;
END;
GO

-- 4. Asignación Rol -> Permisos / Módulos
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RolePermissions' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.RolePermissions (
        RoleId INT NOT NULL,
        PermissionId INT NOT NULL,
        GrantedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        PRIMARY KEY CLUSTERED (RoleId, PermissionId),
        CONSTRAINT FK_RolePermissions_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(Id) ON DELETE CASCADE,
        CONSTRAINT FK_RolePermissions_Permissions FOREIGN KEY (PermissionId) REFERENCES dbo.Permissions(Id) ON DELETE CASCADE
    );
END;
GO

-- ============================================================================
-- SEEDING: CATÁLOGO CANÓNICO OFICIAL DE MÓDULOS DE CUADREENV SAAS
-- ============================================================================
MERGE dbo.Modules AS target
USING (VALUES
    ('dashboard',    N'Dashboard / Inicio',                                      N'Vista principal de indicadores clave y métricas rápidas',                        N'/dashboard',                                                                                                                           1),
    ('reports',      N'Métricas & Reportes DGII',                                N'Reportería contable, fiscal DGII (606, 607) y gráficos ejecutivos',              N'/metrics, /billing/reports',                                                                                                           2),
    ('sales',        N'Ventas & POS',                                            N'Punto de venta, ventas rápidas, cotizaciones y servicios móviles',               N'/sales, /sales/quick-sale, /mobile, /services',                                                                                        3),
    ('billing',      N'Facturación, NCF & Notas de Crédito',                     N'Comprobantes fiscales electrónicos e-CF, NCF B01/B02 y devoluciones',            N'/billing, /credit-notes',                                                                                                              4),
    ('cashregister', N'Caja Registradora & Turnos',                              N'Apertura y cierre de turnos, arqueo ciego y control de efectivo',                N'/cash-register',                                                                                                                       5),
    ('receivables',  N'Cuentas por Cobrar',                                      N'Gestión de cartera, vencimiento de facturas y cobros a clientes',                N'/receivables',                                                                                                                         6),
    ('customers',    N'Clientes & CRM',                                          N'Fichero de clientes, RNC/Cédula y fidelización comercial',                      N'/customers',                                                                                                                           7),
    ('inventory',          N'Inventario, Stock & Almacenes',                           N'Kardex multialmacén, existencias, entradas, salidas y catálogo de productos',     N'/inventory/stock, /inventory/entries, /inventory/outlets, /inventory/transfers, /inventory/warehouses, /products, /products/settings', 8),
    ('inventory-entries',  N'Entradas de Almacén (Manuales)',                          N'Registro e ingreso manual directo de existencias a almacén sin orden de compra', N'/inventory/entries, /inventory/entries/create',                                                                                       9),
    ('purchases',          N'Compras, Proveedores & Pagos',                            N'Órdenes de compra, recepciones de mercancía y cuentas por pagar',                N'/purchases, /purchases/suppliers, /purchases/receipts, /payments',                                                                     10),
    ('purchases-receipts', N'Recepciones de Mercancía (Órdenes de Compra)',            N'Recepción y verificación física de mercancía contra órdenes de compra de suplidor', N'/purchases/receipts, /purchases/receipts/create',                                                                                 11),
    ('audit',              N'Auditoría, Antirrobo & Aprobaciones',                     N'Bandeja de aprobaciones, Fraud Guardian y bitácora inmutable de seguridad',      N'/cash-register/fraud-guardian, /inventory/manage-requests, /admin/approvals',                                                          12),
    ('company',            N'Administración, Usuarios & Roles',                        N'Ajustes de empresa, configuración de sucursales, usuarios y roles granulares',   N'/users, /admin/roles, /admin/roles/matrix, /company/settings',                                                                         13)
) AS source (Code, Name, Description, FrontendRoutes, DisplayOrder)
ON target.Code = source.Code
WHEN MATCHED THEN
    UPDATE SET 
        target.Name = source.Name,
        target.Description = source.Description,
        target.FrontendRoutes = source.FrontendRoutes,
        target.DisplayOrder = source.DisplayOrder,
        target.IsActive = 1
WHEN NOT MATCHED THEN
    INSERT (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
    VALUES (source.Code, source.Name, source.Description, source.FrontendRoutes, source.DisplayOrder, 1);
GO

-- ============================================================================
-- SEEDING: PERMISOS POR MÓDULO (ACCIONES CANÓNICAS)
-- ============================================================================
DECLARE @PermsTable TABLE (ModuleCode NVARCHAR(50), Action NVARCHAR(50), Description NVARCHAR(200));

INSERT INTO @PermsTable (ModuleCode, Action, Description) VALUES
    -- dashboard
    ('dashboard', 'view', N'Visualizar Dashboard y métricas generales'),
    -- reports
    ('reports', 'view', N'Visualizar reportes y métricas'),
    ('reports', 'export', N'Exportar reportes a Excel, CSV y PDF'),
    -- sales
    ('sales', 'view', N'Consultar ventas y pedidos'),
    ('sales', 'create', N'Crear nuevas ventas y cotizaciones'),
    ('sales', 'edit', N'Modificar borradores de ventas'),
    ('sales', 'delete', N'Anular ventas y cotizaciones'),
    ('sales', 'export', N'Exportar listado de ventas'),
    -- billing
    ('billing', 'view', N'Consultar facturas fiscales y NCF'),
    ('billing', 'create', N'Emitir facturas y notas de crédito'),
    ('billing', 'edit', N'Modificar notas y parámetros de facturación'),
    ('billing', 'delete', N'Anular facturas fiscales'),
    ('billing', 'export', N'Descargar reportes 606/607 y e-CF'),
    -- cashregister
    ('cashregister', 'view', N'Consultar estado y balance de caja'),
    ('cashregister', 'create', N'Abrir turno y registrar movimientos'),
    ('cashregister', 'edit', N'Ajustar diferencias y registrar gastos'),
    ('cashregister', 'approve', N'Aprobar arqueo y autorizar cierre Z'),
    -- receivables
    ('receivables', 'view', N'Consultar cuentas por cobrar'),
    ('receivables', 'create', N'Registrar cobros y abonos'),
    ('receivables', 'edit', N'Reasignar plazos y condiciones de crédito'),
    ('receivables', 'delete', N'Anular recibos de cobro'),
    ('receivables', 'export', N'Exportar balance de antigüedad de saldos'),
    -- customers
    ('customers', 'view', N'Consultar directorio de clientes'),
    ('customers', 'create', N'Registrar nuevos clientes'),
    ('customers', 'edit', N'Actualizar ficha de cliente y límites de crédito'),
    ('customers', 'delete', N'Desactivar o archivar clientes'),
    ('customers', 'export', N'Exportar cartera de clientes'),
    -- inventory
    ('inventory', 'view', N'Consultar existencias y almacenes'),
    ('inventory', 'create', N'Crear productos y entradas de almacén'),
    ('inventory', 'edit', N'Ajustar inventario y precios'),
    ('inventory', 'delete', N'Dar de baja mercancía y productos'),
    ('inventory', 'export', N'Exportar catálogo de stock y Kardex'),
    -- purchases
    ('purchases', 'view', N'Consultar órdenes de compra y proveedores'),
    ('purchases', 'create', N'Generar órdenes y recepciones'),
    ('purchases', 'edit', N'Modificar compras y cuentas por pagar'),
    ('purchases', 'delete', N'Cancelar órdenes de compra'),
    ('purchases', 'export', N'Exportar historial de compras'),
    -- audit
    ('audit', 'view', N'Consultar registros de auditoría y fraudes'),
    ('audit', 'approve', N'Aprobar solicitudes de excepción y compras'),
    ('audit', 'export', N'Descargar bitácora forense de auditoría'),
    -- company
    ('company', 'view', N'Consultar datos de empresa, usuarios y roles'),
    ('company', 'create', N'Crear usuarios y roles personalizados'),
    ('company', 'edit', N'Modificar configuraciones y permisos'),
    ('company', 'delete', N'Eliminar usuarios o revocar accesos');

MERGE dbo.Permissions AS target
USING @PermsTable AS source
ON target.Module = source.ModuleCode AND target.Action = source.Action
WHEN MATCHED THEN
    UPDATE SET target.Description = source.Description
WHEN NOT MATCHED THEN
    INSERT (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (source.ModuleCode, source.Action, source.Description, SYSUTCDATETIME(), 1, 0, 'system', 'system');
GO

-- ============================================================================
-- SEEDING: ROLES PREDEFINIDOS Y ASIGNACIÓN DE PERMISOS
-- ============================================================================

-- Rol 1: SuperAdmin (Acceso Global a todo)
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'SuperAdmin')
    INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (0, 'SuperAdmin', N'Control total del ecosistema SaaS y todos los tenants', '#4B3FDE', 1, SYSUTCDATETIME(), SYSUTCDATETIME(), 1, 0, 'system', 'system');

-- Rol 2: Admin (Administrador de Tenant)
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'Admin')
    INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (0, 'Admin', N'Administrador completo de empresa con acceso a todos los módulos', '#4B3FDE', 1, SYSUTCDATETIME(), SYSUTCDATETIME(), 1, 0, 'system', 'system');

-- Rol 3: Supervisor
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'Supervisor')
    INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (0, 'Supervisor', N'Supervisión operativa, caja, auditoría e inventario', '#10B981', 1, SYSUTCDATETIME(), SYSUTCDATETIME(), 1, 0, 'system', 'system');

-- Rol 4: Cajero
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'Cajero')
    INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (0, 'Cajero', N'Operación de mostrador, ventas y caja registradora', '#F59E0B', 1, SYSUTCDATETIME(), SYSUTCDATETIME(), 1, 0, 'system', 'system');

-- Rol 5: Vendedor
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'Vendedor')
    INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (0, 'Vendedor', N'Ventas, cotizaciones, consulta de inventario y clientes', '#0EA5E9', 1, SYSUTCDATETIME(), SYSUTCDATETIME(), 1, 0, 'system', 'system');

-- Rol de Ejemplo Personalizado por Tenant: Cajero Turno Noche
IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 1 AND Name = 'Cajero Turno Noche')
    INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES (1, 'Cajero Turno Noche', N'Rol personalizado para turnos nocturnos con ventas, caja y clientes', '#EC4899', 0, SYSUTCDATETIME(), SYSUTCDATETIME(), 1, 0, 'system', 'system');

-- Asignar Permisos a Admin y SuperAdmin (Todos los permisos)
DECLARE @AdminRoleId INT = (SELECT Id FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'Admin');
DECLARE @SuperAdminRoleId INT = (SELECT Id FROM dbo.Roles WHERE CompanyId = 0 AND Name = 'SuperAdmin');

IF @AdminRoleId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT @AdminRoleId, p.Id
    FROM dbo.Permissions p
    WHERE NOT EXISTS (SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = @AdminRoleId AND rp.PermissionId = p.Id);
END;

IF @SuperAdminRoleId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT @SuperAdminRoleId, p.Id
    FROM dbo.Permissions p
    WHERE NOT EXISTS (SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = @SuperAdminRoleId AND rp.PermissionId = p.Id);
END;

-- Asignar Permisos a Cajero Turno Noche (sales:view, sales:create, cashregister:view, cashregister:create, customers:view)
DECLARE @CajeroNocheId INT = (SELECT Id FROM dbo.Roles WHERE CompanyId = 1 AND Name = 'Cajero Turno Noche');
IF @CajeroNocheId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT @CajeroNocheId, p.Id
    FROM dbo.Permissions p
    WHERE p.PermissionToken IN ('sales:view', 'sales:create', 'cashregister:view', 'cashregister:create', 'customers:view')
      AND NOT EXISTS (SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = @CajeroNocheId AND rp.PermissionId = p.Id);
END;
GO
