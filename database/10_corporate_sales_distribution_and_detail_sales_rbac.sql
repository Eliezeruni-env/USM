-- ============================================================================
-- SCRIPT 10: REGISTRO DE MÓDULOS COMERCIALES B2B, RUTAS DE DISTRIBUCIÓN,
--            VENTA AL DETALLE / FRACCIONADA Y MATRIZ DE PERMISOS RBAC
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

IF DB_NAME() NOT IN ('sqldb_usm_prod', 'CuadreEnv') AND DB_ID('sqldb_usm_prod') IS NOT NULL
BEGIN
    USE [sqldb_usm_prod];
END
ELSE IF DB_NAME() NOT IN ('sqldb_usm_prod', 'CuadreEnv') AND DB_ID('CuadreEnv') IS NOT NULL
BEGIN
    USE [CuadreEnv];
END
GO

PRINT '>>> [10_RBAC] Iniciando registro de módulos B2B, Distribución y Venta Fraccionada...';
GO

-- ----------------------------------------------------------------------------
-- 1. Registro de Módulos en dbo.Modules
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Modules')
BEGIN
    MERGE dbo.Modules AS target
    USING (VALUES
        (
            N'sales.corporate',
            N'Ventas Corporativas & Líneas de Crédito',
            N'Gestión de clientes empresa con RNC fiscal, límites de crédito, plazos a 15/30/60 días y emisión de facturas con NCF B01 (Crédito Fiscal)',
            N'/sales/corporate,/sales/corporate-orders',
            14,
            1
        ),
        (
            N'sales.distribution',
            N'Rutas de Distribución y Venta al Paso',
            N'Despacho de camiones de reparto, hojas de carga desde almacén central, ventas itinerantes a colmados y liquidación automática de efectivo/mercancía devuelta a caja',
            N'/sales/distribution,/sales/routes',
            15,
            1
        ),
        (
            N'products.detail_sales',
            N'Venta Fraccionada y Menudeo en POS',
            N'Habilita el despacho por pesos en dinero (RD$ 10, RD$ 25, RD$ 50) o por fracciones de medida (libras, kilos) desde sacos y empaques grandes',
            N'/pos,/sales/quick-sale,/products/detail-sales',
            16,
            1
        )
    ) AS source (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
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
        VALUES (source.Code, source.Name, source.Description, source.FrontendRoutes, source.DisplayOrder, source.IsActive);

    PRINT '✓ Módulos sales.corporate, sales.distribution y products.detail_sales sincronizados en dbo.Modules.';
END;
GO

-- ----------------------------------------------------------------------------
-- 2. Registro de Permisos Granulares y Operaciones en dbo.Permissions
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Permissions')
BEGIN
    DECLARE @NewPerms TABLE (ModuleCode NVARCHAR(50), Action NVARCHAR(50), Description NVARCHAR(200));

    INSERT INTO @NewPerms (ModuleCode, Action, Description) VALUES
        -- sales.corporate (Ventas Corporativas B2B)
        (N'sales.corporate', N'corporate.read',           N'Consultar cartera corporativa y estados de cuenta'),
        (N'sales.corporate', N'corporate.write',          N'Crear órdenes comerciales y asignar límites de crédito'),
        (N'sales.corporate', N'corporate.approve_credit', N'Autorizar despacho cuando excede el límite de crédito'),
        (N'sales.corporate', N'view',                     N'Visualizar módulo de ventas corporativas y créditos fiscales'),
        (N'sales.corporate', N'create',                   N'Emitir cotizaciones y órdenes corporativas'),
        (N'sales.corporate', N'edit',                     N'Ajustar condiciones comerciales y términos de crédito'),
        (N'sales.corporate', N'export',                   N'Exportar cartera corporativa y antigüedad de saldos'),

        -- sales.distribution (Rutas & Surtidores)
        (N'sales.distribution', N'distribution.manifest',  N'Crear y cargar hojas de despacho a camiones'),
        (N'sales.distribution', N'distribution.sell',      N'Registrar ventas en calle desde el vehículo'),
        (N'sales.distribution', N'distribution.liquidate', N'Liquidar chofer/surtidor y cuadrar efectivo con la caja registradora activa'),
        (N'sales.distribution', N'view',                   N'Visualizar módulo de rutas de reparto e itinerarios'),
        (N'sales.distribution', N'create',                 N'Crear despachos y asignar vehículos a surtidores'),
        (N'sales.distribution', N'edit',                   N'Modificar rutas y partidas de liquidación'),
        (N'sales.distribution', N'export',                 N'Exportar manifiestos y reportes de liquidación de camión'),

        -- products.detail_sales (Ventas al Detalle / Fraccionadas)
        (N'products.detail_sales', N'detail_sales.access',     N'Acceso a venta al detalle y despacho fraccionado en POS'),
        (N'products.detail_sales', N'detail_sales.fractional', N'Despacho por dinero o fracción de medida desde empaque mayor'),
        (N'products.detail_sales', N'view',                    N'Visualizar catálogo de productos fraccionables y menudeo'),
        (N'products.detail_sales', N'create',                  N'Realizar venta fraccionada en mostrador POS');

    -- Compatibilidad con esquemas donde la columna es Module o ModuleCode
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'Module')
    BEGIN
        MERGE dbo.Permissions AS target
        USING @NewPerms AS source
        ON target.Module = source.ModuleCode AND target.Action = source.Action
        WHEN MATCHED THEN
            UPDATE SET target.Description = source.Description
        WHEN NOT MATCHED THEN
            INSERT (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
            VALUES (source.ModuleCode, source.Action, source.Description, SYSUTCDATETIME(), 1, 0, N'system-sync', N'system-sync');
    END
    ELSE IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'ModuleCode')
    BEGIN
        MERGE dbo.Permissions AS target
        USING @NewPerms AS source
        ON target.ModuleCode = source.ModuleCode AND target.Action = source.Action
        WHEN MATCHED THEN
            UPDATE SET target.Description = source.Description
        WHEN NOT MATCHED THEN
            INSERT (ModuleCode, Action, Description)
            VALUES (source.ModuleCode, source.Action, source.Description);
    END;

    PRINT '✓ Permisos granulares registrados exitosamente en dbo.Permissions.';
END;
GO

-- ----------------------------------------------------------------------------
-- 3. Plantillas de Roles Predeterminados (dbo.Roles)
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Roles')
BEGIN
    -- Asegurar Rol: Surtidor / Chofer de Reparto (CompanyId = 0 = Sistema Global)
    IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE CompanyId = 0 AND Name LIKE N'%Surtidor%')
    BEGIN
        INSERT INTO dbo.Roles (CompanyId, Name, Description, Color, IsSystemRole, CreatedAt, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
        VALUES (
            0,
            N'Surtidor / Chofer de Reparto',
            N'Acceso exclusivo a la interfaz de su ruta asignada para registrar ventas en calle y liquidar el camión en base',
            N'#D97706',
            1,
            SYSUTCDATETIME(),
            SYSUTCDATETIME(),
            1,
            0,
            N'system-sync',
            N'system-sync'
        );
        PRINT '✓ Rol predeterminado "Surtidor / Chofer de Reparto" creado en dbo.Roles.';
    END;
END;
GO

-- ----------------------------------------------------------------------------
-- 4. Asignación de Permisos a Roles (dbo.RolePermissions)
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'RolePermissions')
BEGIN
    DECLARE @PermModCol NVARCHAR(30) = CASE 
        WHEN EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'Module') THEN 'Module' 
        ELSE 'ModuleCode' 
    END;

    -- a) SuperAdmin & CompanyAdmin / Admin: Acceso total a sales.corporate, sales.distribution y products.detail_sales
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE (
        r.Name LIKE N'%SuperAdmin%' OR r.Name LIKE N'%Admin%' OR r.Name LIKE N'%CompanyAdmin%' OR r.Name LIKE N'%Owner%'
    )
    AND (
        (CASE WHEN @PermModCol = 'Module' THEN p.Module ELSE p.ModuleCode END) IN (
            'sales.corporate', 'sales.distribution', 'products.detail_sales'
        )
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
    );
    PRINT '✓ Permisos B2B, Distribución y Fraccionado vinculados a roles Administradores.';

    -- b) Cajero / Dependiente: Habilitada la venta al detalle (products.detail_sales)
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE (
        r.Name LIKE N'%Cajer%' OR r.Name LIKE N'%Cashier%' OR r.Name LIKE N'%Dependiente%'
    )
    AND (
        (CASE WHEN @PermModCol = 'Module' THEN p.Module ELSE p.ModuleCode END) = 'products.detail_sales'
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
    );
    PRINT '✓ Permisos de Venta al Detalle (products.detail_sales) asignados a Cajero / Dependiente.';

    -- c) Surtidor / Chofer de Reparto: Acceso exclusivo a sales.distribution
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE (
        r.Name LIKE N'%Surtidor%' OR r.Name LIKE N'%Chofer%' OR r.Name LIKE N'%Reparto%'
    )
    AND (
        (CASE WHEN @PermModCol = 'Module' THEN p.Module ELSE p.ModuleCode END) = 'sales.distribution'
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
    );
    PRINT '✓ Permisos de Rutas y Liquidación de Camión asignados a Surtidor / Chofer de Reparto.';
END;
GO

PRINT '>>> [10_RBAC] Sincronización finalizada exitosamente.';
GO
