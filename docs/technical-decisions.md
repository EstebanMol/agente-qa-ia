# Decisiones técnicas y de diseño

Este documento registra decisiones que se pueden comprobar en la implementación actual y criterios de trabajo expresamente adoptados para el proyecto. No describe mejoras futuras como funcionalidades existentes.

Cada decisión indica su estado:

- **Implementada**: respaldada por el código actual.
- **Criterio adoptado**: establecido en las instrucciones del proyecto, pero no necesariamente verificable como comportamiento implementado.
- **Pendiente de resolver**: el código o la documentación no permiten confirmar que exista una decisión adoptada.

## 1. Respuestas de agentes mediante Structured Outputs y JSON Schema estricto

**Decisión adoptada:** solicitar las respuestas de los agentes con formato `json_schema` y `strict: true`, usando un schema y nombre de schema para cada contrato.

**Motivo o problema que resuelve:** mantener una estructura de respuesta previsible para que los agentes y validadores posteriores trabajen con campos y valores acordados.

**Consecuencia técnica:** `generateResponse` configura el formato JSON Schema estricto en `client.responses.create`. El análisis funcional usa `requirementAnalysisSchema` por defecto; el agente QA proporciona `qaTestDesignSchema` y el nombre `qa_test_design`. La salida se extrae de `output_text` y se interpreta mediante `JSON.parse`.

**Estado:** implementada.

## 2. Separación entre análisis funcional y diseño de pruebas QA

**Decisión adoptada:** usar dos agentes con responsabilidades y contratos diferenciados. El agente de análisis produce el análisis funcional; el agente QA diseña pruebas a partir de ese análisis.

**Motivo o problema que resuelve:** separar la interpretación del requerimiento de la elaboración de pruebas, permitiendo validar el análisis antes de usarlo como entrada para el diseño QA.

**Consecuencia técnica:** `src/index.js` coordina ambas etapas. Ejecuta `validateAnalysis` antes de llamar a `designTests`; si el análisis es inválido, detiene el flujo. El agente QA recibe el análisis serializado como JSON y devuelve un diseño con un schema propio.

**Estado:** implementada.

## 3. Schemas y validaciones semánticas son controles distintos

**Decisión adoptada:** usar schemas para definir la estructura de las respuestas y validadores para controles semánticos y de consistencia.

**Motivo o problema que resuelve:** la conformidad estructural no basta para comprobar reglas como unicidad de IDs, validez de referencias o coherencia entre datos relacionados.

**Consecuencia técnica:** los schemas se envían a OpenAI como Structured Outputs. Luego, `validateAnalysis` y `validateQaDesign` realizan comprobaciones adicionales. El segundo validador recibe tanto el diseño QA como el análisis funcional para verificar referencias y relaciones entre ambos.

**Estado:** implementada.

## 4. Normalización de valores JSON de objetos

**Decisión adoptada:** representar los objetos dentro de los valores JSON de datos de prueba mediante `{ kind: "object", entries: [...] }` en el contrato estricto, y reconstruirlos como objetos JavaScript convencionales después de recibir la respuesta.

**Motivo o problema que resuelve:** permitir valores de prueba JSON recursivos, incluidos objetos, dentro del schema usado para Structured Outputs.

**Consecuencia técnica:** `normalizeJsonValue` procesa recursivamente escalares, arrays y objetos. Para la representación especial, comprueba `entries`, la forma de cada entrada y la ausencia de claves duplicadas. `designTests` aplica la normalización a `value` de cada elemento de `testCases[].testData[]` antes de devolver el diseño.

**Estado:** implementada.

## 5. Cobertura declarada y cobertura efectiva

**Decisión adoptada:** conservar la cobertura declarada por el agente y, además, calcular cobertura efectiva a partir de las referencias de los casos de prueba.

**Motivo o problema que resuelve:** distinguir lo que el agente declara cubierto de lo que efectivamente puede comprobarse mediante `relatedRules` y `relatedScenarios`.

**Consecuencia técnica:** `validateQaDesign` valida las colecciones declaradas de cobertura frente a los IDs del análisis y las relaciones de los casos. Por separado, calcula métricas efectivas usando las referencias válidas (`relatedRules` y `relatedScenarios`) de los casos de prueba y los IDs válidos de reglas y escenarios del análisis. Las métricas efectivas no se derivan de `coveredRules`, `uncoveredRules`, `coveredScenarios` ni `uncoveredScenarios`.

**Estado:** implementada.

## 6. Validez global y preparación de cada caso

**Decisión adoptada:** mantener separadas la validez global del diseño QA y la preparación individual de los casos para ejecución.

**Motivo o problema que resuelve:** un diseño puede contener problemas de validez y, a la vez, cada caso puede tener distintos elementos pendientes; una sola condición no expresa ambos aspectos.

**Consecuencia técnica:** `validateQaDesign` devuelve `valid`, `errors` y `warnings`, así como `executionReadiness`. La preparación se calcula por caso y considera precondiciones, pasos, datos de prueba y un resultado esperado definido. La métrica incluye casos listos, no listos, porcentaje y detalles. El punto de entrada informa esa métrica, pero usa `valid` separadamente para decidir si acepta globalmente el diseño.

**Estado:** implementada.

## 7. Métricas diferenciadas

**Decisión adoptada:** exponer cobertura efectiva de reglas y escenarios y preparación para ejecución como métricas distintas.

**Motivo o problema que resuelve:** cobertura representa la relación entre entidades del análisis y casos de prueba; preparation/readiness representa si cada caso tiene información suficiente para ejecutarse según los controles existentes.

**Consecuencia técnica:** el validador calcula métricas efectivas separadas para reglas y escenarios, y una métrica de `executionReadiness` para los casos. `src/index.js` las muestra por separado. También presenta un recuento de datos de prueba por estado, que es un resumen independiente y no reemplaza las otras métricas.

**Estado:** implementada.

## 8. Conservación de validaciones y prevención de controles duplicados

**Decisión adoptada:** conservar las validaciones funcionales y estructurales existentes y evitar duplicar controles, advertencias o métricas.

**Motivo o problema que resuelve:** prevenir que una modificación posterior debilite controles actuales o genere resultados contradictorios y reportes redundantes.

**Consecuencia técnica:** este criterio está expresado en `AGENTS.md`. En el código actual hay controles estructurales en los schemas y controles semánticos en los validadores, con responsabilidades relacionadas pero diferentes. El criterio no determina por sí solo una refactorización concreta ni demuestra que todos los posibles controles duplicados ya hayan sido eliminados.

**Estado:** criterio adoptado.

## 9. Trazabilidad entre casos, reglas y escenarios

**Decisión adoptada:** relacionar cada caso de prueba con IDs de reglas y escenarios existentes, sin inventar IDs.

**Motivo o problema que resuelve:** conservar la relación entre el análisis funcional y el diseño de pruebas, y permitir revisar qué reglas y escenarios tienen casos asociados.

**Consecuencia técnica:** el schema QA incluye `relatedRules` y `relatedScenarios`. Las instrucciones de `qa-agent.js` piden usar IDs originales. `validateQaDesign` comprueba que las referencias existan, detecta referencias duplicadas y revisa determinadas coherencias entre tipo de prueba y escenarios relacionados. Estas referencias alimentan el cálculo de cobertura efectiva.

**Estado:** implementada.

## 10. Código de salida del proceso y clasificación de errores

**Decisión adoptada:** finalizar con código `0` únicamente cuando el análisis funcional y el diseño QA sean válidos. Cualquier ejecución fallida —incluidas validaciones inválidas, errores de configuración u OpenAI, respuestas incompletas, JSON inválido y excepciones inesperadas— debe finalizar con código `1`. No se asignarán códigos numéricos distintos por categoría en esta etapa. Se conservarán mensajes que permitan identificar el tipo de error y se utilizará `process.exitCode`, evitando `process.exit()`.

**Motivo o problema que resuelve:** permitir que shells, automatizaciones y CI/CD distingan una ejecución exitosa de una fallida. Actualmente, el punto de entrada captura y muestra errores sin establecer un código de salida de error, por lo que puede finalizar con código `0` aunque el flujo haya fallado.

**Consecuencia técnica:** implementada en `src/index.js`. El proceso conserva el código `0` cuando finaliza exitosamente y establece `process.exitCode = 1` ante cualquier fallo. Se incorporaron pruebas de integración que verifican los códigos de salida y la detención de etapas posteriores.

**Estado:** implementada y verificada. La suite completa finalizó con 113 tests aprobados y 0 fallidos.

## Decisiones o detalles no confirmados

- No se comprobó una decisión sobre reintentos ante errores de OpenAI.
- No se comprobó que la selección del modelo sea configurable; el servicio usa una constante `MODEL`.
- No se comprobó un mecanismo de persistencia de análisis, diseños QA o métricas.
- No se comprobó ejecución automática de los casos de prueba.
- No se comprobó un sistema de versionado o migración de schemas.
- El código y los documentos no especifican una política independiente para ponderar la cobertura o readiness; las métricas observadas son conteos y porcentajes calculados por los validadores.
