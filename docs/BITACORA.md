# Bitácora de agentes

Cada agente anota aquí al terminar: fecha y hora, quién (IA y modelo), tarea de `REPARTO.md`, archivos tocados, resultado de `npm test` y qué falta.

- 2026-12-11 · Claude Opus 5.5 (sesión de Claude Desktop) · Motor, ciclo, reglas de bloqueo, MCP, panel de Deska, pruebas. `npm test`: 16/16. Falta: tareas 1–7 de `REPARTO.md`.
- 2026-12-11 · Claude Haiku 5.5 (Dex, Claude Code) · Tarea 1 de `REPARTO.md`, rama `interfaz-web`. Archivos: `public/index.html`, `public/estilo.css`, `public/app.js` (nuevos). Sin cambios en `src/`, `reglas/`, `prompts/` ni `functions/`. `npm test`: 16/16. Sin commit. Falta: probar en navegador; imágenes de personajes en `public/personajes/` (tarea 3); enlace "Ver mi oficina" depende de la tarea 2.
- 2026-12-11 · Claude Opus 5.5 (verificador, sin editar `public/`) · Revisión de la tarea 1. `npm test`: 16/16. **1 falla para Dex:** `public/app.js:201` trata `f.costo` como número, pero el motor manda un objeto (`medidor.resumen()`: `{costoUsd, llamadas, tokensDeCache, porAgente}`), así que la página mostraría "$NaN USD". Corrección: usar `f.costo?.costoUsd`. El resto coincide con el motor (fases `orquesta/construye/listo/verifica/aprueba/replanea`, nombres de los 7 perfiles, eventos `paso` y `fin`). Pendiente: la fase `alto` (emergencia) no se marca en pantalla; probar en navegador.
- 2026-12-11 · Claude Haiku 5.5 (Dex, Claude Code) · Tarea 7 de `REPARTO.md`: segunda opinión sobre `src/` (sin editar). `npm run simular`: 172/173; la única falla es la imagen del águila (tarea 3, pendiente). Revisados: `src/motor/` (ciclo, llm, verificadorDatos, esquemas, huella), `src/servicio.js`, `src/mcp.js`, `functions/`, parte de `src/flujos/`. No revisado a fondo: `src/flujos/` completo, `src/conectores/`, `src/oficina/paquetes.js`.

  **Fallas, por prioridad:**
  1. `src/motor/ciclo.js:98` — `aprobado` manda sobre `pasa` de cada sala. Si el águila responde `aprobado: true` con una sala `pasa: false`, la oficina se aprueba; si responde `aprobado: false` con todas `pasa: true`, el reporte queda vacío y también se aprueba. Corrección: derivar el reporte solo de `revision.revision` y aprobar solo si queda vacío.
  2. `src/motor/ciclo.js:52` — en las vueltas 2 y 3, los encargos de Nala no se filtran contra el reporte: puede rehacer salas que ya pasaron. Viola PLAN §6 ("solo se rehace lo que falló") y gasta de más. Corrección: en vueltas >1, filtrar `orden.encargos` a los `sala_id` del reporte.
  3. `src/motor/llm.js:18` — `costoUsd` devuelve 0 en silencio si el modelo de la respuesta no está en `PRECIOS` (por ejemplo, un id con fecha o un modelo de respaldo). El tope de gasto y el costo que ve el usuario quedan subcontados. Corrección: avisar o fallar si el modelo no tiene precio.
  4. Tope por visitante al día y tope mensual (PLAN §9, punto 8) no existen en `src/` ni en `functions/`. Solo hay tope por oficina (`LIMITES.topeUsdPorOficina`). `/api/armar` y `armar_oficina` del MCP pueden repetirse sin límite con respuestas distintas.
  5. `src/motor/verificadorDatos.js:73` — `digitosFuente.includes(n)` compara subcadenas de dígitos: un precio corto ("$5") pasa si cualquier "5" aparece en las respuestas (un teléfono, una cantidad). Falso negativo. `src/motor/verificadorDatos.js:11` — `RE_TELEFONO` puede marcar fechas o números largos como teléfonos inventados (falso positivo). Corrección: comparar número completo, no subcadena, y exigir un patrón de teléfono más estricto.
  6. `src/motor/llm.js:86` — `JSON.parse` sin validar el esquema. Una respuesta malformada lanza `SyntaxError` (no `Emergencia`) y la oficina termina en "Algo falló" sin reintento. Corrección: capturar y tratarlo como error reintentable o como `Emergencia` con motivo claro.
  7. `src/motor/ciclo.js:67` — `Promise.all` lanza todas las salas a la vez. En la primera vuelta ninguna lee la caché de las otras y cada una paga escritura de caché (1.25×). Hipótesis, sin medir: conviene lanzar una sala primero y después el resto. Verificar con `costo.porAgente` de una corrida real.
  8. `src/servicio.js:37` y `src/motor/huella.js:4` — la huella no incluye la versión de prompts ni de modelos. Si cambian, durante 7 días se entregan oficinas armadas con la versión anterior. Corrección: incluir una versión en la huella.
  9. Menor: `functions/mcp.js` (`leer`) quita `respuestas` pero no pasa por `vistaPublica`, así que `ver_oficina` y `/api/oficina/:id` devuelven campos distintos. Unificar.

  Lo que sí cuadra con el plan: el verificador de datos corre antes que el águila; las reglas de bloqueo y la recepción revisan la entrada antes de gastar; `ALTO` se revisa en `llamarAgente`; las fases de eventos coinciden con lo que lee `public/app.js`. La corrección de `f.costo` que señaló el verificador anterior ya está aplicada en `public/app.js:203`.

  Pendiente: nada se editó en `src/`. Falta confirmar con una corrida real el costo de caché (punto 7) y el tope (punto 4).
- 2026-12-11 · Claude Opus 5.5 (sesión de Claude Desktop) · Corrección de las 9 fallas de la revisión de Dex, con OK de Arely. Pruebas nuevas en `tests/revision-dex.test.js`. `npm test`: 30/30. `npm run simular`: 172/173 (falta el águila).
  1. `ciclo.js`: manda la revisión sala por sala; "aprobado" ya no tapa una sala que no pasa.
  2. `ciclo.js`: en vueltas 2 y 3 solo se rehacen las salas del reporte; si Nala olvida una, se rehace con el reporte como instrucción.
  3. `llm.js`: si el modelo que respondió no tiene precio, se cobra al del modelo pedido; si tampoco hay, falla en lugar de contar 0.
  4. `src/limites.js`: topes por visitante al día (5 oficinas, 30 mensajes con IA) y mensual (20 USD), configurables con variables; valores finales [POR CONFIRMAR con Arely]. La IP no se guarda: solo su huella.
  5. `verificadorDatos.js`: precios se comparan como número completo ("$5" ya no pasa por un 5 del teléfono); teléfonos con patrón más estricto y sin confundir fechas.
  6. `llm.js`: respuesta mal formada → un reintento; si vuelve a fallar, botón de emergencia con motivo claro.
  7. Caché de las salas: **no se cambió**. Antes de lanzar una sala primero (más espera para el usuario) hay que medir con una corrida real si el bloque común alcanza el mínimo de tokens que Haiku necesita para cachear; si no lo alcanza, el cambio no ahorraría nada. Pendiente para la primera corrida con la API.
  8. `servicio.js`: la huella incluye la versión del equipo (`VERSION_EQUIPO` y modelos).
  9. MCP `ver_oficina` y `/api/oficina/:id` usan la misma `vistaPublica`.
