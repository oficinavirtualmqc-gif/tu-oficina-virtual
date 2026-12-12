// Une el motor con el almacenamiento (KV de Cloudflare) y el cliente de Anthropic.
// La llave vive como secreto del servidor (ANTHROPIC_API_KEY); nunca en el código.

import { armarOficina } from "./motor/ciclo.js";
import { huella } from "./motor/huella.js";
import { VERSION_EQUIPO, PAPELES } from "./oficina/modelos.js";
import { revisarCupo, registrarUso } from "./limites.js";
import { costoMedido, paqueteSugerido } from "./oficina/paquetes.js";

// La huella incluye la versión del equipo (modelos y prompts): si cambian, se arma de nuevo.
const VERSION = `${VERSION_EQUIPO}|${Object.values(PAPELES).map((p) => p.modelo).join(",")}`;

const SIETE_DIAS = 7 * 24 * 60 * 60;

export async function crearCliente(env) {
  // Solo en el servidor local de pruebas (scripts/dev.mjs): un cliente simulado, sin red ni costo.
  // En Cloudflare las variables son texto, así que esto nunca se activa en producción.
  if (env.CLIENTE_SIMULADO && typeof env.CLIENTE_SIMULADO === "object") return env.CLIENTE_SIMULADO;
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
}

/**
 * Arma (o reutiliza) una oficina y la guarda 7 días.
 * @param {object} env  bindings: OFICINAS (KV), ANTHROPIC_API_KEY, ALTO, TOPE_USD
 */
export async function armarYGuardar(env, perfilId, respuestas, { alEvento, cliente, visitante } = {}) {
  const id = await huella(perfilId, { ...(respuestas ?? {}), _version: VERSION });
  const previa = await env.OFICINAS.get(id, "json");
  if (previa?.estado === "lista") {
    alEvento?.({ quien: "nala", fase: "reutiliza", texto: "Esta oficina ya estaba armada: se entrega sin volver a gastar." });
    return { id, ...previa, reutilizada: true };
  }

  // Topes por visitante al día y mensual: se revisan antes de gastar (una oficina reutilizada no cuenta).
  // Con la IA simulada (servidor local) no hay gasto, así que no se cuenta contra el tope.
  const simulada = typeof env.CLIENTE_SIMULADO === "object" && !!env.CLIENTE_SIMULADO;
  const cupo = simulada ? { ok: true } : await revisarCupo(env, visitante, "oficina", perfilId);
  if (!cupo.ok) {
    alEvento?.({ quien: "emergencia", fase: "alto", texto: cupo.motivo, origen: "tope" });
    return { id, estado: "detenida", motivo: cupo.motivo, origen: "tope" };
  }

  const resultado = await armarOficina({
    perfilId,
    respuestas,
    cliente: cliente ?? (await crearCliente(env)),
    env,
    alEvento,
  });
  if (!simulada) await registrarUso(env, visitante, "oficina", resultado.costo?.costoUsd ?? 0, perfilId);
  if (resultado.estado !== "invalida") {
    await env.OFICINAS.put(id, JSON.stringify({ ...resultado, respuestas, creada: new Date().toISOString() }), { expirationTtl: SIETE_DIAS });
  }
  return { id, ...resultado };
}

export async function leerOficina(env, id) {
  if (!/^[0-9a-f]{24}$/.test(id)) return null;
  return env.OFICINAS.get(id, "json");
}

/** Vuelve a guardar una oficina después de un flujo (catálogo, chat). Conserva los 7 días desde ahora. */
export async function guardarOficina(env, id, oficina) {
  await env.OFICINAS.put(id, JSON.stringify(oficina), { expirationTtl: SIETE_DIAS });
}

/** Lo que se puede mostrar de una oficina (web y MCP iguales): sin las respuestas crudas, con su costo medido. */
export function vistaPublica(oficina) {
  const { respuestas, ...publica } = oficina;
  return { ...publica, negocio: respuestas?.negocio ?? "", costoMedido: costoMedido(oficina), paqueteSugerido: paqueteSugerido(oficina) };
}
