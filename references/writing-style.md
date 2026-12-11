# Guía de redacción y calidad

Reglas de escritura del manual. Se derivan de la **Google developer documentation style guide**, de **arc42** (qué debe cubrir una documentación de arquitectura) y de **MADR** (cómo registrar decisiones). Revisar el `.md` contra esta lista antes de generar el PDF.

## Redacción

| Regla | Ejemplo |
|-------|---------|
| **Voz activa**: se nombra quién hace la acción | «`PdfBookTextStore::sync()` guarda el texto», no «el texto es guardado» |
| **Condición antes de la instrucción** | «Si el PDF pesa más de 15 MB, ejecute `drush pdv:extract`», no al revés |
| **Secuencias en lista numerada**, el resto en viñetas | Pasos = `1. 2. 3.`; opciones = `-` |
| **Código en formato de código**, **elementos de interfaz en negrita** | Pulse **Guardar configuración**; ejecute `drush cr` |
| **Enlaces descriptivos** | «guía de estilo de Google», no «clic aquí» |
| **Texto alternativo** en cada imagen (el `alt` de `![alt](…)` describe lo que se ve) | `![Formulario con la carpeta de destino resaltada](…)` |
| **Títulos en minúscula tras la primera palabra** (como se escribe en español) | «Estructura de carpetas y archivos» |
| **Fechas inequívocas** | «10 de noviembre de 2026» o `2026-11-10` |

## Palabras y frases a evitar

- Relleno y énfasis vacío: «simplemente», «fácilmente», «obviamente», «robusto», «sin fisuras».
- Frases atadas al tiempo que caducan solas: «al momento de redactar», «actualmente», «próximamente». Se sustituyen por un dato fechado en el historial de cambios o por una nota explícita («cambio local sin commit»).
- Anunciar funciones que no existen. Lo pendiente va en «Riesgos y deuda técnica».
- «Etc.» sin enumerar: se enumera o se quita.

## Qué debe cubrir una documentación de arquitectura (arc42)

Las 12 secciones de arc42 y dónde viven en este manual:

| arc42 | Sección del manual |
|-------|--------------------|
| 1. Introducción y objetivos | 1.1–1.2 |
| 2. Restricciones | 1.5 Restricciones |
| 3. Contexto y alcance (interfaces externas) | 1.3 y 2.1 |
| 4. Estrategia de la solución | 2.4 Decisiones de diseño |
| 5. Vista de bloques de construcción | 2.3 componentes y 3 |
| 6. Vista de ejecución | 2.1–2.2 flujos y secuencias |
| 7. Vista de despliegue | 4 Configuración y 8 Operación |
| 8. Conceptos transversales | 2.x Conceptos transversales (seguridad, caché, errores, rendimiento) |
| 9. Decisiones de arquitectura | 2.x Decisiones de arquitectura (tabla estilo MADR) |
| 10. Requisitos de calidad | 10 Requerimientos (RNF) |
| 11. Riesgos y deuda técnica | 9 Riesgos y deuda técnica |
| 12. Glosario | 11 Glosario |

## Registro de decisiones (estilo MADR, versión corta)

Cada decisión importante, costosa o discutible se anota con: **Contexto** (qué problema), **Alternativas**, **Decisión y motivo**, **Consecuencias** (buenas y malas) y **Estado** (propuesta, aceptada, reemplazada). Una fila de tabla por decisión; si una decisión necesita más de cinco líneas, merece su propia subsección.

## Lista de verificación final

- [ ] Cada afirmación técnica sale del código o de la configuración reales (nombres, rutas, constantes, límites).
- [ ] Ninguna frase caduca sola («al redactar», «actualmente»).
- [ ] Cada imagen tiene `alt` descriptivo y está citada en el texto con `[F…]`.
- [ ] Los pasos son listas numeradas y las condiciones van primero.
- [ ] Los riesgos conocidos y lo que no se probó están escritos, no omitidos.
- [ ] Un lector nuevo puede encontrar el código con la estructura de carpetas y la tabla de archivos importantes.
