# Guion del video (máximo 2:00)

**Regla:** se graba el **producto real publicado** (https://tov-deskathon.pages.dev), con un negocio de ejemplo, sin datos precargados. La espera de la IA (unos 4 minutos) se muestra **acelerada y con la etiqueta "x8"**: no se corta ni se esconde.

**Negocio de ejemplo** (ficticio), perfil **Coach que vende productos**, el primer cliente de la landing:
- **Nombre:** Vida Plena con Laura
- **Qué ofrece:** Programa de hábitos de 8 semanas $1,800, té de hierbas $250 y kit de bienestar (el kit va **sin precio** a propósito)
- **A quién:** Mujeres de 30 a 50 años que quieren tener más energía y comer mejor
- **Ciudad:** CDMX
- **Contacto:** WhatsApp 55 1234 5678 (ficticio)
- **Tono:** cercano

| Tiempo | Imagen | Voz (lo que se dice) |
|---|---|---|
| **0:00–0:03**<br>Hook: retener a los 8 avatares | Pantalla de celular a las **2:47 a. m.** con **37 WhatsApp sin leer**. Encima, en ráfaga, las **8 tarjetas de negocio** de la página (un parpadeo cada una), para que cada quien se reconozca. Texto grande: **"¿Todo lo haces tú?"** | "¿Vendes cursos, productos o servicios… y todo lo haces tú?" |
| **0:03–0:10**<br>Agitar el dolor (primero infoproductos) | **0:03–0:07, Infoproductor:** grabar el curso → contestar DMs uno por uno → armar la página de venta → el contador del lanzamiento baja y las ventas no llegan. **0:07–0:10, los demás avatares** (medio segundo cada uno, con los nombres de las tarjetas): **Coach que vende productos** "vive en redes" · **Fundación o asociación** "busca donativos" · **Microemprendedor** "vende a medianoche" · **Consultorio o terapeuta** "confirma citas a mano" · **Estética, spa o barbería** "agenda a mano" · **Escuela, academia o cursos** "persigue pagos" · **Restaurante, café o comida** "menú y pedidos". Cierra en Laura con el texto **"Laura · coach de bienestar: vende sus programas y productos"** | "Grabas tu curso, contestas cada mensaje, armas la página… y el lanzamiento se enfría. Lo mismo viven coaches, fundaciones, consultorios, escuelas y restaurantes." |
| **0:10–0:25**<br>Entrada | **Grabación del celular:** abrir el enlace → se ven las **8 tarjetas de negocio** (pausa de 1 s) → elegir "Coach que vende productos" → escribir las 6 respuestas (acelerado) → pulsar **"Armar mi oficina"** | "Tu Oficina Virtual. Eliges tu negocio, contestas seis preguntas, como en una plática, y pulsas Armar mi oficina. Sin saber de tecnología." |
| **0:25–0:42**<br>Los agentes trabajan | Los personajes pasan de "trabajando" a "entregado" (**acelerado x8**). Zoom a la bitácora: **el rechazo real del águila** (el post que insinuaba varios sabores de té, cuando Laura solo vende uno) → se corrige → **"Oficina aprobada"** | "Un equipo de agentes trabaja en paralelo. El águila revisa todo: aquí rechazó un post que prometía sabores que Laura no vende. Se corrige y se aprueba." |
| **0:42–1:02**<br>El resultado | **"Ver mi oficina"** → plan de la semana → asistente de WhatsApp → posts → catálogo con **solo los precios que dio** (el kit de bienestar queda vacío) → el costo: **$0.46 USD** | "En tres minutos tiene su plan de la semana, su asistente de WhatsApp, sus posts y su catálogo. Donde no dio precio, no se inventa: ella lo pone antes de publicar. Y ve cuánto costó." |
| **1:02–1:20**<br>Por dentro | Diagrama: Nala (Opus) → planificador (Sonnet) → salas (Haiku) → verificador por código → águila (Opus) → regreso a Nala. Luego: escribir una tarjeta de prueba en "Contacto" y ver que **se detiene** | "Nala orquesta, las salas construyen y el águila verifica. Un verificador por código bloquea datos inventados, y si alguien escribe una tarjeta, el botón de emergencia lo frena antes de llamar a la IA." |
| **1:20–1:45**<br>Dentro de Deska (vale hasta +10) | **1:20–1:27:** la captura real del lienzo (12 dic, 07:11): el panel "Tu Oficina Virtual" junto a los archivos del proyecto `deskathon-tov`, con zoom lento al panel. Texto: **"Panel comunitario de Deska"**. **1:27–1:37:** grabación dentro del panel: elegir un negocio, escribir la tarjeta de prueba y ver el freno en rojo (gratis); o, si Arely aprueba la corrida, armar una oficina y pulsar **"Ver mi oficina"**. **1:37–1:45:** terminal con `claude mcp list` → **tu-oficina-virtual ✔ Connected** y un agente usando `armar_oficina`. Texto: **"Otros agentes lo usan por MCP"** | "Y vive dentro de Deska: como panel en tu lienzo, junto a tu proyecto, y como acciones que cualquier agente puede usar por MCP." |
| **1:45–1:55**<br>Prueba viva y cierre | Nuestra oficina real de agentes (sin datos de clientes) → el repositorio en GitHub. Texto final: **"Tu Oficina Virtual · Tú solo apruebas"** y, pequeño, *"Laura es un personaje de demostración"* | "Nace de nuestra propia oficina de trece agentes. Ahora cualquiera puede tener la suya. Tú solo apruebas." |

Voz: unas 190 palabras, para terminar en **1:55** y dejar 5 segundos de margen. El inicio va rápido a propósito (hook y dolor, unas 3 palabras por segundo); el resto, con calma. Si se pasa, recorta primero la toma de la oficina real, nunca la de Deska: vale hasta 10 puntos extra.

## Qué cambia respecto a la primera versión (1:40)
- **Deska pasa de 15 a 25 segundos** y usa tomas reales: la captura del panel en tu lienzo, el panel funcionando y el MCP conectado. Antes la escena mostraba una oficina de prueba anterior ("Dulces Doña Mary") y no se veía Deska.
- **El rechazo del águila se nombra con lo que pasó de verdad** en la oficina de Laura.
- **Se recortan 5 segundos de la entrada y 5 de "por dentro"** para pagar el tiempo de Deska.
- **Se reutiliza lo ya hecho:** hook, dolor, entrada, resultado, diagrama, imágenes, música y efectos se quedan. Solo hay que regenerar en ElevenLabs las líneas de voz que cambiaron (entrada, agentes, por dentro y Deska), unos 400 créditos.

## Tomas que faltan
1. **Panel en Deska funcionando** (te toca a ti): graba la pantalla con el panel en el lienzo. Gratis: tarjeta de prueba `4242 4242 4242 4242` en "¿Cómo te contactan?" → freno en rojo. Con tu OK (unos 0.50 USD): una oficina completa y el botón "Ver mi oficina".
2. **MCP conectado** (te toca a ti, o lo grabo yo en una terminal): `claude mcp list` mostrando Connected. Usar `armar_oficina` de verdad cuesta lo mismo que una oficina.
3. **Ya la tenemos:** la captura del lienzo del 12 de diciembre, 07:11. Antes de usarla se recorta la barra de tareas de Windows.

## Producción (decidido por Arely)

**Formato:** horizontal **16:9** (1920 × 1080), porque el jurado lo verá en YouTube o Drive. Las tomas del celular van al centro, en un marco de teléfono, con fondo de la marca a los lados.

**Laura es presentadora y usuaria a la vez:**
- **Como presentadora** pone la voz de todo el video y aparece en el hook (0:00–0:10) y en el cierre (1:50–2:00).
- **Como usuaria** es quien arma su oficina en la grabación real (0:10–1:10): sus manos, su celular y su negocio.
- **Es un personaje ficticio.** En el cierre va un texto pequeño: *"Laura es un personaje de demostración"*. No es un testimonio ni un caso real.

**ElevenLabs para imágenes, voz y sonido:**
- **Imágenes:** solo para lo que no es el producto, es decir, Laura en el hook y en el cierre y el montaje de los 8 avatares. Todo lo que muestra el producto es **grabación de pantalla real**, nunca imagen generada. El jurado califica que funcione de punta a punta.
- **Voz:** la voz de Laura, en español de México, cálida y clara.
- **Sonido:** efectos que acompañan la historia:
  - 0:00–0:03: zumbido de notificaciones de WhatsApp que se amontonan.
  - 0:03–0:10: tecleo y un "tic" en cada avatar.
  - 0:30–0:50: un sonido suave por cada sala "entregada" y uno más claro cuando el águila aprueba.
  - 1:10–1:35: un tono de alto cuando se aprieta el botón de emergencia.
  - Música de fondo tranquila en todo el video, que baja cuando habla Laura.

**Niveles de audio** (la última configuración de Multimedia, `musica_original.py`):
- **La voz manda:** es lo más alto del video.
- **Música y efectos:** pico de **−8 dB como máximo**, siempre por debajo de la voz.
- Ningún efecto tapa una palabra; si coinciden, el efecto baja o se mueve.
- Antes de exportar, escucha todo de corrido con audífonos.

**Costo:** usa créditos de la cuenta de ElevenLabs. Genera primero la voz y revísala antes de pedir imágenes y efectos, para no pagar dos veces.

## Antes de grabar
- [ ] Ensaya en voz alta con cronómetro: **2:00 como máximo**.
- [ ] Graba la pantalla del celular (o la computadora en tamaño celular) **de corrido**, desde abrir el enlace hasta ver la oficina.
- [ ] Usa un nombre de negocio nuevo para que la oficina se arme de verdad: con las mismas respuestas se reutiliza la ya armada y no se ve a los agentes trabajar.
- [ ] Al acelerar la espera, deja visible la etiqueta "x8".
- [ ] **Toma de Deska (vale hasta 10 puntos):** carga el panel (Marketplace → Mis paneles → Crear un panel → Cargar una carpeta → `deska-panel`; ya está cargado) y grábalo en el lienzo. Para el MCP, en una tarea con Claude Code corre el comando del README y graba al agente usando `armar_oficina`.
- [ ] La toma de tu oficina real: sin nombres, teléfonos ni precios de clientes.
- [ ] Cada oficina real cuesta unos 0.60 USD en IA: no hagas más tomas de las necesarias.

## Al terminar
1. Sube el video a YouTube (no listado), Loom, Vimeo o Drive.
2. Pasa el enlace para ponerlo en el README.
3. Envía el formulario con: enlace del producto, repositorio y video.
