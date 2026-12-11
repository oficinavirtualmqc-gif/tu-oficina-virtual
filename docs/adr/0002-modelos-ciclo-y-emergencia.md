# ADR 0002: Modelos por papel, regreso a Nala y botón de emergencia

**Fecha:** 2026-12-11 · **Estado:** propuesto (falta OK de Arely)

## Contexto
En el live del día 1, el mentor describió su ciclo: orquestador → planificador → implementadores → verificación → **de regreso al orquestador**. Planea con un modelo inteligente (Opus en "extra high"), implementa con uno barato y verifica con uno inteligente.

## Decisión
- Nala (orquestadora): Opus 5.5 `xhigh`. Planificador: Sonnet 5.5 `medium`. Salas: Haiku 5.5 `low`. Águila verificadora: Opus 5.5 `high`. Todo en `src/oficina/modelos.js`.
- El reporte de verificación vuelve a Nala, que decide qué salas rehacer. Solo se rehace lo que falló.
- Primero corre el verificador de código (gratis); el águila solo revisa si el código no encontró nada.
- Máximo 3 vueltas y tope de gasto por oficina.
- Botón de emergencia con cuatro disparadores: el agente (campo `emergencia`), las reglas de bloqueo (`reglas/bloqueo.json`), el ciclo (topes) y el operador (`ALTO`).

## Alternativas descartadas
- **DeepSeek o GPT como en el ejemplo del mentor:** las respuestas del usuario son datos de su negocio, y nuestra regla es no mandarlos a otras IA.
- **15 vueltas como el mentor:** sirven en construcciones largas; aquí hay una persona esperando y un tope de gasto.
- **Generar imágenes con IA en el búho:** costo por imagen, lentitud y datos a otro proveedor. Se usa SVG con los colores del negocio y su foto.
