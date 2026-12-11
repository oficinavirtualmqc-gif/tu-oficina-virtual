# Reparto de tareas entre IA (Deska)

Cada tarea tiene su carpeta. Dos agentes no tocan la misma carpeta al mismo tiempo. Anota tu nombre en "Quién" antes de empezar y marca **[HECHO]** al terminar.

| # | Tarea | Carpeta | Quién | Por qué ahí |
|---|---|---|---|---|
| 1 | Interfaz web: elegir perfil, 6 preguntas, ver a los personajes trabajar en vivo (lee los eventos `paso` y `fin` de `POST /api/armar`) | `public/` (excepto `public/oficina/`) | Claude (esta sesión) o Codex | Trabajo de código largo |
| 2 | Página de la oficina entregada: salas con sus personajes, entregables, costo en IA, kit descargable y descarga en PNG del diseño del búho | `public/oficina/` | Codex u otra | Independiente de la 1 |
| 3 | Imágenes: el águila verificadora (`verificador.png`) y, si hace falta, ilustraciones para el video. Solo personajes y escenas, **sin datos de clientes**. Costo con OK de Arely | `public/personajes/` | IA con generación de imágenes en Deska | Claude no genera imágenes |
| 4 | "Ojos": script que abre la oficina entregada, toma capturas en celular y computadora y las guarda | `scripts/ojos/` y `docs/capturas/` | Cualquiera | No toca el producto |
| 5 | Probar el panel dentro de Deska y tomar de 1 a 5 capturas para enviarlo | `deska-panel/` | Arely con Dex (en Deska) | Solo se puede probar en Deska |
| 6 | README para el jurado y guion del video de 2 minutos | `README.md` y `docs/video/` | Claude (esta sesión) | Necesita todo el contexto del sistema |
| 7 | Segunda opinión: revisar el código de `src/` y reportar fallas **sin editarlo** | Reporte en `docs/BITACORA.md` | Un modelo distinto al que lo escribió | Verificador independiente, como pidió el mentor |

**El contrato (no se toca sin OK de Arely):** `src/motor/`, `src/oficina/`, `reglas/`, `prompts/`, `functions/`.
