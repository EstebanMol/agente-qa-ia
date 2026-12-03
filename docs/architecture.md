# Arquitectura actual

## Alcance

`agente-qa-ia` es una aplicación Node.js que procesa un requerimiento funcional mediante dos agentes basados en OpenAI: uno produce un análisis funcional y otro diseña casos de prueba a partir de ese análisis. El flujo valida ambas respuestas y muestra los resultados, advertencias y métricas en consola.

Esta documentación describe la implementación presente en el código relevado. No presenta capacidades futuras como funcionalidades existentes.

## Punto de entrada y flujo de ejecución

El punto de entrada es `src/index.js`, configurado como comando `npm start`.

Al ejecutarse, la aplicación:

1. Lee `input/requirement.txt` como texto UTF-8.
2. Rechaza el requerimiento si está vacío.
3. Llama a `analyzeRequirement` para generar el análisis funcional.
4. Valida ese análisis con `validateAnalysis`.
5. Si el análisis es inválido, informa el error y no continúa al agente de QA.
6. Llama a `designTests` con el análisis funcional.
7. Valida el diseño de QA contra el análisis usando `validateQaDesign`.
8. Muestra cobertura efectiva, resumen de estados de datos de prueba y preparación para ejecución.
9. Si el diseño de QA es válido, imprime ambos resultados JSON y finaliza.

Los errores se capturan en `main()`. El punto de entrada distingue errores de configuración de la API key, archivo inexistente y falta de permisos de lectura; otros errores se muestran mediante su mensaje.

El programa se ejecuta directamente al importar `src/index.js`, porque al final del módulo se invoca `main()`. No se comprobó una interfaz HTTP, CLI con argumentos ni persistencia de resultados.

## Agentes y responsabilidades

### Agente de análisis funcional

`src/agents/requirement-agent.js` exporta `analyzeRequirement(requirement)`. Define instrucciones para analizar exclusivamente el texto recibido, diferenciar contenido explícito e inferido, e identificar actores, flujo, reglas, validaciones, escenarios, casos de prueba, preguntas pendientes y riesgos.

Solicita la respuesta a través de `generateResponse` y devuelve un objeto con `status`, `requirement` y `analysis`. La validación de `analysis` se realiza fuera del agente, en el punto de entrada.

### Agente de diseño de QA

`src/agents/qa-agent.js` exporta `designTests(functionalAnalysis)`. Envía el análisis serializado como JSON y usa el schema de diseño QA. Las instrucciones solicitan casos trazables, datos con estado, técnica de diseño, cobertura, preguntas y riesgos.

Después de recibir la respuesta, convierte recursivamente los valores de datos de prueba mediante `normalizeJsonValue`. Devuelve un objeto con `status` y `qaDesign`. La validación de ese diseño también se realiza desde el punto de entrada.

Los agentes no se llaman directamente entre sí: `src/index.js` coordina la secuencia y pasa el análisis del primero al segundo.

## Integración con OpenAI

`src/services/openai-service.js` centraliza la llamada al SDK:

- Carga `dotenv/config`.
- Usa el modelo configurado en la constante `MODEL` (`gpt-5.5` en el código relevado).
- Crea una instancia de cliente de forma diferida y la conserva en una variable de módulo.
- Llama a `client.responses.create` con instrucciones, entrada y formato `json_schema` estricto.
- Por defecto usa `requirementAnalysisSchema`; permite pasar otro schema y nombre, como hace el agente QA.
- Comprueba que la respuesta tenga estado `completed`, que exista `output_text` y que su contenido pueda interpretarse como JSON.

`src/services/openai-client.js` construye el cliente oficial de `openai` y rechaza una API key ausente o vacía. La clave se toma de `process.env.OPENAI_API_KEY`.

`src/services/openai-error-handler.js` traduce errores conocidos de autenticación, permisos, límite de uso, timeout, conexión y servidor interno a mensajes más específicos, conservando el error original como `cause`. Los errores no reconocidos se vuelven a lanzar.

No se comprobó lógica propia de reintentos, selección dinámica del modelo, almacenamiento de conversaciones ni llamadas a otras APIs.

## Schemas y contratos de datos

Los schemas son objetos JavaScript compatibles con JSON Schema usados en el formato estricto de la API; no se encontró una capa independiente de validación de schema local.

### Análisis funcional

`src/schemas/requirement-analysis-schema.js` define la respuesta del primer agente. Sus campos obligatorios incluyen:

- `functionalObjective`
- `actors` (`users`, `systems`, `organizations`)
- `functionalFlow`
- `businessRules`
- `validations`
- `positiveScenarios` y `negativeScenarios`
- `testCases`
- `openQuestions`
- `risks`

Incluye enumeraciones para clasificación explícita/inferida, estado de validaciones, prioridades y estado del resultado esperado. En `businessRules`, `positiveScenarios` y `negativeScenarios`, cada elemento conserva su ID actual y contiene `classification` (`explicit` o `inferred`), `evidence` como array de strings e `inferenceRationale` como string requerido. `mixed` no está permitido por el schema estricto. Las instrucciones del agente piden dividir afirmaciones mixtas cuando sea posible; si no, clasificarlas como inferidas y justificarlas. El contrato de casos generado por este agente es distinto del diseño de QA posterior: aquí `testData` es una lista de strings.

### Diseño de QA

`src/schemas/qa-test-design-schema.js` define el segundo contrato. Incluye `summary`, `coverage`, `testCases`, `openQuestions` y `risks`. Los casos contienen tipo de prueba, técnica de diseño y justificación, precondiciones, datos, pasos, resultado esperado, prioridad, referencias a reglas y escenarios, clasificación y observaciones.

El schema define `$defs` para valores JSON. Los objetos se representan durante el intercambio con la forma `{ kind: "object", entries: [...] }`, y sus entradas tienen `key` y `value`. Los arrays pueden contener valores recursivos.

Ambos schemas prohíben propiedades adicionales en los objetos declarados y exigen sus campos mediante `required`. Los schemas describen las respuestas esperadas por los agentes; las comprobaciones semánticas adicionales están en los validadores.

## Normalización y validación

### Normalización

`src/utils/json-normalizer.js` exporta `normalizeJsonValue(value)`. Conserva valores escalares, procesa arrays recursivamente y convierte objetos en la representación especial `kind: "object"` a objetos JavaScript convencionales. Comprueba que `entries` sea un array, que cada entrada tenga clave string y propiedad `value`, y que no existan claves duplicadas. También recorre recursivamente objetos ordinarios.

Actualmente `src/agents/qa-agent.js` aplica esta normalización únicamente a `value` de cada elemento en `testCases[].testData[]`, después de recibir el diseño y antes de devolverlo.

### Validación del análisis

`src/validators/analysis-validator.js` exporta `validateAnalysis(analysis, requirement)`, que devuelve `valid`, `errors`, `warnings` y `evidenceMetrics`. Valida las combinaciones de clasificación, citas y justificación en las tres colecciones de afirmaciones. Para `explicit`, exige una o más citas y justificación vacía; para `inferred`, exige citas vacías y justificación no vacía, y emite una advertencia que no bloquea el flujo. Rechaza `mixed` con un error específico en entradas directas al validador y distingue clasificaciones desconocidas.

El validador contrasta cada cita explícita completa con el texto original del requerimiento. Normaliza ambos textos con Unicode NFC, comparación sin distinguir mayúsculas, colapso de espacio ASCII U+0020, tab U+0009, CR U+000D y LF U+000A, y recorte externo limitado a esos mismos cuatro caracteres. No aplica matching aproximado ni elimina acentos, puntuación, números, identificadores u otros caracteres. Detecta duplicados dentro de cada afirmación después de normalizar; todas las apariciones de una cita duplicada quedan sin verificar. Una coincidencia textual no evalúa suficiencia ni pertinencia semántica.

`evidenceMetrics` informa conteos de afirmaciones explícitas e inferidas, citas evaluadas, verificadas y sin coincidencia, tasa de verificación y `metricsStatus` (`complete` o `partial`). Las métricas no computables se representan como `null`; la falta de una métrica no borra las métricas independientes que sí puedan calcularse. La tasa se redondea a dos decimales y es cero si no hay citas evaluadas. Los errores detienen QA; las advertencias permiten continuar.

El contrato de los casos dentro del análisis funcional no se debe confundir con la clasificación de procedencia de los casos del agente QA. El diseño QA reutiliza `relatedRules` y `relatedScenarios`: cada caso debe tener al menos una referencia válida y existente. El validador comprueba formato, existencia, duplicados y que cada fuente tenga `classification` `explicit` o `inferred`. Solo cuando todas las referencias superan esos controles deriva la clasificación del caso: `confirmed` si todas las fuentes son explícitas e `inferred` si al menos una es inferida. Si alguna referencia o clasificación de fuente es inválida, no deriva ni compara la clasificación declarada.

### Validación del diseño QA

`src/validators/qa-validator.js` exporta `validateQaDesign(qaDesign, functionalAnalysis)`. Comprueba formato, existencia y duplicados de las referencias de cada caso; exige al menos una fuente válida y existente; valida las clasificaciones de las fuentes y deriva/verifica la clasificación QA (`confirmed` o `inferred`) únicamente cuando todas las referencias son válidas. También valida las colecciones de reglas y escenarios, coherencia entre tipos de prueba y técnicas, prioridades y sus justificaciones, datos de prueba y estado del resultado esperado.

También contrasta la cobertura declarada con los IDs existentes y con las relaciones de los casos. Devuelve errores y advertencias, además de las métricas calculadas.

Los validadores no son intercambiables con los schemas: realizan controles semánticos y de consistencia entre estructuras que el schema por sí solo no expresa.

## Cobertura y preparación para ejecución

`validateQaDesign` calcula cobertura efectiva usando las referencias reales de los casos (`relatedRules` y `relatedScenarios`) y los IDs válidos existentes en el análisis funcional. Para reglas y escenarios entrega total, cantidad cubierta, cantidad no cubierta y porcentaje. La cobertura efectiva se calcula separadamente de las colecciones de cobertura declaradas por el agente, que también se validan.

La preparación para ejecución se calcula por caso. El validador considera precondiciones, pasos, datos de prueba y resultado esperado definido. Datos pendientes, datos de ejemplo por confirmar, datos inválidos o un resultado esperado pendiente impiden que el caso se clasifique como listo. La salida incluye total de casos, listos, no listos, porcentaje y detalle de elementos faltantes. La preparación no determina por sí sola la validez global del diseño.

Por lo tanto, validez, cobertura y preparación para ejecución son resultados diferenciados: el punto de entrada informa las métricas y, por separado, usa `valid` para decidir si considera aceptable el resultado.

El punto de entrada también cuenta los datos de prueba por estado (`defined`, `example`, `pending`) para mostrarlos en consola; este resumen no es la métrica de cobertura ni la de preparación.

## Tests y scripts auxiliares

Los tests usan el ejecutor integrado de Node (`node:test`) y están ubicados en `tests/`:

- `analysis-validator.test.js`
- `index-exit-code.test.js`
- `qa-validator.test.js`
- `json-normalizer.test.js`
- `openai-client.test.js`
- `openai-error-handler.test.js`

`src/test-openai.js` es un archivo auxiliar relacionado con OpenAI. `scripts/test-json-structures.js` es un script para estructuras JSON. No se comprobó en `package.json` un comando npm que ejecute esos auxiliares.

## Dependencias y comandos

El proyecto usa módulos ES (`"type": "module"`) y declara estas dependencias principales:

- `openai`, para la API de OpenAI.
- `dotenv`, para cargar variables desde el entorno y el archivo `.env`.

Comandos declarados en `package.json`:

- `npm start`: ejecuta `node src/index.js`.
- `npm test`: ejecuta `node --test tests/*.test.js`.

`package-lock.json` registra el árbol de dependencias. No se infiere aquí que todas las dependencias transitivas sean utilizadas directamente por el código.

## Componentes no comprobados o mejoras posibles

No están implementadas y permanecen fuera del alcance del MVP: persistencia de resultados, API, interfaz web, versionado del requerimiento o análisis, historial de revisiones, revisión humana formal de afirmaciones y matching aproximado de citas. Tampoco se comprobó ejecución automática de los casos, conexión con un gestor de pruebas o integración con CI/CD. El producto continúa siendo una herramienta CLI.
