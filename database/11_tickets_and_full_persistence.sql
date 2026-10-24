-- ============================================================================
-- SCRIPT 11: TICKETS, PROYECTOS Y PAGOS 100% PERSISTENTES EN SQL SERVER
-- CuadreEnv USM - Unified SaaS & User Management Platform
-- ============================================================================

USE [CuadreEnv];
GO

-- 1. Asegurar / Actualizar Columnas de la Tabla Projects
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
        BillingCycle NVARCHAR(50) NOT NULL DEFAULT 'mensual',
        Category NVARCHAR(100) NOT NULL DEFAULT 'General',
        FeaturesJson NVARCHAR(MAX) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedBy NVARCHAR(150) NULL DEFAULT 'System',
        UpdatedBy NVARCHAR(150) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
END
ELSE
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Projects') AND name = 'BillingCycle')
        ALTER TABLE dbo.Projects ADD BillingCycle NVARCHAR(50) NOT NULL DEFAULT 'mensual';

    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Projects') AND name = 'Category')
        ALTER TABLE dbo.Projects ADD Category NVARCHAR(100) NOT NULL DEFAULT 'General';

    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Projects') AND name = 'FeaturesJson')
        ALTER TABLE dbo.Projects ADD FeaturesJson NVARCHAR(MAX) NULL;

    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Projects') AND name = 'CreatedBy')
        ALTER TABLE dbo.Projects ADD CreatedBy NVARCHAR(150) NULL DEFAULT 'System';

    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Projects') AND name = 'UpdatedBy')
        ALTER TABLE dbo.Projects ADD UpdatedBy NVARCHAR(150) NULL;

    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Projects') AND name = 'UpdatedAt')
        ALTER TABLE dbo.Projects ADD UpdatedAt DATETIME2 NULL;
END;
GO

-- 2. Seed Canónico de Proyectos en dbo.Projects si está vacía
IF NOT EXISTS (SELECT 1 FROM dbo.Projects WHERE Id = 'PRJ-CUADRE')
BEGIN
    INSERT INTO dbo.Projects (Id, Name, ShortName, Description, Icon, Price, Currency, BadgeColor, BillingCycle, Category, FeaturesJson, IsActive, CreatedBy)
    VALUES 
    ('PRJ-CUADRE', 'CuadreEnv SaaS', 'CuadreEnv', 'Control de caja, arqueo ciego y cierres Z fiscales', 'cash-register', 49.00, 'USD', '#4B3FDE', 'mensual', 'Operaciones', '["Arqueo ciego de billetes","Cierre fiscal Z","Auditoría de discrepancias","Impresión de tirillas"]', 1, 'System'),
    ('PRJ-FACTURA', 'Facturación Electrónica DGII', 'Factura DGII', 'Emisión de e-CF, comprobantes fiscales B01/B02 y reportes 606/607', 'receipt', 39.00, 'USD', '#059669', 'mensual', 'Fiscal & Impuestos', '["Emisión e-CF en línea","Reportes 606 y 607 automatizados","Manejo de secuencias NCF","Firma digital de facturas"]', 1, 'System'),
    ('PRJ-POS', 'NurbanSoft POS', 'POS Móvil', 'Punto de venta táctil, comandas y ventas rápidas de mostrador', 'shopping-bag', 29.00, 'USD', '#D97706', 'mensual', 'Ventas & Mostrador', '["Terminal táctil rápida","Comandas de cocina","Múltiples métodos de pago","Control de turnos"]', 1, 'System'),
    ('PRJ-ALMACEN', 'Gestor de Almacén e Inventario', 'Almacén', 'Control de existencias multialmacén, kardex y compras a proveedores', 'box', 35.00, 'USD', '#2563EB', 'mensual', 'Inventario', '["Kardex por producto","Múltiples almacenes","Ajustes y mermas","Órdenes de compra y recepción"]', 1, 'System'),
    ('PRJ-CRM', 'Detp CRM Clientes', 'CRM', 'Seguimiento comercial, prospección y fidelización de clientes', 'users', 25.00, 'USD', '#7C3AED', 'mensual', 'Comercial', '["Pipeline de ventas","Historial de contactos y cotizaciones","Recordatorios automáticos","Segmentación de clientes"]', 1, 'System');
END;
GO

-- 3. Tabla de Pagos de Suscripción (UsmSubscriptionPayments)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'UsmSubscriptionPayments' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.UsmSubscriptionPayments (
        Id NVARCHAR(50) PRIMARY KEY CLUSTERED,
        UserId INT NULL,
        UserName NVARCHAR(150) NULL,
        UserEmail NVARCHAR(150) NULL,
        CompanyId INT NULL,
        CompanyName NVARCHAR(150) NULL,
        Amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        Currency NVARCHAR(10) NOT NULL DEFAULT 'USD',
        PlanName NVARCHAR(100) NULL,
        TargetScope NVARCHAR(50) NOT NULL DEFAULT 'all',
        ProjectIdsJson NVARCHAR(MAX) NULL,
        ProjectNamesJson NVARCHAR(MAX) NULL,
        PaymentDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        PeriodCovered NVARCHAR(100) NULL,
        Method NVARCHAR(100) NOT NULL DEFAULT 'Transferencia Bancaria',
        Reference NVARCHAR(100) NULL,
        Status NVARCHAR(50) NOT NULL DEFAULT 'completed',
        Notes NVARCHAR(500) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    CREATE NONCLUSTERED INDEX IX_UsmSubPayments_UserId ON dbo.UsmSubscriptionPayments(UserId);
    CREATE NONCLUSTERED INDEX IX_UsmSubPayments_CompanyId ON dbo.UsmSubscriptionPayments(CompanyId);
    CREATE NONCLUSTERED INDEX IX_UsmSubPayments_PaymentDate ON dbo.UsmSubscriptionPayments(PaymentDate DESC);
END;
GO

-- 4. Tabla de Tickets de Soporte (Tickets)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Tickets' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Tickets (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        TicketCode NVARCHAR(50) NOT NULL UNIQUE,
        TicketNumber NVARCHAR(50) NOT NULL,
        UserId INT NULL,
        UserName NVARCHAR(150) NULL,
        UserEmail NVARCHAR(150) NULL,
        CompanyId INT NULL,
        CompanyName NVARCHAR(150) NULL,
        Title NVARCHAR(250) NOT NULL,
        Description NVARCHAR(MAX) NOT NULL,
        Category NVARCHAR(100) NOT NULL DEFAULT 'General',
        Priority NVARCHAR(50) NOT NULL DEFAULT 'Media',
        Status NVARCHAR(50) NOT NULL DEFAULT 'Abierto',
        AssignedTo NVARCHAR(150) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        ClosedAt DATETIME2 NULL
    );

    CREATE NONCLUSTERED INDEX IX_Tickets_Status ON dbo.Tickets(Status);
    CREATE NONCLUSTERED INDEX IX_Tickets_Priority ON dbo.Tickets(Priority);
    CREATE NONCLUSTERED INDEX IX_Tickets_CompanyId ON dbo.Tickets(CompanyId);
    CREATE NONCLUSTERED INDEX IX_Tickets_UserId ON dbo.Tickets(UserId);
    CREATE NONCLUSTERED INDEX IX_Tickets_CreatedAt ON dbo.Tickets(CreatedAt DESC);
END;
GO

-- 5. Tabla de Respuestas e Hilo de Conversación de Tickets (TicketResponses)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'TicketResponses' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.TicketResponses (
        Id INT IDENTITY(1,1) PRIMARY KEY CLUSTERED,
        TicketId INT NOT NULL,
        Sender NVARCHAR(150) NOT NULL,
        SenderType NVARCHAR(50) NOT NULL DEFAULT 'user',
        Message NVARCHAR(MAX) NOT NULL,
        Timestamp DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_TicketResponses_Tickets FOREIGN KEY (TicketId) REFERENCES dbo.Tickets(Id) ON DELETE CASCADE
    );

    CREATE NONCLUSTERED INDEX IX_TicketResponses_TicketId ON dbo.TicketResponses(TicketId, Timestamp ASC);
END;
GO

-- 6. Seed de Tickets iniciales si la tabla está vacía
IF NOT EXISTS (SELECT 1 FROM dbo.Tickets)
BEGIN
    INSERT INTO dbo.Tickets (TicketCode, TicketNumber, UserId, UserName, UserEmail, CompanyId, CompanyName, Title, Description, Category, Priority, Status, AssignedTo, CreatedAt, UpdatedAt)
    VALUES 
    ('TCK-201', '#201', 3, 'Ramón Cabrera', 'ramon@cuadreenv.com', 3, 'Almacén Central', 'Error al emitir comprobante fiscal B01', 'Al intentar cerrar la venta en la sucursal y generar el NCF fiscal B01, el sistema arroja error de timeout con el servidor de la DGII.', 'Facturación / NCF', 'Alta', 'Abierto', 'Soporte Nivel 2', DATEADD(DAY, -5, SYSUTCDATETIME()), DATEADD(DAY, -5, SYSUTCDATETIME())),
    ('TCK-202', '#202', 4, 'Yina Almonte', 'yina@cuadreenv.com', 2, 'Sucursal Este', 'Solicitud de ampliación de usuarios en Plan Pro', 'Hemos contratado dos nuevos cajeros para la temporada y necesitamos aumentar el cupo de usuarios activos.', 'Planes y Pagos', 'Media', 'En Proceso', 'Facturación & Cuentas', DATEADD(DAY, -4, SYSUTCDATETIME()), DATEADD(DAY, -4, SYSUTCDATETIME())),
    ('TCK-203', '#203', 1, 'Admin Principal', 'admin@cuadreenv.com', 1, 'CuadreEnv, SRL', 'Consulta técnica sobre API de integración con POS', 'Requerimos las credenciales de webhook y endpoints de sincronización para enlazar la balanza digital y terminal Verifone.', 'Técnico / API', 'Baja', 'Resuelto', 'Ingeniería Ecosistema', DATEADD(DAY, -2, SYSUTCDATETIME()), DATEADD(DAY, -1, SYSUTCDATETIME()));

    -- Respuestas para TCK-201
    DECLARE @Ticket201Id INT = (SELECT Id FROM dbo.Tickets WHERE TicketCode = 'TCK-201');
    IF @Ticket201Id IS NOT NULL
    BEGIN
        INSERT INTO dbo.TicketResponses (TicketId, Sender, SenderType, Message, Timestamp)
        VALUES 
        (@Ticket201Id, 'Ramón Cabrera', 'user', 'El cliente está esperando en caja y no podemos emitir la factura con valor fiscal.', DATEADD(MINUTE, -60, SYSUTCDATETIME())),
        (@Ticket201Id, 'Admin Soporte', 'admin', 'Estamos verificando el endpoint de la DGII y la secuencia de NCFs asignada a su empresa.', DATEADD(MINUTE, -20, SYSUTCDATETIME()));
    END;

    -- Respuestas para TCK-202
    DECLARE @Ticket202Id INT = (SELECT Id FROM dbo.Tickets WHERE TicketCode = 'TCK-202');
    IF @Ticket202Id IS NOT NULL
    BEGIN
        INSERT INTO dbo.TicketResponses (TicketId, Sender, SenderType, Message, Timestamp)
        VALUES 
        (@Ticket202Id, 'Yina Almonte', 'user', 'Por favor confirmar si la ampliación de 2 cajeros tiene costo adicional prorrateado.', DATEADD(MINUTE, -120, SYSUTCDATETIME())),
        (@Ticket202Id, 'Facturación USM', 'admin', 'Plan Pro permite hasta 5 usuarios. Se ha procedido a habilitar los 2 cupos adicionales sin recargo hasta el próximo corte.', DATEADD(MINUTE, -30, SYSUTCDATETIME()));
    END;
END;
GO

-- 7. Seed de Pagos iniciales si la tabla UsmSubscriptionPayments está vacía
IF NOT EXISTS (SELECT 1 FROM dbo.UsmSubscriptionPayments)
BEGIN
    INSERT INTO dbo.UsmSubscriptionPayments (Id, UserId, UserName, UserEmail, CompanyId, CompanyName, Amount, Currency, PlanName, TargetScope, ProjectIdsJson, ProjectNamesJson, PaymentDate, PeriodCovered, Method, Reference, Status, Notes)
    VALUES 
    ('PAY-1001', 1, 'Admin Principal', 'admin@cuadreenv.com', 1, 'CuadreEnv, SRL', 199.00, 'USD', 'Enterprise', 'all', '["PRJ-CUADRE","PRJ-FACTURA","PRJ-POS"]', '["CuadreEnv SaaS","Facturación Electrónica DGII","NurbanSoft POS"]', DATEADD(DAY, -30, SYSUTCDATETIME()), 'Septiembre 2026', 'Tarjeta de Crédito (Visa ***4242)', 'TXN-984210', 'completed', 'Renovación mensual automática de todos los proyectos'),
    ('PAY-1002', 1, 'Admin Principal', 'admin@cuadreenv.com', 1, 'CuadreEnv, SRL', 199.00, 'USD', 'Enterprise', 'all', '["PRJ-CUADRE","PRJ-FACTURA","PRJ-POS"]', '["CuadreEnv SaaS","Facturación Electrónica DGII","NurbanSoft POS"]', DATEADD(DAY, -60, SYSUTCDATETIME()), 'Agosto 2026', 'Tarjeta de Crédito (Visa ***4242)', 'TXN-874102', 'completed', 'Renovación mensual automática'),
    ('PAY-1003', 2, 'Wendy Ferreira', 'wendy@cuadreenv.com', 2, 'Sucursal Este', 79.00, 'USD', 'Pro', 'single', '["PRJ-CUADRE"]', '["CuadreEnv SaaS"]', DATEADD(DAY, -20, SYSUTCDATETIME()), 'Agosto 2026', 'Transferencia Bancaria (Banco BHD)', 'TXN-763198', 'completed', 'Pago mensual de suscripción Plan Pro');
END;
GO
