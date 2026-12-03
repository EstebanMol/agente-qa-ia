import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

const functionalAnalysis = ({ invalid = false } = {}) => ({
    functionalObjective: "Consultar la información asociada a un IMEI.",
    actors: {
        users: [],
        systems: [],
        organizations: []
    },
    functionalFlow: [],
    businessRules: [
        {
            id: "RN-01",
            description: "El sistema debe permitir consultar pedidos existentes.",
            classification: "explicit",
            evidence: invalid ? [] : ["El sistema debe permitir consultar"],
            inferenceRationale: ""
        }
    ],
    validations: [],
    positiveScenarios: [],
    negativeScenarios: [],
    testCases: [],
    openQuestions: [],
    risks: []
});

const qaDesign = ({ coveredRules = [], uncoveredRules = ["RN-01"], testCases = [] } = {}) => ({
    summary: "Diseño QA de integración.",
    coverage: {
        coveredRules,
        uncoveredRules,
        coverageObservations: [],
        coveredScenarios: [],
        uncoveredScenarios: [],
        scenarioCoverageObservations: []
    },
    testCases,
    openQuestions: [],
    risks: []
});

function responseWithText(text, status = "completed") {
    return {
        id: "resp_test",
        object: "response",
        created_at: 1,
        status,
        model: "gpt-5.5",
        ...(status === "incomplete"
            ? { incomplete_details: { reason: "max_output_tokens" } }
            : {}),
        output: status === "completed"
            ? [{
                id: "msg_test",
                type: "message",
                role: "assistant",
                status: "completed",
                content: [{ type: "output_text", text, annotations: [] }]
            }]
            : []
    };
}

function jsonResponse(value) {
    return { body: responseWithText(JSON.stringify(value)) };
}

async function startOpenAIMock(replies) {
    const requests = [];
    const server = createServer(async (request, response) => {
        let body = "";
        for await (const chunk of request) body += chunk;

        requests.push({
            url: request.url,
            body: body ? JSON.parse(body) : null
        });

        if (request.url !== "/v1/responses") {
            response.writeHead(404, { "content-type": "application/json" });
            response.end(JSON.stringify({ error: { message: "Unexpected path" } }));
            return;
        }

        const reply = replies[requests.length - 1];
        if (!reply) {
            response.writeHead(500, { "content-type": "application/json" });
            response.end(JSON.stringify({ error: { message: "Unexpected extra request" } }));
            return;
        }

        response.writeHead(reply.statusCode ?? 200, {
            "content-type": "application/json"
        });
        response.end(JSON.stringify(reply.body));
    });

    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });

    return {
        requests,
        baseURL: `http://127.0.0.1:${server.address().port}/v1`,
        close: () => new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        })
    };
}

function runApplication(baseURL, { preload } = {}) {
    return new Promise((resolve, reject) => {
        const args = preload
            ? ["--import", preload, "src/index.js"]
            : ["src/index.js"];
        const child = spawn(process.execPath, args, {
            cwd: projectRoot,
            env: {
                ...process.env,
                OPENAI_API_KEY: "sk-test-local-only",
                OPENAI_BASE_URL: baseURL
            },
            stdio: ["ignore", "pipe", "pipe"]
        });

        let stdout = "";
        let stderr = "";
        const timeout = setTimeout(() => child.kill(), 20000);

        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");
        child.stdout.on("data", chunk => { stdout += chunk; });
        child.stderr.on("data", chunk => { stderr += chunk; });
        child.once("error", error => {
            clearTimeout(timeout);
            reject(error);
        });
        child.once("close", (code, signal) => {
            clearTimeout(timeout);
            resolve({ code, signal, stdout, stderr });
        });
    });
}

async function runWithMock(replies, assertions, runOptions) {
    const mock = await startOpenAIMock(replies);
    try {
        const result = await runApplication(mock.baseURL, runOptions);
        await assertions(result, mock.requests);
    } finally {
        await mock.close();
    }
}

test("OPENAI_BASE_URL redirige el proceso completo al servidor local", { timeout: 30000 }, async () => {
    await runWithMock([
        jsonResponse(functionalAnalysis()),
        jsonResponse(qaDesign())
    ], (result, requests) => {
        assert.equal(result.code, 0, result.stderr);
        assert.equal(result.signal, null);
        assert.equal(requests.length, 2);
        assert.ok(requests.every(request => request.url === "/v1/responses"));
        assert.match(result.stdout, /MÉTRICAS DE EVIDENCIA/);
        assert.match(result.stdout, /Citas verificadas: 1/);
        assert.match(result.stdout, /Procesamiento finalizado correctamente/);
    });
});

test("análisis funcional inválido termina con 1 y no invoca al agente QA", { timeout: 30000 }, async () => {
    await runWithMock([
        jsonResponse(functionalAnalysis({ invalid: true }))
    ], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stdout, /Estado: CON ERRORES/);
        assert.match(result.stderr, /El análisis funcional contiene errores/);
        assert.doesNotMatch(result.stdout, /=== AGENTE DE QA ===/);
        assert.equal(requests.length, 1);
    });
});

test("diseño QA inválido termina con 1 y no anuncia finalización exitosa", { timeout: 30000 }, async () => {
    await runWithMock([
        jsonResponse(functionalAnalysis()),
        jsonResponse(qaDesign({ coveredRules: ["RN-01"], uncoveredRules: [] }))
    ], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stdout, /VALIDACION DEL DISEÑO DE QA/);
        assert.match(result.stderr, /El diseño de QA contiene errores/);
        assert.doesNotMatch(result.stdout, /Procesamiento finalizado correctamente/);
        assert.equal(requests.length, 2);
    });
});

test("error de autenticación de OpenAI termina con 1 y conserva el mensaje", { timeout: 30000 }, async () => {
    await runWithMock([{
        statusCode: 401,
        body: {
            error: {
                message: "Invalid test API key",
                type: "invalid_request_error",
                code: "invalid_api_key",
                param: null
            }
        }
    }], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stderr, /Error de autenticación con OpenAI/);
        assert.equal(requests.length, 1);
    });
});

test("respuesta incompleta de OpenAI termina con 1", { timeout: 30000 }, async () => {
    await runWithMock([
        { body: responseWithText("{}", "incomplete") }
    ], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stderr, /La respuesta de OpenAI no se completó/);
        assert.equal(requests.length, 1);
    });
});

test("JSON inválido de OpenAI termina con 1", { timeout: 30000 }, async () => {
    await runWithMock([
        { body: responseWithText("esto no es JSON") }
    ], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stderr, /No se pudo interpretar la respuesta JSON/);
        assert.equal(requests.length, 1);
    });
});

test("excepción inesperada durante la normalización termina con 1", { timeout: 30000 }, async () => {
    const duplicateKeyValue = {
        kind: "object",
        entries: [
            { key: "duplicada", value: "uno" },
            { key: "duplicada", value: "dos" }
        ]
    };
    const unexpectedQaDesign = qaDesign({
        coveredRules: ["RN-01"],
        uncoveredRules: [],
        testCases: [{
            id: "TC-01",
            title: "Caso con estructura JSON no normalizable",
            objective: "Provocar el error del normalizador.",
            testType: "other",
            designTechnique: "not_applicable",
            designTechniqueReason: "Caso de integración del límite de error.",
            preconditions: [],
            testData: [{ name: "payload", value: duplicateKeyValue, status: "defined" }],
            steps: [],
            expectedResult: "El caso alcanza el normalizador.",
            expectedResultStatus: "defined",
            priority: "low",
            priorityReason: "Ejercicio técnico del flujo.",
            relatedRules: ["RN-01"],
            relatedScenarios: [],
            classification: "confirmed",
            observations: []
        }]
    });

    await runWithMock([
        jsonResponse(functionalAnalysis()),
        jsonResponse(unexpectedQaDesign)
    ], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stderr, /La propiedad "duplicada" está duplicada/);
        assert.equal(requests.length, 2);
        assert.doesNotMatch(result.stdout, /Procesamiento finalizado correctamente/);
    });
});

test("maneja con código 1 una excepción lanzada sin message ni code", { timeout: 30000 }, async () => {
    const preload = new URL("./throw-plain-object-preload.mjs", import.meta.url).href;

    await runWithMock([], (result, requests) => {
        assert.equal(result.code, 1);
        assert.match(result.stderr, /Se produjo un error inesperado/);
        assert.equal(requests.length, 0);
    }, { preload });
});
