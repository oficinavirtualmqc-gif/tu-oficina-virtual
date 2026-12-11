# Tu Oficina Virtual — índice para agentes

Producto del Deskathon 2026: el usuario elige su tipo de negocio, contesta 6 preguntas y un equipo de agentes le entrega su oficina virtual funcionando. Construido desde el 2026-12-10.

## Dónde está cada cosa
- `docs/PLAN.md`: qué se construye, para quién, criterios de "listo" y calendario. **Léelo antes de cambiar algo.**
- `docs/adr/`: decisiones y por qué se tomaron. No las reabras sin una razón nueva.
- `src/oficina/`: el "organigrama": perfiles, personajes y modelo de cada papel (`modelos.js`).
- `src/motor/`: el ciclo (`ciclo.js`), la llamada a cada agente con caché y costo (`llm.js`) y el verificador de código.
- `src/mcp.js`: servidor MCP (`armar_oficina`, `ver_oficina`, `listar_perfiles`).
- `reglas/bloqueo.json`: reglas de bloqueo en datos estructurados.
- `prompts/`: system prompt de cada agente (fijos, se cachean).
- `functions/`: adaptadores de Cloudflare Pages (`/api/armar`, `/api/oficina/:id`, `/mcp`).
- `deska-panel/`: panel comunitario para Deska.
- `public/`: interfaz web (lo que ve el usuario).
- `tests/`: pruebas con respuestas simuladas (`npm test`, sin costo).
- `docs/capturas/`: capturas de los "ojos".

## Reglas
- Nada se inventa: precios, teléfonos, direcciones, cifras o testimonios solo si el usuario los dio; si no, **[POR CONFIRMAR]**.
- Nada se envía ni se publica en nombre del usuario: todo es borrador que el usuario aprueba.
- Nunca escribas llaves ni secretos en el código: van como secretos de Cloudflare.
- Si existe la variable `ALTO`, no se llama a la IA.
- Cambios chicos y un commit por paso.
- Corre `npm test` antes de cada commit.

## Si eres una de varias IA trabajando aquí (Claude, Codex, Pi, OpenCode u otra)
Este archivo lo leen todos los agentes de código. Trabajamos varios a la vez en Deska.
- **Toma solo tu tarea** de `docs/REPARTO.md` y escribe tu nombre en ella. No edites carpetas asignadas a otro agente.
- **No cambies** `src/motor/`, `src/oficina/`, `reglas/` ni `prompts/` sin que Arely lo pida: son el contrato del producto.
- **Al terminar:** corre `npm test` y anota en `docs/BITACORA.md` qué hiciste, qué archivos tocaste y qué falta.
- **Datos de clientes:** nunca los copies a otra IA ni a otro servicio. Para generar imágenes, usa solo descripciones sin datos personales.
- **Gastos:** cualquier cosa que cueste (créditos de imágenes, APIs) necesita el OK de Arely antes.
