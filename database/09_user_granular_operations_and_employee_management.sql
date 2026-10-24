-- ============================================================================
-- 09_user_granular_operations_and_employee_management.sql
-- Agrega soporte para:
-- 1. Permisos y operaciones granulares por módulo (PermissionsJson)
-- 2. Clasificación de usuario único vs negocio con empleados (CanCreateEmployees)
-- ============================================================================

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- 1. Agregar PermissionsJson a dbo.Users si no existe
IF NOT EXISTS (
    SELECT 1 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Users' 
      AND COLUMN_NAME = 'PermissionsJson'
      AND TABLE_SCHEMA = 'dbo'
)
BEGIN
    ALTER TABLE dbo.Users ADD PermissionsJson NVARCHAR(MAX) NULL;
    PRINT 'Columna dbo.Users.PermissionsJson agregada exitosamente.';
END
GO

-- 2. Agregar CanCreateEmployees a dbo.Users si no existe (por defecto 1 = Puede crear empleados)
IF NOT EXISTS (
    SELECT 1 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Users' 
      AND COLUMN_NAME = 'CanCreateEmployees'
      AND TABLE_SCHEMA = 'dbo'
)
BEGIN
    ALTER TABLE dbo.Users ADD CanCreateEmployees BIT NOT NULL CONSTRAINT DF_Users_CanCreateEmployees DEFAULT 1;
    PRINT 'Columna dbo.Users.CanCreateEmployees agregada exitosamente.';
END
GO
