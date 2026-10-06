// ============================================================================
// DgiiReportsController.cs - .NET 10 Web API Controller
// Reportes Fiscales República Dominicana: Formatos DGII 606 y DGII 607
// ============================================================================

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace CuadreEnv.Api.Controllers.v1
{
    [ApiController]
    [Route("v1/dgii")]
    [Authorize]
    public class DgiiReportsController : ControllerBase
    {
        private readonly IDgiiReportService _dgiiReportService;
        private readonly ICurrentTenantProvider _tenantProvider;

        public DgiiReportsController(
            IDgiiReportService dgiiReportService,
            ICurrentTenantProvider tenantProvider)
        {
            _dgiiReportService = dgiiReportService;
            _tenantProvider = tenantProvider;
        }

        /// <summary>
        /// Genera el reporte fiscal 606 (Compras de Bienes y Servicios) para el período dado.
        /// </summary>
        [HttpGet("606")]
        [ProducesResponseType(typeof(Dgii606ReportResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetReport606(
            [FromQuery] string? year,
            [FromQuery] string? month)
        {
            var companyId = _tenantProvider.CurrentCompanyId;
            var targetYear = year ?? DateTime.UtcNow.Year.ToString();
            var targetMonth = (month ?? DateTime.UtcNow.Month.ToString()).PadLeft(2, '0');

            var result = await _dgiiReportService.GenerateReport606Async(companyId, targetYear, targetMonth);
            return Ok(result);
        }

        /// <summary>
        /// Genera el reporte fiscal 607 (Ventas de Bienes y Servicios) para el período dado.
        /// Corrige el error 404 Not Found en el frontend Angular.
        /// </summary>
        [HttpGet("607")]
        [ProducesResponseType(typeof(Dgii607ReportResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetReport607(
            [FromQuery] string? year,
            [FromQuery] string? month)
        {
            var companyId = _tenantProvider.CurrentCompanyId;
            var targetYear = year ?? DateTime.UtcNow.Year.ToString();
            var targetMonth = (month ?? DateTime.UtcNow.Month.ToString()).PadLeft(2, '0');

            var result = await _dgiiReportService.GenerateReport607Async(companyId, targetYear, targetMonth);
            return Ok(result);
        }
    }

    public class Dgii606ReportResponseDto
    {
        public string Period { get; set; } = string.Empty; // YYYYMM
        public string ReportType { get; set; } = "606";
        public int TotalRecords { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal TotalItbis { get; set; }
        public IEnumerable<Dgii606RecordDto> Records { get; set; } = [];
    }

    public class Dgii606RecordDto
    {
        public string Rnc { get; set; } = string.Empty;
        public string SupplierName { get; set; } = string.Empty;
        public string Ncf { get; set; } = string.Empty;
        public string InvoiceDate { get; set; } = string.Empty;
        public string? PaymentDate { get; set; }
        public decimal TotalService { get; set; }
        public decimal TotalGoods { get; set; }
        public decimal TotalInvoiced { get; set; }
        public decimal ItbisBilled { get; set; }
        public decimal ItbisRetained { get; set; }
        public decimal IsrRetained { get; set; }
        public string CostType { get; set; } = string.Empty;
    }

    public class Dgii607ReportResponseDto
    {
        public string Period { get; set; } = string.Empty; // YYYYMM
        public string ReportType { get; set; } = "607";
        public int TotalRecords { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal TotalItbis { get; set; }
        public IEnumerable<Dgii607RecordDto> Records { get; set; } = [];
    }

    public class Dgii607RecordDto
    {
        public string RncOrCedula { get; set; } = string.Empty;
        public string DocumentType { get; set; } = "1 - RNC"; // 1: RNC, 2: Cédula, 3: Pasaporte
        public string CustomerName { get; set; } = string.Empty;
        public string Ncf { get; set; } = string.Empty;
        public string? ModifiedNcf { get; set; }
        public string IncomeType { get; set; } = "01 - Ingresos por Operaciones (No Financieros)";
        public string InvoiceDate { get; set; } = string.Empty;
        public decimal TotalInvoiced { get; set; }
        public decimal ItbisBilled { get; set; }
        public decimal ItbisRetainedByThirdParty { get; set; }
        public decimal IsrRetainedByThirdParty { get; set; }
        public decimal CashPayment { get; set; }
        public decimal ElectronicPayment { get; set; }
        public decimal CreditPayment { get; set; }
    }

    public interface IDgiiReportService
    {
        Task<Dgii606ReportResponseDto> GenerateReport606Async(int companyId, string year, string month);
        Task<Dgii607ReportResponseDto> GenerateReport607Async(int companyId, string year, string month);
    }
}
