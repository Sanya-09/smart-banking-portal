using System.Net;
using System.Text.Json;
using BankingPortal.Application.Common.Exceptions;

namespace BankingPortal.API.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var response = context.Response;
        response.ContentType = "application/json";

        var statusCode = HttpStatusCode.InternalServerError;
        object errorPayload;

        switch (exception)
        {
            case ValidationException valEx:
                statusCode = HttpStatusCode.BadRequest;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Validation Error",
                    message = valEx.Message,
                    errors = valEx.Errors
                };
                break;

            case NotFoundException notFoundEx:
                statusCode = HttpStatusCode.NotFound;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Not Found",
                    message = notFoundEx.Message
                };
                break;

            case UnauthorizedException unauthEx:
                statusCode = HttpStatusCode.Unauthorized;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Unauthorized",
                    message = unauthEx.Message
                };
                break;

            case ForbiddenException forbiddenEx:
                statusCode = HttpStatusCode.Forbidden;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Forbidden",
                    message = forbiddenEx.Message
                };
                break;

            case ConflictException conflictEx:
                statusCode = HttpStatusCode.Conflict;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Conflict",
                    message = conflictEx.Message
                };
                break;

            case AiConfigurationException configEx:
                statusCode = HttpStatusCode.ServiceUnavailable;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "AI Service Not Configured",
                    message = configEx.Message,
                    isConfigError = true
                };
                break;

            case AiProviderException providerEx:
                statusCode = (HttpStatusCode)providerEx.StatusCode;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "AI Provider Error",
                    message = providerEx.Message
                };
                break;

            case StorageException storageEx:
                _logger.LogError(storageEx, "Storage service exception occurred: {Message}", storageEx.Message);
                statusCode = HttpStatusCode.BadGateway;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Storage Service Error",
                    message = storageEx.Message
                };
                break;

            default:
                _logger.LogError(exception, "Unhandled exception occurred: {Message}", exception.Message);
                statusCode = HttpStatusCode.InternalServerError;
                errorPayload = new
                {
                    status = (int)statusCode,
                    title = "Internal Server Error",
                    message = "An unexpected error occurred while processing your request. Please try again later."
                };
                break;
        }

        response.StatusCode = (int)statusCode;
        return response.WriteAsync(JsonSerializer.Serialize(errorPayload, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        }));
    }
}
