// Servidor MCP (JSON-RPC 2.0 sobre HTTP) para que otros agentes armen y consulten oficinas.
// Sin dependencias: el adaptador de Cloudflare (functions/mcp.js) solo le pasa el cuerpo.

import { PERFILES, PREGUNTAS } from "./oficina/perfiles.js";

export const VERSION_PROTOCOLO = "2025-06-18";

const propsRespuestas = Object.fromEntries(
  PREGUNTAS.map((p) => [p.id, { type: "string", maxLength: p.max, description: p.texto, ...(p.opciones ? { enum: p.opciones } : {}) }]),
);

export const HERRAMIENTAS = [
  {
    name: "listar_perfiles",
    description: "Lista los 7 tipos de negocio, sus salas (agentes) y las 6 preguntas que hay que contestar.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "armar_oficina",
    description:
      "Arma la oficina virtual de un negocio: un equipo de agentes (orquestadora, planificador, salas y verificadora) entrega borradores listos para aprobar. Devuelve el id y el enlace. Nada se publica en nombre del negocio.",
    inputSchema: {
      type: "object",
      properties: {
        perfil: { type: "string", enum: Object.keys(PERFILES) },
        respuestas: { type: "object", properties: propsRespuestas, required: PREGUNTAS.filter((p) => p.obligatoria).map((p) => p.id) },
      },
      required: ["perfil", "respuestas"],
    },
  },
  {
    name: "ver_oficina",
    description: "Devuelve una oficina ya armada: sus salas, entregables, costo en IA y bitácora del ciclo.",
    inputSchema: { type: "object", properties: { id: { type: "string", maxLength: 64 } }, required: ["id"] },
  },
];

const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fallo = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
const textoResultado = (obj, isError = false) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }], isError });

/**
 * @param {object} mensaje  cuerpo JSON-RPC
 * @param {{ armar: (perfil, respuestas) => Promise<object>, leer: (id) => Promise<object|null> }} deps
 * @returns {Promise<object|null>}  respuesta JSON-RPC, o null para notificaciones
 */
export async function atenderMcp(mensaje, deps) {
  const { id = null, method, params = {} } = mensaje ?? {};
  if (mensaje?.jsonrpc !== "2.0" || typeof method !== "string") return fallo(id, -32600, "Petición inválida");
  if (method.startsWith("notifications/")) return null;

  switch (method) {
    case "initialize":
      return ok(id, {
        protocolVersion: VERSION_PROTOCOLO,
        capabilities: { tools: {} },
        serverInfo: { name: "tu-oficina-virtual", version: "0.1.0" },
        instructions: "Arma oficinas virtuales con agentes para negocios pequeños. Primero usa listar_perfiles.",
      });
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, { tools: HERRAMIENTAS });
    case "tools/call": {
      const { name, arguments: args = {} } = params;
      try {
        if (name === "listar_perfiles") {
          return ok(id, textoResultado({ perfiles: Object.fromEntries(Object.entries(PERFILES).map(([k, p]) => [k, { nombre: p.nombre, salas: p.salas.map((s) => s.nombre) }])), preguntas: PREGUNTAS }));
        }
        if (name === "armar_oficina") {
          const r = await deps.armar(args.perfil, args.respuestas ?? {});
          return ok(id, textoResultado(r, r.estado !== "lista"));
        }
        if (name === "ver_oficina") {
          const r = await deps.leer(String(args.id ?? ""));
          return ok(id, r ? textoResultado(r) : textoResultado({ error: "No existe o ya expiró (las oficinas duran 7 días)." }, true));
        }
        return fallo(id, -32602, `Herramienta desconocida: ${name}`);
      } catch (e) {
        return ok(id, textoResultado({ error: e.message }, true));
      }
    }
    default:
      return fallo(id, -32601, `Método no soportado: ${method}`);
  }
}
