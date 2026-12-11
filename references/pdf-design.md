# Diseño del PDF — drupal-tech-doc

Este archivo es **todo lo que hay que leer** cuando solo se pide el diseño o el PDF de un `.md` ya escrito
("genera el PDF", "aplica el diseño del skill", "regenera el documento"). No hace falta el flujo de exploración del `SKILL.md`.

## Uso rápido

```bash
# Necesita Node >= 18 y Chrome/Chromium; las dependencias de Node se instalan solas la primera vez
node $SKILL_DIR/scripts/build-pdf.mjs <ruta/doc.md> [-o salida.pdf] [--brand otra-marca.json]
```

- Sin `-o`, el PDF queda junto al `.md` con el mismo nombre. Las imágenes se resuelven **relativas al `.md`**.
- Chrome se busca en `CHROME_PATH`, `/Applications/Google Chrome.app`, el caché de Playwright y rutas de Linux.
- `--html-only` deja el HTML intermedio (`*.build.html`) para depurar estilos.
- Marca (colores, nombre en cabecera, pie): `theme/brand.json`, reemplazado por `theme/brand.local.json` si existe. Estilos: `theme/theme.css`. Nada más depende de ellos.

## Origen del diseño

Combina dos fuentes:

1. Manuales previos en PDF: paleta de la marca, A4, tablas con cabecera de marca, avisos NOTA, bloques tipo IDE, códigos de figura `F3.1a`. Aquellos se hicieron con un script `docx` por documento; este diseño sale directamente del `.md`.
2. Los manuales **Forcontu «Experto en Drupal 10»** (libro de referencia, no incluido en el skill), de los que se toma la **estructura de libro**: portada con numeral de fondo y banda inferior, cabecera con la *unidad* actual, pie con título y página, jerarquía H2/H3 azul, texto justificado, pie de figura con filetes y referencias `[F3.3a]` en el texto. Solo se imita la maqueta; ni el contenido ni la marca.

## Sistema visual

| Token | Valor | Uso |
|-------|-------|-----|
| `primary` | `#E60F4B` (rosa) | **Solo acentos**: títulos de sección (`##`), cabecera de tablas, marca y línea de la cabecera de página, barra del pie de figura, portada. No usarlo en código, viñetas ni diagramas |
| `secondary` | `#0253C0` (azul) | Subtítulos, enlaces, nodos de diagramas Mermaid, aviso *Tip* |
| `ink` / `muted` | `#1A1A1A` / `#555555` | Texto / texto secundario |
| `surface` | `#F5F7FA` | Fondo de diagramas y filas pares |
| `noteBg` / `noteBorder` | `#FFF8E1` / `#F9A825` | Aviso *Nota* |
| `codeBg` | `#2D2D2D` | Bloques de código tipo IDE |
| Fuente | Arial / Helvetica; código `Courier New` | Cuerpo 10.5 pt, código 8 pt |

Página **A4**, márgenes 18 mm laterales, 24 mm arriba, 27 mm abajo.

**Regla de color:** el rosa es un acento (≈10 % de la página). Si un elemento nuevo necesita énfasis, usar azul (`secondary`), gris o ámbar antes que más rosa.

## Componentes (qué escribir en el `.md` → qué se dibuja)

| En el `.md` | Resultado |
|-------------|-----------|
| `# Documentación Técnica: Nombre` + líneas `**Clave:** valor` + `---` | **Portada** (estilo libro): marca arriba a la izquierda, **numeral gigante de fondo** con la versión mayor de `**Drupal:**` (10.3.1 → «10»), responsable en gris, título en rosa 40 pt, «Documentación Técnica» en negro, metadatos en versalitas grises, cuadrícula de 6 cuadros y **banda inferior azul** con la fecha, la marca y el texto de pie |
| (automático) | **Tabla de contenidos** con puntos guía y número de página real (secciones `##` y `###`) |
| `## 1. Título` | Título de sección rosa 18 pt, **siempre en página nueva** |
| `### 1.1 Título` | Subtítulo azul con filete azul fino debajo |
| `#### Título` (y `h3` de nivel 4) | Azul claro, sin línea, como los apartados de los manuales |
| `#### Título` | Sub-subtítulo gris oscuro |
| Tabla Markdown | Cabecera rosa con texto blanco, filas alternas, no corta filas entre páginas |
| `` `código` `` | Código en línea **neutro** (fondo gris `#F0F0F0`, texto oscuro, monoespaciada), como en los PDF de referencia; nunca rojo |
| ```` ```yaml ```` / `php` / `twig` / `bash`… | Bloque **tipo IDE**: barra oscura con 3 puntos, etiqueta y color de sintaxis. Si la **primera línea** es un comentario con una ruta (`# config/sync/x.yml`, `// web/modules/…/Foo.php`), esa ruta pasa a ser la etiqueta de la barra |
| ```` ``` ```` sin lenguaje con `├ └ │ ─ ┌ ┐ ▼` | **Diagrama ASCII** en panel gris con borde azul; la fuente se reduce sola para que no se corte |
| ```` ```tree ```` | Mismo panel con la etiqueta «Estructura de carpetas y archivos» (árbol de un módulo) |
| ```` ```mermaid ```` | **Diagrama vectorial** (flowchart, sequenceDiagram, C4, etc.) con la paleta de marca |
| `> **Nota:** …` | Aviso amarillo |
| `> **Importante:** …` / `> **Advertencia:** …` | Aviso ámbar/naranja (más fuerte que Nota, sin rosa) |
| `> **Tip:** …` | Aviso azul |
| `![descripción](ruta.png "Título corto")` | **Figura** centrada con marco fino y **pie de manual**: filete superior oscuro, inferior azul, código **`F3.2a`** (sección.subsección + letra, automático) en negrita, título en azul y la descripción debajo |
| `[F3.2a]` en el texto | Referencia a la figura en negrita. El código es predecible: `F` + número de la `###` donde está la imagen + letra por orden (`F3.2a`, `F3.2b`…) |
| Párrafos | Texto **justificado** con guiones (como los manuales). Ruta de menú y URL en dos líneas consecutivas salen en líneas separadas |
| Listas | Viñetas gris oscuro; numeradas sin cambios |
| Cabecera de páginas | Izquierda: `marca | Documentación Técnica — Nombre` (la marca sale de `**Proyecto:**` antes del primer « — » o « (»). **Derecha: la sección actual** («3. Componentes involucrados»), como la «Unidad N» de los manuales. Filete de marca debajo |
| Pie de páginas | Filete oscuro; izquierda el texto de `brand.json`; derecha `Título | N / M` con el número en negrita (la portada no lleva cabecera ni pie) |

Además el PDF incluye **marcadores** (outline) y etiquetas de accesibilidad (`tagged`), así que se navega por el panel lateral del lector.

## Buenas prácticas de diseño (investigación)

Aplicadas aquí o recomendadas al escribir el `.md`:

- **Portada con versión y fecha** y **TOC automático** con número de página: lo piden todas las guías de documentación técnica.
- **Cabecera/pie sobrios** y numeración abajo; la portada sin ellos.
- **Una idea visual por página**: figura con pie numerado y referenciada en el texto («ver Figura 3»); alt text descriptivo (accesibilidad).
- **Diagramas con nivel de detalle** (modelo C4: contexto → contenedores → componentes) en Mermaid cuando haya relaciones;
  ASCII solo para árboles de datos y estructuras de campos.
- **Separar tipos de contenido** (marco Diátaxis): *explicación* (arquitectura, decisiones), *referencia* (campos, rutas, YAML),
  *how-to* (guía de administradores, pasos numerados) y *verificación* (QA). Cada sección del skill es uno de ellos; no mezclarlos.
- **Avisos con significado**: Nota (información), Importante (riesgo de error/pérdida), Tip (atajo). No abusar: 2–4 por documento.
- **Código con contexto**: siempre con la ruta del archivo en la primera línea; recortar a lo relevante.
- Fuentes: Paged Media CSS (running headers, `@page`), Paged.js, guías de *document design* y el marco Diátaxis.

## Diagramas

**Motor actual:** Mermaid **12.3** con el layout **ELK** (`assets/vendor/mermaid12/` y `elk/`, sin red). Toda la configuración está en **`theme/diagrams.json`** (layout, espaciados, tema, CSS, clases de color); `build-pdf.mjs` solo la lee. Para cambiar el aspecto de todos los diagramas se edita ese archivo, no el script.

### Clases semánticas (colores consistentes)

En un `flowchart` se añaden solas si el diagrama no define sus propias `classDef`. Se usan con `:::clase`:

| Clase | Para qué | Aspecto |
|-------|----------|---------|
| `client` | Navegador, usuario, punto de entrada | Azul claro, borde azul |
| `mod` | Componentes del módulo documentado | Blanco, borde azul |
| `dep` | Dependencia o módulo externo del proyecto | Rosa claro, borde rosa (el único uso del rosa en diagramas) |
| `core` | Core de Drupal, librerías, infraestructura | Gris |
| `db` | Base de datos, tabla, almacenamiento | Verde, usar forma cilindro `[("texto")]` |
| `ext` | Opcional o externo | Blanco con borde punteado |
| `warn` | Riesgo o error | Ámbar |

Formas útiles: `(["inicio"])` estadio, `[("tabla")]` cilindro, `{"¿decisión?"}` rombo (solo si hay bifurcación real).

### Reglas de dibujo

- **Secuencia:** máximo 5 participantes; mensajes de ≤ 35 caracteres.
- **Flujo y componentes:** máximo ~10 nodos, etiquetas de ≤ 25 caracteres con `<br/>`; `LR` para cadenas, `TB` si hay pocos niveles; agrupar con `subgraph` (máx. 4) y no cruzar aristas por los títulos.
- Las cadenas de prioridad (A → B → C) se dibujan mejor con rectángulos que con rombos.
- Un diagrama más alto que una página se escala y queda ilegible: partirlo en dos.

### Trampas conocidas (ya resueltas en la configuración; no revertir)

- **Texto recortado dentro de los nodos:** pasa con `htmlLabels: false` o con `padding` bajo. Se mantiene `htmlLabels: true` y `padding: 22`.
- **`<svg>` en línea parte la maqueta:** Paged.js lo divide entre páginas y entra en bucle. Por eso cada diagrama se inserta como `<img>` con el SVG embebido (sigue siendo vectorial).
- **Fuente:** se fija `Arial` en `themeVariables.fontFamily` y `fontSize`; si no, Mermaid mide con una fuente y dibuja con otra.

### Mermaid vs D2: prueba real (noviembre 2026)

Mismos tres diagramas dibujados con ambos motores:

| Diagrama | Mermaid 12 + ELK | D2 0.9.0 (ELK / TALA) | Ganador |
|----------|------------------|-----------------------|---------|
| **Flujo con decisión** | Rombo enorme, mucho espacio vacío | Rombo apaisado, ramas compactas, texto en negrita | **D2** |
| **Componentes / arquitectura** | Bien, aristas ortogonales | ELK: igual de claro y con títulos de grupo en negrita; TALA: colocó los grupos en vertical y salió largo y estrecho | **D2 con ELK** (por poco) |
| **Secuencia** | Numeración de pasos, notas y texto legible | Texto pequeño, sin notas ni numeración, mucho espacio | **Mermaid** |
| Instalación | Nada: va dentro del skill | Binario `d2` de ~40 MB por máquina | **Mermaid** |
| Licencia | MIT | MPL-2.0; TALA anunciado como código abierto en sept. 2026, pero la página `terrastruct/TALA` aún dice «cerrado, con marca de agua sin licencia» | Mermaid (sin dudas) |

**Decisión:**

- **Por defecto Mermaid 12 + ELK** para todo, y **siempre para secuencias**.
- **D2 opcional** para flujos con decisiones y arquitecturas con muchos grupos: un bloque ```` ```d2 ```` se compila con el binario `d2` (en el PATH o en `D2_PATH`) usando layout **ELK**. TALA queda desactivado: no mejoró la arquitectura de prueba, es aleatorio (añadir un nodo cambia todo el dibujo) y su licencia es contradictoria.
- Si falta `d2`, el bloque se sustituye por un aviso en el PDF: **no es obligatorio instalarlo**.
- Las clases de color (`client`, `mod`, `dep`, `core`, `db`, `ext`, `grp`) también existen para D2 (`theme/d2-classes.d2`) y se usan con `{ class: mod }`.

```d2
direction: down
g: Se guarda el nodo { class: client; shape: oval }
p: "¿Hay texto?" { class: mod; shape: diamond }
t: Tabla de texto { class: db }
g -> p
p -> t: sí
```

### Otras alternativas evaluadas

| Opción | Estado |
|--------|--------|
| Graphviz / PlantUML | Maduros para grafos densos y UML, poco pulido visual: descartados por ahora |
| Kroki (API unificada: D2, Graphviz, PlantUML, Excalidraw…) | Útil si algún día se quieren varios lenguajes autohospedados con Docker; hoy no aporta |
| Mermaid 10 + dagre (anterior) | Reemplazado: cruces de aristas y títulos de subgrafo solapados |

Cómo evolucionar: probar el cambio en `theme/diagrams.json` (layout, espaciados, `themeCSS`, `classDefs`) o en `theme/d2-classes.d2` y comparar en el PDF.

## Limitaciones conocidas del generador

- Paged.js no resuelve `target-counter` en todas las versiones: los números del TOC se calculan en el DOM tras paginar (ya resuelto en `build-pdf.mjs`).
- Los márgenes inferiores de Paged.js no pintan contenido: el pie se inyecta como elemento (ya resuelto).
- Mermaid necesita ejecutar JS: se usa la copia local de `assets/vendor/` (sin red). Detalle de los diagramas en la sección «Diagramas».
- Imágenes con más de 190 mm de alto se reducen; tablas con celdas enormes pueden cortar una fila entre páginas.
