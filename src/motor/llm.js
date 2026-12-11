// Una llamada a un agente: modelo + esfuerzo + prompts en caché + salida estructurada + costo.
// `cliente` es el SDK oficial (new Anthropic()) o un simulador en las pruebas.

import { PAPELES, PRECIOS, CON_RESPALDO } from "../oficina/modelos.js";
import { COMUN } from "../../prompts/index.js";

export class Emergencia extends Error {
  constructor(motivo, origen) {
    super(motivo);
    this.motivo = motivo;
    this.origen = origen;
  }
}

/** Costo en USD de una respuesta, a partir de su `usage`. */
export function costoUsd(modelo, uso = {}) {
  const p = PRECIOS[modelo];
  if (!p) return 0;
  const m = 1_000_000;
  return (
    ((uso.input_tokens ?? 0) * p.entrada +
      (uso.cache_creation_input_tokens ?? 0) * p.entrada * 1.25 +
      (uso.cache_read_input_tokens ?? 0) * p.lecturaCache +
      (uso.output_tokens ?? 0) * p.salida) / m
  );
}

/**
 * Llama a un agente y devuelve su JSON ya validado por el esquema.
 * @param {object} o
 * @param {object} o.cliente      cliente de Anthropic (o simulador)
 * @param {string} o.papel        clave de PAPELES
 * @param {string} o.prompt       prompt fijo del papel (se cachea)
 * @param {string} o.entrada      datos que cambian (al final, sin caché)
 * @param {object} o.esquema      JSON Schema de la salida
 * @param {object} o.medidor      acumula tokens y costo de la oficina
 * @param {object} [o.env]        variables del servidor (ALTO)
 * @param {string} [o.quien]      nombre para el registro
 * @param {{media_type: string, data: string}} [o.imagen]  foto en base64 (Claude la "ve"); no se guarda
 */
export async function llamarAgente({ cliente, papel, prompt, entrada, esquema, medidor, env = {}, quien = papel, imagen }) {
  if (env.ALTO) throw new Emergencia("El operador apretó el botón de emergencia (ALTO). No se llama a la IA.", "operador");

  const { modelo, esfuerzo, maxTokens } = PAPELES[papel];
  const peticion = {
    model: modelo,
    max_tokens: maxTokens,
    // Bloque común compartido por todos los agentes + prompt del papel: ambos fijos y en caché.
    system: [
      { type: "text", text: COMUN, cache_control: { type: "ephemeral" } },
      { type: "text", text: prompt, cache_control: { type: "ephemeral" } },
    ],
    messages: [
      {
        role: "user",
        content: imagen
          ? [{ type: "image", source: { type: "base64", media_type: imagen.media_type, data: imagen.data } }, { type: "text", text: entrada }]
          : entrada,
      },
    ],
    output_config: { effort: esfuerzo, format: { type: "json_schema", schema: esquema } },
  };

  let respuesta;
  if (CON_RESPALDO.has(modelo)) {
    // Si el modelo se niega a responder, el servidor reintenta con un modelo de respaldo.
    respuesta = await cliente.beta.messages.create({
      ...peticion,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  } else {
    respuesta = await cliente.messages.create(peticion);
  }

  const costo = costoUsd(respuesta.model ?? modelo, respuesta.usage);
  medidor.registrar({ quien, modelo, uso: respuesta.usage, costo });

  if (respuesta.stop_reason === "refusal") {
    throw new Emergencia(`El modelo se negó a hacer la tarea de ${quien}.`, quien);
  }
  if (respuesta.stop_reason === "max_tokens") {
    throw new Error(`${quien}: la respuesta se cortó por límite de tokens.`);
  }
  const bloque = respuesta.content.find((b) => b.type === "text");
  const datos = JSON.parse(bloque?.text ?? "{}");

  // El agente apretó el botón de emergencia.
  if (datos.emergencia?.activar) throw new Emergencia(datos.emergencia.motivo || "Sin motivo", quien);
  return datos;
}

/** Acumula tokens y costo de una oficina, y vigila el tope. */
export class Medidor {
  constructor(topeUsd) {
    this.topeUsd = topeUsd;
    this.llamadas = [];
  }
  registrar(r) {
    this.llamadas.push(r);
  }
  get costoUsd() {
    return this.llamadas.reduce((s, r) => s + r.costo, 0);
  }
  get tokensDeCache() {
    return this.llamadas.reduce((s, r) => s + (r.uso?.cache_read_input_tokens ?? 0), 0);
  }
  revisarTope() {
    if (this.costoUsd > this.topeUsd) {
      throw new Emergencia(`Se alcanzó el tope de gasto de la oficina (${this.topeUsd} USD).`, "tope");
    }
  }
  resumen() {
    return {
      costoUsd: Number(this.costoUsd.toFixed(4)),
      llamadas: this.llamadas.length,
      tokensDeCache: this.tokensDeCache,
      porAgente: this.llamadas.map((r) => ({ quien: r.quien, modelo: r.modelo, costoUsd: Number(r.costo.toFixed(5)) })),
    };
  }
}
