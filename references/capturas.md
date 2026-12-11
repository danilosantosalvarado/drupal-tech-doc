# Capturas: manifiesto y encuadre

`node scripts/shots.mjs <carpeta>/shots.json [--only 01-x.png]`

```json
{
  "baseUrl": "http://sitio.local",
  "login": { "drush": "docker exec contenedor vendor/bin/drush", "uri": "http://sitio.local" },
  "shots": [
    { "name": "01-tipos.png", "url": "/admin/structure/types",
      "selector": "tr:has(a[href$='/types/manage/article/fields'])",
      "mark": ["tr:has(a[href$='/types/manage/article/fields']) .dropbutton-wrapper"] },
    { "name": "02-titulo.png", "url": "/node/add/article",
      "clip": { "of": "#edit-title-wrapper", "until": "#edit-body-wrapper", "width": 540 } }
  ]
}
```

## Opciones por captura

| Clave | Para qué |
|-------|----------|
| `selector` | Capturar un elemento completo, incluido lo que sobresale de él |
| `clip` | Región desde el elemento `of` hasta el final de `until`, con `width`; `height: "fit"` usa la de `of` |
| `mark` | Elementos a rodear con el recuadro (lista) |
| `hide` | Elementos que estorban en esta captura (lista); no mueve el resto |
| `pad` | Margen en blanco, 20 px por defecto |
| `actions` | `click`, `select`, `fill`, `openDetails`, `wait`, `waitFor`, `eval` |

Sin `selector` ni `clip` sale la ventana entera, sin margen: evitarlo.

## Reglas

- Una captura enseña **una** cosa: la zona del paso, no la pantalla.
- Marcar el control completo (en Drupal, `.dropbutton-wrapper`, no su primer enlace).
- `aviso ... muy grande para la página`: partir en dos recortes o sustituir por una tabla.
- `aviso ... no se encontró lo que se debía resaltar`: corregir el selector.
- Mirar cada PNG antes de redactar: el script no sabe si la imagen muestra lo que el texto dice.
- Solo lectura: se abren formularios, no se guardan. El script bloquea los envíos, no los GET con efectos.
