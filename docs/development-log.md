# Registro de desarrollo

## Estado actual

**Comprobado:** La aplicación lee `input/requirement.txt`, genera un análisis funcional con el agente de requerimientos, lo valida y, si es válido, lo entrega al agente QA para diseñar casos de prueba. Valida el diseño, muestra resultados y métricas en consola y termina. No se comprobó persistencia, ejecución automática de casos ni una interfaz web.

**Estado de trazabilidad MVP:** etapas 1, 2 y 3 completadas. La evidencia del análisis funcional se estructura y verifica contra la fuente; el diseño QA exige referencias de origen y valida la procedencia de las clasificaciones generadas.

## Avances recientes

**Historial confirmado en Git** (`main`, alineada con `origin/main` al momento del relevamiento):

- `45e1eda` — Refactoriza servicio OpenAI y agrega manejo de errores.
- `0826285` — Mejora validación QA y gestión de requerimientos.
- `0dc0806` — Mejora instrucciones QA y agrega métricas de preparación.
- `b83b9a0` — Agrega métricas de preparación para ejecución de casos QA.
- `08e6312` — Agrega trazabilidad y cobertura efectiva en QA.
- `2cf14a5` — Incorpora justificación de técnicas de diseño QA.
- `0781ba1` — Implementa normalización y validación de estructuras JSON en QA.
- `5a7da03` — Mejora validación de datos de prueba QA.

El código actual incluye los módulos y controles asociados a esos avances. `AGENTS.md` y los documentos de `docs/` están rastreados en el repositorio.

## Cierre de etapas 1 y 2 de trazabilidad — 2026-12-03

**Comprobado:** El schema de análisis define `evidence` como array de strings y requiere `inferenceRationale` en `businessRules`, `positiveScenarios` y `negativeScenarios`. El enum estricto conserva `explicit` e `inferred`; las instrucciones piden dividir afirmaciones mixtas o, si no es posible, clasificarlas como inferidas con justificación.

`validateAnalysis(analysis, requirement)` valida esas combinaciones y verifica citas completas con NFC, comparación sin distinguir mayúsculas, colapso y recorte externo limitados a espacio ASCII, tab, CR y LF. Detecta citas duplicadas dentro de cada afirmación; todas las apariciones duplicadas quedan sin verificar. Devuelve `evidenceMetrics` con estado `complete` o `partial`, preservando métricas independientes calculables. En `src/index.js`, los errores bloquean QA y las advertencias permiten continuar.

Se conservaron las validaciones previas del análisis, cobertura efectiva QA, `executionReadiness` y códigos de salida. La integración de clasificación QA no formó parte de las etapas 1 y 2; se completó posteriormente en la etapa 3 registrada a continuación.

## Cierre de etapa 3: trazabilidad de procedencia QA — 2026-12-03

`validateQaDesign` exige al menos una referencia válida y existente entre `relatedRules` y `relatedScenarios` por caso. Comprueba formato, existencia y duplicados independientemente; valida que las fuentes tengan clasificación `explicit` o `inferred`; y deriva `confirmed` cuando todas son explícitas o `inferred` cuando alguna es inferida. No deriva ni compara la clasificación del caso si hay una colección mal formada, una referencia malformada, inexistente o duplicada, o una fuente con clasificación inválida.

La implementación modificó `src/validators/qa-validator.js` y las pruebas de contrato/regresión modificaron `tests/qa-validator.test.js`. Se conservaron la cobertura declarada y efectiva, `executionReadiness`, estados de datos de prueba y códigos de salida.

**Verificación:** `node --test tests/qa-validator.test.js` finalizó con **79 tests aprobados y 0 fallidos**. `npm.cmd test` finalizó con **144 tests aprobados y 0 fallidos**. `git diff --check` no informó errores. No se ejecutaron tests durante esta actualización documental.

## Calidad y pruebas

**Resultados de verificación del cierre de etapa 3 (2026-12-03):** `node --test tests/qa-validator.test.js` finalizó con **79 tests aprobados y 0 fallidos**; `npm.cmd test`, con **144 tests aprobados y 0 fallidos**. `git diff --check` finalizó sin errores. No se ejecutaron tests durante esta actualización documental.

El comando `npm test` no pudo ejecutarse directamente porque PowerShell bloqueó `npm.ps1` según la política de ejecución. Se ejecutó el comando equivalente `npm.cmd test`.

## Pendientes confirmados

- `src/test-openai.js` y `scripts/test-json-structures.js` están presentes, pero `package.json` no declara comandos npm para ejecutarlos.
- La aplicación informa los resultados en consola; en el flujo revisado no se comprobó persistencia ni exportación de resultados.

## Ideas futuras, no aprobadas

- Evaluar un comando documentado para los scripts auxiliares, si se decide que deban formar parte del flujo habitual.
- Evaluar persistencia o exportación de resultados si existe una necesidad operativa concreta.

Estas ideas no representan funcionalidades existentes ni objetivos aprobados.

## Definición inicial de trazabilidad de evidencia — cerrada

La prioridad original fue auditar la evidencia y acordar una política de comparación con el requerimiento antes de implementar. Ese contrato se aprobó, se implementó en las etapas 1 y 2 descritas arriba y fue aprobado técnicamente. La definición pendiente ya no bloquea el desarrollo.

## Auditoría de validaciones — 2026-11-30

**Comprobado:** Se realizó una auditoría general del núcleo de validaciones y una revisión puntual de `src/validators/analysis-validator.js`. Casos de entrada ejecutados en memoria confirmaron que el validador acepta raíces array y objetos vacíos; no valida de manera uniforme los tipos de las colecciones; puede lanzar excepciones ante elementos o campos malformados; no valida consistentemente tipo y formato de algunos IDs; y no detecta referencias duplicadas en `relatedRules`.

No se modificó código ni se agregaron tests durante la auditoría.

**Próximo paso propuesto:** revisar conjuntamente el schema de análisis, el validador, las instrucciones del agente y los tests para definir el contrato definitivo antes de implementar cambios. La implementación permanece pendiente de decisión; esta propuesta no constituye aprobación para modificar el comportamiento.

## Cierre del endurecimiento de `validateAnalysis` — 2026-12-01

**Comprobado:** Se endureció `validateAnalysis` para manejar estructuras malformadas sin provocar excepciones ni generar errores secundarios engañosos. El validador exige que existan y sean arrays las cinco colecciones que recorre: `businessRules`, `positiveScenarios`, `negativeScenarios`, `testCases` y `openQuestions`. Los IDs deben ser strings no vacíos después de aplicar `trim()` para comprobar su contenido; se conservan sus valores originales y la comparación existente.

Se preservó la detección global de IDs duplicados y se incorporó la detección de referencias `relatedRules` inexistentes y duplicadas. También se conservaron las validaciones semánticas existentes, incluida la coherencia de `expectedResult` para los estados `defined` y `pending`, y la advertencia por reglas inferidas sin evidencia.

Se incorporaron **12 tests de regresión** (8 iniciales y 4 adicionales para `expectedResult`). La suite completa finalizó con **105 tests aprobados y 0 fallidos** (`npm.cmd test`).

**Commit de implementación:** `a8481fa` — Endurece validación del análisis funcional.

## Auditoría de `validateQaDesign` — 2026-12-01

**Comprobado:** Se revisaron el schema QA, las instrucciones del agente QA, `src/validators/qa-validator.js`, `src/utils/json-normalizer.js` y `tests/qa-validator.test.js`. La estructura de salida está definida por Structured Outputs; `validateQaDesign` agrega controles semánticos y de consistencia sin replicar el schema.

La auditoría confirmó controles de referencias e IDs, cobertura declarada y efectiva, estados y valores de datos de prueba, y preparación para ejecución (`executionReadiness`). No se encontraron defectos funcionales confirmados que justifiquen modificar el validador. Se mantiene el contrato actual y no se duplican controles estructurales ya cubiertos por el schema.

**Riesgos potenciales:** el comportamiento ante entradas malformadas depende del uso del validador fuera del flujo de Structured Outputs; además, las métricas efectivas quedan en `null` cuando la raíz de `coverage` es inválida, aunque se calculan a partir de referencias y análisis funcional. Estos casos requieren una decisión de contrato si se habilita el uso independiente del validador o se espera conservar métricas ante diseños inválidos.

La auditoría se cerró sin cambios de código y sin ejecutar tests adicionales.

## Auditoría de manejo de errores y códigos de salida — 2026-12-01

**Comprobado:** La revisión de `src/index.js`, los agentes y el servicio OpenAI confirmó que los errores capturados se muestran en consola, pero no se establece `process.exitCode`. Por eso, los fallos de validación, configuración o servicio y las excepciones capturadas pueden finalizar con código `0`. La validación funcional inválida sí detiene el flujo antes del agente QA; los errores de servicio detienen la etapa que los produjo.

**Decisión adoptada:** código `0` para la ejecución exitosa con análisis funcional y diseño QA válidos; código `1` para cualquier ejecución fallida. No se usarán códigos numéricos diferentes por categoría. Se conservarán mensajes que identifiquen el tipo de error y la implementación usará `process.exitCode`, no `process.exit()`. El detalle de la decisión está registrado en `docs/technical-decisions.md`, sección 10.

**Implementación completada en `src/index.js`:** las ejecuciones exitosas conservan el código `0`; ante cualquier fallo se establece `process.exitCode = 1`. El manejo de excepciones admite valores lanzados sin propiedades `message` o `code` utilizables, conserva los mensajes existentes y no utiliza `process.exit()`.

**Pruebas de integración:** se agregaron `tests/index-exit-code.test.js` y `tests/throw-plain-object-preload.mjs`. Las pruebas ejecutan `node src/index.js` como proceso hijo y simulan OpenAI mediante un servidor HTTP local con una API key ficticia, sin realizar llamadas a la API real ni consumir créditos. Se verificó la redirección efectiva con `OPENAI_BASE_URL`; los escenarios cubiertos son éxito, análisis inválido con detención del agente QA, diseño QA inválido, error de autenticación, respuesta incompleta, JSON inválido y excepciones inesperadas, incluso un objeto lanzado sin `message` ni `code`.

**Verificación:** la suite completa finalizó con **113 tests aprobados y 0 fallidos** (`npm.cmd test`); `git diff --check` no presentó errores.

**Revisión técnica:** no se encontraron defectos confirmados en el contrato de salida ni en la limpieza normal de procesos hijos y servidor local. Se señaló como riesgo potencial que las pruebas no bloquean explícitamente todo acceso de red externo si una futura versión del SDK dejara de respetar `OPENAI_BASE_URL`; con la versión utilizada, la redirección fue comprobada y las solicitudes de integración llegan al servidor local.

La auditoría inicial no modificó código ni ejecutó tests; la implementación y las verificaciones posteriores quedan registradas arriba. Las pruebas de integración quedan cerradas; no quedan tareas pendientes para este contrato.

**Commit y publicación:** `217b1c8` — `Completa contrato de códigos de salida QA`. Publicado correctamente en `origin/main`; al cierre de esa implementación, `main` estaba sincronizada con GitHub y el directorio de trabajo limpio.

## Punto de reanudación

- Al iniciar el cierre documental había cambios locales sin commit de las etapas 1 y 2. No se hizo commit ni push durante esas etapas ni durante esta actualización.
- La suite verificada para el cierre de etapa 3 tuvo 79 tests específicos de QA y 144 tests totales aprobados, sin fallos. Durante esta actualización documental no se ejecutaron tests.
- Antes de iniciar una nueva tarea, leer `AGENTS.md`, `docs/architecture.md`, `docs/technical-decisions.md` y `docs/development-log.md`.
- Próxima etapa: actualizar las instrucciones de `src/agents/qa-agent.js` para que expliquen explícitamente la clasificación derivada según la procedencia de las fuentes. La validación correspondiente en `src/validators/qa-validator.js` y sus pruebas quedó implementada y verificada en la etapa 3.
- Siguen fuera del alcance actual: persistencia, API, interfaz web, versionado, historial de revisiones, revisión humana formal y matching aproximado de citas.
