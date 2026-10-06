// ============================================================================
// ManageRequestController.cs - .NET 10 Web API Controller
// Solicitudes de Auditoría y Control de Inventario / Almacén / Caja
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
    public class ManageRequestController : ControllerBase
    {
        private readonly IManageRequestService _manageRequestService;
        private readonly ICurrentTenantProvider _tenantProvider;

        public ManageRequestController(
            IManageRequestService manageRequestService,
            ICurrentTenantProvider tenantProvider)
        {
            _manageRequestService = manageRequestService;
            _tenantProvider = tenantProvider;
        }

        /// <summary>
        /// Lista todas las solicitudes de auditoría del tenant actual con filtro opcional por estado.
        /// Corrige el error 405 Method Not Allowed en el frontend Angular.
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(IEnumerable<ManageRequestResponseDto>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAll([FromQuery] int? statusId)
        {
            var companyId = _tenantProvider.CurrentCompanyId;
            var requests = await _manageRequestService.GetByTenantAsync(companyId, statusId);
            return Ok(new
            {
                success = true,
                total = requests.Count(),
                data = requests
            });
        }

        /// <summary>
        /// Registra una nueva solicitud de auditoría o autorización especial.
        /// </summary>
        [HttpPost]
        [ProducesResponseType(typeof(ManageRequestResponseDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Create([FromBody] CreateManageRequestDto requestDto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var companyId = _tenantProvider.CurrentCompanyId;
            var result = await _manageRequestService.CreateAsync(companyId, requestDto, User);

            return StatusCode(StatusCodes.Status201Created, new
            {
                success = true,
                message = "Solicitud de auditoría creada exitosamente.",
                data = result
            });
        }
    }

    public class CreateManageRequestDto
    {
        [Required]
        public string ModuleCode { get; set; } = string.Empty;

        [Required]
        public string RequestType { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        public int? CompanyId { get; set; }
        public string? RequesterName { get; set; }
        public string? RequesterEmail { get; set; }
    }

    public class ManageRequestResponseDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string RequesterName { get; set; } = string.Empty;
        public string RequesterEmail { get; set; } = string.Empty;
        public string ModuleCode { get; set; } = string.Empty;
        public string RequestType { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int StatusId { get; set; } // 1: Pendiente, 2: Aprobada, 3: Rechazada
        public string StatusName { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public string? ApprovedBy { get; set; }
    }

    public interface IManageRequestService
    {
        Task<IEnumerable<ManageRequestResponseDto>> GetByTenantAsync(int companyId, int? statusId);
        Task<ManageRequestResponseDto> CreateAsync(int companyId, CreateManageRequestDto dto, System.Security.Claims.ClaimsPrincipal user);
    }

    public interface ICurrentTenantProvider
    {
        int CurrentCompanyId { get; }
    }
}
