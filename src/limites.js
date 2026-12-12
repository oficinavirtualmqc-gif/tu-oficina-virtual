// Topes del servicio, además del tope por oficina (PLAN §8.8):
//   - por visitante al día: cuántas oficinas arma y cuántos mensajes con IA manda;
//   - mensual: cuánto se puede gastar en IA en total. (Arely pone además un tope en la cuenta de la API.)
// Se guardan en el mismo KV. El visitante se identifica con una huella de su IP: la IP no se guarda.

import { LIMITES } from "./oficina/modelos.js";
import { huella } from "./motor/huella.js";

const DOS_DIAS = 2 * 24 * 60 * 60;
const CUARENTA_DIAS = 40 * 24 * 60 * 60;
const hoy = () => new Date().toISOString().slice(0, 10);
const mes = () => new Date().toISOString().slice(0, 7);

/** Huella del visitante a partir de la petición (IP de Cloudflare). Sin IP, "anonimo". */
export async function visitanteDe(request) {
  const ip = request?.headers?.get?.("cf-connecting-ip") ?? request?.headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim();
  return ip ? huella("visitante", { ip }) : "anonimo";
}

const limiteDe = (env, tipo) =>
  tipo === "oficina"
    ? Number(env.OFICINAS_POR_VISITANTE) || LIMITES.oficinasPorVisitanteAlDia
    : Number(env.MENSAJES_POR_VISITANTE) || LIMITES.mensajesConIaPorVisitanteAlDia;

async function leerNumero(env, clave) {
  return Number((await env.OFICINAS.get(clave)) ?? 0) || 0;
}

/** ¿Puede este visitante gastar otra vez? Se revisa ANTES de llamar a la IA. */
// `grupo` separa el conteo, por ejemplo por tipo de negocio: 5 oficinas de cada perfil al día.
export async function revisarCupo(env, visitante = "anonimo", tipo = "oficina", grupo = "") {
  const topeMes = Number(env.TOPE_MENSUAL_USD) || LIMITES.topeUsdMensual;
  if ((await leerNumero(env, `uso:mes:${mes()}`)) >= topeMes) {
    return { ok: false, motivo: "Llegamos al tope de gasto de este mes. Vuelve a intentarlo el próximo mes o escríbenos." };
  }
  const usados = await leerNumero(env, `uso:${tipo}:${visitante}:${grupo ? grupo + ":" : ""}${hoy()}`);
  if (usados >= limiteDe(env, tipo)) {
    return { ok: false, motivo: tipo === "oficina" ? `Ya armaste ${limiteDe(env, tipo)} oficinas de este tipo de negocio hoy. Prueba con otro tipo o vuelve mañana.` : "Ya usaste el máximo de mensajes con IA de hoy. Vuelve mañana." };
  }
  return { ok: true };
}

/** Suma un uso del visitante y el costo al total del mes. */
export async function registrarUso(env, visitante = "anonimo", tipo = "oficina", costoUsd = 0, grupo = "") {
  const claveDia = `uso:${tipo}:${visitante}:${grupo ? grupo + ":" : ""}${hoy()}`;
  await env.OFICINAS.put(claveDia, String((await leerNumero(env, claveDia)) + 1), { expirationTtl: DOS_DIAS });
  if (costoUsd > 0) {
    const claveMes = `uso:mes:${mes()}`;
    await env.OFICINAS.put(claveMes, String(Number(((await leerNumero(env, claveMes)) + costoUsd).toFixed(6))), { expirationTtl: CUARENTA_DIAS });
  }
}
