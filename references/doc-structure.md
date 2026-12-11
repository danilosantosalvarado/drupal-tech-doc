# Estructura del `.md` de documentación técnica

Derivada de manuales reales y de arc42/MADR.
**Cuando el skill genera documentación, produce un `.md` con esta forma** y luego `scripts/build-pdf.mjs` lo convierte en PDF.
La plantilla lista para copiar es `templates/doc-template.md`.

## Dónde vive y cómo se llama

```
<docs-base>/YYYY-MM-DD-<feature>/            # docs/technical/ si existe; si no, docs/technical/
├── <feature>.md                             # o YYYY-MM-DD-<feature>.md (ambos se han usado)
├── NN-descripcion.png … (o screenshots/<feature>/NN-descripcion.png)
└── <feature>.pdf                            # salida de build-pdf.mjs
```

- Imágenes **junto al `.md`** o en `screenshots/<feature>/`; siempre ruta **relativa** en el `.md`.
- Nombres de imagen: `NN-` + descripción en minúsculas con guiones (`01-pagina-principal.png`, `07-pf-tabs-fields.png`).

## Cabecera (obligatoria, bloque único antes del primer `---`)

```markdown
# Documentación Técnica: <Nombre del feature>

**Proyecto:** <dominio> — <descripción del portal>
**Drupal:** <versión real de composer.json>
**Rama de implementación:** `<rama real de git log>`
**Fecha de implementación:** <Mes Año>          (o «Fecha de merge:» si se conoce)
**Enfoque:** Developer (principal), Mantenedor, Administrador, Auditor   (los elegidos en la Fase 0)
**Estado del documento:** Vigente | Borrador | Obsoleto
**Versión del documento:** 1.0 (<fecha de la última revisión>)
**Responsable técnico:** Equipo de Desarrollo <Cliente>

---
```

Alimenta la portada (todas las líneas `**Clave:** valor`) y la cabecera de página (texto de `Proyecto` antes de « — »).

## Secciones (numeración fija, saltos no permitidos)

| # | Sección | Tipo (Diátaxis) | Contenido |
|---|---------|-----------------|-----------|
| 1 | Introducción | Explicación | 1.1 Objetivo funcional (viñetas con verbo) · 1.2 Necesidad del negocio · 1.3 Alcance técnico · 1.4 Módulos involucrados (tabla *Módulo / Tipo / Rol*; + 1.5 Impacto SEO si aplica) |
| 2 | Arquitectura de la solución | Explicación | 2.1 Flujo general (árbol ASCII o Mermaid) · 2.2 Diagrama de componentes · 2.3+ flujos propios (AJAX, SEO, batch…) · **decisiones de diseño** · **Estructura de carpetas y archivos** (árbol en un bloque ```` ```tree ```` con un comentario por archivo; si hay dependencias fuera del módulo, mostrarlas aparte) |
| 3 | Componentes involucrados | Referencia | Una `###` por componente (content type, campos, paragraph types, módulo custom, controlador/form/bloque, template Twig, JS, CSS, vistas y displays, bloques, formato HTML, pathauto…). Cada una termina con su captura. Para un **módulo custom** incluir siempre: servicios (tabla *Servicio / Clase / Función*), hooks y plantilla, JS (diagrama de dependencias entre archivos), y **«Archivos importantes»** (tabla *Archivo / Líneas / Responsabilidad* con los 8–14 archivos que hay que conocer, ordenada por importancia) |
| 4 | Configuración en Drupal (YAML en `config/sync/`) | Referencia | Bloque `bash` con `drush cim` + tabla *Archivo / Descripción*. Si no se exporta config, decirlo |
| 5 | Rutas y endpoints | Referencia | Tabla *Ruta / Tipo / Controlador-Display / Permisos* |
| 6 | Guía para administradores de contenido | How-to | `### 6.n` por tarea, pasos **numerados**, ruta de menú en cursiva (*Administración → Estructura → …*), URL admin en código, captura del formulario |
| 7 | Guía de QA / Verificación | Verificación | 7.1 componente principal · 7.2 flujos secundarios · 7.3 comandos Drush (con la forma real de ejecutarlos) |
| 12 | Guía del desarrollador *(si el enfoque incluye Developer)* | Explicación / Referencia | 12.1 Modelo mental · 12.2 Flujos paso a paso · 12.3 Anatomía de las clases · 12.4 Modelo de datos · 12.5 Puntos de extensión · 12.6 Depuración y pruebas · 12.7 Convenciones y trampas (`references/audiences.md`) |
| 8–11 | *(módulos custom)* Operación y mantenimiento · Riesgos y deuda técnica · Requerimientos y criterios (si se piden) · Glosario | Referencia / How-to | Ver «Secciones de nivel profesional» más abajo |

**Se omiten del PDF** (aunque el `.md` fuente las tenga): internacionalización y *Solución de problemas*. Las *Limitaciones conocidas* sí van, dentro de la sección 7.

## Audiencias: developer, mantenedor, administrador y auditor

El **enfoque se pregunta antes** (Fase 0) y se escribe en la cabecera (`**Enfoque:** …`). Lo que exige cada perfil, y la **sección 12 Guía del desarrollador** (anatomía de clases, flujos, modelo de datos, extensión), están en `references/audiences.md`.

Cada manual indica en **1.6 Guía de lectura por rol** qué secciones lee cada audiencia (tabla *Rol / Qué busca / Secciones*), con los números reales. Detalle de roles y capas de Drupal: `references/audiences.md` y `references/drupal-layers.md`.

**2.x Seguridad y auditoría** (obligatoria si hay auditor) contiene, como tablas, con evidencia `archivo:línea`:

| Tabla | Contenido | Fuente en el dossier |
|-------|-----------|----------------------|
| Permisos y roles | Permiso, quién puede (roles reales), si es de acceso restringido | `permissions`, `drupal.permissionsByRole` |
| Datos que maneja | Tablas propias, archivos y su carpeta, configuración y *state*, datos personales que toca (o «ninguno») | `schemaTables`, `configInstall`, `drupal.tableRows` |
| Entradas y saneado | Qué entrada no confiable llega (archivos, formularios, atributos) y cómo se valida o escapa | `securitySignals` |
| Registro y trazabilidad | Canal de log, qué eventos registra, qué no registra | `securitySignals` (logger) |
| Llamadas externas | Servicios de terceros que usa o «ninguna» | `securitySignals` (llamada externa) |
| Dependencias | Módulos, paquetes y librerías con versión y licencia conocida | `dependencies`, `libraries` |

Una celda sin evidencia se escribe `[VERIFY: …]` o «no determinado»; nunca se rellena con suposiciones.

## Secciones de nivel profesional (arc42 + MADR)

Para un **módulo custom** o una funcionalidad con arquitectura propia, además de las secciones 1–7:

| Dónde | Contenido | Origen |
|-------|-----------|--------|
| **1.6 Guía de lectura por rol** (tabla *Rol / Qué busca / Secciones*) | Developer, mantenedor, administrador y auditor | audiencias |
| **1.5 Restricciones** (tabla *Restricción / Detalle / Fuente*) | Versión de Drupal y PHP, límites de memoria y tiempo, dependencias obligatorias, servicios que debe tener el servidor (p. ej. `tesseract`), convenciones del proyecto | arc42 cap. 2 |
| **2.x Decisiones de arquitectura** (tabla *Decisión / Alternativas / Motivo / Consecuencias / Estado*) | Una fila por decisión importante; formato corto de MADR | arc42 cap. 9, MADR |
| **2.x Conceptos transversales** | Subapartados: **Seguridad** (permisos, saneado, escapado), **Caché** (etiquetas, contextos), **Errores y registro** (canal de log, qué se registra), **Rendimiento** (límites, colas) | arc42 cap. 8 |
| **8. Operación y mantenimiento** | Qué se ejecuta y cuándo (cron, colas, Drush), dónde mirar si falla (canal de registro, pantallas), cómo reintentar, cómo volver atrás (qué se revierte y qué no), qué hacer al actualizar | runbook |
| **9. Riesgos y deuda técnica** (tabla *Riesgo / Impacto / Mitigación / Estado*) | Problemas conocidos, límites, lo que no se probó, cambios sin commit | arc42 cap. 11 |
| **10. Requerimientos y criterios de aceptación** | (antes sección 8) casos de uso, RF, RNF y criterios | arc42 cap. 10 |
| **11. Glosario** (tabla *Término / Significado*) | Términos técnicos y del dominio que un lector nuevo no conoce | arc42 cap. 12 |

**Historial de cambios** (apéndice opcional): tabla *Versión / Fecha / Cambio* para que ninguna nota del texto tenga que decir «recientemente».

Reglas de redacción y lista de verificación: `references/writing-style.md`.

## Profundidad técnica de un módulo custom (obligatoria)

Un manual de módulo debe permitir a alguien nuevo **encontrar el código sin buscarlo**. Antes de redactarlo, obtener de los archivos reales (nunca de memoria):

```bash
find <modulo> -type f -not -path '*/tests/*' -not -path '*/node_modules/*' | sort | while read f; do printf '%6s  %s\n' "$(wc -l < "$f")" "$f"; done
grep -n '^function \|Implements' <modulo>.module                       # hooks
grep -nE '^\s*(public|protected)?\s*(static )?function |const ' src/**/*.php  # métodos y constantes
```

- **Estructura de carpetas** (sección 2): árbol con un comentario por archivo y una línea por carpeta de apoyo; separar lo que vive fuera del módulo (`web/libraries/`).
- **Archivos importantes** (sección 3): tabla con líneas y responsabilidad; avisar con `> **Importante:**` del archivo más grande o frágil.
- **Estados, límites y umbrales** (tamaños, tiempos, memoria, reintentos): tabla *Límite / Valor / Dónde* con la constante o función que lo define.
- **Cada módulo se documenta solo**: no nombrar otros módulos propios salvo como dependencia declarada en `.info.yml`; las integraciones inversas (quién lo reutiliza) no van en su manual.

## Convenciones de escritura

- Español para la explicación; **inglés** para machine names, rutas, clases y comandos.
- Cada componente de la sección 3: una frase de qué es → tabla de propiedades (*Propiedad / Valor*) o campos → URL admin (`/admin/structure/…`) → captura.
- **Qué motor usar:** secuencias → Mermaid (`sequenceDiagram`); flujos con decisiones y arquitecturas con grupos → Mermaid por defecto o ```` ```d2 ```` si `d2` está instalado (mejor resultado, ver `references/pdf-design.md`).
- **Diagramas Mermaid**: usar clases semánticas `:::client`, `:::mod`, `:::dep`, `:::core`, `:::db` (cilindro `[("tabla")]`), `:::ext`, `:::warn` (ver `references/pdf-design.md` § Diagramas); no definir `classDef` propios salvo necesidad.
- Diagrama de **flujo** (árbol): `Nodo → field → paragraph → …` con `├──`/`└──`. Diagrama de **componentes**: cajas `┌─┐` con flechas `▼`. Para relaciones complejas usar ```` ```mermaid ````.
- Código: siempre con la ruta del archivo en la primera línea como comentario; recortar a lo relevante; el template completo solo si es corto.
- Capturas: `![Qué se ve](NN-x.png "Título corto")` **inmediatamente debajo** del texto que ilustra; *viewport only*, nunca página completa. El PDF les asigna el código `F<sección>.<sub><letra>` (`F3.2a`); **citarlas en el texto** como `[F3.2a]` (el texto que introduce la figura debe decir qué mirar, como en los manuales). Si no hay captura: `> **Nota:** Captura no disponible — requiere <condición>.`
- Avisos: `> **Nota:** …` (información), `> **Importante:** …` (riesgo), `> **Tip:** …` (atajo). Máximo 2–4 por documento.
- Tablas: `Módulo / Tipo / Rol`, `Archivo / Descripción`, `Ruta / Tipo / Controlador / Permisos`, `Propiedad / Valor`. Sin imágenes dentro de tablas.
- Sin metadatos de transición («Al momento de redactar…») ni listas de pendientes; si falta algo, nota explícita.
- Nada de `[placeholder]` sin rellenar: se verifica con `grep -n '\[.*\]' doc.md` antes de generar el PDF.

## Verificación antes de generar el PDF

```bash
# imágenes referenciadas vs existentes
grep -oE '\]\(([^)"]+\.png)' doc.md | sed 's/](//' | while read f; do [ -f "$f" ] && echo "ok $f" || echo "FALTA $f"; done
# secciones sin saltos
grep -n '^## \|^### ' doc.md
```
