# Ruta site building: tipos de contenido y vistas hechos desde la interfaz

El manual enseña a hacerlo paso a paso. No usa `doc-structure.md` ni la Guía del desarrollador.

## Fases

1. **Alcance.** Preguntar quién va a leerlo y qué sabe. Elegir el tipo de contenido (bundle).
2. **Recopilar** (solo lectura):
   ```bash
   node $SKILL_DIR/scripts/collect-site.mjs <config/sync> --bundle <id> --out <carpeta>/dossier
   ```
   Leer `dossier.md` completo. La exportación puede estar atrasada respecto al sitio: comprobar con `drush config:status` y, si difiere, avisar.
   La configuración **no muestra lo que hace el código al guardar**. Buscar el bundle en todo el código propio y leer cada coincidencia (`presave`, `insert`, `update`, `form_alter`, accesos):
   ```bash
   grep -rnE "['\"]<bundle>['\"]" web/modules/custom web/themes/custom
   ```
   Si un módulo cambia la publicación, envía correos o redirige, el manual lo dice.
3. **Plan.** Proponer índice de tareas y lista de capturas. Esperar aprobación.
4. **Capturar** con `scripts/shots.mjs` (formato en `references/capturas.md`): una captura por pantalla usada en los pasos, recortada, con `mark` sobre lo que se pulsa. Se abren formularios y no se guardan; el script bloquea todo envío. Un asistente de varios pasos se documenta hasta donde no escriba, y el resto va con texto.
5. **Redactar** desde `templates/tutorial-site-building.md`. Leer solo las guías del tema que el dossier usa: `references/site/contenido-y-campos.md`, `references/site/vistas.md`.
6. **Verificar** hasta 0 errores:
   ```bash
   node $SKILL_DIR/scripts/verify.mjs <manual.md> --dossier <carpeta>/dossier
   ```
7. **Auditar** como lector sin contexto (`references/lector-nuevo.md`).
8. **PDF** con `scripts/build-pdf.mjs` y revisar páginas.

## Reglas de redacción

- Un paso, una acción. El texto de botones y campos, tal como aparece en pantalla.
- La captura va justo después del paso que ilustra.
- Todo lo que el manual afirma sale del dossier o de una pantalla vista. Si no, `[VERIFY: …]`.
- Temas sin guía propia (bloques, taxonomía, permisos, idiomas): explicar solo lo que muestra el dossier o la pantalla.
