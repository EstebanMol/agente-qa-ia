import test from "node:test";
import assert from "node:assert/strict";
import { validateQaDesign } from "../src/validators/qa-validator.js";


// Análisis funcional simulado.
const functionalAnalysis = {
    businessRules: [
        { id: "RN-01", classification: "explicit" },
        { id: "RN-02", classification: "explicit" }
    ],
    positiveScenarios: [
        { id: "EP-01", classification: "explicit" }
    ],
    negativeScenarios: [
        { id: "EN-01", classification: "explicit" }
    ]
};

// Diseño de QA simulado.
const qaDesign = {
    coverage: {
    coveredRules: ["RN-01", "RN-02"],
    uncoveredRules: [],
    coverageObservations: [],
    coveredScenarios: ["EP-01", "EN-01"],
    uncoveredScenarios: [],
    scenarioCoverageObservations: []
    },
    testCases: [
        {
            id: "TC-01",
            priority: "high",
            priorityReason: "Valida una funcionalidad principal.",
            expectedResult: "El sistema devuelve la información solicitada.",
            expectedResultStatus: "defined",
            preconditions: ["El usuario está autorizado."],
            steps: ["Ingresar el IMEI.", "Ejecutar la consulta."],
            testData: [
                {
                    name: "IMEI",
                    value: "123456789012345",
                    status: "defined"
                }
            ],
            title: "Consultar IMEI con información disponible",
            objective: "Verificar que el sistema devuelva la información correspondiente al IMEI.",
            testType: "positive",
            designTechnique: "use_case",
            designTechniqueReason: "Se utiliza para validar el flujo completo de consulta desde la perspectiva del usuario.",
            relatedRules: ["RN-01"],
            relatedScenarios: ["EP-01"],
            classification: "confirmed"
            
        },
        {
            id: "TC-02",
            priority: "medium",
            priorityReason: "Valida un escenario alternativo.",
            expectedResult: "El sistema informa que no existe una sustracción vigente.",
            expectedResultStatus: "defined",
            preconditions: ["El usuario está autorizado."],
            steps: ["Ingresar un IMEI sin sustracción vigente."],
            testData: [
                {
                    name: "IMEI",
                    value: "987654321098765",
                    status: "defined"
                }
            ],
            title: "Consultar IMEI sin sustracción vigente",
            objective: "Verificar la respuesta del sistema cuando el IMEI no registra una sustracción vigente.",
            testType: "negative",
            designTechnique: "equivalence_partitioning",
            designTechniqueReason: "Se utiliza para verificar el comportamiento de una clase de equivalencia: IMEI sin sustracción vigente.",
            relatedRules: ["RN-02"],
            relatedScenarios: ["EN-01"],
            classification: "confirmed"
        }
    ]
};

test("Debe aceptar un diseño de QA sin inconsistencias", () => {

    const result = validateQaDesign(
        qaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
});

test("Debe calcular correctamente la preparación de casos listos para ejecución", () => {
    const result = validateQaDesign(
        qaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.total, 2);
    assert.equal(result.executionReadiness.ready, 2);
    assert.equal(result.executionReadiness.notReady, 0);
    assert.equal(result.executionReadiness.percentage, 100);

    assert.equal(
        result.executionReadiness.details[0].status,
        "ready"
    );

    assert.equal(
        result.executionReadiness.details[1].status,
        "ready"
    );
});

test("Debe identificar casos no preparados por tener datos pendientes", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].testData[0].status = "pending";
    incompleteQaDesign.testCases[0].testData[0].value = null;

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.total, 2);
    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "datos de prueba pendientes"
        )
    );
});

test("Debe identificar casos no preparados por tener pasos inválidos", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].steps[0] = "";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "pasos inválidos"
        )
    );
});

test("Debe identificar casos no preparados por tener precondiciones inválidas", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].preconditions[0] = "";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "precondiciones inválidas"
        )
    );
});

test("Debe identificar casos no preparados por tener datos de prueba inválidos", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].testData[0].name = "";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "datos de prueba inválidos"
        )
    );
});

test("Debe identificar casos no preparados por tener el resultado esperado vacío", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].expectedResult = "";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "resultado esperado pendiente"
        )
    );
});

test("Debe identificar casos no preparados por tener el resultado esperado pendiente", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].expectedResultStatus = "pending";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "resultado esperado pendiente"
        )
    );
});

test("Debe identificar casos no preparados por tener datos de ejemplo", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].testData[0].status = "example";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.ready, 1);
    assert.equal(result.executionReadiness.notReady, 1);
    assert.equal(result.executionReadiness.percentage, 50);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "datos de prueba de ejemplo por confirmar"
        )
    );
});

test("Debe calcular métricas de preparación cuando no hay casos de prueba", () => {
    const emptyQaDesign = structuredClone(qaDesign);

    emptyQaDesign.testCases = [];

    const result = validateQaDesign(
        emptyQaDesign,
        functionalAnalysis
    );

    assert.equal(result.executionReadiness.total, 0);
    assert.equal(result.executionReadiness.ready, 0);
    assert.equal(result.executionReadiness.notReady, 0);
    assert.equal(result.executionReadiness.percentage, 0);
    assert.deepEqual(result.executionReadiness.details, []);
});
test("Debe detectar IDs duplicados en los casos de prueba", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Provocar un ID duplicado.
    invalidQaDesign.testCases[1].id = "TC-01";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("IDs duplicados"))
    );
});

test("Debe detectar casos de prueba sin IDs válidos", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Provocar un ID de tipo incorrecto.
    invalidQaDesign.testCases[0].id = 123;

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("ID"))
    );
});


test("Debe detectar referencias a reglas inexistentes", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Introducir una referencia a una regla inexistente.
    invalidQaDesign.testCases[0].relatedRules.push("RN-99");

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("regla inexistente") &&
            error.includes("RN-99")
        )
    );
});

test("Debe detectar prioridades inválidas", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Introducir una prioridad no permitida.
    invalidQaDesign.testCases[0].priority = "urgent";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("prioridad inválida")
        )
    );
});

test("Debe detectar casos sin justificación de prioridad", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Eliminar la justificación de prioridad.
    invalidQaDesign.testCases[0].priorityReason = "";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("no tiene una justificación de prioridad")
        )
    );
});

test("Debe detectar resultados esperados definidos sin descripción", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Eliminar el resultado esperado.
    invalidQaDesign.testCases[0].expectedResult = "";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("resultado está definido")
        )
    );
});

test("Debe detectar reglas cubiertas sin casos de prueba asociados", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    // Eliminar la referencia a RN-02 de todos los casos.
    invalidQaDesign.testCases.forEach(testCase => {
        testCase.relatedRules = testCase.relatedRules.filter(
            ruleId => ruleId !== "RN-02"
        );
    });

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("RN-02") &&
            error.includes("no tiene casos de prueba asociados")
        )
    );
});

test("Debe detectar referencias a escenarios inexistentes", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].relatedScenarios.push("EP-99");

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("EP-99") &&
            error.includes("escenario inexistente")
        )
    );
});

test("Debe advertir cuando un caso tiene datos de prueba pendientes", () => {

    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].testData.push({
        name: "Estado del dispositivo",
        value: "Activo",
        status: "defined"
    });

    incompleteQaDesign.testCases[0].testData[0].status = "pending";
    incompleteQaDesign.testCases[0].testData[0].value = null;
    
    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("datos de prueba pendientes")
        )
    );
});

test("Debe advertir cuando el resultado esperado está pendiente", () => {

    const incompleteQaDesign = structuredClone(qaDesign);
    console.log(incompleteQaDesign.testCases[0].testData);

    incompleteQaDesign.testCases[0].expectedResultStatus = "pending";
    incompleteQaDesign.testCases[0].expectedResult = "";

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("resultado esperado")
        )
    );
});

test("Debe advertir cuando un caso no tiene pasos de ejecución", () => {

    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].steps = [];

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("pasos")
        )
    );
});

test("Debe advertir cuando un caso no tiene precondiciones", () => {

    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].preconditions = [];

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("precondiciones")
        )
    );
});

test("Debe detectar elementos inválidos en las precondiciones", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].preconditions.push(null);

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("preconditions"))
    );
});


test("Debe detectar datos de prueba sin nombres válidos", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].name = "";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("testData"))
    );
});


test("Debe detectar colecciones inválidas en el análisis funcional", () => {

    const invalidFunctionalAnalysis = structuredClone(functionalAnalysis);

    invalidFunctionalAnalysis.businessRules = {};

    const result = validateQaDesign(
        qaDesign,
        invalidFunctionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("businessRules")
        )
    );
});

test("Debe manejar elementos null en los escenarios del análisis funcional", () => {

    const invalidFunctionalAnalysis = structuredClone(functionalAnalysis);

    invalidFunctionalAnalysis.positiveScenarios = [
        null,
        ...invalidFunctionalAnalysis.positiveScenarios
    ];

    let result;

    assert.doesNotThrow(() => {
        result = validateQaDesign(
            qaDesign,
            invalidFunctionalAnalysis
        );
    });

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("positiveScenarios")
        )
    );
});

test("Debe manejar elementos null en los escenarios negativos del análisis funcional", () => {

    const invalidFunctionalAnalysis = structuredClone(functionalAnalysis);

    invalidFunctionalAnalysis.negativeScenarios = [
        null,
        ...invalidFunctionalAnalysis.negativeScenarios
    ];

    let result;

    assert.doesNotThrow(() => {
        result = validateQaDesign(
            qaDesign,
            invalidFunctionalAnalysis
        );
    });

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("negativeScenarios")
        )
    );
});

test("Debe detectar elementos inválidos en las reglas de negocio", () => {
    const invalidFunctionalAnalysis = structuredClone(functionalAnalysis);

    invalidFunctionalAnalysis.businessRules.push(null);

    const result = validateQaDesign(qaDesign, invalidFunctionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("businessRules")));
});

test("Debe detectar elementos inválidos en los casos de prueba", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases.push(null);

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("testCases")));
});

test("Debe detectar elementos inválidos en los datos de prueba", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData.push(null);

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("testData")));
});


test("Debe detectar elementos inválidos en los pasos de ejecución", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].steps.push(null);

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("steps")));
});


test("Debe detectar relatedRules con formato inválido", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].relatedRules = "RN-01";

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("relatedRules")));
});

test("Debe detectar coveredRules con formato inválido", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.coverage.coveredRules = "RN-01";

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("coveredRules")));
});

test("Debe detectar uncoveredRules con formato inválido", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.coverage.uncoveredRules = "RN-01";

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("uncoveredRules")));
});

test("Debe detectar elementos inválidos en coveredRules", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.coverage.coveredRules = [
        "RN-01",
        null,
        123,
        {}
    ];

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("coveredRules")));
});

test("Debe detectar elementos inválidos en uncoveredRules", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.coverage.uncoveredRules = [
        "RN-01",
        null,
        123,
        {}
    ];

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("uncoveredRules")));
});

test("Debe detectar reglas de negocio sin IDs válidos", () => {
    const invalidAnalysis = structuredClone(functionalAnalysis);

    invalidAnalysis.businessRules[0].id = 123;

    const result = validateQaDesign(qaDesign, invalidAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("businessRules")));
});

test("Debe detectar estados inválidos en los datos de prueba", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "invalid";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("status"))
    );
});

test("Debe detectar datos definidos sin valores válidos", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "defined";
    invalidQaDesign.testCases[0].testData[0].value = "";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("value"))
    );
});

test("Debe rechazar datos definidos con valor null", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "defined";
    invalidQaDesign.testCases[0].testData[0].value = null;

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("value inválido"))
    );
});

test("Debe aceptar datos pendientes con valor null y marcarlos como no listos", () => {
    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.testCases[0].testData[0].status = "pending";
    incompleteQaDesign.testCases[0].testData[0].value = null;

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.equal(
        result.executionReadiness.details[0].status,
        "notReady"
    );

    assert.ok(
        result.executionReadiness.details[0].missingElements.includes(
            "datos de prueba pendientes"
        )
    );
});

test("Debe rechazar datos de ejemplo con valor null", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "example";
    invalidQaDesign.testCases[0].testData[0].value = null;

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("value inválido para un dato de ejemplo")
        )
    );
});

test("Debe rechazar datos pendientes con un valor concreto", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "pending";
    invalidQaDesign.testCases[0].testData[0].value = "123456789012345";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("debe tener value null cuando su estado es pending")
        )
    );
});

test("Debe aceptar distintos tipos de valores en datos de prueba", () => {
    const validQaDesign = structuredClone(qaDesign);

    const testData = validQaDesign.testCases[0].testData;

    testData[0].value = "30123456";
    testData[0].status = "defined";

    testData.push(
        { name: "Cantidad", value: 12345, status: "defined" },
        { name: "Activo", value: false, status: "defined" },
        { name: "Usuario", value: { nombre: "Juan" }, status: "defined" },
        { name: "Códigos", value: [1, 2, 3], status: "defined" }
    );

    const result = validateQaDesign(
        validQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
});

test("Debe aceptar un objeto compartido por dos propiedades en el valor de testData", () => {
    const validQaDesign = structuredClone(qaDesign);
    const sharedObject = { codigo: "A-01" };
    validQaDesign.testCases[0].testData[0].value = {
        primero: sharedObject,
        segundo: sharedObject
    };

    const result = validateQaDesign(validQaDesign, functionalAnalysis);

    assert.equal(result.valid, true);
});

test("Debe aceptar un array compartido por dos propiedades en el valor de testData", () => {
    const validQaDesign = structuredClone(qaDesign);
    const sharedArray = ["A-01", "A-02"];
    validQaDesign.testCases[0].testData[0].value = {
        primero: sharedArray,
        segundo: sharedArray
    };

    const result = validateQaDesign(validQaDesign, functionalAnalysis);

    assert.equal(result.valid, true);
});

test("Debe rechazar una referencia circular directa en el valor de testData", () => {
    const invalidQaDesign = structuredClone(qaDesign);
    const circularObject = {};
    circularObject.self = circularObject;
    invalidQaDesign.testCases[0].testData[0].value = circularObject;

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error =>
        error.includes("tipo de value no permitido")
    ));
});

test("Debe rechazar una referencia circular indirecta en el valor de testData", () => {
    const invalidQaDesign = structuredClone(qaDesign);
    const firstObject = {};
    const secondObject = {};
    firstObject.next = secondObject;
    secondObject.next = firstObject;
    invalidQaDesign.testCases[0].testData[0].value = firstObject;

    const result = validateQaDesign(invalidQaDesign, functionalAnalysis);

    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error =>
        error.includes("tipo de value no permitido")
    ));
});

test("Debe aceptar referencias compartidas junto con objetos independientes sin ciclos", () => {
    const validQaDesign = structuredClone(qaDesign);
    const sharedObject = { codigo: "A-01" };
    validQaDesign.testCases[0].testData[0].value = {
        primero: sharedObject,
        segundo: sharedObject,
        independiente: { codigo: "B-02" }
    };

    const result = validateQaDesign(validQaDesign, functionalAnalysis);

    assert.equal(result.valid, true);
});

test("Debe aceptar objetos y arrays vacíos en datos de prueba definidos y de ejemplo", () => {
    const validQaDesign = structuredClone(qaDesign);
    const testData = validQaDesign.testCases[0].testData;

    testData.push(
        { name: "Objeto definido", value: {}, status: "defined" },
        { name: "Array definido", value: [], status: "defined" },
        { name: "Objeto de ejemplo", value: {}, status: "example" },
        { name: "Array de ejemplo", value: [], status: "example" }
    );

    const result = validateQaDesign(validQaDesign, functionalAnalysis);

    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
});

test("Debe detectar tipos de valores no permitidos en datos de prueba", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "defined";
    invalidQaDesign.testCases[0].testData[0].value = new Date();

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("value"))
    );
});

test("Debe detectar números no válidos en los datos de prueba", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "defined";
    invalidQaDesign.testCases[0].testData[0].value = NaN;

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("value"))
    );
});

test("Debe detectar valores no válidos dentro de objetos y arrays", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "defined";
    invalidQaDesign.testCases[0].testData[0].value = {
        importe: 100,
        detalles: {
            descuento: Infinity
        },
        codigos: [1, 2, NaN]
    };

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error => error.includes("value"))
    );
});

test("Debe detectar reglas no cubiertas que tienen casos de prueba asociados", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    // Buscar un caso que tenga al menos una regla relacionada.
    const testCase = invalidQaDesign.testCases.find(
        testCase => testCase.relatedRules.length > 0
    );

    const ruleId = testCase.relatedRules[0];

    // Declarar esa regla como no cubierta.
    invalidQaDesign.coverage.coveredRules =
        invalidQaDesign.coverage.coveredRules.filter(
            id => id !== ruleId
        );

    invalidQaDesign.coverage.uncoveredRules.push(ruleId);

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("no cubierta") &&
            error.includes(ruleId)
        )
    );
});

test("Debe detectar técnicas incompatibles con pruebas de valores límite", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testType = "boundary";
    invalidQaDesign.testCases[0].designTechnique = "use_case";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("boundary") &&
            error.includes("designTechnique")
        )
    );
});

test("Debe detectar pruebas boundary sin datos de prueba", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testType = "boundary";
    invalidQaDesign.testCases[0].designTechnique =
        "boundary_value_analysis";

    invalidQaDesign.testCases[0].testData = [];

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("boundary") &&
            error.includes("testData")
        )
    );
});

test("Debe advertir cuando todos los datos de prueba están pendientes", () => {
    const invalidQaDesign = structuredClone(qaDesign);

    const testCase = invalidQaDesign.testCases[0];

    testCase.testData.forEach(testData => {
        testData.status = "pending";
        testData.value = null;
    });

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes(testCase.id) &&
            warning.includes("todos") 
        )
    );

    assert.ok(
    !result.warnings.some(warning =>
        warning.includes("requiere completar datos de prueba pendientes")
    )
    );
});

test("Debe detectar análisis de valores límite en pruebas que no son boundary", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    const testCase = invalidQaDesign.testCases[0];

    testCase.testType = "positive";
    testCase.designTechnique = "boundary_value_analysis";

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes(testCase.id) &&
            error.includes("boundary")
        )
    );
});

test("Debe aceptar casos positive sin escenarios relacionados", () => {

    const qaDesignWithoutPositiveScenario = structuredClone(qaDesign);
    const testCase = qaDesignWithoutPositiveScenario.testCases.find(
        testCase => testCase.id === "TC-01"
    );

    testCase.testType = "positive";
    testCase.relatedScenarios = [];
    qaDesignWithoutPositiveScenario.coverage.coveredScenarios =
        qaDesignWithoutPositiveScenario.coverage.coveredScenarios.filter(
            scenarioId => scenarioId !== "EP-01"
        );
    qaDesignWithoutPositiveScenario.coverage.uncoveredScenarios.push("EP-01");

    const result = validateQaDesign(
        qaDesignWithoutPositiveScenario,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
});

test("Debe aceptar casos negative sin escenarios relacionados", () => {

    const qaDesignWithoutNegativeScenario = structuredClone(qaDesign);
    const testCase = qaDesignWithoutNegativeScenario.testCases.find(
        testCase => testCase.id === "TC-02"
    );

    testCase.testType = "negative";
    testCase.relatedScenarios = [];
    qaDesignWithoutNegativeScenario.coverage.coveredScenarios =
        qaDesignWithoutNegativeScenario.coverage.coveredScenarios.filter(
            scenarioId => scenarioId !== "EN-01"
        );
    qaDesignWithoutNegativeScenario.coverage.uncoveredScenarios.push("EN-01");

    const result = validateQaDesign(
        qaDesignWithoutNegativeScenario,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
});

test("Debe detectar escenarios cubiertos sin casos de prueba asociados", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.coverage.coveredScenarios = ["EP-01"];
    invalidQaDesign.testCases.forEach(testCase => {
        testCase.relatedScenarios = [];
    });

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("EP-01") &&
            error.includes("cubierto") &&
            error.includes("casos de prueba asociados")
        )
    );
});

test("Debe detectar escenarios no cubiertos con casos de prueba asociados", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.coverage.coveredScenarios = ["EN-01"];
    invalidQaDesign.coverage.uncoveredScenarios = ["EP-01"];

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("EP-01") &&
            error.includes("no cubierto") &&
            error.includes("casos de prueba asociados")
        )
    );
});

test("Debe advertir cuando un escenario no está clasificado en la cobertura", () => {

    const incompleteQaDesign = structuredClone(qaDesign);

    incompleteQaDesign.coverage.coveredScenarios = ["EP-01"];
    incompleteQaDesign.coverage.uncoveredScenarios = [];

    const result = validateQaDesign(
        incompleteQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("EN-01") &&
            warning.includes("cobertura")
        )
    );
});

test("Debe aceptar valores de ejemplo válidos y advertir que requieren confirmación", () => {

    const exampleQaDesign = structuredClone(qaDesign);

    exampleQaDesign.testCases[0].testData[0].status = "example";

    const result = validateQaDesign(
        exampleQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("datos de prueba") &&
            warning.includes("ejemplos")
        )
    );
});

test("Debe detectar valores no permitidos en datos pendientes", () => {

    const invalidQaDesign = structuredClone(qaDesign);

    invalidQaDesign.testCases[0].testData[0].status = "pending";
    invalidQaDesign.testCases[0].testData[0].value = NaN;

    const result = validateQaDesign(
        invalidQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("tipo de value no permitido")
        )
    );
});

test("Debe advertir cuando todos los datos de prueba son ejemplos", () => {

    const exampleQaDesign = structuredClone(qaDesign);

    exampleQaDesign.testCases.forEach(testCase => {
        testCase.testData.forEach(data => {
            data.status = "example";
        });
    });

    const result = validateQaDesign(
        exampleQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("todos los datos de prueba son ejemplos")
        )
    );
});

test("Debe advertir cuando hay datos definidos y datos de ejemplo", () => {

    const mixedQaDesign = structuredClone(qaDesign);

    mixedQaDesign.testCases[0].testData.push({
        name: "IMEI alternativo",
        value: "111111111111111",
        status: "example"
    });

    const result = validateQaDesign(
        mixedQaDesign,
        functionalAnalysis
    );

    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);

    assert.ok(
        result.warnings.some(warning =>
            warning.includes("datos de prueba de ejemplo por confirmar")
        )
    );
});


test("Debe detectar IDs duplicados en las reglas de negocio", () => {
    const invalidAnalysis = structuredClone(functionalAnalysis);

    invalidAnalysis.businessRules.push({ id: "RN-01" });

    const result = validateQaDesign(qaDesign, invalidAnalysis);

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("businessRules") &&
            error.includes("RN-01") &&
            error.includes("duplicado")
        )
    );
});

test("Debe detectar IDs duplicados en los escenarios positivos", () => {
    const invalidAnalysis = structuredClone(functionalAnalysis);

    invalidAnalysis.positiveScenarios.push({ id: "EP-01" });

    const result = validateQaDesign(qaDesign, invalidAnalysis);

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("positiveScenarios") &&
            error.includes("EP-01") &&
            error.includes("duplicado")
        )
    );
});

test("Debe detectar IDs duplicados entre escenarios positivos y negativos", () => {
    const invalidAnalysis = structuredClone(functionalAnalysis);

    invalidAnalysis.negativeScenarios[0].id = "EP-01";

    const result = validateQaDesign(qaDesign, invalidAnalysis);

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("EP-01") &&
            error.includes("duplicado")
        )
    );
});

test("Debe detectar reglas relacionadas duplicadas en un caso de prueba", () => {
    const invalidDesign = structuredClone(qaDesign);

    invalidDesign.testCases[0].relatedRules.push("RN-01");

    const result = validateQaDesign(invalidDesign, functionalAnalysis);

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("relatedRules") &&
            error.includes("RN-01") &&
            error.includes("duplicado")
        )
    );
});

test("Debe detectar escenarios relacionados duplicados en un caso de prueba", () => {
    const invalidDesign = structuredClone(qaDesign);

    invalidDesign.testCases[0].relatedScenarios.push("EP-01");

    const result = validateQaDesign(invalidDesign, functionalAnalysis);

    assert.equal(result.valid, false);

    assert.ok(
        result.errors.some(error =>
            error.includes("relatedScenarios") &&
            error.includes("EP-01") &&
            error.includes("duplicado")
        )
    );
});

test("Debe derivar confirmed con fuentes explícitas e inferred con fuentes inferidas o mixtas", () => {
    const explicitResult = validateQaDesign(qaDesign, functionalAnalysis);
    assert.equal(explicitResult.valid, true);

    const inferredAnalysis = structuredClone(functionalAnalysis);
    inferredAnalysis.businessRules[0].classification = "inferred";
    const inferredDesign = structuredClone(qaDesign);
    inferredDesign.testCases[0].classification = "inferred";
    assert.equal(validateQaDesign(inferredDesign, inferredAnalysis).valid, true);

    const mixedAnalysis = structuredClone(functionalAnalysis);
    mixedAnalysis.positiveScenarios[0].classification = "inferred";
    const mixedDesign = structuredClone(qaDesign);
    mixedDesign.testCases[0].classification = "inferred";
    assert.equal(validateQaDesign(mixedDesign, mixedAnalysis).valid, true);
});

test("Debe rechazar clasificación que no coincide con las fuentes", () => {
    const mismatch = structuredClone(qaDesign);
    mismatch.testCases[0].classification = "inferred";
    const mismatchResult = validateQaDesign(mismatch, functionalAnalysis);
    assert.equal(mismatchResult.valid, false);
    assert.ok(mismatchResult.errors.some(error => error.includes("classification")));
});

test("Debe rechazar casos sin referencias", () => {
    const noReferences = structuredClone(qaDesign);
    noReferences.testCases[0].relatedRules = [];
    noReferences.testCases[0].relatedScenarios = [];
    noReferences.testCases[0].testType = "other";
    noReferences.coverage.coveredRules = ["RN-02"];
    noReferences.coverage.uncoveredRules = ["RN-01"];
    noReferences.coverage.coveredScenarios = ["EN-01"];
    noReferences.coverage.uncoveredScenarios = ["EP-01"];
    const noReferencesResult = validateQaDesign(noReferences, functionalAnalysis);
    assert.equal(noReferencesResult.valid, false);
    assert.ok(noReferencesResult.errors.some(error =>
        error.includes("TC-01") &&
        error.includes("al menos una referencia total entre relatedRules y relatedScenarios")
    ));
});

test("Debe rechazar fuentes existentes sin clasificación válida", () => {
    const invalidAnalysis = structuredClone(functionalAnalysis);
    delete invalidAnalysis.businessRules[0].classification;
    const result = validateQaDesign(qaDesign, invalidAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("classification")));
});

test("Debe diagnosticar referencias mal formadas sin lanzar excepciones", () => {
    for (const malformed of [null, 42, { id: "RN-01" }]) {
        const invalidDesign = structuredClone(qaDesign);
        invalidDesign.testCases[0].relatedRules = malformed;
        assert.doesNotThrow(() => {
            const result = validateQaDesign(invalidDesign, functionalAnalysis);
            assert.equal(result.valid, false);
            assert.ok(result.errors.some(error => error.includes("relatedRules")));
        });
    }
});

test("Debe detectar duplicados inexistentes en ambas colecciones", () => {
    const invalidDesign = structuredClone(qaDesign);
    invalidDesign.testCases[0].relatedRules = ["RN-99", "RN-99"];
    invalidDesign.testCases[0].relatedScenarios = ["EP-99", "EP-99"];

    const result = validateQaDesign(invalidDesign, functionalAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("regla inexistente (RN-99)")));
    assert.ok(result.errors.some(error => error.includes("escenario inexistente (EP-99)")));
    assert.ok(result.errors.some(error => error.includes("RN-99") && error.includes("duplicado en relatedRules")));
    assert.ok(result.errors.some(error => error.includes("EP-99") && error.includes("duplicado en relatedScenarios")));
});

test("Debe exigir una referencia existente cuando todas las referencias son inexistentes", () => {
    const invalidDesign = structuredClone(qaDesign);
    invalidDesign.testCases[0].testType = "other";
    invalidDesign.testCases[0].relatedRules = ["RN-99"];
    invalidDesign.testCases[0].relatedScenarios = ["EP-99"];

    const result = validateQaDesign(invalidDesign, functionalAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error =>
        error.includes("TC-01") &&
        error.includes("al menos una referencia total entre relatedRules y relatedScenarios")
    ));
});

test("No debe derivar classification si una colección no es un array", () => {
    const invalidDesign = structuredClone(qaDesign);
    invalidDesign.testCases[0].classification = "inferred";
    invalidDesign.testCases[0].relatedRules = "RN-01";

    const result = validateQaDesign(invalidDesign, functionalAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("relatedRules debe ser un array")));
    assert.ok(!result.errors.some(error => error.includes("classification debe ser")));
});

test("No debe derivar classification si hay una referencia malformada junto con una válida", () => {
    const invalidDesign = structuredClone(qaDesign);
    invalidDesign.testCases[0].classification = "inferred";
    invalidDesign.testCases[0].relatedRules = ["RN-01", null];

    const result = validateQaDesign(invalidDesign, functionalAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("elemento inválido en relatedRules")));
    assert.ok(!result.errors.some(error => error.includes("classification debe ser")));
});

test("No debe derivar classification si hay una referencia duplicada junto con otra válida", () => {
    const invalidDesign = structuredClone(qaDesign);
    invalidDesign.testCases[0].classification = "inferred";
    invalidDesign.testCases[0].relatedRules = ["RN-01", "RN-01"];

    const result = validateQaDesign(invalidDesign, functionalAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("RN-01") && error.includes("duplicado en relatedRules")));
    assert.ok(!result.errors.some(error => error.includes("classification debe ser")));
});

test("No debe derivar classification si hay una referencia inexistente junto con otra válida", () => {
    const invalidDesign = structuredClone(qaDesign);
    invalidDesign.testCases[0].classification = "inferred";
    invalidDesign.testCases[0].relatedRules = ["RN-01", "RN-99"];

    const result = validateQaDesign(invalidDesign, functionalAnalysis);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes("regla inexistente (RN-99)")));
    assert.ok(!result.errors.some(error => error.includes("classification debe ser")));
});

test("Debe calcular correctamente la cobertura efectiva de reglas y escenarios", () => {
  const result = validateQaDesign(qaDesign, functionalAnalysis);

  assert.deepEqual(result.effectiveRulesCoverage, {
    total: 2,
    covered: 2,
    uncovered: 0,
    percentage: 100,
  });

  assert.deepEqual(result.effectiveScenariosCoverage, {
    total: 2,
    covered: 2,
    uncovered: 0,
    percentage: 100,
  });
});

test("Debe calcular correctamente la cobertura efectiva parcial", () => {
  const partialQaDesign = structuredClone(qaDesign);

  // Quitar las referencias a la segunda regla y al segundo escenario.
  partialQaDesign.testCases[1].relatedRules = [];
  partialQaDesign.testCases[1].relatedScenarios = [];

  const result = validateQaDesign(
    partialQaDesign,
    functionalAnalysis,
  );

  assert.deepEqual(result.effectiveRulesCoverage, {
    total: 2,
    covered: 1,
    uncovered: 1,
    percentage: 50,
  });

  assert.deepEqual(result.effectiveScenariosCoverage, {
    total: 2,
    covered: 1,
    uncovered: 1,
    percentage: 50,
  });
});

test("No debe contar referencias inexistentes en la cobertura efectiva", () => {
  const invalidQaDesign = structuredClone(qaDesign);

  // Reemplazar una referencia válida por una inexistente.
  invalidQaDesign.testCases[0].relatedRules = ["RN-99"];
  invalidQaDesign.testCases[0].relatedScenarios = ["EP-99"];

  const result = validateQaDesign(
    invalidQaDesign,
    functionalAnalysis,
  );

  assert.deepEqual(result.effectiveRulesCoverage, {
    total: 2,
    covered: 1,
    uncovered: 1,
    percentage: 50,
  });

  assert.deepEqual(result.effectiveScenariosCoverage, {
    total: 2,
    covered: 1,
    uncovered: 1,
    percentage: 50,
  });
});
