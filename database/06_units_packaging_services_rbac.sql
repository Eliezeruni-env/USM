-- ============================================================================
-- SCRIPT 06: PERMISOS DE POS, SERVICIOS, UNIDADES DE MEDIDA Y EMPAQUES (USM)
-- CuadreEnv USM - Unified SaaS & Multi-tenant Core
-- ============================================================================

USE [sqldb_usm_prod];
GO

-- 1. Asegurar módulos oficiales en dbo.Modules
IF NOT EXISTS (SELECT 1 FROM dbo.Modules WHERE Code = 'pos')
BEGIN
    INSERT INTO dbo.Modules (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
    VALUES ('pos', N'Punto de Venta (POS)', N'Caja rápida, turnos y arqueos', '/pos,/sales/quick-sale,/mobile', 2, 1);
END;

IF NOT EXISTS (SELECT 1 FROM dbo.Modules WHERE Code = 'services')
BEGIN
    INSERT INTO dbo.Modules (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
    VALUES ('services', N'Gestión de Servicios', N'Facturación de mano de obra y servicios intangibles', '/services,/billing', 3, 1);
END;

-- 2. Registro de Permisos Granulares Oficiales
-- pos.cash-register.operate
IF NOT EXISTS (SELECT 1 FROM dbo.Permissions WHERE Module = 'cashregister' AND Action = 'operate')
BEGIN
    INSERT INTO dbo.Permissions (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES ('cashregister', 'operate', N'Operar Caja, cobros rápidos y apertura/cierre de turnos', SYSUTCDATETIME(), 1, 0, 'system', 'system');
END;

-- sales.services.manage
IF NOT EXISTS (SELECT 1 FROM dbo.Permissions WHERE Module = 'sales' AND Action = 'services.manage')
BEGIN
    INSERT INTO dbo.Permissions (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES ('sales', 'services.manage', N'Facturación de servicios y mano de obra pura', SYSUTCDATETIME(), 1, 0, 'system', 'system');
END;

-- inventory.packaging.configure
IF NOT EXISTS (SELECT 1 FROM dbo.Permissions WHERE Module = 'inventory' AND Action = 'packaging.configure')
BEGIN
    INSERT INTO dbo.Permissions (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES ('inventory', 'packaging.configure', N'Configurar factores de conversión por empaque y sacos', SYSUTCDATETIME(), 1, 0, 'system', 'system');
END;

-- inventory.units.manage
IF NOT EXISTS (SELECT 1 FROM dbo.Permissions WHERE Module = 'inventory' AND Action = 'units.manage')
BEGIN
    INSERT INTO dbo.Permissions (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
    VALUES ('inventory', 'units.manage', N'Administrar catálogo de unidades de medida (libras, kilos, etc.)', SYSUTCDATETIME(), 1, 0, 'system', 'system');
END;

-- 3. Tabla de Configuración Regional del Tenant (TenantSettings)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'TenantSettings' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.TenantSettings (
        CompanyId INT PRIMARY KEY CLUSTERED,
        MeasurementSystem NVARCHAR(20) NOT NULL DEFAULT 'Imperial', -- 'Imperial' (lb/gal) vs 'Metric' (kg/L)
        DefaultWeightUnit NVARCHAR(10) NOT NULL DEFAULT 'lb',
        DefaultVolumeUnit NVARCHAR(10) NOT NULL DEFAULT 'gal',
        EnableBulkPackagingConversion BIT NOT NULL DEFAULT 1,       -- Habilita venta al detalle y empaques
        AllowFractionalSales BIT NOT NULL DEFAULT 1,              -- Permite cantidades con decimales
        DisallowServicesInPos BIT NOT NULL DEFAULT 1,             -- Blindaje estricto de caja
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 4. Asignación automática de permisos a Roles del Sistema
DECLARE @PermPosId INT = (SELECT Id FROM dbo.Permissions WHERE ModuleCode = 'cashregister' AND Action = 'operate');
DECLARE @PermServicesId INT = (SELECT Id FROM dbo.Permissions WHERE ModuleCode = 'sales' AND Action = 'services.manage');
DECLARE @PermPackagingId INT = (SELECT Id FROM dbo.Permissions WHERE ModuleCode = 'inventory' AND Action = 'packaging.configure');
DECLARE @PermUnitsId INT = (SELECT Id FROM dbo.Permissions WHERE ModuleCode = 'inventory' AND Action = 'units.manage');

IF @PermPosId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, @PermPosId
    FROM dbo.Roles r
    WHERE r.Name IN (N'Cajero', N'Supervisor de Caja', N'Administrador General', N'Owner / Propietario')
      AND NOT EXISTS (SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = @PermPosId);
END;

IF @PermServicesId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, @PermServicesId
    FROM dbo.Roles r
    WHERE r.Name IN (N'Supervisor de Caja', N'Administrador General', N'Owner / Propietario')
      AND NOT EXISTS (SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = @PermServicesId);
END;

IF @PermPackagingId IS NOT NULL AND @PermUnitsId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id
    FROM dbo.Roles r
    CROSS JOIN (VALUES (@PermPackagingId), (@PermUnitsId)) AS p(Id)
    WHERE r.Name IN (N'Encargado de Almacén / Inventario', N'Administrador General', N'Owner / Propietario')
      AND NOT EXISTS (SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id);
END;
GO
