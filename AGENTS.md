# AGENTS.md - Guía de trabajo del proyecto

## 1. Objetivo del proyecto

Desarrollar `agente-qa-ia`, una solución basada en agentes de IA para asistir en el ciclo de vida del desarrollo de software (SDLC), comenzando por el análisis funcional de requerimientos y el diseño y validación de pruebas QA.

El objetivo es construir una herramienta técnicamente sólida, extensible y aplicable a requerimientos reales, no solamente una demostración.

## 2. Forma de trabajo

- Analizar el código existente antes de proponer o realizar modificaciones.
- Explicar el problema que se busca resolver y justificar la solución propuesta.
- No modificar archivos sin autorización explícita del usuario.
- Trabajar con cambios pequeños, acotados y verificables.
- Antes de modificar una implementación, revisar sus dependencias y los tests relacionados.
- No asumir que una mejora implica reemplazar o simplificar controles existentes.

## 3. Criterios de calidad

- Preservar las validaciones funcionales y estructurales existentes.
- Evitar duplicar controles, advertencias o métricas.
- Mantener diferenciados los conceptos de validez, cobertura y preparación para ejecución.
- Respetar los contratos de entrada y salida de los agentes.
- Mantener coherencia entre schemas, agentes, normalizadores, validadores y tests.
- Priorizar soluciones explícitas, mantenibles y extensibles.
- No ocultar errores ni convertir inconsistencias en resultados aparentemente válidos.

## 4. Testing

- Ejecutar `npm test` después de cada modificación que pueda afectar el comportamiento.
- Agregar o actualizar tests para cubrir los nuevos comportamientos y regresiones.
- No eliminar ni debilitar tests existentes para conseguir que las pruebas pasen.
- Informar claramente la cantidad de tests aprobados y fallidos.
- No considerar terminado un cambio si existen fallos sin explicar.

## 5. Uso de herramientas

- Respetar la estructura y las convenciones actuales del proyecto.
- No incorporar dependencias nuevas sin justificar su necesidad.
- No modificar archivos `.env` ni exponer credenciales.
- No realizar commits ni push sin autorización explícita.
- No modificar archivos ajenos al alcance solicitado.

## 6. Comunicación con el usuario

- Explicar los cambios en español, con precisión técnica.
- Diferenciar hallazgos comprobados de hipótesis o recomendaciones.
- Indicar los archivos afectados y el motivo de cada modificación.
- Cuando se propongan comandos PowerShell, presentarlos de forma individual y ejecutable.
- No avanzar a una etapa posterior sin revisar el resultado de la etapa actual.

## 7. Documentación

- Mantener actualizada la documentación técnica cuando cambien la arquitectura o las decisiones del proyecto.
- Registrar las decisiones relevantes y sus fundamentos.
- Mantener un registro breve de avances, pruebas y próximos objetivos.
- Evitar copiar transcripciones completas de conversaciones; documentar únicamente el contexto técnico consolidado.
