// ============================================================================
// ApprovalsController.cs - .NET 10 Web API Controller
// Bandeja de Aprobaciones de Supervisión (Anulaciones, Ajustes de Caja, Mermas)
// ============================================================================

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace CuadreEnv.Api.Controllers.v1
{
    [ApiController]
    [Route("v1/[controller]")]
    [Authorize]
    public class ApprovalsController : ControllerBase
    {
        private readonly IApprovalService _approvalService;
        private readonly ICurrentTenantProvider _tenantProvider;

        public ApprovalsController(
            IApprovalService approvalService,
            ICurrentTenantProvider tenantProvider)
        {
            _approvalService = approvalService;
            _tenantProvider = tenantProvider;
        }

        /// <summary>
        /// Lista solicitudes pendientes o filtradas por estado del tenant actual.
        /// Corrige el error 404 Not Found en el frontend Angular.
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(IEnumerable<ApprovalItemDto>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetApprovals([FromQuery] string? status)
        {
            var companyId = _tenantProvider.CurrentCompanyId;
            var approvals = await _approvalService.GetByTenantAsync(companyId, status);
            return Ok(new
            {
                success = true,
                total = approvals.Count(),
                data = approvals
            });
        }

        /// <summary>
        /// Aprueba una solicitud pendiente (ej: anulación de factura, descuadre de caja).
        /// </summary>
        [HttpPost("{id}/approve")]
        [ProducesResponseType(typeof(ApprovalItemDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Approve(int id, [FromBody] ApproveRequestDto? dto)
        {
            var supervisorName = User.Identity?.Name ?? "Supervisor Autorizado";
            var result = await _approvalService.ApproveAsync(id, supervisorName, dto?.Comment);

            if (result == null)
            {
                return NotFound(new { success = false, message = $"Solicitud #{id} no encontrada." });
            }

            return Ok(new
            {
                success = true,
                message = "Solicitud aprobada exitosamente.",
                data = result
            });
        }

        /// <summary>
        /// Rechaza una solicitud pendiente exigiendo una justificación.
        /// </summary>
        [HttpPost("{id}/reject")]
        [ProducesResponseType(typeof(ApprovalItemDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Reject(int id, [FromBody] RejectRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Justification))
            {
                return BadRequest(new { success = false, message = "La justificación del rechazo es obligatoria." });
            }

            var supervisorName = User.Identity?.Name ?? "Supervisor Autorizado";
            var result = await _approvalService.RejectAsync(id, supervisorName, dto.Justification);

            if (result == null)
            {
                return NotFound(new { success = false, message = $"Solicitud #{id} no encontrada." });
            }

            return Ok(new
            {
                success = true,
                message = "Solicitud rechazada.",
                data = result
            });
        }
    }

    public class ApproveRequestDto
    {
        public string? Comment { get; set; }
    }

    public class RejectRequestDto
    {
        [Required]
        public string Justification { get; set; } = string.Empty;
    }

    public class ApprovalItemDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string RequestedBy { get; set; } = string.Empty;
        public string RequesterEmail { get; set; } = string.Empty;
        public decimal? Amount { get; set; }
        public string Status { get; set; } = "PENDING"; // PENDING, APPROVED, REJECTED
        public string Reason { get; set; } = string.Empty;
        public string? ResolutionComment { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ResolvedAt { get; set; }
        public string? ResolvedBy { get; set; }
    }

    public interface IApprovalService
    {
        Task<IEnumerable<ApprovalItemDto>> GetByTenantAsync(int companyId, string? status);
        Task<ApprovalItemDto?> ApproveAsync(int id, string resolvedBy, string? comment);
        Task<ApprovalItemDto?> RejectAsync(int id, string resolvedBy, string justification);
    }
}
