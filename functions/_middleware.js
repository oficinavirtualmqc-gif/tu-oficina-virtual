// Permite que el panel de Deska (y otros clientes) llamen a la API y al MCP desde otro origen (CORS).
// La API no usa cookies ni sesiones: abrirla a cualquier origen no expone datos de nadie.
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

export async function onRequest({ request, next }) {
  const ruta = new URL(request.url).pathname;
  const esApi = ruta.startsWith("/api/") || ruta === "/mcp";
  if (!esApi) return next();
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const respuesta = await next();
  const conCors = new Response(respuesta.body, respuesta);
  for (const [k, v] of Object.entries(CORS)) conCors.headers.set(k, v);
  return conCors;
}
