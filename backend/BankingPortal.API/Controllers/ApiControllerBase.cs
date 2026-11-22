using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace BankingPortal.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public abstract class ApiControllerBase : ControllerBase
{
    protected Guid CurrentUserId
    {
        get
        {
            var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(idClaim, out var id) ? id : Guid.Empty;
        }
    }

    protected string CurrentUserRole => User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    protected string CurrentUserEmail => User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
}
