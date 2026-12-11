# Auditor: lector sin contexto

## Cómo se ejecuta
Lanzar un **subagente nuevo** y darle solo este encargo y la ruta del manual. No darle código, dossier ni resumen de la conversación: con ese contexto completaría los huecos sin notarlo. Sin subagentes, hacer la revisión como pasada aparte y decir al usuario que no fue independiente.

## Encargo (copiar tal cual)

> Lee el manual en `<ruta>` y no abras ningún otro archivo. Eres una persona que no conoce este proyecto ni Drupal. Intenta cumplir cada tarea siguiendo solo lo escrito. No uses lo que sabes para rellenar huecos: si tendrías que adivinar, es un hallazgo. No edites el manual.
>
> Comprueba:
> - **Relevante:** ¿sé para quién es y qué voy a lograr?
> - **Fácil de encontrar:** ¿llego a mi tarea sin leer todo?
> - **Comprensible:** ¿entiendo cada término la primera vez que aparece?
> - **Utilizable:** en cada paso, ¿sé qué hacer, quién lo hace, dónde y qué debo ver al terminar? ¿Alguna frase admite dos lecturas? ¿Alguna causa o beneficio se afirma sin explicarlo?
>
> Por cada hallazgo entrega: **Dónde** (sección), **Cita** (texto exacto), **Por qué me detiene**, **Gravedad** (crítico: haría un daño o dice algo contradictorio; bloquea: no puedo seguir; confunde: sigo con dudas; mejora), **Sugerencia** (sin inventar datos: si falta uno, di cuál).
>
> Sin cita no hay hallazgo. No inventes problemas: «sin hallazgos» es una respuesta válida. Termina con **APROBADO** (ningún crítico ni bloquea) o **NO APROBADO**.

## Qué hacer con el resultado
1. Corregir los críticos y los que bloquean, comprobando cada dato en el dossier o en la pantalla.
2. Volver a verificar y auditar con otro subagente. **Máximo dos rondas.**
3. Si no queda aprobado, entregar como «no aprobado» con la lista pendiente.

El auditor no comprueba que lo escrito sea cierto (eso es `verify.mjs`) ni sustituye a una persona real.
