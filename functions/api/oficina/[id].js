// GET /api/oficina/:id  → la oficina guardada (dura 7 días)
import { leerOficina } from "../../../src/servicio.js";

export async function onRequestGet({ params, env }) {
  const oficina = await leerOficina(env, String(params.id));
  if (!oficina) return Response.json({ error: "No existe o ya expiró." }, { status: 404 });
  const { respuestas, ...publica } = oficina; // las respuestas crudas no se exponen
  return Response.json(publica);
}
