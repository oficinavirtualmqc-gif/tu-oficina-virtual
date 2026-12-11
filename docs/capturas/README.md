# Ojos: pruebas reales en el navegador

Fecha: 2026-12-11. Servidor local (`npm run dev`) con IA simulada, sin costo.

| Prueba | Resultado |
|---|---|
| Flujo completo en celular (375 px): perfil → 6 preguntas → agentes en vivo → oficina | ✅ `oficina-celular.jpg`, sin desborde horizontal |
| Los 8 perfiles arman su oficina | ✅ todos "lista", 1 vuelta |
| Imágenes de personajes y pieza SVG del búho | ✅ cargan |
| Número de tarjeta en las respuestas | ✅ se detiene antes de llamar a la IA (0 llamadas, $0) |
| Falla encontrada por los ojos | El verificador marcaba las medidas del SVG (1080) como teléfono → corregido y con prueba |

## Flujos después de armar (2026-12-11)

| Prueba | Resultado |
|---|---|
| Catálogo final: precios vacíos donde el usuario no los dio, "Aprobar" bloqueado hasta completar | ✅ `catalogo-precios.jpg` |
| Catálogo público después de aprobar (celular) | ✅ `catalogo-publico-celular.jpg` |
| Chat: video con escenas, voz (ElevenLabs simulado) y aprobación (celular) | ✅ `chat-video-celular.jpg` |
| Chat: foto → ficha de Mercado Libre → precio → "sí" | ✅ publicado en modo demostración |
| Falla encontrada por los ojos | Las escenas del video heredaban el estilo de burbuja y salían apretadas en celular → corregido |
