# Documentación Técnica: <Nombre del feature>

**Proyecto:** <dominio> — <descripción del portal>
**Drupal:** <X.Y.Z>
**Rama de implementación:** `<feature/rama>`
**Fecha de implementación:** <Mes Año>
**Enfoque:** <Developer (principal), Mantenedor, Administrador, Auditor>
**Estado del documento:** Vigente
**Versión del documento:** 1.0 (<fecha>)
**Responsable técnico:** Equipo de Desarrollo <Cliente>

---

## 1. Introducción

### 1.1 Objetivo funcional

- <Verbo + qué hace el feature>
- <…>

### 1.2 Necesidad del negocio

<Por qué el proyecto lo necesita, en 2–4 frases.>

### 1.3 Alcance técnico

- <Componente 1 y su alcance>
- <Qué NO incluye>

### 1.4 Módulos involucrados

| Módulo | Tipo | Rol |
|--------|------|-----|
| `<modulo>` | Custom / Contrib / Core | <qué hace aquí> |

### 1.5 Restricciones

| Restricción | Detalle | Fuente |
|-------------|---------|--------|
| Drupal / PHP | <versiones> | `<modulo>.info.yml` |

### 1.6 Guía de lectura por rol

| Rol | Qué busca | Secciones |
|-----|-----------|-----------|
| Developer | Cómo está construido y cómo extenderlo | 2, 3, 4, 5 |
| Mantenedor | Operar, diagnosticar y actualizar | 1.5, 7, 8, 9 |
| Administrador | Configurar y usar desde la interfaz | 6 |
| Auditor | Quién puede qué, qué datos toca, qué se registra | 2.5, 9 |

---

## 2. Arquitectura de la solución

### 2.1 Flujo general

```
<Origen>
  └── <paso 1>
        ├── <paso 2a>
        └── <paso 2b>
```

### 2.2 Diagrama de componentes

```mermaid
flowchart TD
  A[Contenido] --> B[Vista / Bloque]
  B --> C[Template Twig]
```

> **Nota:** <decisión de diseño y alternativa descartada>

### 2.3 Decisiones de arquitectura

| Decisión | Alternativas | Motivo | Consecuencias | Estado |
|----------|--------------|--------|---------------|--------|
| <qué se decidió> | <otras opciones> | <por qué> | <efectos buenos y malos> | Aceptada |

### 2.4 Conceptos transversales

- **Seguridad:** <permisos, saneado, escapado>
- **Caché:** <etiquetas y contextos>
- **Errores y registro:** <canal de log, qué se registra>
- **Rendimiento:** <límites, colas>

### 2.5 Seguridad y auditoría

| Permiso | Quién puede (roles) | Acceso restringido |
|---------|---------------------|--------------------|
| `<permiso>` | <roles reales> | Sí / No |

| Dato que maneja | Dónde se guarda | Evidencia |
|-----------------|-----------------|-----------|
| <tabla, archivo, configuración> | <ubicación> | `<archivo:línea>` |

- **Entradas y saneado:** <qué llega y cómo se valida>
- **Registro y trazabilidad:** <canal de log y qué registra>
- **Llamadas externas:** <ninguna o cuáles>
- **Dependencias:** <módulos, paquetes y librerías con licencia>

### 2.6 Estructura de carpetas y archivos

```tree
web/modules/custom/<modulo>/
├── <modulo>.info.yml          # <para qué sirve>
├── <modulo>.module            # <hooks>
├── src/
│   ├── Controller/…           # <qué hace>
│   └── Service/…              # <qué hace>
├── templates/ · js/ · css/     # <qué contienen>
└── tests/                     # no se versionan
```

---

## 3. Componentes involucrados

### 3.1 <Componente: content type / módulo / vista …>

<Qué es, en una frase.>

| Propiedad | Valor |
|-----------|-------|
| Machine name | `<machine_name>` |

*Administración → Estructura → <ruta del menú>*
URL: `/admin/structure/<…>`

![<Qué se ve en la captura>](01-<descripcion>.png "<Título corto>")

### 3.n Archivos importantes

| Archivo | Líneas | Responsabilidad |
|---------|--------|-----------------|
| `<ruta>` | <N> | <qué hace> |

---

## 4. Configuración en Drupal (archivos YAML en `config/sync/`)

```bash
docker exec <contenedor> bash -c "vendor/drush/drush/drush cim"
```

| Archivo | Descripción |
|---------|-------------|
| `config/sync/<archivo>.yml` | <qué configura> |

---

## 5. Rutas y endpoints

| Ruta | Tipo | Controlador / Display | Permisos |
|------|------|----------------------|----------|
| `/<ruta>` | Página / AJAX | `<Clase::metodo>` | `<permiso>` |

---

## 6. Guía para administradores de contenido

### 6.1 <Tarea principal>

*Administración → Contenido → Añadir contenido → <tipo>*

1. <Paso 1>
2. <Paso 2>
3. <Guardar y verificar>

![<Formulario de edición>](0N-<formulario>.png "<Título corto>")

---

## 7. Guía de QA / Verificación

### 7.1 Verificar el componente principal

1. <Qué abrir y qué debe verse>

### 7.2 Verificar flujos secundarios

- <Caso límite y resultado esperado>

### 7.3 Verificar la instalación

```bash
docker exec <contenedor> bash -c "vendor/drush/drush/drush pm:list --status=enabled | grep <modulo>"
docker exec <contenedor> bash -c "vendor/drush/drush/drush cr"
```

### Limitaciones conocidas

- <Lo que no se probó o no cubre>

---

## 8. Operación y mantenimiento

| Situación | Qué hacer |
|-----------|-----------|
| <algo falla o hay que reintentar> | <comando o pantalla> |

**Dónde mirar:** <canal de registro y pantallas>. **Volver atrás:** <qué se revierte y qué no>.

---

## 9. Riesgos y deuda técnica

| Riesgo | Impacto | Mitigación | Estado |
|--------|---------|------------|--------|
| <problema conocido> | <consecuencia> | <qué hacer> | Abierto |

---

## 10. Requerimientos y criterios de aceptación

<Solo si se piden: casos de uso, RF, RNF, criterios.>

---

## 11. Glosario

| Término | Significado |
|---------|-------------|
| <término> | <definición breve> |

---

## 12. Guía del desarrollador

> Solo si el enfoque incluye **Developer**. Cada subsección sale de «Anatomía de clases» del dossier. Detalle exigido: `references/audiences.md`.

### 12.1 Modelo mental

<Usar `classes.mmd` / `dependencias.mmd` del dossier, recortados a lo relevante.>

<5–8 líneas: problema que resuelve, las piezas principales y cómo se comunican.>

```mermaid
flowchart TD
  A[<Clase o servicio>]:::mod --> B[<Clase o servicio>]:::mod
```

### 12.2 Flujos paso a paso

#### Flujo: <nombre del flujo>

```mermaid
sequenceDiagram
  participant A as <Participante>
  participant B as <Participante>
  A->>B: <mensaje>
```

1. `<Clase::método>` (`<archivo>:<línea>`) — <qué hace y por qué>.
2. <…>

### 12.3 Anatomía de las clases

#### `<Clase>`

**Propósito:** <una frase>. **Archivo:** `<ruta>` (<N> líneas). **La usan:** `<archivos>`.

| Dependencia inyectada | Para qué |
|-----------------------|----------|
| `<Tipo $nombre>` | <motivo> |

| Método | Firma | Qué hace | Línea |
|--------|-------|----------|-------|
| `<método>` | `<(params): retorno>` | <qué hace, casos límite> | <N> |

**Código clave: `<método>`** (método ⚑ del dossier)

```php
// <ruta/archivo.php>:<inicio>-<fin>
<extracto real, copiado del archivo; 8–35 líneas; tramos omitidos con // …>
```

1. **L<n>–<m>** — <qué hace este bloque y por qué (límite, orden, caché, reintento)>.
2. **L<n>** — <caso límite: vacío, error, archivo grande>.

### 12.4 Modelo de datos

| Tabla / almacén | Columna | Significado |
|-----------------|---------|-------------|
| `<tabla>` | `<columna>` | <qué guarda> |

Ciclo de vida: <cuándo se crea, actualiza y borra una fila; qué caché invalida>.

### 12.5 Puntos de extensión

#### Cómo añadir <algo>

1. <Archivo a tocar y qué cambiar>.
2. <…>

### 12.6 Depuración y pruebas

| Quiero… | Hago… |
|---------|-------|
| Ver qué pasó | `<comando>` |
| Reproducir <caso> | `<comando>` |

### 12.7 Convenciones y trampas

- <Límite, efecto lateral u orden de ejecución que hay que respetar>.

### 12.8 Estado, caché y ciclo de vida

| Clave de State | Quién escribe | Quién lee | Quién borra |
|----------------|---------------|-----------|-------------|
| `<clave>` | `<Clase::método>` | `<Clase::método>` | `<…>` |

| Caché | Valor | Quién invalida |
|-------|-------|----------------|
| etiqueta `<etiqueta>` | <qué cachea> | `<Clase::método>` |

- **Actualizaciones:** <`hook_update_N` o «ninguna»>. **Desinstalación:** <qué limpia y qué queda>.
- **Eventos y JS:** <suscriptores y `Drupal.behaviors`, o «ninguno»>.

### 12.9 Impacto del cambio

| Si cambias… | Se ve afectado… | Cómo comprobarlo |
|-------------|-----------------|------------------|
| `<Clase::método>` | `<quién lo usa>` | `<comando o prueba>` |

### Historial de cambios

| Versión | Fecha | Cambio |
|---------|-------|--------|
| 1.0 | <fecha> | Primera versión |
