
import test from "node:test";
import assert from "node:assert/strict";

import { validateAnalysis as validateAnalysisImpl } from "../src/validators/analysis-validator.js";

const sourceRequirement = "La consulta debe permitir ingresar un IMEI.";

function validateAnalysis(analysis, requirement = sourceRequirement) {
    return validateAnalysisImpl(analysis, requirement);
}

// Análisis mínimo válido para nuestras pruebas.
function createValidAnalysis() {
    return {
        businessRules: [
            {
                id: "RN-001",
                classification: "explicit",
                evidence: [sourceRequirement],
                inferenceRationale: ""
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

    analysis.businessRules[0].evidence = [];

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(
        result.errors.some(error => error.includes("al menos una cita"))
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

test("Debe rechazar las tres colecciones de afirmaciones vacías y conservar métricas cero", () => {
    const result = validateAnalysis({
        businessRules: [],
        positiveScenarios: [],
        negativeScenarios: [],
        testCases: [],
        openQuestions: []
    });

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("no pueden estar todas vacías")));
    assert.deepEqual(result.evidenceMetrics, {
        totalExplicitClaims: 0,
        totalInferredClaims: 0,
        totalCitationsEvaluated: 0,
        verifiedCitations: 0,
        unmatchedCitations: 0,
        evidenceVerificationRate: 0,
        metricsStatus: "complete"
    });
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

test("Debe advertir sobre reglas inferidas con justificación", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].classification = "inferred";
    analysis.businessRules[0].evidence = [];
    analysis.businessRules[0].inferenceRationale = "Se deduce del flujo descrito.";

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, true);
    assert.equal(result.warnings.length, 1);
    assert.ok(result.warnings[0].includes("afirmación inferida"));
});

test("Debe validar la estructura de explicit e inferred en las tres colecciones", () => {
    for (const collection of ["businessRules", "positiveScenarios", "negativeScenarios"]) {
        const explicitAnalysis = createValidAnalysis();
        explicitAnalysis[collection].push({
            id: `${collection}-explicit`,
            classification: "explicit",
            evidence: [sourceRequirement],
            inferenceRationale: ""
        });
        assert.equal(validateAnalysis(explicitAnalysis).valid, true, `${collection} explicit`);

        const inferredAnalysis = createValidAnalysis();
        inferredAnalysis[collection].push({
            id: `${collection}-inferred`,
            classification: "inferred",
            evidence: [],
            inferenceRationale: "Se deduce del requerimiento."
        });
        const inferredResult = validateAnalysis(inferredAnalysis);
        assert.equal(inferredResult.valid, true, `${collection} inferred`);
        assert.equal(inferredResult.warnings.length, 1);
    }
});

test("Debe rechazar combinaciones inválidas de clasificación, evidence e inferenceRationale", () => {
    const invalidClaims = [
        { classification: "explicit", evidence: [], inferenceRationale: "" },
        { classification: "explicit", evidence: [sourceRequirement], inferenceRationale: "Supuesto." },
        { classification: "inferred", evidence: [sourceRequirement], inferenceRationale: "Supuesto." },
        { classification: "inferred", evidence: [], inferenceRationale: "  " }
    ];

    for (const claim of invalidClaims) {
        const analysis = createValidAnalysis();
        analysis.businessRules[0] = { id: "RN-001", ...claim };
        assert.equal(validateAnalysis(analysis).valid, false);
    }
});

test("Debe informar mixed de forma diferenciada y no reclasificarlo", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].classification = "mixed";

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("mixed no está permitida")));
    assert.ok(!result.errors.some(error => error.includes("clasificación desconocida")));
    assert.equal(result.evidenceMetrics.totalExplicitClaims, null);
    assert.equal(result.evidenceMetrics.totalInferredClaims, null);
});

test("Debe informar una clasificación desconocida distinta de mixed", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].classification = "other";

    const result = validateAnalysis(analysis);

    assert.ok(result.errors.some(error => error.includes("clasificación desconocida")));
    assert.ok(!result.errors.some(error => error.includes("mixed no está permitida")));
    assert.equal(result.evidenceMetrics.metricsStatus, "partial");
});

test("Debe verificar coincidencias aplicando solo la normalización aprobada", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = ["  LA\tCONSULTA\r\nDEBE   PERMITIR INGRESAR UN IMEI.  "];

    const result = validateAnalysis(analysis, `x ${sourceRequirement} y`);

    assert.equal(result.valid, true);
    assert.equal(result.evidenceMetrics.verifiedCitations, 1);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 0);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, 100);
});

test("Debe recortar de los extremos solo espacio ASCII, tab, CR y LF", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = [` \t\r\n${sourceRequirement}\r\n\t `];

    const result = validateAnalysis(analysis, sourceRequirement);

    assert.equal(result.evidenceMetrics.verifiedCitations, 1);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 0);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, 100);
});

test("Debe conservar NBSP y otros espacios Unicode en los extremos de la fuente y la cita", () => {
    for (const unicodeSpace of ["\u00A0", "\u1680", "\u2003", "\u3000"]) {
        const citationAnalysis = createValidAnalysis();
        citationAnalysis.businessRules[0].evidence = [
            `${unicodeSpace}${sourceRequirement}`
        ];

        const citationResult = validateAnalysis(citationAnalysis, sourceRequirement);
        assert.equal(citationResult.evidenceMetrics.verifiedCitations, 0);
        assert.equal(citationResult.evidenceMetrics.unmatchedCitations, 1);

        const sourceAnalysis = createValidAnalysis();
        sourceAnalysis.businessRules[0].evidence = [
            `${sourceRequirement}${unicodeSpace}`
        ];
        const sourceResult = validateAnalysis(
            sourceAnalysis,
            `${unicodeSpace}${sourceRequirement}`
        );
        assert.equal(sourceResult.evidenceMetrics.verifiedCitations, 0);
        assert.equal(sourceResult.evidenceMetrics.unmatchedCitations, 1);
    }
});

test("No debe verificar una cita si solo coincide al eliminar NBSP del extremo", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = [`${sourceRequirement}\u00A0`];

    const result = validateAnalysis(analysis, sourceRequirement);

    assert.equal(result.valid, false);
    assert.equal(result.evidenceMetrics.verifiedCitations, 0);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 1);
    assert.ok(result.errors.some(error => error.includes("no coincide con el requerimiento original")));
});

test("Debe verificar una cita completa cuando aparece más de una vez en la fuente", () => {
    const analysis = createValidAnalysis();

    const result = validateAnalysis(
        analysis,
        `${sourceRequirement} Otra frase. ${sourceRequirement}`
    );

    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 1);
    assert.equal(result.evidenceMetrics.verifiedCitations, 1);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 0);
});

test("Debe redondear evidenceVerificationRate a dos decimales", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = [
        sourceRequirement,
        "No aparece uno",
        "No aparece dos"
    ];

    const result = validateAnalysis(analysis);

    assert.equal(result.evidenceMetrics.evidenceVerificationRate, 33.33);
});

test("Debe normalizar Unicode a NFC y conservar las diferencias de acento y puntuación", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = ["Cafe\u0301"];
    const nfcResult = validateAnalysis(analysis, "Café disponible.");
    assert.equal(nfcResult.evidenceMetrics.verifiedCitations, 1);

    analysis.businessRules[0].evidence = ["Cafe"];
    const accentResult = validateAnalysis(analysis, "Café disponible.");
    assert.equal(accentResult.evidenceMetrics.unmatchedCitations, 1);

    analysis.businessRules[0].evidence = ["IMEI, válido"];
    const punctuationResult = validateAnalysis(analysis, "IMEI válido");
    assert.equal(punctuationResult.evidenceMetrics.unmatchedCitations, 1);
});

test("Debe contar no_match exclusivamente para citas válidas sin coincidencia", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = ["No aparece", " ", 42];

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 3);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 1);
    assert.equal(result.evidenceMetrics.verifiedCitations, 0);
    assert.ok(result.errors.some(error => error.includes("está vacía")));
    assert.ok(result.errors.some(error => error.includes("debe ser un string")));
});

test("Debe considerar duplicadas todas las citas equivalentes y no verificarlas", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = [
        sourceRequirement,
        ` ${sourceRequirement.toUpperCase()} `
    ];

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 2);
    assert.equal(result.evidenceMetrics.verifiedCitations, 0);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 0);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, 0);
    assert.equal(result.errors.filter(error => error.includes("duplicada después de normalizar")).length, 2);
});

test("Debe calcular métricas parciales por colecciones faltantes sin convertirlas en cero", () => {
    const analysis = createValidAnalysis();
    delete analysis.negativeScenarios;

    const result = validateAnalysis(analysis);

    assert.equal(result.evidenceMetrics.totalExplicitClaims, null);
    assert.equal(result.evidenceMetrics.totalInferredClaims, null);
    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, null);
    assert.equal(result.evidenceMetrics.verifiedCitations, null);
    assert.equal(result.evidenceMetrics.unmatchedCitations, null);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, null);
    assert.equal(result.evidenceMetrics.metricsStatus, "partial");
});

test("Debe marcar como parciales las métricas si una colección no es un array", () => {
    const analysis = createValidAnalysis();
    analysis.negativeScenarios = {};

    const result = validateAnalysis(analysis);

    assert.equal(result.evidenceMetrics.totalExplicitClaims, null);
    assert.equal(result.evidenceMetrics.totalInferredClaims, null);
    assert.equal(result.evidenceMetrics.metricsStatus, "partial");
});

test("Debe conservar conteos de afirmaciones si evidence explícita no es array", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = sourceRequirement;
    analysis.positiveScenarios.push({
        id: "EP-001",
        classification: "inferred",
        evidence: [],
        inferenceRationale: "Se deduce del requerimiento."
    });

    const result = validateAnalysis(analysis);

    assert.equal(result.evidenceMetrics.totalExplicitClaims, 1);
    assert.equal(result.evidenceMetrics.totalInferredClaims, 1);
    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, null);
    assert.equal(result.evidenceMetrics.verifiedCitations, null);
    assert.equal(result.evidenceMetrics.unmatchedCitations, null);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, null);
    assert.equal(result.evidenceMetrics.metricsStatus, "partial");
});

test("Debe contar entradas de tipo inválido como citas evaluadas", () => {
    const analysis = createValidAnalysis();
    analysis.businessRules[0].evidence = [sourceRequirement, null];

    const result = validateAnalysis(analysis);

    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 2);
    assert.equal(result.evidenceMetrics.verifiedCitations, 1);
    assert.equal(result.evidenceMetrics.unmatchedCitations, 0);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, 50);
    assert.equal(result.evidenceMetrics.metricsStatus, "complete");
});

test("Debe conservar conteos cuando la fuente es inválida y dejar nulas las métricas que dependen de ella", () => {
    const result = validateAnalysisImpl(createValidAnalysis(), "   ");

    assert.equal(result.valid, false);
    assert.equal(result.evidenceMetrics.totalExplicitClaims, 1);
    assert.equal(result.evidenceMetrics.totalInferredClaims, 0);
    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 1);
    assert.equal(result.evidenceMetrics.verifiedCitations, null);
    assert.equal(result.evidenceMetrics.unmatchedCitations, null);
    assert.equal(result.evidenceMetrics.evidenceVerificationRate, null);
    assert.equal(result.evidenceMetrics.metricsStatus, "partial");
});

test("Debe informar fuente ausente o de tipo inválido sin lanzar excepciones", () => {
    for (const requirement of [undefined, null, 42, ""]) {
        const result = validateAnalysisImpl(createValidAnalysis(), requirement);

        assert.equal(result.valid, false);
        assert.ok(result.errors.some(error => error.includes("requerimiento original")));
        assert.equal(result.evidenceMetrics.totalExplicitClaims, 1);
        assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 1);
        assert.equal(result.evidenceMetrics.verifiedCitations, null);
        assert.equal(result.evidenceMetrics.metricsStatus, "partial");
    }
});

test("Debe conservar las métricas textuales independientes de evidencia inválida en inferencias", () => {
    const analysis = createValidAnalysis();
    analysis.positiveScenarios.push({
        id: "EP-001",
        classification: "inferred",
        evidence: "incorrecto",
        inferenceRationale: "Se deduce del requerimiento."
    });

    const result = validateAnalysis(analysis);

    assert.equal(result.valid, false);
    assert.equal(result.evidenceMetrics.totalExplicitClaims, 1);
    assert.equal(result.evidenceMetrics.totalInferredClaims, 1);
    assert.equal(result.evidenceMetrics.totalCitationsEvaluated, 1);
    assert.equal(result.evidenceMetrics.verifiedCitations, 1);
    assert.equal(result.evidenceMetrics.metricsStatus, "complete");
});
