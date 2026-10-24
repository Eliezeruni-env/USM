-- ============================================================================
-- SCRIPT 08: SINCRONIZACIÓN DE PERMISOS POS, FACTURACIÓN PWA, CAJA REGISTRADORA
--            Y AJUSTES DE EMPRESA MULTI-TENANT (USM & CUADRE-ENV)
-- ============================================================================

-- Usar base de datos actual o CuadreEnv si está disponible
IF DB_NAME() NOT IN ('CuadreEnv', 'sqldb_usm_prod') AND DB_ID('CuadreEnv') IS NOT NULL
BEGIN
    USE [CuadreEnv];
END
GO

PRINT '>>> [08_SYNC] Iniciando sincronización de permisos y settings...';
GO

-- ----------------------------------------------------------------------------
-- 1. Asegurar columnas de configuración de caja en dbo.CompanySettings
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CompanySettings')
BEGIN
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CompanySettings') AND name = 'CashToleranceAmount')
    BEGIN
        ALTER TABLE dbo.CompanySettings ADD CashToleranceAmount DECIMAL(18,2) NOT NULL DEFAULT 50.00;
        PRINT 'Columna CashToleranceAmount añadida a dbo.CompanySettings';
    END;

    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CompanySettings') AND name = 'DefaultCashRegisterId')
    BEGIN
        ALTER TABLE dbo.CompanySettings ADD DefaultCashRegisterId INT NULL;
        PRINT 'Columna DefaultCashRegisterId añadida a dbo.CompanySettings';
    END;

    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CompanySettings') AND name = 'EnableFastServiceBilling')
    BEGIN
        ALTER TABLE dbo.CompanySettings ADD EnableFastServiceBilling BIT NOT NULL DEFAULT 1;
        PRINT 'Columna EnableFastServiceBilling añadida a dbo.CompanySettings';
    END;

    -- Actualizar valores por defecto razonables (tolerancia estándar RD$ 50.00)
    UPDATE dbo.CompanySettings
    SET CashToleranceAmount = 50.00
    WHERE CashToleranceAmount IS NULL OR CashToleranceAmount = 0.00 OR CashToleranceAmount > 50000.00;

    UPDATE dbo.CompanySettings
    SET EnableFastServiceBilling = 1
    WHERE EnableFastServiceBilling IS NULL;

    UPDATE dbo.CompanySettings
    SET TimeZone = 'America/Santo_Domingo'
    WHERE TimeZone IS NULL OR TimeZone = 'UTC' OR TimeZone = '';
END;
GO

-- ----------------------------------------------------------------------------
-- 2. Asegurar módulos en dbo.Modules (si la tabla existe)
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Modules')
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.Modules WHERE Code = 'pos')
        INSERT INTO dbo.Modules (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
        VALUES ('pos', N'Punto de Venta (POS)', N'Caja rápida, turnos y arqueos', '/pos,/sales/quick-sale,/mobile', 3, 1);

    IF NOT EXISTS (SELECT 1 FROM dbo.Modules WHERE Code = 'sales')
        INSERT INTO dbo.Modules (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
        VALUES ('sales', N'Ventas & Facturación', N'Punto de venta y servicios comerciales', '/sales,/mobile', 4, 1);

    IF NOT EXISTS (SELECT 1 FROM dbo.Modules WHERE Code = 'cashregister')
        INSERT INTO dbo.Modules (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive)
        VALUES ('cashregister', N'Caja Registradora', N'Turnos, arqueo y movimientos de efectivo', '/cash-register', 5, 1);
END;
GO

-- ----------------------------------------------------------------------------
-- 3. Inserción de Permisos Oficiales en dbo.Permissions
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'Module')
BEGIN
    MERGE dbo.Permissions AS target
    USING (VALUES
        (N'pos',           N'access',          N'Permiso base para abrir el módulo de punto de venta (POS)'),
        (N'pos',           N'pwa.access',      N'Autorización para usar la interfaz táctil/móvil PWA para dueños y cajeros'),
        (N'pos',           N'services.bill',   N'Autorización para facturar servicios desde el POS'),
        (N'services',      N'create_quick',    N'Permiso para registrar nuevos servicios express directamente desde la venta'),
        (N'cash_register', N'open',            N'Apertura de turno de caja registradora'),
        (N'cash_register', N'close',           N'Realizar arqueo y cierre de caja registradora'),
        (N'cash_register', N'movements',       N'Registrar entradas y retiros de efectivo en caja'),
        (N'cash_register', N'supervisor_auth', N'Capacidad de validar con PIN o credencial un arqueo fuera de tolerancia'),
        (N'operations',    N'void',            N'Anulación de operaciones y comprobantes pendientes'),
        (N'sales',         N'void',            N'Anulación de ventas pendientes')
    ) AS source (Module, Action, Description)
    ON target.Module = source.Module AND target.Action = source.Action
    WHEN NOT MATCHED THEN
        INSERT (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
        VALUES (source.Module, source.Action, source.Description, SYSUTCDATETIME(), 1, 0, N'system-sync', N'system-sync');
END;
GO

-- ----------------------------------------------------------------------------
-- 4. Asignación a Roles Predeterminados (Cajero, Supervisor, Admin, Owner)
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'RolePermissions')
BEGIN
    -- Permisos para Cajero:
    -- pos.access, pos.pwa.access, pos.services.bill, cash_register.open, cash_register.close, cash_register.movements
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId, Active, IsDeleted, CreationDate, CreateBy, ModifiedBy)
    SELECT r.Id, p.Id, 1, 0, SYSUTCDATETIME(), N'system-sync', N'system-sync'
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE (
        r.Name LIKE N'%Cajer%' OR r.Name LIKE N'%Cashier%'
    )
    AND (
        (p.Action IN ('access', 'pwa.access', 'services.bill') AND p.Module = 'pos')
        OR
        (p.Action IN ('open', 'close', 'movements') AND p.Module = 'cash_register')
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
    );

    -- Permisos para Supervisor:
    -- Todos los de cajero + cash_register.supervisor_auth + operations.void + sales.void + services.create_quick
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId, Active, IsDeleted, CreationDate, CreateBy, ModifiedBy)
    SELECT r.Id, p.Id, 1, 0, SYSUTCDATETIME(), N'system-sync', N'system-sync'
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE (
        r.Name LIKE N'%Supervis%'
    )
    AND (
        (p.Action IN ('access', 'pwa.access', 'services.bill') AND p.Module = 'pos')
        OR
        (p.Action IN ('open', 'close', 'movements', 'supervisor_auth') AND p.Module = 'cash_register')
        OR
        (p.Action = 'create_quick' AND p.Module = 'services')
        OR
        (p.Action = 'void' AND p.Module IN ('operations', 'sales'))
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
    );

    -- Permisos para Admin / Owner:
    -- Todos los permisos habilitados
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId, Active, IsDeleted, CreationDate, CreateBy, ModifiedBy)
    SELECT r.Id, p.Id, 1, 0, SYSUTCDATETIME(), N'system-sync', N'system-sync'
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE (
        r.Name LIKE N'%Admin%' OR r.Name LIKE N'%Owner%' OR r.Name LIKE N'%Propietari%'
    )
    AND NOT EXISTS (
        SELECT 1 FROM dbo.RolePermissions rp WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
    );
END;
GO

PRINT '>>> [08_SYNC] Sincronización completada exitosamente.';
GO
