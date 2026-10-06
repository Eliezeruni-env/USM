// ============================================================================
// UsmDbContext.TenantFilter.cs - Aislamiento Multi-Tenant Estructural en EF Core
// CuadreEnv USM - DataAccess Layer
// ============================================================================

using System;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

namespace CuadreEnv.USM.DataAccess
{
    public interface ITenantEntity
    {
        int CompanyId { get; set; }
    }

    public interface ICurrentTenantService
    {
        int CompanyId { get; }
        bool IsSuperAdmin { get; }
    }

    public class CurrentTenantService : ICurrentTenantService
    {
        public int CompanyId { get; set; }
        public bool IsSuperAdmin { get; set; }
    }

    public partial class UsmDbContext : DbContext
    {
        private readonly ICurrentTenantService _currentTenantService;

        public UsmDbContext(DbContextOptions<UsmDbContext> options, ICurrentTenantService currentTenantService)
            : base(options)
        {
            _currentTenantService = currentTenantService ?? throw new ArgumentNullException(nameof(currentTenantService));
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Aplicar HasQueryFilter a toda entidad que implemente ITenantEntity
            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                if (typeof(ITenantEntity).IsAssignableFrom(entityType.ClrType))
                {
                    var parameter = Expression.Parameter(entityType.ClrType, "e");
                    var companyIdProp = Expression.Property(parameter, nameof(ITenantEntity.CompanyId));

                    // Expression: _currentTenantService.IsSuperAdmin || e.CompanyId == _currentTenantService.CompanyId
                    var tenantServiceExpr = Expression.Constant(_currentTenantService);
                    var isSuperAdminExpr = Expression.Property(tenantServiceExpr, nameof(ICurrentTenantService.IsSuperAdmin));
                    var currentCompanyIdExpr = Expression.Property(tenantServiceExpr, nameof(ICurrentTenantService.CompanyId));

                    var equalsExpr = Expression.Equal(companyIdProp, currentCompanyIdExpr);
                    var filterExpr = Expression.OrElse(isSuperAdminExpr, equalsExpr);

                    var lambda = Expression.Lambda(filterExpr, parameter);
                    modelBuilder.Entity(entityType.ClrType).HasQueryFilter(lambda);
                }
            }
        }
    }
}
