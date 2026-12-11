# Vistas

Adaptado de la Drupal User Guide (CC BY-SA 2.0, ver LICENSE): [qué es una vista](https://www.drupal.org/docs/user_guide/en/views-concept.html), [crear una lista](https://www.drupal.org/docs/user_guide/en/views-create.html). Los rótulos van en inglés como en la guía: **en el manual se usa el texto que muestra la pantalla del sitio**.

## Cómo explicarlo
Una **vista** es una lista que Drupal arma sola con el contenido guardado: tabla, cuadrícula, resúmenes, bloque, canal RSS.

## Dónde se hace
Estructura → Vistas, «Add view» (`/admin/structure/views/add`). Requiere los módulos Views y Views UI.

## Asistente, en orden
Nombre → qué muestra y de qué tipo → orden → crear página (título y ruta) → formato → elementos por página y paginador → enlace de menú → «Save and edit».

## En la pantalla de edición
- **Displays:** cada salida de la misma vista (página, bloque).
- **Fields:** qué datos se muestran; cada uno tiene etiqueta y formato, y se reordenan.
- «Update preview» muestra el resultado sin guardar; «Save» guarda.

## Para solo lectura
Al documentar una vista existente se capturan sus pantallas sin guardar. Las ventanas que se abren dentro del editor envían datos y el script las bloquea: sus opciones se leen de `views.view.<id>.yml`.

## Avisos
- El enlace de menú nuevo puede quedar en un lugar no deseado.
- El formato de imagen usado debe existir.
