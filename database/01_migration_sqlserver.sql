-- ============================================================================
-- SCRIPT 01: MIGRACIÓN A SQL SERVER ESTÁNDAR / AZURE SQL
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

-- 1. Base de Datos
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'sqldb_usm_prod')
BEGIN
    CREATE DATABASE [sqldb_usm_prod]
    COLLATE Latin1_General_100_CI_AS_SC_UTF8;
END;
GO

USE [sqldb_usm_prod];
GO

-- 2. Esquema y Tabla de Empresas (Tenants)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Companies' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Companies (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        CompanyGuid UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID(),
        Name NVARCHAR(150) NOT NULL,
        RNC NVARCHAR(20) NULL,
        Address NVARCHAR(250) NULL,
        Phone NVARCHAR(30) NULL,
        Email NVARCHAR(100) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
END;
GO

-- 3. Tabla de Usuarios
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Users (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        UserGuid UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID(),
        CompanyId INT NOT NULL,
        FirstName NVARCHAR(100) NOT NULL,
        LastName NVARCHAR(100) NOT NULL,
        Email NVARCHAR(150) NOT NULL,
        UserName NVARCHAR(100) NOT NULL,
        PasswordHash NVARCHAR(255) NULL,
        Role NVARCHAR(50) NOT NULL DEFAULT 'Admin',
        IsSuperUser BIT NOT NULL DEFAULT 0,
        Active BIT NOT NULL DEFAULT 1,
        IsDeleted BIT NOT NULL DEFAULT 0,
        LastLoginAt DATETIME2 NULL,
        CreationDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CreatedBy NVARCHAR(100) NOT NULL DEFAULT 'System',
        ModificationDate DATETIME2 NULL,
        ModifiedBy NVARCHAR(100) NULL,
        CONSTRAINT FK_Users_Companies FOREIGN KEY (CompanyId) REFERENCES dbo.Companies(Id)
    );

    CREATE UNIQUE NONCLUSTERED INDEX UQ_Users_Email ON dbo.Users(Email) WHERE IsDeleted = 0;
    CREATE UNIQUE NONCLUSTERED INDEX UQ_Users_UserName ON dbo.Users(UserName) WHERE IsDeleted = 0;
    CREATE NONCLUSTERED INDEX IX_Users_CompanyId ON dbo.Users(CompanyId) INCLUDE (FirstName, LastName, Email, Role, Active);
END;
GO

-- 4. Tabla de Proyectos (Catálogo de Soluciones Satélite)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Projects' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Projects (
        Id NVARCHAR(50) PRIMARY KEY CLUSTERED,
        Name NVARCHAR(150) NOT NULL,
        ShortName NVARCHAR(80) NOT NULL,
        Description NVARCHAR(350) NULL,
        Icon NVARCHAR(50) NOT NULL DEFAULT 'layers',
        Price DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        Currency NVARCHAR(10) NOT NULL DEFAULT 'USD',
        BadgeColor NVARCHAR(20) NOT NULL DEFAULT '#4B3FDE',
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
GO

-- 5. Tabla Intermedia CompanyProjects (Asignación de Satélites a Tenants)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CompanyProjects' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.CompanyProjects (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        CompanyId INT NOT NULL,
        ProjectId NVARCHAR(50) NOT NULL,
        AssignedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        AssignedBy NVARCHAR(100) NOT NULL DEFAULT 'Admin',
        IsActive BIT NOT NULL DEFAULT 1,
        CONSTRAINT FK_CompanyProjects_Companies FOREIGN KEY (CompanyId) REFERENCES dbo.Companies(Id),
        CONSTRAINT FK_CompanyProjects_Projects FOREIGN KEY (ProjectId) REFERENCES dbo.Projects(Id),
        CONSTRAINT UQ_Company_Project UNIQUE (CompanyId, ProjectId)
    );
END;
GO

-- 6. Tabla de Módulos / Add-ons Habilitados por Empresa
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CompanyModules' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.CompanyModules (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        CompanyId INT NOT NULL,
        ModuleId NVARCHAR(80) NOT NULL,
        Enabled BIT NOT NULL DEFAULT 1,
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedBy NVARCHAR(100) NOT NULL DEFAULT 'System',
        CONSTRAINT FK_CompanyModules_Companies FOREIGN KEY (CompanyId) REFERENCES dbo.Companies(Id),
        CONSTRAINT UQ_Company_Module UNIQUE (CompanyId, ModuleId)
    );
END;
GO
