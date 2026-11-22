namespace BankingPortal.Application.Common.Exceptions;

public class AiConfigurationException : Exception
{
    public AiConfigurationException(string message = "AI Assistant service is not configured. Please set 'AI:ApiKey' (or environment variable 'AI__ApiKey') to enable live AI capabilities.")
        : base(message)
    {
    }
}

public class AiProviderException : Exception
{
    public int StatusCode { get; }

    public AiProviderException(string message, int statusCode = 502, Exception? innerException = null)
        : base(message, innerException)
    {
        StatusCode = statusCode;
    }
}
