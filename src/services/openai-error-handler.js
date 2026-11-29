import OpenAI from "openai";

export function handleOpenAIError(error) {
    if (error instanceof OpenAI.AuthenticationError) {
        throw new Error(
            "Error de autenticación con OpenAI. Verificá la API key.",
            { cause: error }
        );
    }

    if (error instanceof OpenAI.PermissionDeniedError) {
        throw new Error(
            "OpenAI rechazó la solicitud por falta de permisos.",
            { cause: error }
        );
    }

    if (error instanceof OpenAI.RateLimitError) {
        throw new Error(
            "Se alcanzó un límite de uso o cuota de OpenAI. Verificá los límites y la facturación.",
            { cause: error }
        );
    }

    if (error instanceof OpenAI.APIConnectionTimeoutError) {
        throw new Error(
            "La solicitud a OpenAI superó el tiempo de espera.",
            { cause: error }
        );
    }

    if (error instanceof OpenAI.APIConnectionError) {
        throw new Error(
            "No se pudo establecer conexión con OpenAI.",
            { cause: error }
        );
    }

    if (error instanceof OpenAI.InternalServerError) {
        throw new Error(
            "OpenAI informó un error interno. Intentá nuevamente más tarde.",
            { cause: error }
        );
    }

    throw error;
}