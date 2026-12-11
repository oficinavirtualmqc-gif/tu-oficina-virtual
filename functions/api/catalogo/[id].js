// GET /api/catalogo/:id  → el catálogo publicado (solo si el usuario lo aprobó)
import { leerOficina } from "../../../src/servicio.js";
import { catalogoPublico } from "../../../src/flujos/index.js";

export async function onRequestGet({ params, env }) {
  const publico = catalogoPublico(await leerOficina(env, String(params.id)));
  if (!publico) return Response.json({ error: "Este catálogo no existe o todavía no se aprueba." }, { status: 404 });
  return Response.json(publico);
}
