import test from "node:test";
import assert from "node:assert/strict";
import { createOpenAIClient } from "../src/services/openai-client.js";

test("debe rechazar una API key ausente", () => {
    assert.throws(
        () => createOpenAIClient(undefined),
        {
            message: "Falta configurar OPENAI_API_KEY. Verificá el archivo .env."
        }
    );
});

test("debe rechazar una API key vacía", () => {
    assert.throws(
        () => createOpenAIClient(""),
        {
            message: "Falta configurar OPENAI_API_KEY. Verificá el archivo .env."
        }
    );
});

test("debe rechazar una API key con espacios", () => {
    assert.throws(
        () => createOpenAIClient("   "),
        {
            message: "Falta configurar OPENAI_API_KEY. Verificá el archivo .env."
        }
    );
});

test("debe crear un cliente con una API key válida", () => {
    const client = createOpenAIClient("sk-test-clave-ficticia");

    assert.ok(client);
    assert.equal(typeof client.responses.create, "function");
});