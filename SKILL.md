---
name: drupal-tech-doc
description: Use when the user asks to document a Drupal feature, module, or development (for developers, maintainers, administrators and auditors) ("quiero documentar", "genera documentación técnica de", "crear doc de"), OR asks only for the document design / PDF of an existing technical-doc .md ("genera el PDF", "aplica el diseño del skill", "regenera el documento"), in any Drupal project
---

# Drupal Technical Documentation

Genera documentación técnica de features Drupal ya implementados: un **`.md` con estructura fija + capturas**, y de él un **PDF con diseño profesional** (portada, TOC con páginas, diagramas, avisos, código tipo IDE).

**Announce at start:** "Voy a usar el skill `drupal-tech-doc` para generar la documentación técnica."

## Ubicación del skill (portátil)

`$SKILL_DIR` es la carpeta de este skill (la que indica «Base directory for this skill» al cargarlo; por defecto `~/.claude/skills/drupal-tech-doc`). Todos los comandos usan esa variable: el skill se puede copiar a otro equipo sin cambios. Primera ejecución: los scripts instalan solos `playwright-core` y `yaml` (necesita Node ≥ 18 y red) y buscan Chrome/Chromium en macOS, Linux y Windows; si no hay, indican cómo instalarlo (`CHROME_PATH` o `playwright-core install chromium`).

## Elegir el modo (primero)

| Si el usuario… | Modo | Qué leer |
|----------------|------|----------|
| Pide documentar un desarrollo Drupal (no hay `.md`) o actualizar un manual | **A. Generar / actualizar** | Este archivo + `references/audiences.md` y `references/drupal-layers.md` + `references/doc-structure.md` + `templates/doc-template.md` + `references/writing-style.md`, y al final `references/pdf-design.md` |
| Ya tiene un `.md` y pide el PDF / el diseño / regenerarlo | **B. Solo diseño** | **Solo `references/pdf-design.md`**, ejecutar `scripts/build-pdf.mjs`. No explorar el código ni tomar capturas |
| Pide cambiar colores, marca o estilo | **B** | `references/pdf-design.md` → editar `theme/brand.local.json` (copia de `brand.json`, no versionada) / `theme/theme.css` |
| Pide ajustar contenido de un `.md` existente | **B** + editar el `.md` según `references/doc-structure.md` | |

> **Si el usuario pasa un `.md` como argumento** (`/drupal-tech-doc @…/doc.md`), es modo B: se convierte ese archivo; no se reescribe.

## Elegir la ruta (modo A, antes de la Fase 0)

| El trabajo es… | Señales | Ruta |
|----------------|---------|------|
| **Site building**: construido desde la interfaz | piden documentar un tipo de contenido, una vista, campos; no hay módulo propio | Seguir **`references/ruta-site-building.md`** en lugar de las fases de abajo |
| **Contrib**: instalar y configurar un módulo de la comunidad | está en `modules/contrib` | Aún sin ruta propia: avisar al usuario y acordar el alcance antes de seguir |
| **Custom**: código propio | está en `modules/custom` | Fases de abajo |

Si mezcla varias, se elige la principal y se le dice al usuario cuáles quedan fuera. Si no está claro, preguntar. Si el proyecto no es Drupal, decirlo antes de empezar.

## Archivos del skill

```
drupal-tech-doc/
├── SKILL.md              ← flujo por fases y reglas (este archivo)
├── README.md · LICENSE   ← para quien instala o copia el skill
├── references/           ← se leen bajo demanda, una idea por archivo
│   ├── audiences.md      ← las 4 audiencias, qué exige cada enfoque, guía del developer (sección 12), preguntas de la Fase 0
│   ├── drupal-layers.md  ← capas de Drupal y qué dato del dossier cubre cada una
│   ├── doc-structure.md  ← estructura exacta del .md (secciones, cabecera, convenciones)
│   ├── writing-style.md  ← redacción, arc42 ↔ secciones, MADR y lista de verificación final
│   ├── ruta-site-building.md · lector-nuevo.md · site/
│   └── pdf-design.md     ← diseño del PDF: tokens, componentes .md → visual, diagramas
├── templates/doc-template.md  ← esqueleto del .md para copiar
├── theme/                ← lo que se edita para cambiar marca o estilo
│   ├── brand.json · theme.css · diagrams.json · d2-classes.d2
├── scripts/
│   ├── collect-site.mjs  ← dossier de un tipo de contenido y sus vistas (config/sync)
│   ├── collect.mjs       ← dossier del módulo (código + Drupal + Git), solo lectura
│   ├── shots.mjs         ← capturas desde shots.json
│   ├── verify.mjs        ← manual vs. código (+ comprobación inversa)
│   ├── build-pdf.mjs     ← .md → PDF (Node + Chrome)
│   ├── index.mjs         ← índice del conjunto de manuales
│   ├── lib/runtime.mjs   ← dependencias bajo demanda y búsqueda de Chrome (macOS/Linux/Windows)
│   └── package.json
└── assets/vendor/        ← mermaid, elk, paged.js, marked (sin red)
```

## Modo B — Solo diseño / PDF

```bash
node $SKILL_DIR/scripts/build-pdf.mjs <ruta/doc.md> [-o salida.pdf]
```

1. Verificar que las imágenes del `.md` existen (comando de `references/doc-structure.md`).
2. Generar el PDF y **renderizar 3–4 páginas** (portada, TOC, una con figura, una con diagrama) para comprobar que no hay cortes ni páginas vacías.
3. Informar la ruta del PDF, páginas y tamaño. Si algo del `.md` no encaja con el diseño (tabla enorme, diagrama ASCII ancho), corregir el `.md`, no el script.

## Modo A — Generar o actualizar la documentación de un desarrollo Drupal

El manual se dirige a cuatro audiencias en dos frentes: **técnico** (developer, mantenedor) y **gestión y control** (administrador, auditor). Detalle en `references/audiences.md` y `references/drupal-layers.md`. **Regla de oro: todo dato técnico sale del dossier (código real); lo que no tiene evidencia se marca `[VERIFY: …]`, nunca se inventa.**

```
Fase 0 Alcance ─► 1 Recopilar ─► 2 Plan ─► 3 Capturar ─► 4 Redactar ─► 5 Verificar ─► 6 PDF ─► 7 Entrega
```

### Fase 0 — Alcance y entorno

1. **Preguntar el enfoque ANTES de todo** (primera acción de la fase, no se omite): con `AskUserQuestion`, selección múltiple — **Developer**, **Mantenedor**, **Administrador**, **Auditor**; si elige varias, cuál es la principal. Define las secciones obligatorias y la profundidad (`references/audiences.md`): el **developer** recibe la sección 12 «Guía del desarrollador» con anatomía de cada clase, flujos paso a paso y puntos de extensión, en detalle máximo. Después, solo lo que no se pueda deducir (máximo 4 más, lista en `references/audiences.md` y `references/drupal-layers.md`): alcance (módulo entero o cambio de una rama/MR), entorno seguro para capturas, requisitos de cumplimiento, **modo** (crear o actualizar). Guardar el enfoque como `$AUDIENCE` y escribirlo en la cabecera del manual.
2. **Detectar el entorno** (sin `-it`): Drush (`CLAUDE.md` → `Makefile` → `docker-compose.yml` → `.ddev/` → `.lando.yml` → `vendor/drush/drush/drush`), `$SITE_URL`, versión de Drupal (`composer.json`), `$DATE`, carpeta de salida `docs/technical/$DATE-<feature>/`. Resolver enlaces simbólicos antes de editar.
3. Si ya existe un manual, **modo actualizar**: se ejecuta la Fase 1 con `--doc <manual.md>` y se editan solo las secciones afectadas, respetando lo escrito a mano (ver Fase 4).

### Fase 1 — Recopilar (scripts, no memoria)

```bash
node $SKILL_DIR/scripts/collect.mjs <ruta/al/modulo> \
  --out <carpeta>/dossier --doc <manual.md> \
  --drush "docker exec <contenedor> vendor/drush/drush/drush" --uri $SITE_URL
```

Genera `dossier.json` (para el verificador) y `dossier.md` (lectura): árbol con líneas, servicios, rutas, permisos, plugins, hooks, comandos Drush, límites con `archivo:línea`, bibliotecas, tablas, señales de seguridad (acceso, saneado, registro, llamadas externas, caché), historia de Git, cambios sin commit, pruebas sin versionar, **retraso del manual** y, con Drush, datos reales de Drupal (displays, formatos de texto, plugins del editor, **roles por permiso**, colas, filas de tablas). Es de **solo lectura**.

**Leer `dossier.md` completo antes de seguir** (incluye «Anatomía de clases»: firma, doc, dependencias, colaboradores y usuarios de cada método; es la base de la sección 12; además trae capas extra —suscriptores de eventos, claves de State, metadatos de caché, `hook_update_N` y `hook_uninstall`, `Drupal.behaviors`, acceso por ruta, Composer— y deja `classes.mmd` y `dependencias.mmd` junto al dossier para los diagramas). Lo que falte (README, tickets, decisiones de diseño, MR) se pide al usuario o se lee de `README.md`, `git log` y el código. Para módulos grandes se pueden repartir lecturas entre subagentes (uno por carpeta de `src/`), siempre contrastando con el dossier.

### Fase 2 — Plan (aprobación del usuario)

Proponer, antes de capturar o redactar: el **índice** del manual con qué secciones lee cada audiencia, la **lista de capturas** (`shots.json`) y los datos que quedarán `[VERIFY]`. Esperar la aprobación o los ajustes.

### Fase 3 — Capturar

Escribir `shots.json` junto al manual (formato y reglas en `references/capturas.md`) y ejecutar:

```bash
node $SKILL_DIR/scripts/shots.mjs <carpeta>/shots.json [--only 01-x.png]
```

Estándar fijo: ventana de 960 px, densidad ×2, sin barra de administración, avisos ni banner de cookies, recorte al elemento relevante con margen en blanco, resaltado en rosa. Atender los `aviso` de la salida y **mirar cada imagen** antes de redactar. **Texto o tabla en lugar de captura** para pantallas volátiles o ilegibles (p. ej. tablas anchas). Una captura que falla no se sustituye en silencio: se anota `> **Nota:** Captura no disponible — <motivo>`.

### Fase 4 — Redactar

Partir de `templates/doc-template.md` y seguir `references/doc-structure.md` (estructura), `references/audiences.md` (profundidad según `$AUDIENCE`) y `references/writing-style.md` (redacción). Si el enfoque incluye Developer, **leer cada archivo fuente citado**, copiar los extractos de los métodos ⚑ y explicarlos por bloques (**código clave comentado**), y redactar la sección 12 completa; si no, eliminar la sección 12 de la plantilla. Cada dato técnico se copia del dossier; los **límites, constantes y permisos** con su valor real. Las tablas de **Seguridad y auditoría** se llenan con `securitySignals`, `permissionsByRole`, `schemaTables` y `libraries`.

- Qué leer según el frente: técnico → `src/` y la tabla de archivos importantes; gestión y control → rutas de menú, permisos por rol y capturas.
- Modo actualizar: tocar solo secciones cuyo código cambió (`docLag.changedSince`), conservar lo que sigue correcto y anotar la versión en el **Historial de cambios**.
- Lo que no se puede comprobar: `[VERIFY: qué falta y cómo comprobarlo]`.

### Fase 5 — Verificar

```bash
node $SKILL_DIR/scripts/verify.mjs <manual.md> --dossier <carpeta>/dossier [--audience $AUDIENCE]
```

Comprueba, **contra el código**: símbolos (`Clase::método`, constantes), rutas de archivos, comandos y opciones de Drush, permisos, límites numéricos (MB y segundos), imágenes y su texto alternativo, citas `[F…]`, estructura exigida según audiencia, frases que caducan y marcadores `[VERIFY]`; y la **comprobación inversa**: rutas, permisos, servicios, comandos, plugins, colas, tablas y configuración del código que el manual no menciona. Corregir hasta **0 errores**; revisar cada advertencia (o justificarla). Pasar también la lista de `references/writing-style.md`.

### Auditoría de lectura (entre Verificar y PDF)

Con el manual en 0 errores, ejecutar `references/lector-nuevo.md`: un subagente nuevo que solo ve el manual. Corregir lo crítico y lo que bloquea, máximo dos rondas; si no aprueba, entregarlo como «no aprobado».

### Fase 6 — PDF

Ver «Modo B» (`build-pdf.mjs`). Renderizar y revisar 3–4 páginas.

### Fase 7 — Entrega

Informar en cuatro grupos: **Creado/Actualizado** (rutas del `.md` y del PDF), **Recomendado** (otros manuales que faltan), **Huecos** (`[VERIFY]` y advertencias abiertas) y **Pendientes del código** (cambios sin commit, pruebas sin versionar, retraso). Regenerar el índice del conjunto:

```bash
node $SKILL_DIR/scripts/index.mjs docs/technical
```

## Reglas

| Regla | Detalle |
|-------|---------|
| Idioma | Español en la explicación; inglés en machine names, rutas y comandos |
| Imágenes | Inline, nunca en tablas; viewport only; citadas en el texto como `[F3.2a]` |
| Color | Rosa de marca solo como acento (títulos `##`, cabecera de tablas, portada, marca de la cabecera); código en línea gris neutro, diagramas y subtítulos en azul, avisos Nota (amarillo), Importante (ámbar), Tip (azul) |
| Maqueta | Estilo libro: portada con numeral, cabecera con la sección actual, pie `Título \| N / M`, texto justificado (detalle en `references/pdf-design.md`) |
| Diagramas | Mermaid compacto (≤ 5 participantes / ~8 nodos); reglas en `references/pdf-design.md` |
| Drush | `$DRUSH` detectado, sin `-it` |
| Config YAML | Referenciar `config/sync/<archivo>.yml` |
| Omitir | Secciones de «Comandos Docker», i18n y «Solución de problemas» |
| Diseño | Solo en `theme/` o `references/`; nunca estilos dentro del `.md` |
| Antes de afirmar «listo» | PDF generado **y** páginas renderizadas y revisadas |

## Referencia rápida

```bash
$DRUSH cr                                   # caché
$DRUSH uli --uri=$SITE_URL                  # login para capturas
$DRUSH pm:list --status=enabled | grep <f>  # módulo habilitado
$DRUSH sql:query "SELECT alias FROM path_alias WHERE alias LIKE '%<f>%' LIMIT 5;"   # nodos de ejemplo
$DRUSH cex                                  # exportar config
```
