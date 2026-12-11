// POST /mcp  → servidor MCP (JSON-RPC) para que otros agentes usen el producto.
import { atenderMcp } from "../src/mcp.js";
import { armarYGuardar, leerOficina, vistaPublica } from "../src/servicio.js";
import { visitanteDe } from "../src/limites.js";

export async function onRequestPost({ request, env }) {
  let mensaje;
  try {
    mensaje = await request.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }, { status: 400 });
  }
  const deps = {
    armar: async (perfil, respuestas) => {
      const r = await armarYGuardar(env, perfil, respuestas, { visitante: await visitanteDe(request) });
      return { id: r.id, estado: r.estado, motivo: r.motivo, errores: r.errores, enlace: `${new URL(request.url).origin}/oficina/?id=${r.id}`, costo: r.costo };
    },
    leer: async (id) => {
      const o = await leerOficina(env, id);
      return o ? vistaPublica(o) : null; // misma vista que /api/oficina/:id
    },
  };
  const respuesta = await atenderMcp(mensaje, deps);
  if (respuesta === null) return new Response(null, { status: 202 });
  return Response.json(respuesta);
}

export const onRequestGet = () => new Response("Servidor MCP de Tu Oficina Virtual. Usa POST con JSON-RPC.", { status: 405 });
