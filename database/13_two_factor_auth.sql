-- ============================================================================
-- SCRIPT 13: AUTENTICACIÓN DE DOS FACTORES (MFA / 2FA TOTP RFC 6238)
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

USE [CuadreEnv];
GO

-- 1. Agregar columnas de Two-Factor Authentication a dbo.Users si no existen
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Users') AND name = 'TwoFactorEnabled')
BEGIN
    ALTER TABLE dbo.Users ADD TwoFactorEnabled BIT NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Users') AND name = 'TwoFactorSecret')
BEGIN
    ALTER TABLE dbo.Users ADD TwoFactorSecret NVARCHAR(128) NULL;
END;

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Users') AND name = 'TwoFactorRecoveryCodesJson')
BEGIN
    ALTER TABLE dbo.Users ADD TwoFactorRecoveryCodesJson NVARCHAR(MAX) NULL;
END;

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Users') AND name = 'TwoFactorEnabledAt')
BEGIN
    ALTER TABLE dbo.Users ADD TwoFactorEnabledAt DATETIME2 NULL;
END;
GO

-- Índice para optimizar consultas de verificación de usuarios con 2FA
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_TwoFactor' AND object_id = OBJECT_ID('dbo.Users'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Users_TwoFactor ON dbo.Users(TwoFactorEnabled) INCLUDE (Id, Email, UserName);
END;
GO
