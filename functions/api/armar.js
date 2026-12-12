// POST /api/armar  { perfil, respuestas }
// Responde en vivo (Server-Sent Events) para que el usuario vea a los personajes trabajar.

import { armarYGuardar } from "../../src/servicio.js";
import { visitanteDe } from "../../src/limites.js";

export async function onRequestPost({ request, env }) {
  if (env.ALTO) {
    return Response.json({ estado: "detenida", motivo: "Servicio en pausa por el botón de emergencia." }, { status: 503 });
  }
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const { readable, writable } = new TransformStream();
  const escritor = writable.getWriter();
  const cod = new TextEncoder();
  const enviar = (tipo, datos) => escritor.write(cod.encode(`event: ${tipo}\ndata: ${JSON.stringify(datos)}\n\n`));

  (async () => {
    try {
      const r = await armarYGuardar(env, cuerpo.perfil, cuerpo.respuestas, { alEvento: (e) => enviar("paso", e), visitante: await visitanteDe(request) });
      await enviar("fin", { id: r.id, estado: r.estado, motivo: r.motivo, errores: r.errores, costo: r.costo, reutilizada: r.reutilizada ?? false, origen: r.origen, vueltas: r.vueltas, salas: r.salas?.map(({ nombre, tipo }) => ({ nombre, tipo })) });
    } catch (e) {
      await enviar("fin", { estado: "error", motivo: "Algo falló de nuestro lado. Intenta de nuevo en un momento." });
      console.error(e);
    } finally {
      await escritor.close();
    }
  })();

  return new Response(readable, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
}
