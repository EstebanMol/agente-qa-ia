
const evidenceCollections = [
    "businessRules",
    "positiveScenarios",
    "negativeScenarios"
];

const requiredCollections = [
    ...evidenceCollections,
    "testCases",
    "openQuestions"
];

function normalizeForEvidenceComparison(value) {
    return value
        .normalize("NFC")
        .toLowerCase()
        .normalize("NFC")
        .replace(/[ \t\r\n]+/g, " ")
        .replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
}

function createEvidenceMetrics({
    totalExplicitClaims = null,
    totalInferredClaims = null,
    totalCitationsEvaluated = null,
    verifiedCitations = null,
    unmatchedCitations = null,
    evidenceVerificationRate = null
} = {}) {
    const metrics = {
        totalExplicitClaims,
        totalInferredClaims,
        totalCitationsEvaluated,
        verifiedCitations,
        unmatchedCitations,
        evidenceVerificationRate,
        metricsStatus: "partial"
    };

    metrics.metricsStatus = Object.entries(metrics)
        .filter(([key]) => key !== "metricsStatus")
        .every(([, value]) => value !== null)
        ? "complete"
        : "partial";

    return metrics;
}

function createUnavailableEvidenceMetrics() {
    return createEvidenceMetrics();
}

function validateClaimEvidence({
    claim,
    collectionName,
    index,
    requirement,
    errors,
    warnings
}) {
    const label = typeof claim.id === "string" && claim.id.trim()
        ? claim.id
        : `${collectionName}[${index + 1}]`;
    const classification = claim.classification;
    let evidenceArrayAvailable = Array.isArray(claim.evidence);

    if (classification === "mixed") {
        errors.push(`${label}: la clasificación mixed no está permitida.`);
    } else if (classification !== "explicit" && classification !== "inferred") {
        errors.push(`${label}: clasificación desconocida.`);
    }

    if (!evidenceArrayAvailable) {
        errors.push(`${label}: evidence debe existir y ser un array de strings.`);
    }

    if (typeof claim.inferenceRationale !== "string") {
        errors.push(`${label}: inferenceRationale debe ser un string.`);
    }

    if (classification === "explicit") {
        if (evidenceArrayAvailable && claim.evidence.length === 0) {
            errors.push(`${label}: la afirmación explícita debe incluir al menos una cita en evidence.`);
        }

        if (
            typeof claim.inferenceRationale === "string" &&
            claim.inferenceRationale.trim() !== ""
        ) {
            errors.push(`${label}: una afirmación explícita debe tener inferenceRationale vacío.`);
        }
    } else if (classification === "inferred") {
        if (evidenceArrayAvailable && claim.evidence.length > 0) {
            errors.push(`${label}: una afirmación inferida no debe incluir citas en evidence.`);
        }

        if (
            typeof claim.inferenceRationale === "string" &&
            claim.inferenceRationale.trim() === ""
        ) {
            errors.push(`${label}: la afirmación inferida debe incluir una justificación no vacía en inferenceRationale.`);
        }

        if (
            typeof claim.inferenceRationale === "string" &&
            claim.inferenceRationale.trim() !== ""
        ) {
            warnings.push(`${label}: afirmación inferida; revisar la justificación registrada.`);
        }
    }

    if (!evidenceArrayAvailable) {
        return { evidenceArrayAvailable: false };
    }

    const normalizedCitationCounts = new Map();
    for (const citation of claim.evidence) {
        if (typeof citation !== "string") {
            continue;
        }

        const normalizedCitation = normalizeForEvidenceComparison(citation);
        normalizedCitationCounts.set(
            normalizedCitation,
            (normalizedCitationCounts.get(normalizedCitation) ?? 0) + 1
        );
    }

    for (const [citationIndex, citation] of claim.evidence.entries()) {
        if (typeof citation !== "string") {
            errors.push(`${label}: la cita ${citationIndex + 1} debe ser un string.`);
            continue;
        }

        const normalizedCitation = normalizeForEvidenceComparison(citation);
        if (!normalizedCitation) {
            errors.push(`${label}: la cita ${citationIndex + 1} está vacía.`);
            continue;
        }

        if (normalizedCitationCounts.get(normalizedCitation) > 1) {
            errors.push(`${label}: la cita ${citationIndex + 1} está duplicada después de normalizar.`);
            continue;
        }

        if (classification === "explicit" && requirement !== null) {
            if (!requirement.includes(normalizedCitation)) {
                errors.push(`${label}: la cita ${citationIndex + 1} no coincide con el requerimiento original.`);
            }
        }
    }

    return { evidenceArrayAvailable: true };
}

export function validateAnalysis(analysis, requirement) {
    const errors = [];
    const warnings = [];
    const isValidRequirement = typeof requirement === "string" && requirement.trim() !== "";
    const normalizedRequirement = isValidRequirement
        ? normalizeForEvidenceComparison(requirement)
        : null;

    if (!isValidRequirement) {
        errors.push("El requerimiento original no existe o no es un string válido.");
    }

    if (!analysis || typeof analysis !== "object" || Array.isArray(analysis)) {
        errors.push("El análisis no existe o no es un objeto válido.");
        return {
            valid: false,
            errors,
            warnings,
            evidenceMetrics: createUnavailableEvidenceMetrics()
        };
    }

    const validCollections = {};
    const evidenceCollectionsAvailable = {};
    let claimClassificationsAvailable = true;
    let explicitEvidenceArraysAvailable = true;
    let totalExplicitClaims = 0;
    let totalInferredClaims = 0;
    let totalCitationsEvaluated = 0;
    let verifiedCitations = 0;
    let unmatchedCitations = 0;

    for (const collectionName of requiredCollections) {
        const items = analysis[collectionName];
        if (!Array.isArray(items)) {
            errors.push(`La colección ${collectionName} debe existir y ser un array.`);
            validCollections[collectionName] = [];
            if (evidenceCollections.includes(collectionName)) {
                evidenceCollectionsAvailable[collectionName] = false;
                claimClassificationsAvailable = false;
            }
            continue;
        }

        if (evidenceCollections.includes(collectionName)) {
            evidenceCollectionsAvailable[collectionName] = true;
        }

        validCollections[collectionName] = items.filter((item, index) => {
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                errors.push(`El elemento ${index + 1} de ${collectionName} debe ser un objeto.`);
                if (evidenceCollections.includes(collectionName)) {
                    claimClassificationsAvailable = false;
                }
                return false;
            }
            return true;
        });
    }

    const registeredIds = new Set();

    for (const collectionName of requiredCollections) {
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

    const allEvidenceCollectionsEmpty = evidenceCollections.every(
        collectionName => evidenceCollectionsAvailable[collectionName] &&
            analysis[collectionName].length === 0
    );
    if (allEvidenceCollectionsEmpty) {
        errors.push("Las colecciones businessRules, positiveScenarios y negativeScenarios no pueden estar todas vacías.");
    }

    for (const collectionName of evidenceCollections) {
        for (const [index, claim] of validCollections[collectionName].entries()) {
            if (claim.classification === "explicit") {
                totalExplicitClaims++;
            } else if (claim.classification === "inferred") {
                totalInferredClaims++;
            } else {
                claimClassificationsAvailable = false;
            }

            const evidenceResult = validateClaimEvidence({
                claim,
                collectionName,
                index,
                requirement: normalizedRequirement,
                errors,
                warnings
            });

            if (
                claim.classification === "explicit" &&
                !evidenceResult.evidenceArrayAvailable
            ) {
                explicitEvidenceArraysAvailable = false;
            }

            if (
                claim.classification === "explicit" &&
                evidenceResult.evidenceArrayAvailable
            ) {
                totalCitationsEvaluated += claim.evidence.length;
            }
        }
    }

    const claimMetricsAvailable = evidenceCollections.every(
        collectionName => evidenceCollectionsAvailable[collectionName]
    ) && claimClassificationsAvailable;

    if (
        isValidRequirement &&
        claimMetricsAvailable &&
        explicitEvidenceArraysAvailable
    ) {
        const requirementText = normalizedRequirement;

        for (const collectionName of evidenceCollections) {
            for (const claim of validCollections[collectionName]) {
                if (claim.classification !== "explicit" || !Array.isArray(claim.evidence)) {
                    continue;
                }

                const normalizedCounts = new Map();
                for (const citation of claim.evidence) {
                    if (typeof citation !== "string") {
                        continue;
                    }
                    const normalizedCitation = normalizeForEvidenceComparison(citation);
                    normalizedCounts.set(
                        normalizedCitation,
                        (normalizedCounts.get(normalizedCitation) ?? 0) + 1
                    );
                }

                for (const citation of claim.evidence) {
                    if (typeof citation !== "string") {
                        continue;
                    }
                    const normalizedCitation = normalizeForEvidenceComparison(citation);
                    if (
                        !normalizedCitation ||
                        normalizedCounts.get(normalizedCitation) > 1
                    ) {
                        continue;
                    }
                    if (requirementText.includes(normalizedCitation)) {
                        verifiedCitations++;
                    } else {
                        unmatchedCitations++;
                    }
                }
            }
        }
    }

    const ruleCollectionsMetricsAvailable = evidenceCollections.every(
        collectionName => evidenceCollectionsAvailable[collectionName]
    );
    const claimMetricValuesAvailable = ruleCollectionsMetricsAvailable &&
        claimClassificationsAvailable;
    const citationInputsAvailable = claimMetricValuesAvailable &&
        explicitEvidenceArraysAvailable;
    const citationMatchMetricsAvailable = isValidRequirement &&
        citationInputsAvailable;

    const evidenceMetrics = createEvidenceMetrics({
        totalExplicitClaims: claimMetricValuesAvailable ? totalExplicitClaims : null,
        totalInferredClaims: claimMetricValuesAvailable ? totalInferredClaims : null,
        totalCitationsEvaluated: citationInputsAvailable ? totalCitationsEvaluated : null,
        verifiedCitations: citationMatchMetricsAvailable ? verifiedCitations : null,
        unmatchedCitations: citationMatchMetricsAvailable ? unmatchedCitations : null,
        evidenceVerificationRate: citationMatchMetricsAvailable
            ? totalCitationsEvaluated === 0
                ? 0
                : Number(((verifiedCitations / totalCitationsEvaluated) * 100).toFixed(2))
            : null
    });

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
        warnings,
        evidenceMetrics
    };
}
