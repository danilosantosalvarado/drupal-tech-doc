# drupal-tech-doc

Skill de Claude Code que genera la **documentación técnica de un desarrollo Drupal** a partir del código real: un `.md` con estructura fija y capturas, y un **PDF** con diseño profesional. Se dirige a cuatro audiencias: **developer**, **mantenedor**, **administrador** y **auditor**.

> Regla de oro: todo dato técnico sale del código (dossier). Lo que no se puede comprobar se marca `[VERIFY: …]`; nunca se inventa.

## Requisitos

- Node.js ≥ 18
- Chrome o Chromium (macOS, Linux o Windows). Si no hay, `CHROME_PATH=/ruta/al/chrome` o
  `node scripts/node_modules/playwright-core/cli.js install chromium`
- Red solo la primera vez: los scripts instalan `playwright-core` y `yaml` en `scripts/node_modules`
- Opcional: binario [`d2`](https://d2lang.com) (`D2_PATH`) para diagramas ```` ```d2 ````
- Para el dossier con datos reales de Drupal: Drush accesible (local, Docker, DDEV o Lando)

## Instalación

Copiar esta carpeta a `~/.claude/skills/drupal-tech-doc/` (global) o a `.claude/skills/drupal-tech-doc/` (por proyecto). No hay nada más que configurar.

## Uso

En Claude Code: `/drupal-tech-doc` o frases como «documenta el módulo X». El skill pregunta primero el **enfoque** (developer, mantenedor, administrador, auditor) y sigue estas fases:

```
0 Alcance → 1 Recopilar → 2 Plan → 3 Capturar → 4 Redactar → 5 Verificar → 6 PDF → 7 Entrega
```

Los scripts también se pueden usar solos (`$SKILL_DIR` = esta carpeta):

```bash
node $SKILL_DIR/scripts/collect.mjs <modulo> --out <carpeta>/dossier --drush "<comando de Drush>" --uri <url>
node $SKILL_DIR/scripts/shots.mjs   <carpeta>/shots.json
node $SKILL_DIR/scripts/verify.mjs  <manual.md> --dossier <carpeta>/dossier --audience developer,auditor
node $SKILL_DIR/scripts/build-pdf.mjs <manual.md> [-o salida.pdf] [--brand otra-marca.json]
node $SKILL_DIR/scripts/index.mjs   docs/technical
```

## Estructura

| Carpeta | Qué contiene |
|---------|--------------|
| `SKILL.md` | Flujo por fases y reglas (lo único que Claude carga siempre) |
| `references/` | Guías que se leen bajo demanda: audiencias, capas de Drupal, estructura del `.md`, redacción, diseño del PDF |
| `templates/` | Esqueleto del `.md` |
| `theme/` | Marca y estilo: `brand.json`, `theme.css`, `diagrams.json`, `d2-classes.d2` |
| `scripts/` | `collect`, `shots`, `verify`, `build-pdf`, `index` y `lib/runtime.mjs` |
| `assets/vendor/` | Mermaid, ELK, Paged.js y marked incluidos (sin red al generar el PDF) |

## Personalizar la marca

Copiar `theme/brand.json` a `theme/brand.local.json` y editar la copia (colores, texto del pie, nombre en la cabecera): se usa sola y no se versiona. También se puede pasar otro archivo con `--brand`. Estilos del PDF: `theme/theme.css`. Diagramas: `theme/diagrams.json`.

## Limitaciones

- Diagramas Mermaid incluidos: flujo, secuencia, clases, estados y ER (el resto se recortó del paquete para reducir peso).
- El recolector analiza el código con expresiones regulares, no con un parser de PHP; las claves de State o de caché armadas por concatenación no se detectan.
- La verificación de citas `archivo:línea` comprueba que la línea exista, no que diga lo citado.

## Licencia

MIT (ver `LICENSE`). Los componentes de `assets/vendor/` conservan sus licencias. `references/site/` adapta la Drupal User Guide y va bajo CC BY-SA 2.0 (ver `references/site/LICENSE`).

Pruebas: `node --test scripts/test/*.test.mjs`.
