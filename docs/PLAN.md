# Plan: Tu Oficina Virtual (Deskathon 2026)

> **Estado:** borrador v2 para aprobación de Arely, 2026-12-11. Ajustado a lo que dijo el mentor en el live del día 1 (orquestador → planificador → implementadores → verificación → regreso al orquestador).

## 1. El problema
Quienes llevan un negocio o una causa pequeña hacen todo solos: atender WhatsApp, publicar en redes, tener una página y dar seguimiento a clientes. No pueden pagar un equipo y no saben de tecnología.

## 2. La promesa (una frase)
**Eliges tu tipo de negocio, contestas 6 preguntas y, en unos minutos, un equipo de agentes te entrega tu oficina virtual funcionando: tu página, tu asistente de WhatsApp listo para probar, tus primeras publicaciones y tu plan de seguimiento.**

No es un chatbot. Es un flujo que va de cero a una solución completa, sin que nadie de nuestro equipo intervenga.

## 3. Avatares, salas y personajes (los de nuestra oficina y la demo de manosquecuentan.org)
Indicación de Arely (2026-12-11): se usan **los 7 perfiles y las salas de la demo actual** y **los personajes de nuestra oficina** (`Agente IT\personajes\`). En la demo cada sala muestra una conversación simulada; aquí **cada sala es un agente real que entrega un trabajo real**.

**El producto es un espejo de nuestra oficina, construido desde cero:** la misma forma de trabajar (Nala orquesta, cada personaje hace su parte, nadie publica sin aprobación, hay botón de emergencia), pero como código nuevo que cualquier negocio puede usar. La definición está en `src/oficina/` y se lee como el organigrama de nuestra oficina.

| Perfil | Salas (agentes) |
|---|---|
| Coach que vende productos | Asistente personal · Contenido para redes · Catálogo · Atención por WhatsApp · Diseño y multimedia · Tienda en línea |
| Fundación o asociación | Asistente de dirección · Atención a beneficiarios · Redes y causa · Fondos y convocatorias · Voluntarios y servicio social · Aliados |
| Microemprendedor | Asistente personal · Catálogo · WhatsApp y clientes · Redes sociales · Fotos y diseño · Ventas en línea |
| Consultorio o terapeuta | Asistente personal · Agenda y recordatorios · Dudas de pacientes · Contenido educativo |
| Estética, spa o barbería | Agenda y citas · Redes y promociones · Menú de servicios · WhatsApp y clientas |
| Escuela, academia o cursos | Informes e inscripciones · Difusión de cursos · Alumnos y tareas · Pagos y reportes |
| Restaurante, café o comida | Menú digital · Pedidos por WhatsApp · Redes que antojan · Compras y números |

| Personaje | Papel | Lo que entrega de verdad |
|---|---|---|
| Ajolote (recepción) | Recibe al usuario | Las 6 preguntas (formulario, sin IA) |
| Nala (leona) | **Orquestadora** y sala "Asistente personal/dirección" | Reparte el trabajo, decide qué se rehace; resumen y plan de la primera semana |
| Zorrita | Redes y contenido | 3 publicaciones y calendario de la semana |
| Conejita | Catálogo o menú | Su catálogo o menú en una página publicada |
| Perrito | Atención por WhatsApp | Un asistente que se prueba en un chat, más respuestas frecuentes |
| Búho | Diseño | Pieza gráfica con sus colores y su foto o logo (ver 3.1) |
| Mapache | Tienda en línea | Fichas listas para Mercado Libre |
| Perchi | Agenda y recordatorios | Mensajes de confirmación, recordatorio y lista de espera |
| Panda | Fondos y convocatorias | Carta a donantes y qué tipo de apoyos buscar. **No inventa convocatorias**: una convocatoria falsa haría perder tiempo o dinero a la fundación. Las fuentes reales las agrega el usuario |
| Cachorro de jaguar | Voluntarios o alumnos | Mensaje de bienvenida y lista de tareas |
| Oso | Aliados | Borrador de correo a un aliado |
| Tortuga | Pagos, compras y números | Hoja de registro y recordatorio amable de pago |
| **Águila (nueva)** | **Verificadora** | Revisa todo contra los criterios y regresa el reporte a Nala |

**Águila verificadora:** Arely la genera con el estilo base de `personajes/PROMPTS.md` y esta línea, y la guarda como `verificador.png`:
> Águila real mexicana de plumaje café dorado y cabeza clara, mirada aguda y segura, chamarra de cuero negra con un parche rosa, lentes de lectura en la punta del pico y una lupa dorada en la garra.

Los personajes y la marca son material previo de la oficina. El README lo declara así; el código es nuevo.

### 3.1 El búho y las imágenes
**Por qué no genera imágenes con IA:** los modelos de Claude **ven** imágenes (son multimodales: entienden una foto o un logo), pero **no las crean**; solo producen texto. Crear imágenes pide otro proveedor, que cobra por imagen, tarda de 10 a 30 segundos por imagen **[POR CONFIRMAR costo exacto]** y recibiría datos del cliente, lo que va contra nuestra regla de no mandar datos de clientes a otras IA.

**Cómo lo resolvemos:**
1. **El usuario sube su foto o su logo** (opcional). El búho la **ve** con Claude, elige los colores y escribe el texto y la descripción.
2. El búho arma la pieza como **diseño HTML/SVG** (formato post 1080×1080 y estado de WhatsApp) con sus colores, su foto, su nombre y su mensaje.
3. La página la **convierte en PNG en el navegador** del usuario para descargarla. Cuesta cero en IA y sale al instante.
4. **Opcional, después del concurso:** conectar un generador de imágenes con tope de gasto, solo con descripciones sin datos personales y con aprobación de Arely.

## 4. Flujo del usuario (lo que se graba en el video)
1. Entra a la página y elige su perfil.
2. El ajolote le hace 6 preguntas: nombre del negocio, qué ofrece (con precios si quiere), a quién le vende, ciudad, cómo lo contactan y tono. Puede subir foto o logo.
3. Pulsa **"Armar mi oficina"** y ve a los personajes trabajar en vivo: Nala reparte, cada sala construye, el águila revisa, y si algo no pasa, ve el regreso a Nala y la corrección.
4. Recibe **su oficina** en un enlace propio, con cada sala ya trabajada, el costo en IA de su oficina y un kit descargable.
5. Nada se envía ni se publica en su nombre: todo es borrador que el usuario aprueba.

## 5. Modelos por agente (según el live del día 1)
El mentor recomendó: **orquestar y planear con un modelo inteligente, implementar con uno barato y verificar otra vez con uno inteligente**. En su opinión el mejor costo-beneficio es **Opus en esfuerzo "extra high"**.

| Agente | Modelo | Esfuerzo | Por qué |
|---|---|---|---|
| Recepción (ajolote) | Ninguno (formulario) | — | No hace falta IA para preguntar |
| Orquestadora (Nala) | **Claude Opus 5.5** | extra high (`xhigh`) | Divide el trabajo y decide qué se rehace; es donde más pesa razonar |
| Planificador | **Claude Sonnet 5.5** | medio | Convierte las respuestas en un plan detallado por sala con criterios de "listo" |
| Salas (10 personajes) | **Claude Haiku 5.5** | bajo | Ejecutan un plan ya muy claro; el más barato. Hace el papel del "DeepSeek Flash" del ejemplo del mentor |
| Verificador de datos y reglas de bloqueo | Ninguno (código) | — | Gratis, exacto y no se le puede convencer |
| Águila verificadora | **Claude Opus 5.5** | alto | Verifica un modelo distinto al que construyó, como pidió el mentor |
| Asistente de WhatsApp entregado | **Claude Haiku 5.5** | bajo | Responde rápido y barato, con su prompt en caché |

**Por qué no DeepSeek ni GPT como en el ejemplo del mentor:** las respuestas del usuario son datos de su negocio, y nuestra regla es que los datos de clientes no salen a otras IA. Usamos la escala de la familia Claude (Haiku, Sonnet, Opus) con el mismo principio de costo. Los modelos se cambian en un solo archivo (`src/oficina/modelos.js`).

## 6. Ciclo de trabajo (el del mentor, con límites)
```
Recepción → Nala (orquesta) → Planificador → Salas en paralelo
        → Verificador de datos (código) → Águila (IA)
        → ¿pasa? ── sí → entrega
                  └─ no → reporte a Nala → Nala decide qué salas rehacer y con qué corrección → otra vuelta
```
- **Regreso al orquestador:** el reporte del verificador **vuelve a Nala**, no directo a la sala. Nala decide.
- **Solo se rehace lo que falló.** Las salas que pasaron no se vuelven a pagar.
- **Primero el verificador gratis:** si el código encuentra un dato inventado, la vuelta regresa a Nala sin gastar en el águila.
- **Máximo 3 vueltas** (el mentor deja hasta 15 en sus proyectos, pero esas son tareas largas de construcción; aquí un usuario está esperando) y **tope de gasto por oficina**. Si se alcanza cualquiera de los dos, se aprieta el botón de emergencia (sección 8).

## 7. Criterios de "listo" (lo que revisan los verificadores)
- Cada entregable existe y tiene todos sus campos.
- Ningún precio, teléfono, correo, dirección, testimonio o cifra que el usuario no haya escrito; lo que falta va como [POR CONFIRMAR].
- El texto está en el tono elegido y en español de México.
- La página carga, se ve bien en celular y tiene el botón de contacto.
- El asistente de WhatsApp responde con los datos del negocio y deriva a una persona lo que no sabe.
- No hay promesas de resultados ("garantizado", "100 % seguro") ni llaves o secretos.

## 8. Botón de emergencia y reglas de bloqueo
Lo que pidió Arely: **un botón que el propio agente pueda apretar cuando algo pasa**, y **reglas de bloqueo en datos estructurados** que frenen lo que no queremos exponer.

1. **El agente aprieta el botón.** Todos los agentes responden con un campo `emergencia: { activar, motivo }`. Lo activan si el usuario pide algo ilegal o dañino, si mete datos sensibles (tarjetas, contraseñas, CURP), o si no pueden cumplir sin inventar. Al activarse, **se detiene esa oficina**, no se publica nada y el usuario ve un aviso con el motivo.
2. **Las reglas de bloqueo lo aprietan solas.** `reglas/bloqueo.json` es la "carpeta de reglas" con datos estructurados: patrones de llaves y secretos, datos sensibles y frases prohibidas. El código revisa cada entregable contra ellas. Ninguna IA puede saltárselas, porque no dependen del prompt. Esto es lo que el live describió de Cursor: validaciones en el harness para que no se filtre una llave privada.
3. **El ciclo lo aprieta.** Al pasar el tope de vueltas o de gasto.
4. **El operador lo aprieta.** La variable `ALTO` en el servidor apaga todas las llamadas a la IA de inmediato.

Cada vez que se aprieta queda un registro (quién, motivo y oficina) para revisarlo.

## 9. Costo: caché y otras formas de que no salga caro
**Caché:** todas las salas comparten un mismo bloque fijo al inicio (reglas, tono, formato) y luego su prompt de sala, también fijo. Lo que cambia (los datos del usuario) va al final. Así las 4 a 6 salas de una oficina leen el bloque común de la caché: la lectura cuesta cerca del 10 % del precio normal. Con estos modelos la caché funciona desde 512 tokens.

**Además:**
1. **Modelo según el trabajo:** Opus solo en Nala y en el águila; Haiku en las salas.
2. **Esfuerzo según el trabajo:** `xhigh` solo en Nala; bajo en las salas.
3. **Verificador gratis antes del pagado.**
4. **Solo se rehace lo que falló.**
5. **Salidas estructuradas (JSON con esquema):** no hay que pagar reintentos por respuestas mal formadas.
6. **Límite de tokens de salida por agente.**
7. **Misma entrada, misma oficina:** si alguien repite exactamente las mismas respuestas, se entrega la oficina ya armada sin volver a gastar.
8. **Topes:** por oficina, por visitante al día y mensual en la cuenta de la API.
9. **Sin generación de imágenes** (ver 3.1).
10. **Chat de WhatsApp:** el prompt va en caché y solo se mandan los últimos 10 mensajes.
11. **Medición:** cada oficina guarda sus tokens y su costo, y la página lo muestra ("tu oficina costó $X en IA"). Así se comprueba el ahorro con números.

**Costo estimado por oficina:** de 0.20 a 0.60 USD según las vueltas **[POR CONFIRMAR al medir]**. Los precios por modelo están en `src/oficina/modelos.js`.

## 10. Pruebas ("algo que corre antes de entregar")
- `npm test`: corre el ciclo completo con respuestas simuladas, sin costo: perfiles, reglas de bloqueo, botón de emergencia, reintentos, caché y MCP.
- "Ojos": un script que abre la oficina entregada, toma capturas en celular y computadora y las guarda en `docs/capturas/`.

## 11. Puntos extra
- **MCP (+3):** servidor MCP en `/mcp` con `armar_oficina`, `ver_oficina` y `listar_perfiles`, para que cualquier agente (Claude, Deska, otros) arme oficinas. Sigue el protocolo JSON-RPC de MCP, sin dependencias.
- **Panel en Deska (+7):** se escribe **Deska** (deska.dev). Un panel comunitario es una carpeta con `panel.json` y páginas web; Deska la sirve y la revisa antes de publicarla. Nuestro panel (`deska-panel/`) muestra el producto dentro del lienzo y llama a nuestra API (dominio declarado en `network`).
  - **Límite de Deska:** un panel que expone acciones a los agentes (`agent`) **no puede** tener internet (`network`). Por eso el +3 lo cubre nuestro MCP remoto **[POR CONFIRMAR con los organizadores en el Discord si cuenta, o si debe ser el MCP del panel]**.
  - Para enviarlo: cargar la carpeta en Deska ("Build a panel" → "Load a folder"), agregar de 1 a 5 capturas en `screenshots/` y "Submit for review". Lo hace Arely desde su cuenta de Deska.

## 12. Tecnología
Página web y funciones en **Cloudflare Pages** con almacenamiento en KV. Código en JavaScript (módulos), SDK oficial `@anthropic-ai/sdk`. El motor (`src/`) no depende de Cloudflare: se prueba en Node sin red.

## 13. Calendario (entrega: sábado 12-dic, 12:00)
| Cuándo | Qué |
|---|---|
| Hoy, tarde | Motor, ciclo, reglas de bloqueo, MCP y pruebas sin costo |
| Hoy, noche | Interfaz, conectar la API, página de la oficina, publicar versión de prueba, panel de Deska |
| Sábado, 7:00–10:00 | Pruebas reales, capturas, README, envío del panel |
| Sábado, 10:00–11:00 | Grabar el video y subir la entrega (una hora de margen) |

## 14. Qué necesita Arely (bloqueos)
1. **Instalar Git** (git-scm.com) y tener **cuenta de GitHub**: las bases piden historial de commits y repositorio público.
2. **Llave de API de Claude con tope de gasto**, guardada por Arely o IT como secreto en Cloudflare. Nunca pasa por el chat.
3. **OK para repositorio público:** las instrucciones de los agentes de *este producto* quedan visibles. Las de nuestra oficina interna no se suben.
4. **OK para publicar** el proyecto nuevo en Cloudflare y para enviar el panel a Deska.
5. **Generar la imagen del águila** (sección 3).
6. **OK para `npm install`** (descarga el SDK de Anthropic desde npm).

## 15. Relación con nuestro ecosistema (trabajo previo, se declara)
Este producto se construye desde cero durante el hackathon. Lo que viene de antes, y se dice así en el README y el video, es la experiencia: llevamos meses operando nuestra propia oficina con 13 agentes. Ese ecosistema es la prueba viva y el modelo del que este producto es espejo; no es parte del código entregado.
