# Tu Oficina Virtual

**Deskathon 2026 · "Agentes para todos"** · Fundación Manos que Cuentan A.C.

> Contestas 6 preguntas desde el celular y un equipo de agentes de IA te arma tu oficina: asistente de WhatsApp, posts y calendario de redes, plan de la semana y lo propio de tu giro. Después, por chat, te prepara videos y fichas de Mercado Libre. Todo queda como borrador: **tú solo apruebas**.

- **Pruébalo:** https://tov-deskathon.pages.dev (con IA real; armar una oficina tarda unos 4 minutos)
- **Oficina de ejemplo ya armada:** https://tov-deskathon.pages.dev/oficina/?id=91697149fe028e16e022031e
- **Paquetes:** https://tov-deskathon.pages.dev/paquetes/
- **Video (1:52):** https://youtu.be/nxp9q7Bzw1Y
- **MCP para otros agentes:** `POST https://tov-deskathon.pages.dev/mcp` (`listar_perfiles`, `armar_oficina`, `ver_oficina`)
- **Panel para Deska:** `deska-panel/` (cómo instalarlo en "Integración con Deska")

## En 30 segundos

| | |
|---|---|
| **Usuario** | Microemprendedores, coaches, infoproductores, fundaciones y negocios locales sin equipo ni conocimientos técnicos. |
| **Dolor** | Operan todo a mano y a toda hora: WhatsApp, redes, catálogo y seguimiento. Contestan a medianoche, publican cuando pueden y cada cliente sin respuesta es una venta perdida. No pueden pagar un equipo ni aprender tecnología. |
| **Deseo** | Delegar la operación y recuperar su tiempo sin perder el control de lo que sale a su nombre. |
| **Solución** | Un workflow multiagente (orquestadora, planificador, salas en paralelo y verificadora) que con 6 respuestas entrega su oficina virtual lista. **Humano en el ciclo:** nada se publica sin su aprobación. |

## Pruébalo

1. Abre **https://tov-deskathon.pages.dev** en tu celular o computadora.
2. Elige tu negocio (8 perfiles) y contesta 6 preguntas.
3. Pulsa **"Armar mi oficina"**: verás a cada agente trabajar en vivo y al águila aprobar o mandar a corregir. Tarda unos 4 minutos porque cada sala se revisa de verdad.
4. Pulsa **"Ver mi oficina"**: catálogo, posts, asistente de WhatsApp, plan de la semana y el costo en IA.
5. Prueba el **botón de emergencia:** escribe un número de tarjeta en "Contacto". El sistema se detiene antes de llamar a la IA.

¿Sin tiempo? Abre la **oficina de ejemplo** de arriba, que ya está armada.

## Qué lo hace distinto

| Lo que hay hoy | Tu Oficina Virtual |
|---|---|
| Chatbots que solo responden preguntas | Un equipo de agentes que **entrega trabajo hecho**: página, WhatsApp, posts, catálogo y plan |
| Agencias que tardan días, con llamada de por medio y pensadas para empresas medianas | **Autoservicio** desde el celular, sin computadora, sin vendedor ni técnico |
| IA que inventa precios o teléfonos | Un **verificador por código** bloquea cualquier dato que la persona no dio, y el águila revisa la calidad |
| Costos ocultos | **Ves cuánto costó** tu oficina en IA, con topes de gasto |
| Prototipos de laboratorio | Es el **espejo de una oficina real de 13 agentes** que ya opera una fundación y un negocio |

## Qué hace (de punta a punta)

1. Eliges tu negocio (8 perfiles): coach, infoproductor, fundación, microemprendedor, consultorio, estética, escuela o restaurante.
2. Contestas 6 preguntas en lenguaje simple.
3. Pulsas **"Armar mi oficina"** y ves a cada personaje trabajar en vivo.
4. Recibes un enlace con tu oficina y lo que costó en IA:

| Para todos | Lo propio de cada giro |
|---|---|
| Plan de la primera semana (Nala) | Catálogo o menú, pieza gráfica, fichas de Mercado Libre |
| Asistente de WhatsApp y 8 respuestas frecuentes | Mensajes de citas y recordatorios |
| 3 posts y calendario de 7 días | Bienvenida a alumnos o voluntarios, carta breve a donantes, hoja de pagos o compras |

Desde "Ver mi oficina" siguen cuatro flujos, siempre con tu aprobación:

| Flujo | Qué pasa |
|---|---|
| **Catálogo final** | La Conejita ordena tus productos. Solo pone los precios que tú escribiste; los demás quedan vacíos y no se puede publicar hasta que los llenes. |
| **Video para redes** | Le pides un video por chat; la Zorrita escribe escenas, locución y texto. Con tu "sí" se programa. |
| **Foto a Mercado Libre** | Mandas la foto de un producto; el Mapache la ve, arma la ficha y **te pregunta el precio**. Con tu "sí" se publica. La foto no se guarda. |
| **Costos y paquetes** | Ves el costo medido de cada paso y el paquete que te corresponde (Esencial, Negocio o Completo). |

La voz (ElevenLabs), las redes, Mercado Libre y Telegram están en **modo demostración**: se recorre todo el camino, pero no se publica nada de verdad hasta conectar las cuentas del cliente.

No es un chatbot: entrega trabajo hecho. Nada se envía ni se publica en tu nombre.

## Cómo usamos los agentes: dentro del producto y para construirlo

**Dentro del producto:** Nala (Claude Opus) orquesta, un planificador (Sonnet) reparte, las salas (Haiku) trabajan en paralelo y el águila (Opus) verifica. Lo que falla regresa a Nala y solo eso se rehace, máximo 3 vueltas. Un verificador por código bloquea datos inventados, con botón de emergencia y topes de gasto. Otros agentes pueden usarlo por **MCP**.

**Para construirlo:** Claude Code y Dex (Claude Code dentro de Deska), un agente por tarea y rama, con bitácora compartida y una revisión independiente del código (ver "Cómo se verifica").

```
Usuario ─▶ Nala (orquesta) ─▶ Planificador ─▶ Salas en paralelo ─▶ Verificador por código ─▶ Águila (verifica)
              ▲                                                                                 │
              └──────────── reporte de lo que falla: solo se rehace eso (máx. 3 vueltas) ◀──────┘
```

| Papel | Modelo | Esfuerzo | Por qué |
|---|---|---|---|
| Nala, orquestadora | Claude Opus 5.5 | xhigh | Decide qué hace cada sala y qué se corrige |
| Planificador | Claude Sonnet 5.5 | medium | Pasos y criterios de "listo" medibles |
| Salas (implementadoras) | Claude Haiku 5.5 | low | Trabajo en paralelo y barato |
| Verificador de datos | Código, sin IA | — | Gratis: bloquea precios, teléfonos o correos que el usuario no dio |
| Águila, verificadora | Claude Opus 5.5 | high | Revisa calidad; solo corre si el código no encontró fallas |

**Ejemplo real** (oficina de ejemplo de arriba): en la primera vuelta el águila rechazó 4 salas, por ejemplo un mensaje de WhatsApp demasiado largo para el celular. En la segunda rechazó 2 ideas de foto que decían "caja de obleas", una presentación que la persona nunca dio. Se corrigieron solo esas salas y en la tercera vuelta aprobó. Total: 4 min 14 s y 0.61 USD.

Detalle en `src/oficina/modelos.js` y `src/motor/ciclo.js`. Las decisiones y su porqué están en `docs/adr/`.

## Seguridad y control

- **Reglas de bloqueo** en datos (`reglas/bloqueo.json`): secretos, tarjetas, CURP y frases que prometen resultados.
- **Botón de emergencia:** si el usuario escribe un dato sensible, el ciclo se detiene **antes** de llamar a la IA. Un agente también puede activarlo. La variable `ALTO` apaga el servicio completo.
- **Topes de gasto:** por oficina, por visitante al día (oficinas y mensajes) y mensual (`src/limites.js`). El costo de cada oficina se muestra al usuario.
- **Privacidad:** las respuestas crudas no se exponen, la IP del visitante no se guarda (solo una huella) y las oficinas expiran en 7 días.

## Cómo se ahorran tokens

- System prompts fijos en caché (`src/motor/llm.js`); los datos del usuario van al final.
- Modelo caro solo donde hace falta pensar (orquestar y verificar); barato para construir.
- El verificador por código revisa antes que el águila: no se paga por revisar lo que ya falla.
- En una vuelta de corrección solo se rehacen y se revisan las salas que fallaron.
- Las mismas respuestas devuelven la misma oficina sin volver a gastar.

## Cómo se verifica

- `npm test`: 30 pruebas con IA simulada, sin costo.
- `npm run simular`: recorre todo el ecosistema (8 perfiles, pantallas, MCP, flujos, costos y seguridad) y escribe `docs/capturas/SIMULACION.md`.
- **Ojos:** capturas reales en el navegador, en celular y computadora (`docs/capturas/`).
- **Revisión independiente:** Dex (Claude Code en Deska) revisó el código sin editarlo y encontró 9 fallas; las correcciones tienen su prueba en `tests/revision-dex.test.js`.
- **Prueba real con la API:** encontró dos fallas más (la sala no recibía su entrega anterior y el águila revisaba de más), ya corregidas.

## Integración con Deska

### 1. Como community panel (el producto dentro del lienzo)

El panel está en `deska-panel/`: el mismo formulario de 8 perfiles y 6 preguntas, con los pasos de los agentes en vivo. Llama a la API pública (`tov-deskathon.pages.dev`, declarada en `network`).

Para instalarlo:
1. Descarga este repositorio (o clónalo) en tu computadora.
2. En Deska abre el **Marketplace** → **Yours** → **My panels** → **Create a panel** (la pantalla *Build a panel*) y elige **Load a folder**.
3. Elige la carpeta `deska-panel`. Deska revisa el paquete y muestra lo que haya que corregir en **What to fix**.
4. Agrégalo al lienzo (también aparece al buscarlo en el menú **New**, Ctrl/Cmd + Shift + E), elige tu negocio, contesta las preguntas y pulsa **"Armar mi oficina"**. Al terminar, el panel muestra el costo en IA y el botón **"Ver mi oficina"**, que la abre con `deska.openUrl` (Deska pregunta una vez si permites abrir `tov-deskathon.pages.dev`).

### 2. Para que otros agentes de Deska usen sus acciones (MCP)

Cualquier agente que hable MCP puede armar y leer oficinas. Para Claude Code (el agente de las tareas de Deska), en una terminal:

```bash
claude mcp add --scope user --transport http tu-oficina-virtual https://tov-deskathon.pages.dev/mcp
```

`--scope user` lo deja disponible en todas las carpetas; sin él solo queda en la carpeta donde se corre. Comprueba con `claude mcp list`: debe decir **Connected**. El servidor también aparece en Deska, en **Marketplace → Yours → Installed MCP**, porque Deska lee la configuración de cada agente. Es remoto y no pide llave.

Después basta con pedirle: *"Arma una oficina para una estética en Puebla que se llama Brillo"*. El agente usa `listar_perfiles`, `armar_oficina` y `ver_oficina`.

> Por qué el MCP es remoto: Deska no deja que un panel con acciones para agentes (`agent`) también salga a internet (`network`), y armar una oficina necesita la API. Por eso las acciones viven en el servidor MCP y el panel queda como la interfaz para personas.

## Probarlo en tu computadora

Requiere Node 22+.

```bash
npm install
npm test          # pruebas con IA simulada, sin costo
npm run dev       # http://localhost:8788 con IA simulada
```

Con la API real: define `ANTHROPIC_API_KEY` en el entorno y corre `node scripts/dev.mjs --real` (esto sí cuesta).

En Cloudflare Pages: el KV `OFICINAS` (`wrangler.toml`) y el secreto `ANTHROPIC_API_KEY`.

## De dónde viene

Este producto se construyó desde cero durante el hackathon (desde el 2026-12-10). Es el espejo de la oficina de 13 agentes con la que ya operamos una fundación y un negocio; `docs/ECOSISTEMA.md` cuenta qué aprendimos ahí y dónde está en este código.

**Cómo se construyó:** Claude Code y Dex (Claude Code dentro de Deska), un agente por tarea y rama (`docs/REPARTO.md`), con bitácora (`docs/BITACORA.md`) y pruebas con "ojos" en el navegador (`docs/capturas/`).
