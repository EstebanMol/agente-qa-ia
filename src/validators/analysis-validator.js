
export function validateAnalysis(analysis) {
    const errors = [];
    const warnings = [];

    if (!analysis || typeof analysis !== "object" || Array.isArray(analysis)) {
        return {
            valid: false,
            errors: ["El análisis no existe o no es un objeto válido."],
            warnings
        };
    }

    const collections = [
        "businessRules",
        "positiveScenarios",
        "negativeScenarios",
        "testCases",
        "openQuestions"
    ];
    const validCollections = {};

    for (const collectionName of collections) {
        const items = analysis[collectionName];
        if (!Array.isArray(items)) {
            errors.push(`La colección ${collectionName} debe existir y ser un array.`);
            validCollections[collectionName] = [];
            continue;
        }

        validCollections[collectionName] = items.filter((item, index) => {
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                errors.push(`El elemento ${index + 1} de ${collectionName} debe ser un objeto.`);
                return false;
            }
            return true;
        });
    }

    const registeredIds = new Set();

    for (const collectionName of collections) {
        for (const item of validCollections[collectionName]) {
            if (typeof item.id !== "string" || !item.id.trim()) {
                errors.push(`Existe un elemento sin ID válido en ${collectionName}.`);
                continue;
            }

            // El trim valida contenido, pero no altera el valor comparado ni registrado.
            if (registeredIds.has(item.id)) {
                errors.push(`ID duplicado: ${item.id}`);
            } else {
                registeredIds.add(item.id);
            }
        }
    }

    for (const rule of validCollections.businessRules) {
        const ruleLabel = typeof rule.id === "string" && rule.id.trim()
            ? rule.id
            : "sin ID válido";
        const hasEvidence = typeof rule.evidence === "string" && rule.evidence.trim().length > 0;

        if (rule.classification === "explicit" && !hasEvidence) {
            errors.push(`La regla ${ruleLabel} está clasificada como explícita, pero no tiene evidencia.`);
        }

        if (rule.classification === "inferred" && !hasEvidence) {
            warnings.push(`La regla ${ruleLabel} es inferida y no tiene evidencia o justificación.`);
        }
    }

    const businessRules = validCollections.businessRules;
    const ruleIds = new Set(
        businessRules
            .filter(rule => typeof rule.id === "string" && rule.id.trim())
            .map(rule => rule.id)
    );
    const canValidateRuleReferences = businessRules.every(
        rule => typeof rule.id === "string" && rule.id.trim()
    ) && Array.isArray(analysis.businessRules) &&
        validCollections.businessRules.length === analysis.businessRules.length;

    for (const testCase of validCollections.testCases) {
        if (!Array.isArray(testCase.relatedRules)) {
            errors.push(`El campo relatedRules del caso ${testCase.id ?? "sin ID válido"} debe existir y ser un array de strings.`);
            continue;
        }

        if (!testCase.relatedRules.every(relatedRule => typeof relatedRule === "string")) {
            errors.push(`El campo relatedRules del caso ${testCase.id ?? "sin ID válido"} debe contener solo strings.`);
            continue;
        }

        const seenRelatedRules = new Set();
        for (const relatedRule of testCase.relatedRules) {
            if (seenRelatedRules.has(relatedRule)) {
                errors.push(`El caso ${testCase.id ?? "sin ID válido"} tiene una referencia relatedRules duplicada: ${relatedRule}.`);
            } else {
                seenRelatedRules.add(relatedRule);
            }
            if (canValidateRuleReferences && !ruleIds.has(relatedRule)) {
                errors.push(`El caso ${testCase.id ?? "sin ID válido"} referencia una regla inexistente: ${relatedRule}.`);
            }
        }
    }

    for (const testCase of validCollections.testCases) {
        const caseLabel = typeof testCase.id === "string" && testCase.id.trim()
            ? testCase.id
            : "sin ID válido";
        if (typeof testCase.priorityReason !== "string" || !testCase.priorityReason.trim()) {
            errors.push(`El caso ${caseLabel} no tiene justificación de prioridad.`);
        }
    }

    for (const testCase of validCollections.testCases) {
        const caseLabel = typeof testCase.id === "string" && testCase.id.trim()
            ? testCase.id
            : "sin ID válido";
        const expectedResult = typeof testCase.expectedResult === "string"
            ? testCase.expectedResult.trim()
            : "";

        if (
            testCase.expectedResultStatus === "defined" &&
            (
                !expectedResult ||
                expectedResult.toLowerCase().includes("pendiente de definición")
            )
        ) {
            errors.push(`El caso ${caseLabel} está marcado como definido, pero su resultado esperado está pendiente o vacío.`);
        }

        if (testCase.expectedResultStatus === "pending" && !expectedResult) {
            errors.push(`El caso ${caseLabel} está marcado como pendiente, pero no explica el resultado esperado.`);
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}
