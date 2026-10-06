-- ============================================================================
-- SCRIPT 02: TABLA DE AUDITORÍA INMUTABLE + TRIGGER ANTI-MANIPULACIÓN
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

USE [sqldb_usm_prod];
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AuditLogs' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.AuditLogs (
        Id BIGINT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        AuditGuid UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID(),
        CompanyId INT NOT NULL,
        Action NVARCHAR(100) NOT NULL,
        ActionLabel NVARCHAR(150) NOT NULL,
        EntityType NVARCHAR(50) NOT NULL,
        EntityId NVARCHAR(100) NOT NULL,
        Description NVARCHAR(500) NOT NULL,
        PerformedBy NVARCHAR(150) NOT NULL,
        UserEmail NVARCHAR(150) NOT NULL,
        IpAddress VARCHAR(45) NOT NULL DEFAULT '127.0.0.1',
        Severity NVARCHAR(20) NOT NULL DEFAULT 'INFO', -- INFO, MEDIUM, CRITICAL, WARNING
        Status NVARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
        DetailsJson NVARCHAR(MAX) NULL,
        TimestampUtc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        PreviousHash CHAR(64) NOT NULL,
        CurrentHash CHAR(64) NOT NULL
    );
END;
GO

-- Trigger estricto para impedir cualquier modificación (UPDATE) o eliminación (DELETE)
CREATE OR ALTER TRIGGER trg_AuditLogs_Prevent_Tampering
ON dbo.AuditLogs
FOR UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    RAISERROR ('VIOLACIÓN DE SEGURIDAD: La tabla dbo.AuditLogs es estrictamente append-only e inmutable. Las operaciones UPDATE y DELETE están prohibidas.', 16, 1);
    ROLLBACK TRANSACTION;
END;
GO
