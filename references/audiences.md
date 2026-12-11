# Audiencias y perfiles

Qué lee cada audiencia, qué exige el manual para cada una y qué se pregunta al empezar. El enfoque **se pregunta antes de recopilar** (Fase 0) y decide las secciones obligatorias, la profundidad y lo que verifica `verify.mjs --audience`.

## Las cuatro audiencias

| Frente | Rol | Qué necesita del manual | Secciones principales |
|--------|-----|-------------------------|-----------------------|
| **Técnico** | **Developer** | Entender cómo está construido y cómo extenderlo sin romperlo | 2 Arquitectura, 3 Componentes, 3.x Archivos importantes, 4 Configuración, 5 Rutas |
| **Técnico** | **Mantenedor** | Operar, diagnosticar, actualizar y conocer los límites | 1.5 Restricciones, 2.x Decisiones, 8 Operación, 9 Riesgos y deuda técnica, 7 QA |
| **Gestión y control** | **Administrador** | Configurar y usar el desarrollo desde la interfaz | 6 Guía para administradores (pasos, rutas de menú, capturas), 3.x capturas, permisos por rol |
| **Gestión y control** | **Auditor** | Comprobar quién puede qué, qué datos toca, qué se registra y qué depende de terceros | 2.x **Seguridad y auditoría**, 9 Riesgos, historial de cambios, trazabilidad al código (`archivo:línea`) |

La subsección **1.6 Guía de lectura por rol** del manual repite esta tabla con los números de sección reales.

El enfoque **se pregunta al usuario antes de recopilar** (Fase 0). Las respuestas deciden qué secciones son obligatorias, con qué profundidad se redactan y qué verifica `verify.mjs --audience`.

## Pregunta de la Fase 0 (obligatoria, primera acción)

`AskUserQuestion` con selección múltiple:

- **Developer** — entender a fondo cómo está construido y cómo extenderlo.
- **Mantenedor** — operar, diagnosticar y actualizar.
- **Administrador** — configurar y usar desde la interfaz.
- **Auditor** — permisos, datos, registro y dependencias.

Si elige varias, preguntar cuál es la **principal** (define el orden y el peso del manual). Si no responde, se asumen las cuatro y se avisa. El perfil elegido se pasa a `verify.mjs --audience` y se escribe en la cabecera del `.md` (`**Enfoque:** Developer (principal), Mantenedor`).

## Qué exige cada perfil

| Perfil | Secciones obligatorias | Profundidad |
|--------|------------------------|-------------|
| **Developer** | 2 (arquitectura y decisiones), 3 (componentes y archivos importantes), 4, 5 y **12 Guía del desarrollador** | **Detalle máximo.** Cada clase, método público y flujo explicados con su archivo:línea. Ver abajo |
| **Mantenedor** | 1.5, 2.3–2.4, 7, 8, 9 | Procedimientos con comandos reales, límites con su constante, qué hacer cuando algo falla |
| **Administrador** | 3 (capturas), 6 | Pasos numerados, rutas de menú, capturas; sin código |
| **Auditor** | 2.5 Seguridad y auditoría, 9 | Tablas con evidencia `archivo:línea`; nada sin comprobar |

## Developer: la Guía del desarrollador (sección 12)

Un developer nuevo debe poder **entender el diseño sin abrir el código** y saber **por dónde tocar**. Se redacta con el bloque «Anatomía de clases» del dossier (`dossier.md`), leyendo además cada archivo citado.

| Subsección | Qué contiene | Fuente |
|------------|--------------|--------|
| 12.1 Modelo mental | Párrafo de 5–8 líneas: qué problema resuelve, las 3–5 piezas y cómo se hablan; diagrama de componentes con **cada clase principal** | dossier (servicios, clases) |
| 12.2 Flujos paso a paso | Un `sequenceDiagram` por flujo real (guardar, mostrar, cola, Drush) + lista numerada citando `Clase::método` y `archivo:línea` en cada paso | `collaborators`, hooks, rutas |
| 12.3 Anatomía de las clases | Una `####` por clase: **propósito**, dependencias inyectadas (por qué cada una), tabla de métodos públicos *(Método / Firma / Qué hace / Línea)*, quién la usa, qué lanza o devuelve en los casos límite, y **código clave comentado** de los métodos ⚑ (extracto real + explicación por bloques) | `classes[]` completo, `methods[].bodyLines`, lectura del archivo |
| 12.4 Modelo de datos | Tablas, columnas con su significado, ciclo de vida de una fila (cuándo se crea, actualiza, borra), caché asociada | `schemaTables`, código de `save/delete` |
| 12.5 Puntos de extensión | «Cómo añadir …»: un formateador, una opción, un tipo de archivo, un comando Drush; qué archivos tocar en orden; contratos que no se pueden romper | plugins, servicios, hooks |
| 12.6 Depuración y pruebas | Dónde mirar (`logger`, `drush ws`), cómo reproducir un caso con Drush/`php:eval`, qué pruebas existen y cómo correrlas (aunque no se versionen) | `git.testsOnDisk`, `tests/` |
| 12.7 Convenciones y trampas | Límites que muerden (tiempo, memoria), efectos laterales, orden de ejecución de hooks, lo que **no** hay que cambiar sin revisar X | `limits`, comentarios del código |
| 12.8 Estado, caché y ciclo de vida | Tabla de **claves de State** (quién la escribe/lee/borra), **metadatos de caché** (etiquetas, contextos, `max-age`) y quién los invalida, **hooks de actualización** (`hook_update_N`), `hook_uninstall` y qué queda sin limpiar, **suscriptores de eventos** y **comportamientos JS** (`Drupal.behaviors`, `drupalSettings`) | `stateKeys`, `cacheMetadata`, `updateHooks`, `hasUninstallHook`, `eventSubscribers`, `jsBehaviors` |
| 12.9 Impacto del cambio | Tabla *Si cambias… / Se ve afectado… / Cómo comprobarlo*: por cada clase pública o servicio, quién lo usa (`usedBy`) y la prueba o comando que lo ejercita | `classes[].usedBy`, `collaborators` |

Reglas del developer:

- **Diagramas generados:** `classes.mmd` y `dependencias.mmd` del dossier se recortan (≤ 9 nodos) y se pegan en 12.1 y 12.3; no se dibujan a mano.
- **Todo método público de un servicio** aparece en 12.3 (el verificador lo exige); los `protected`/`private` solo si explican un flujo.
- Cada paso de un flujo cita `archivo:línea`; si el comportamiento depende de datos externos (OCR, Drupal), se dice.
- Se explica el **porqué** del diseño (límite, caché, reintentos), no solo el qué; si el código no lo dice: `[VERIFY: motivo]`.
- **Código clave comentado (obligatorio):** todo método público de 15 líneas o más (marcado ⚑ en el dossier) lleva un extracto **real** del código, con la cabecera `// ruta:inicio-fin` en la primera línea y una explicación debajo. Reglas:
  - El extracto se **copia** del archivo (nunca de memoria); `verify.mjs` lo compara línea a línea con el código y marca error si no coincide. Se pueden omitir tramos con `// …`.
  - Entre 8 y 35 líneas por extracto; si el método es más largo, se parte en tramos con su propia cabecera.
  - Debajo, una lista numerada que explica el extracto **por bloques** (qué hace cada grupo de líneas, citando `L<n>`), el **porqué** (límite, orden, caché, reintento) y qué pasa en los casos límite (vacío, error, archivo grande).
  - Clases con un método de 30 líneas o más sin extracto son error de verificación; con 15–29, advertencia.
  - También llevan extracto (aunque sean cortos): el hook principal, la plantilla Twig o la ruta de cada flujo de 12.2, y el contrato de cualquier punto de extensión de 12.5.
- Los bloques de código siguen siendo cortos fuera de este caso: solo lo que aclare un contrato o un paso.

## Otros perfiles: ajustes de redacción

- **Mantenedor:** cada procedimiento = situación → comando → resultado esperado → cómo deshacer.
- **Administrador:** nada de nombres de clase; usar los textos de la interfaz tal como aparecen.
- **Auditor:** una afirmación = una evidencia; permisos por **rol real** (de Drush), no solo por defecto del módulo.

## Otras preguntas de la Fase 0 (solo las que no se puedan deducir)

1. ¿Hay una rama, MR o ticket que delimite el alcance? ¿Se documenta el módulo entero o solo el cambio?
2. ¿Hay entorno de producción o de pruebas con datos reales para las capturas? ¿Cuál es seguro consultar (solo lectura)?
3. ¿Hay requisitos de cumplimiento (protección de datos, accesibilidad, licencias) que el auditor deba ver?
4. ¿El manual es nuevo o actualiza uno existente (modo crear o modo actualizar)?
