-- ============================================================================
-- SCRIPT 07: ZERO-TOUCH TENANT SEEDING STORED PROCEDURE
-- CuadreEnv USM - Unified SaaS & Multi-tenant Core
-- ============================================================================

USE [sqldb_usm_prod];
GO

CREATE OR ALTER PROCEDURE dbo.sp_SeedTenantDefaults
    @CompanyId INT,
    @CompanyName NVARCHAR(200),
    @Rnc NVARCHAR(50) = NULL,
    @Phone NVARCHAR(50) = NULL,
    @Email NVARCHAR(100) = NULL,
    @Address NVARCHAR(300) = NULL,
    @PerformedBy NVARCHAR(100) = 'system'
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Almacén Principal por Defecto
    IF NOT EXISTS (SELECT 1 FROM dbo.Warehouses WHERE CompanyId = @CompanyId)
    BEGIN
        INSERT INTO dbo.Warehouses (Name, CompanyId, Active, IsDeleted, CreationDate, CreateBy)
        VALUES (N'Almacén Principal', @CompanyId, 1, 0, GETDATE(), @PerformedBy);
    END;

    -- 2. Caja Registradora Principal por Defecto
    IF NOT EXISTS (SELECT 1 FROM dbo.CashRegisters WHERE CompanyId = @CompanyId)
    BEGIN
        INSERT INTO dbo.CashRegisters (
            CompanyId, OpeningAmount, InitialAmount, ExpectedAmount, OpenedAt, IsOpen, Status, IsImmutable,
            Active, IsDeleted, CreationDate, CreateBy, ModifiedBy
        ) VALUES (
            @CompanyId, 0.00, 0.00, 0.00, SYSUTCDATETIME(), 0, 0, 0,
            1, 0, SYSUTCDATETIME(), @PerformedBy, @PerformedBy
        );
    END;

    -- 3. Configuración Regional del Tenant
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'TenantSettings')
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.TenantSettings WHERE CompanyId = @CompanyId)
        BEGIN
            INSERT INTO dbo.TenantSettings (
                CompanyId, MeasurementSystem, DefaultWeightUnit, DefaultVolumeUnit,
                EnableBulkPackagingConversion, AllowFractionalSales, DisallowServicesInPos, CreatedAt, UpdatedAt
            ) VALUES (
                @CompanyId, 'Imperial', 'lb', 'gal', 1, 1, 1, SYSUTCDATETIME(), SYSUTCDATETIME()
            );
        END;
    END;

    -- 4. Parámetros fiscales de la Empresa (CompanySettings)
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CompanySettings')
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.CompanySettings WHERE CompanyId = @CompanyId)
        BEGIN
            INSERT INTO dbo.CompanySettings (
                CompanyId, CommercialName, Currency, DefaultTaxPercentage, CreditDaysLimit, BlockSalesIfOverdue,
                AllowNegativeStock, CashToleranceAmount, EnableFastServiceBilling, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy
            ) VALUES (
                @CompanyId, @CompanyName, 'DOP', 18.00, 30, 0,
                0, 50.00, 1, SYSUTCDATETIME(), 1, 0, @PerformedBy, @PerformedBy
            );
        END;
    END;

    -- 5. Secuencias de Facturación (InvoiceSequences)
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'InvoiceSequences')
    BEGIN
        IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'InvoiceSequences' AND COLUMN_NAME = 'LastFolio')
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM dbo.InvoiceSequences WHERE CompanyId = @CompanyId)
            BEGIN
                INSERT INTO dbo.InvoiceSequences (CompanyId, LastFolio, Active, IsDeleted, CreationDate, CreateBy, ModifiedBy)
                VALUES (@CompanyId, 1, 1, 0, SYSUTCDATETIME(), @PerformedBy, @PerformedBy);
            END;
        END;
    END;

    -- 6. Módulos asignados por defecto
    IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CompanyModules')
    BEGIN
        IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'CompanyModules' AND COLUMN_NAME = 'ModuleId')
        BEGIN
            EXEC sp_executesql N'
                INSERT INTO dbo.CompanyModules (CompanyId, ModuleId, Enabled, UpdatedAt, UpdatedBy)
                SELECT @pCompanyId, m.Code, 1, SYSUTCDATETIME(), ''System''
                FROM (VALUES (''dashboard''), (''pos''), (''sales''), (''cashregister''), (''inventory''), (''billing''), (''customers'')) AS m(Code)
                WHERE NOT EXISTS (SELECT 1 FROM dbo.CompanyModules WHERE CompanyId = @pCompanyId AND ModuleId = m.Code);
            ', N'@pCompanyId INT', @pCompanyId = @CompanyId;
        END
        ELSE IF EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'CompanyModules' AND COLUMN_NAME = 'ModuleCode')
        BEGIN
            EXEC sp_executesql N'
                INSERT INTO dbo.CompanyModules (CompanyId, ModuleCode, IsActive)
                SELECT @pCompanyId, m.Code, 1
                FROM (VALUES (''dashboard''), (''pos''), (''sales''), (''cashregister''), (''inventory''), (''billing''), (''customers'')) AS m(Code)
                WHERE NOT EXISTS (SELECT 1 FROM dbo.CompanyModules WHERE CompanyId = @pCompanyId AND ModuleCode = m.Code);
            ', N'@pCompanyId INT', @pCompanyId = @CompanyId;
        END;
    END;

    SELECT 'SUCCESS' AS Status, @CompanyId AS CompanyId;
END;
GO
