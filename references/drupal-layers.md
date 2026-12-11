# Capas de Drupal que puede tocar un desarrollo

Lista de comprobación de **qué capas puede tocar un desarrollo** y dónde se documenta cada una. `scripts/collect.mjs` rellena casi todas las columnas «Fuente en el dossier»; lo que el dossier no trae se pregunta o se marca `[VERIFY]`.

| Capa | Qué buscar | Fuente en el dossier | Sección del manual | Lee |
|------|-----------|----------------------|--------------------|-----|
| **Entidades y campos** | Tipos de contenido y bundles afectados, campos (tipo, cardinalidad, traducible, directorio), modos de visualización | `drupal.displays`, `config` (Drush); `config/sync` | 3.x, 4 | Dev, Admin |
| **Plugins** | Formatter, widget, filter, bloque, *queue worker*, plugin de CKEditor 5, condición, tipo de campo | `plugins`, `classes[].attributes` | 3.x | Dev |
| **Servicios e inyección** | Servicios, argumentos, etiquetas, suscriptores de eventos, decoradores | `services`, `classes[].constructor` | 2.3, 3.x tabla de servicios | Dev |
| **Hooks y tema** | `hook_*` implementados, preprocess, plantillas Twig y sus variables, `hook_help` | `hooks`, `twig` | 3.x | Dev |
| **Rutas y acceso** | Rutas, controladores, formularios, permisos exigidos, CSRF, acceso personalizado | `routes`, `permissions` | 5, 2.x Seguridad | Dev, Aud |
| **Permisos y roles** | Permisos que define el módulo y **qué roles los tienen** | `permissions`, `drupal.permissionsByRole` | 2.x Seguridad y auditoría, 6 | Admin, Aud |
| **Configuración** | Archivos de `config/install` y esquema, qué está en `config/sync` y qué solo en la base de datos, `settings.php` | `configInstall`, `configSchema`, `drupal.config` | 4, 9 Riesgos | Dev, Maint |
| **Caché y render** | Etiquetas, contextos, `max-age`, caché de página y de bloque | `securitySignals` (caché) | 2.x Conceptos transversales | Dev, Maint |
| **Colas, cron y *batch*** | Workers, tiempo por ejecución, elementos pendientes, procesos por lotes | `plugins` (QueueWorker), `drupal.queues`, `limits` | 8 Operación | Maint |
| **Base de datos** | Tablas propias (`hook_schema`), columnas, filas, `hook_update_N` | `schemaTables`, `drupal.tableRows` | 2.x Seguridad y auditoría, 3.x | Dev, Aud |
| **Activos** | Bibliotecas, JS/CSS, dependencias, librerías vendorizadas, artefactos compilados | `libraries`, `js`, `buildArtifacts` | 3.x, 9 | Dev, Maint |
| **Traducción** | Campos traducibles, idiomas activos, textos con `t()` | `drupal.languages`, configuración de campos | 3.x | Admin |
| **Eventos y *state*** | `EventSubscriberInterface`, claves de State, `hook_update_N`, `hook_uninstall` | `eventSubscribers`, `stateKeys`, `updateHooks`, `hasUninstallHook` | 12.8 | Dev, Maint |
| **Comportamiento en el navegador** | `Drupal.behaviors`, `once()`, `drupalSettings` que consume el JS | `jsBehaviors`, `libraries` | 12.8 | Dev |
| **Acceso por ruta y etiquetas de servicio** | `_custom_access`, `_entity_access`, tags (`event_subscriber`, `access_check`…) | `routeAccess`, `serviceTags` | 5, 12.3 | Dev, Aud |
| **Seguridad** | Saneado, escapado, comprobaciones de acceso, subida de archivos, llamadas externas | `securitySignals` | 2.x Seguridad y auditoría | Aud, Dev |
| **Registro y trazabilidad** | Canal de log, mensajes al usuario, qué se registra y qué no | `securitySignals` (logger, mensajes) | 2.x Seguridad y auditoría, 8 | Aud, Maint |
| **Operación** | Comandos Drush, pantallas de administración, procedimientos | `drushCommands`, `menu` | 8 | Maint, Admin |
| **Dependencias** | Módulos de Drupal, paquetes de Composer, librerías JS, licencias | `dependencies`, `libraries` | 1.4, 1.5, 2.x Auditoría | Maint, Aud |
| **Pruebas y calidad** | Pruebas, si se versionan, cómo ejecutarlas | `git.testsOnDisk`, `git.testsTracked` | 9 Riesgos | Maint |
| **Historia y estado** | Rama, commits, cambios sin commit, retraso del manual | `git`, `docLag` | 9 Riesgos, historial de cambios | Aud, Maint |
