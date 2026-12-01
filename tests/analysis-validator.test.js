
import test from "node:test";
import assert from "node:assert/strict";

import { validateAnalysis } from "../src/validators/analysis-validator.js";

// Análisis mínimo válido para nuestras pruebas.
function createValidAnalysis() {
    return {
        businessRules: [
            {
                id: "RN-001",
                classification: "explicit",
                evidence: "La consulta debe permitir ingresar un IMEI."
            }
        ],
        positiveScenarios: [],
        negativeScenarios: [],
        openQuestions: [],
        testCases: [
            {
                id: "TC-001",
                relatedRules: ["RN-001"],
                priorityReason: "Valida la funcionalidad principal.",
                expectedResultStatus: "defined",
                expectedResult: "El sistema devuelve información registral."
            }
        ]
    };
}

test("Debe aceptar un análisis sin inconsistencias", () => {
    const analysis = createValidAnalysis();

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
});

test("Debe detectar IDs duplicados", () => {
    const analysis = createValidAnalysis();

    analysis.testCases.push({
        ...analysis.testCases[0]
    });

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(
        result.errors.some(error => error.includes("ID duplicado"))
    );
});

test("Debe detectar reglas explícitas sin evidencia", () => {
    const analysis = createValidAnalysis();

    analysis.businessRules[0].evidence = "";

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(
        result.errors.some(error => error.includes("no tiene evidencia"))
    );
});

test("Debe detectar referencias a reglas inexistentes", () => {
    const analysis = createValidAnalysis();

    analysis.testCases[0].relatedRules = ["RN-999"];

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(
        result.errors.some(error => error.includes("regla inexistente"))
    );
});

test("Debe detectar casos sin justificación de prioridad", () => {
    const analysis = createValidAnalysis();

    analysis.testCases[0].priorityReason = "";

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(
        result.errors.some(error => error.includes("justificación de prioridad"))
    );
});

test("Debe detectar resultados definidos que están pendientes", () => {
    const analysis = createValidAnalysis();

    analysis.testCases[0].expectedResult =
        "Pendiente de definición funcional.";

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
});

test("Debe rechazar un expectedResult ausente con estado definido", () => {
    const analysis = createValidAnalysis();
    delete analysis.testCases[0].expectedResult;

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("marcado como definido")));
    assert.equal(Object.hasOwn(analysis.testCases[0], "expectedResult"), false);
});

test("Debe tratar un expectedResult no string como vacío con estado definido", () => {
    const analysis = createValidAnalysis();
    analysis.testCases[0].expectedResult = 42;

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("marcado como definido")));
    assert.equal(analysis.testCases[0].expectedResult, 42);
});

test("Debe tratar expectedResult ausente o no string como vacío con estado pendiente", () => {
    for (const expectedResult of [undefined, 42]) {
        const analysis = createValidAnalysis();
        analysis.testCases[0].expectedResultStatus = "pending";
        if (expectedResult === undefined) delete analysis.testCases[0].expectedResult;
        else analysis.testCases[0].expectedResult = expectedResult;

        const result = validateAnalysis(analysis);

        assert.equal(result.valid, false);
        assert.ok(result.errors.some(error => error.includes("marcado como pendiente")));
        if (expectedResult === undefined) {
            assert.equal(Object.hasOwn(analysis.testCases[0], "expectedResult"), false);
        } else {
            assert.equal(analysis.testCases[0].expectedResult, expectedResult);
        }
    }
});

test("Debe aceptar resultados esperados string válidos en estados defined y pending", () => {
    const analysis = createValidAnalysis();
    analysis.testCases.push({
        ...analysis.testCases[0],
        id: "TC-002",
        expectedResultStatus: "pending",
        expectedResult: "El comportamiento requiere confirmación funcional."
    });

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, []);
});

test("Debe aceptar las cinco colecciones obligatorias vacías", () => {
    const result = validateAnalysis({
        businessRules: [],
        positiveScenarios: [],
        negativeScenarios: [],
        testCases: [],
        openQuestions: []
    });

    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, []);
});

test("Debe rechazar colecciones obligatorias ausentes, nulas o que no sean arrays", () => {
    for (const collection of [
        "businessRules",
        "positiveScenarios",
        "negativeScenarios",
        "testCases",
        "openQuestions"
    ]) {
        for (const value of [undefined, null, {}]) {
            const analysis = {
                businessRules: [],
                positiveScenarios: [],
                negativeScenarios: [],
                testCases: [],
                openQuestions: []
            };
            if (value === undefined) delete analysis[collection];
            else analysis[collection] = value;

            const result = validateAnalysis(analysis);
            assert.equal(result.valid, false, `${collection} con valor ${String(value)}`);
            assert.ok(result.errors.some(error => error.includes(collection)));
        }
    }
});

test("Debe rechazar raíces array y manejar elementos malformados sin excepciones", () => {
    assert.equal(validateAnalysis([]).valid, false);

    const analysis = createValidAnalysis();
    analysis.businessRules.push(null);
    analysis.testCases.push(null);

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("businessRules")));
    assert.ok(result.errors.some(error => error.includes("testCases")));
    assert.ok(!result.errors.some(error => error.includes("regla inexistente: RN-001")));

    const missingRuleData = createValidAnalysis();
    missingRuleData.businessRules = [null];
    const missingRuleResult = validateAnalysis(missingRuleData);
    assert.ok(missingRuleResult.errors.some(error => error.includes("businessRules")));
    assert.ok(!missingRuleResult.errors.some(error => error.includes("regla inexistente")));
});

test("Debe exigir IDs string con contenido y conservar los valores al compararlos", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].id = "   ";
    analysis.testCases[0].id = 42;

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.equal(result.errors.filter(error => error.includes("ID válido")).length, 2);

    const distinctIds = createValidAnalysis();
    distinctIds.businessRules[0].id = " RN-001 ";
    distinctIds.testCases[0].relatedRules = ["RN-001"];
    assert.equal(validateAnalysis(distinctIds).valid, false);
    assert.ok(validateAnalysis(distinctIds).errors.some(error => error.includes("regla inexistente")));
});

test("Debe preservar la detección global de IDs duplicados entre colecciones", () => {
    const analysis = createValidAnalysis();
    analysis.positiveScenarios.push({ id: "RN-001" });

    const result = validateAnalysis(analysis);

    assert.ok(result.errors.some(error => error.includes("ID duplicado: RN-001")));
});

test("Debe exigir relatedRules como array de strings, permitiendo que esté vacío", () => {
    for (const invalidValue of [undefined, null, "RN-001", [42]]) {
        const analysis = createValidAnalysis();
        if (invalidValue === undefined) delete analysis.testCases[0].relatedRules;
        else analysis.testCases[0].relatedRules = invalidValue;

        const result = validateAnalysis(analysis);

        assert.equal(result.valid, false);
        assert.ok(result.errors.some(error => error.includes("relatedRules")));
    }

    const analysis = createValidAnalysis();
    analysis.testCases[0].relatedRules = [];
    assert.equal(validateAnalysis(analysis).valid, true);

    analysis.testCases[0].relatedRules = [42, "RN-999"];
    const malformedResult = validateAnalysis(analysis);
    assert.ok(malformedResult.errors.some(error => error.includes("relatedRules") && error.includes("strings")));
    assert.ok(!malformedResult.errors.some(error => error.includes("regla inexistente")));
});

test("Debe detectar referencias relatedRules duplicadas y referencias inexistentes", () => {
    const analysis = createValidAnalysis();
    analysis.testCases[0].relatedRules = ["RN-001", "RN-001", "RN-999"];

    const result = validateAnalysis(analysis);

    assert.ok(result.errors.some(error => error.includes("relatedRules duplicada")));
    assert.ok(result.errors.some(error => error.includes("regla inexistente: RN-999")));
});

test("Debe conservar la advertencia por evidencia ausente en reglas inferidas", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].classification = "inferred";
    analysis.businessRules[0].evidence = "   ";

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, true);
    assert.equal(result.warnings.length, 1);
    assert.ok(result.warnings[0].includes("es inferida"));
});
