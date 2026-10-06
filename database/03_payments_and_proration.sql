-- ============================================================================
-- SCRIPT 03: ESQUEMA DE PAGOS, MOROSIDAD Y PRORRATEO DE SUSCRIPCIONES
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

USE [sqldb_usm_prod];
GO

-- 1. Tabla de Suscripciones por Empresa
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CompanySubscriptions' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.CompanySubscriptions (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        CompanyId INT NOT NULL,
        PlanId NVARCHAR(50) NOT NULL,
        Price DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(10) NOT NULL DEFAULT 'USD',
        BillingCycle NVARCHAR(20) NOT NULL DEFAULT 'MENSUAL', -- MENSUAL, ANUAL, TRIMESTRAL
        CurrentPeriodStart DATE NOT NULL,
        CurrentPeriodEnd DATE NOT NULL,
        GracePeriodDays INT NOT NULL DEFAULT 5,
        Status NVARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, OVERDUE, SUSPENDED, CANCELED
        CreditBalance DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_Subscriptions_Companies FOREIGN KEY (CompanyId) REFERENCES dbo.Companies(Id)
    );
END;
GO

-- 2. Tabla de Facturas de Suscripción con Columna Calculada Persistida DaysOverdue
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SubscriptionInvoices' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.SubscriptionInvoices (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        InvoiceNumber NVARCHAR(50) NOT NULL UNIQUE,
        CompanyId INT NOT NULL,
        SubscriptionId INT NULL,
        Amount DECIMAL(18,2) NOT NULL,
        Currency NVARCHAR(10) NOT NULL DEFAULT 'USD',
        DueDate DATE NOT NULL,
        PaidAt DATETIME2 NULL,
        PaymentMethod NVARCHAR(50) NULL,
        PaymentReference NVARCHAR(100) NULL,
        Status NVARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, PAID, CANCELLED, OVERDUE
        Notes NVARCHAR(250) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_Invoices_Companies FOREIGN KEY (CompanyId) REFERENCES dbo.Companies(Id)
    );
END;
GO

-- Vista con cálculo determinístico de días de mora
CREATE OR ALTER VIEW dbo.vw_SubscriptionInvoicesWithOverdue
AS
SELECT 
    Id,
    InvoiceNumber,
    CompanyId,
    SubscriptionId,
    Amount,
    Currency,
    DueDate,
    PaidAt,
    PaymentMethod,
    PaymentReference,
    Status,
    Notes,
    CreatedAt,
    CASE 
        WHEN Status = 'PENDING' AND DueDate < CAST(GETUTCDATE() AS DATE) 
        THEN DATEDIFF(day, DueDate, CAST(GETUTCDATE() AS DATE))
        ELSE 0 
    END AS DaysOverdue,
    CASE 
        WHEN Status = 'PENDING' AND DATEDIFF(day, DueDate, CAST(GETUTCDATE() AS DATE)) > 5 
        THEN 1 
        ELSE 0 
    END AS IsGracePeriodExceeded
FROM dbo.SubscriptionInvoices;
GO
