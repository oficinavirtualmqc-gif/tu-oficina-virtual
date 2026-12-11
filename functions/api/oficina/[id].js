// GET /api/oficina/:id  → la oficina guardada (dura 7 días), sin las respuestas crudas, con su costo medido
import { leerOficina, vistaPublica } from "../../../src/servicio.js";
import { costoMedido, paqueteSugerido } from "../../../src/oficina/paquetes.js";

export async function onRequestGet({ params, env }) {
  const oficina = await leerOficina(env, String(params.id));
  if (!oficina) return Response.json({ error: "No existe o ya expiró." }, { status: 404 });
  return Response.json({ ...vistaPublica(oficina), costoMedido: costoMedido(oficina), paqueteSugerido: paqueteSugerido(oficina) });
}
