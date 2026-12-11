# Tipos de contenido y campos

Adaptado de la Drupal User Guide (CC BY-SA 2.0, ver LICENSE): [entidades y campos](https://www.drupal.org/docs/user_guide/en/planning-data-types.html), [crear un tipo de contenido](https://www.drupal.org/docs/user_guide/en/structure-content-type.html), [campos](https://www.drupal.org/docs/user_guide/en/structure-fields.html), [formularios](https://www.drupal.org/docs/user_guide/en/structure-form-editing.html), [presentación](https://www.drupal.org/docs/user_guide/en/structure-content-display.html). Los rótulos van en inglés como en la guía: **en el manual se usa el texto que muestra la pantalla del sitio**.

## Cómo explicarlo
- **Tipo de contenido:** un molde. Todo contenido de ese tipo tiene los mismos campos.
- **Campo:** un dato del molde (texto, imagen, fecha, enlace).

## Dónde se hace
| Tarea | Ruta |
|-------|------|
| Crear el tipo | Estructura → Tipos de contenido (`/admin/structure/types`), «Add content type» |
| Campos | menú del tipo, «Manage fields»: «Create a new field» o «Re-use an existing field» |
| Cómo se llena | «Manage form display»: control (widget) de cada campo |
| Cómo se ve | «Manage display»: etiqueta, formato y orden |

## Opciones que el lector debe entender
- Del tipo: nombre, descripción, etiqueta del título, vista previa, instrucciones, publicado por defecto, portada, fijado arriba, revisiones, mostrar autor y fecha, menús disponibles.
- Del campo: etiqueta, número de valores, obligatorio, texto de ayuda. Según el tipo: extensiones, carpeta, tamaño, dimensiones y texto alternativo (imagen); enlaces permitidos (enlace).

## Avisos
- Los valores por defecto de publicación no cambian los contenidos ya creados.
- Un cambio de presentación puede no verse hasta limpiar la caché.
