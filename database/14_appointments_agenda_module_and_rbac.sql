-- ============================================================================
-- SCRIPT 14: REGISTRO DEL MÓDULO CANÓNICO DE AGENDAS & CITAS MÉDICAS/SERVICIOS
--            MATRIZ DE PERMISOS RBAC Y ASIGNACIÓN A TENANTS EN USM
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

PRINT '>>> [14_RBAC] Iniciando registro del módulo Agenda & Citas Médicas / Servicios...';
GO

-- ----------------------------------------------------------------------------
-- 1. Registro del Módulo Canónico en dbo.Modules
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Modules')
BEGIN
    MERGE dbo.Modules AS target
    USING (VALUES
        (
            N'appointments',
            N'Agenda & Citas Médicas / Servicios',
            N'Módulo integral de agendamiento de citas, reservas online públicas, especialistas, horarios y facturación integrada',
            N'/agenda/dashboard,/agenda/calendar,/agenda/reservations,/agenda/clients,/agenda/booking-page,/agenda/services,/agenda/professionals,/agenda/reports,/agenda/settings',
            17,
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
        INSERT (Code, Name, Description, FrontendRoutes, DisplayOrder, IsActive, CreatedAt)
        VALUES (source.Code, source.Name, source.Description, source.FrontendRoutes, source.DisplayOrder, source.IsActive, SYSUTCDATETIME());

    PRINT '  -> Módulo [appointments] registrado en dbo.Modules exitosamente.';
END
GO

-- ----------------------------------------------------------------------------
-- 2. Registro de Permisos Granulares en dbo.Permissions
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Permissions')
BEGIN
    DECLARE @AppointmentsPerms TABLE (
        ModuleCode NVARCHAR(50) NOT NULL,
        Action NVARCHAR(50) NOT NULL,
        Description NVARCHAR(200) NOT NULL
    );

    INSERT INTO @AppointmentsPerms (ModuleCode, Action, Description) VALUES
        ('appointments', 'view', N'Consultar calendario, citas, clientes y servicios de agenda'),
        ('appointments', 'create', N'Crear citas manuales, nuevos servicios y registrar especialistas'),
        ('appointments', 'edit', N'Reprogramar citas, modificar horarios de especialistas y configuración'),
        ('appointments', 'delete', N'Cancelar citas y dar de baja servicios o excepciones'),
        ('appointments', 'approve', N'Aprobar o rechazar solicitudes de reservas online públicas'),
        ('appointments', 'export', N'Facturar citas a caja y exportar reportes de asistencia');

    -- Compatibilidad con esquema legacy o estándar (columna Module vs ModuleCode)
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'ModuleCode')
    BEGIN
        MERGE dbo.Permissions AS target
        USING @AppointmentsPerms AS source
        ON target.ModuleCode = source.ModuleCode AND target.Action = source.Action
        WHEN MATCHED THEN
            UPDATE SET target.Description = source.Description
        WHEN NOT MATCHED THEN
            INSERT (ModuleCode, Action, Description)
            VALUES (source.ModuleCode, source.Action, source.Description);
    END
    ELSE IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'Module')
    BEGIN
        MERGE dbo.Permissions AS target
        USING @AppointmentsPerms AS source
        ON target.Module = source.ModuleCode AND target.Action = source.Action
        WHEN MATCHED THEN
            UPDATE SET target.Description = source.Description
        WHEN NOT MATCHED THEN
            INSERT (Module, Action, Description, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy)
            VALUES (source.ModuleCode, source.Action, source.Description, SYSUTCDATETIME(), 1, 0, 'system', 'system');
    END

    PRINT '  -> Permisos granulares de appointments registrados exitosamente.';
END
GO

-- ----------------------------------------------------------------------------
-- 3. Asignación de Permisos a Roles Base de Sistema (SuperAdmin, Admin, Supervisor)
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'RolePermissions')
BEGIN
    -- SuperAdmin y Admin reciben todos los permisos de appointments
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id
    FROM dbo.Roles r
    CROSS JOIN dbo.Permissions p
    WHERE r.CompanyId = 0
      AND r.Name IN ('SuperAdmin', 'Admin')
      AND (
          (EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'ModuleCode') AND p.ModuleCode = 'appointments')
          OR
          (EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'Module') AND p.Module = 'appointments')
      )
      AND NOT EXISTS (
          SELECT 1 FROM dbo.RolePermissions rp
          WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
      );

    -- Supervisor recibe permisos de view, create, edit, approve, export
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id
    FROM dbo.Roles r
    JOIN dbo.Permissions p ON p.Action IN ('view', 'create', 'edit', 'approve', 'export')
    WHERE r.CompanyId = 0
      AND r.Name = 'Supervisor'
      AND (
          (EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'ModuleCode') AND p.ModuleCode = 'appointments')
          OR
          (EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Permissions' AND COLUMN_NAME = 'Module') AND p.Module = 'appointments')
      )
      AND NOT EXISTS (
          SELECT 1 FROM dbo.RolePermissions rp
          WHERE rp.RoleId = r.Id AND rp.PermissionId = p.Id
      );

    PRINT '  -> Permisos asignados a roles de sistema exitosamente.';
END
GO

-- ----------------------------------------------------------------------------
-- 4. Habilitación en CompanyModules para Empresas Existentes en USM
-- ----------------------------------------------------------------------------
IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CompanyModules')
BEGIN
    -- Si la tabla Companies existe, insertamos para cada compañía activa
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Companies')
    BEGIN
        INSERT INTO dbo.CompanyModules (CompanyId, ModuleId, Enabled, CreatedAt)
        SELECT c.Id, 'appointments', 1, SYSUTCDATETIME()
        FROM dbo.Companies c
        WHERE NOT EXISTS (
            SELECT 1 FROM dbo.CompanyModules cm
            WHERE cm.CompanyId = c.Id AND cm.ModuleId = 'appointments'
        );
    END
    PRINT '  -> Módulo appointments aprovisionado en dbo.CompanyModules.';
END
GO

PRINT '>>> [14_RBAC] Registro de Agenda & Citas en USM finalizado con éxito.';
GO
