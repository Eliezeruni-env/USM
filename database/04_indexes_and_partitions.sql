-- ============================================================================
-- SCRIPT 04: ÍNDICES COMPUESTOS Y ESTRATEGIA DE PARTICIONAMIENTO
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

USE [sqldb_usm_prod];
GO

-- 1. Índices Compuestos para Consultas Frecuentes y Escalabilidad
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_AuditLogs_Company_Timestamp' AND object_id = OBJECT_ID('dbo.AuditLogs'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_AuditLogs_Company_Timestamp 
    ON dbo.AuditLogs (CompanyId, TimestampUtc DESC)
    INCLUDE (Action, EntityType, EntityId, PerformedBy, Severity);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_SubscriptionInvoices_Morosidad' AND object_id = OBJECT_ID('dbo.SubscriptionInvoices'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_SubscriptionInvoices_Morosidad 
    ON dbo.SubscriptionInvoices (CompanyId, Status, DueDate)
    INCLUDE (Amount, Currency, PaidAt);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CompanyProjects_Lookup' AND object_id = OBJECT_ID('dbo.CompanyProjects'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_CompanyProjects_Lookup 
    ON dbo.CompanyProjects (CompanyId, ProjectId, IsActive);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_Company_Role_Active' AND object_id = OBJECT_ID('dbo.Users'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Users_Company_Role_Active 
    ON dbo.Users (CompanyId, Role, Active, IsDeleted)
    INCLUDE (FirstName, LastName, Email, UserName, LastLoginAt);
END;
GO
