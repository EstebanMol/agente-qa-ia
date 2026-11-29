import test from "node:test";
import assert from "node:assert/strict";
import OpenAI from "openai";
import { handleOpenAIError } from "../src/services/openai-error-handler.js";

test("debe traducir un error de autenticación", () => {
    const originalError = new OpenAI.AuthenticationError(401, {}, "Unauthorized", new Headers());

    assert.throws(
        () => handleOpenAIError(originalError),
        {
            message: "Error de autenticación con OpenAI. Verificá la API key.",
            cause: originalError
        }
    );
});

test("debe traducir un error de permisos", () => {
    const originalError = new OpenAI.PermissionDeniedError(403, {}, "Forbidden", new Headers());

    assert.throws(
        () => handleOpenAIError(originalError),
        {
            message: "OpenAI rechazó la solicitud por falta de permisos.",
            cause: originalError
        }
    );
});

test("debe traducir un error de límite de uso", () => {
    const originalError = new OpenAI.RateLimitError(429, {}, "Rate limit", new Headers());

    assert.throws(
        () => handleOpenAIError(originalError),
        {
            message: "Se alcanzó un límite de uso o cuota de OpenAI. Verificá los límites y la facturación.",
            cause: originalError
        }
    );
});

test("debe traducir un error de tiempo de espera", () => {
    const originalError = new OpenAI.APIConnectionTimeoutError();

    assert.throws(
        () => handleOpenAIError(originalError),
        {
            message: "La solicitud a OpenAI superó el tiempo de espera.",
            cause: originalError
        }
    );
});

test("debe traducir un error de conexión", () => {
    const originalError = new OpenAI.APIConnectionError({ message: "Connection failed" });

    assert.throws(
        () => handleOpenAIError(originalError),
        {
            message: "No se pudo establecer conexión con OpenAI.",
            cause: originalError
        }
    );
});

test("debe traducir un error interno de OpenAI", () => {
    const originalError = new OpenAI.InternalServerError(500, {}, "Internal error", new Headers());

    assert.throws(
        () => handleOpenAIError(originalError),
        {
            message: "OpenAI informó un error interno. Intentá nuevamente más tarde.",
            cause: originalError
        }
    );
});

test("debe propagar errores no contemplados sin modificarlos", () => {
    const originalError = new Error("Error inesperado");

    assert.throws(
        () => handleOpenAIError(originalError),
        (error) => error === originalError
    );
});