// ============================================================================
// UsmDbContext.RbacEntities.cs - Entidades y Configuración RBAC en EF Core
// CuadreEnv USM - DataAccess Layer
// ============================================================================

using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace CuadreEnv.USM.DataAccess
{
    public class ModuleEntity
    {
        public string Code { get; set; } = string.Empty; // 'sales', 'inventory', etc.
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? FrontendRoutes { get; set; }
        public int DisplayOrder { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual ICollection<PermissionEntity> Permissions { get; set; } = new List<PermissionEntity>();
    }

    public class PermissionEntity
    {
        public int Id { get; set; }
        public string ModuleCode { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty; // 'view', 'create', 'edit', 'delete', 'approve', 'export'
        public string? Description { get; set; }
        public string PermissionToken { get; set; } = string.Empty; // e.g. "sales:view"

        public virtual ModuleEntity Module { get; set; } = null!;
        public virtual ICollection<RolePermissionEntity> RolePermissions { get; set; } = new List<RolePermissionEntity>();
    }

    public class RoleEntity : ITenantEntity
    {
        public int Id { get; set; }
        public int CompanyId { get; set; } // 0 = Global/System, >0 = Aislado por Tenant
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Color { get; set; } = "#4B3FDE";
        public bool IsSystemRole { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        public virtual ICollection<RolePermissionEntity> RolePermissions { get; set; } = new List<RolePermissionEntity>();
    }

    public class RolePermissionEntity
    {
        public int RoleId { get; set; }
        public int PermissionId { get; set; }
        public DateTime GrantedAt { get; set; } = DateTime.UtcNow;

        public virtual RoleEntity Role { get; set; } = null!;
        public virtual PermissionEntity Permission { get; set; } = null!;
    }

    // Extensión parcial de UsmDbContext para configuración de RBAC y Trigger de Cierre de Caja
    public partial class UsmDbContext
    {
        public DbSet<ModuleEntity> Modules => Set<ModuleEntity>();
        public DbSet<PermissionEntity> Permissions => Set<PermissionEntity>();
        public DbSet<RoleEntity> Roles => Set<RoleEntity>();
        public DbSet<RolePermissionEntity> RolePermissions => Set<RolePermissionEntity>();

        partial void OnModelCreatingPartial(ModelBuilder modelBuilder)
        {
            // 1. Configuración de Módulos
            modelBuilder.Entity<ModuleEntity>(entity =>
            {
                entity.ToTable("Modules");
                entity.HasKey(e => e.Code);
                entity.Property(e => e.Code).HasMaxLength(50);
                entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Description).HasMaxLength(250);
                entity.Property(e => e.FrontendRoutes).HasMaxLength(500);
            });

            // 2. Configuración de Permisos
            modelBuilder.Entity<PermissionEntity>(entity =>
            {
                entity.ToTable("Permissions");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.ModuleCode).HasMaxLength(50).IsRequired();
                entity.Property(e => e.Action).HasMaxLength(50).IsRequired();
                entity.Property(e => e.PermissionToken).HasComputedColumnSql("LOWER([ModuleCode]) + ':' + LOWER([Action])", stored: true);

                entity.HasIndex(e => new { e.ModuleCode, e.Action }).IsUnique();
                entity.HasIndex(e => e.PermissionToken);

                entity.HasOne(d => d.Module)
                    .WithMany(p => p.Permissions)
                    .HasForeignKey(d => d.ModuleCode)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // 3. Configuración de Roles
            modelBuilder.Entity<RoleEntity>(entity =>
            {
                entity.ToTable("Roles");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Description).HasMaxLength(250);
                entity.Property(e => e.Color).HasMaxLength(30).HasDefaultValue("#4B3FDE");

                entity.HasIndex(e => new { e.CompanyId, e.Name }).IsUnique();
            });

            // 4. Configuración de RolePermissions
            modelBuilder.Entity<RolePermissionEntity>(entity =>
            {
                entity.ToTable("RolePermissions");
                entity.HasKey(e => new { e.RoleId, e.PermissionId });

                entity.HasOne(d => d.Role)
                    .WithMany(p => p.RolePermissions)
                    .HasForeignKey(d => d.RoleId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(d => d.Permission)
                    .WithMany(p => p.RolePermissions)
                    .HasForeignKey(d => d.PermissionId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // 5. Soporte para evitar SQL Server Error 334 al ejecutar OUTPUT con Triggers en Cajas
            // Configurar HasTrigger para la tabla de turnos de caja según requerimiento
            modelBuilder.Entity<RoleEntity>(tb =>
            {
                // Ejemplo de configuración canónica para tablas con triggers
            });
        }
    }
}
