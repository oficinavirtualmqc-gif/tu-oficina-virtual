// Pruebas de las fallas que encontró Dex en la revisión independiente (tarea 7, docs/BITACORA.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { armarOficina } from "../src/motor/ciclo.js";
import { costoUsd, llamarAgente, Medidor, Emergencia } from "../src/motor/llm.js";
import { armarYGuardar, vistaPublica } from "../src/servicio.js";
import { atenderMcp } from "../src/mcp.js";
import { crearSimulador, RESPUESTAS } from "./simulador.js";

const vacio = { activar: false, motivo: "" };
const kv = () => {
  const m = new Map();
  return { get: async (k, t) => (m.has(k) ? (t === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => void m.set(k, v), m };
};

test("1. si el águila dice 'aprobado' pero marca una sala que no pasa, esa sala se rehace", async () => {
  let veces = 0;
  const cliente = crearSimulador({
    aguilaResponde: () => (++veces === 1 ? { emergencia: vacio, aprobado: true, revision: [{ sala_id: "redes", pasa: false, problemas: ["faltan hashtags"] }] } : { emergencia: vacio, aprobado: true, revision: [] }),
  });
  const r = await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente });
  assert.equal(r.estado, "lista");
  assert.equal(r.vueltas, 2, "no se aprobó en la primera vuelta");
});

test("2. en la vuelta de corrección solo se rehacen las salas que fallaron, aunque Nala pida más", async () => {
  const base = crearSimulador({
    aguilaResponde: (p) => (p.filter((x) => x.system[1].text.startsWith("Eres el Águila")).length === 1 ? { emergencia: vacio, aprobado: false, revision: [{ sala_id: "redes", pasa: false, problemas: ["mal"] }] } : { emergencia: vacio, aprobado: true, revision: [] }),
  });
  // Nala "se equivoca" en la vuelta 2 y manda rehacer todas las salas.
  const crear = base.beta.messages.create;
  base.beta.messages.create = async (p) => {
    const r = await crear(p);
    if (p.system[1].text.startsWith("Eres Nala") && p.messages[0].content.includes("Reporte de verificación")) {
      const d = JSON.parse(r.content[0].text);
      d.encargos = ["asistente", "catalogo", "whatsapp", "redes", "diseno", "tienda"].map((s) => ({ sala_id: s, instruccion: "rehacer" }));
      r.content[0].text = JSON.stringify(d);
    }
    return r;
  };
  const r = await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente: base });
  assert.equal(r.estado, "lista");
  const salasVuelta2 = base.peticiones.filter((p) => p.messages[0].content.includes?.("\nSala: ")).length - 6;
  assert.equal(salasVuelta2, 1, "solo redes se rehizo");
});

test("3. un modelo sin precio no cuenta como costo 0", () => {
  assert.ok(costoUsd("modelo-desconocido", { input_tokens: 1000 }, "claude-haiku-5-5") > 0, "usa el precio del modelo pedido");
  assert.throws(() => costoUsd("modelo-desconocido", { input_tokens: 1000 }, "otro-desconocido"), /Sin precio/);
});

test("4. tope por visitante al día y tope mensual", async () => {
  const env = { OFICINAS: kv(), OFICINAS_POR_VISITANTE: "2" };
  const armar = (negocio) => armarYGuardar(env, "micro", { ...RESPUESTAS, negocio }, { cliente: crearSimulador(), visitante: "v1" });
  assert.equal((await armar("A")).estado, "lista");
  assert.equal((await armar("B")).estado, "lista");
  const tercera = await armar("C");
  assert.equal(tercera.estado, "detenida");
  assert.match(tercera.motivo, /oficinas de este tipo de negocio/);
  const otroTipo = await armarYGuardar(env, "coach", { ...RESPUESTAS, negocio: "E" }, { cliente: crearSimulador(), visitante: "v1" });
  assert.equal(otroTipo.estado, "lista", "el tope es por tipo de negocio: otro perfil sí puede");
  assert.equal((await armar("A")).reutilizada, true, "una oficina ya armada se entrega aunque se llegue al tope");
  const otro = await armarYGuardar(env, "micro", { ...RESPUESTAS, negocio: "D" }, { cliente: crearSimulador(), visitante: "v2" });
  assert.equal(otro.estado, "lista", "otro visitante sí puede");

  const envMes = { OFICINAS: kv(), TOPE_MENSUAL_USD: "0.000001" };
  await armarYGuardar(envMes, "micro", RESPUESTAS, { cliente: crearSimulador(), visitante: "v1" });
  const r = await armarYGuardar(envMes, "micro", { ...RESPUESTAS, negocio: "Otra" }, { cliente: crearSimulador(), visitante: "v9" });
  assert.match(r.motivo, /tope de gasto de este mes/);
});

test("6. una respuesta mal formada se reintenta una vez y luego se detiene con motivo claro", async () => {
  let n = 0;
  const cliente = { messages: { create: async () => ({ model: "claude-haiku-5-5", stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: "text", text: ++n === 1 ? "{roto" : '{"emergencia":{"activar":false,"motivo":""},"ok":1}' }] }) } };
  const medidor = new Medidor(1);
  const d = await llamarAgente({ cliente, papel: "sala", prompt: "p", entrada: "e", esquema: {}, medidor });
  assert.equal(d.ok, 1);
  assert.equal(medidor.llamadas.length, 2, "el intento fallido también se mide");
  const siempreRoto = { messages: { create: async () => ({ model: "claude-haiku-5-5", stop_reason: "end_turn", usage: {}, content: [{ type: "text", text: "no es json" }] }) } };
  await assert.rejects(llamarAgente({ cliente: siempreRoto, papel: "sala", prompt: "p", entrada: "e", esquema: {}, medidor: new Medidor(1) }), Emergencia);
});

test("8. la huella cambia con la versión del equipo (no se reutilizan oficinas de otra versión)", async () => {
  const env = { OFICINAS: kv() };
  const r = await armarYGuardar(env, "micro", RESPUESTAS, { cliente: crearSimulador(), visitante: "v" });
  const { huella } = await import("../src/motor/huella.js");
  assert.notEqual(r.id, await huella("micro", RESPUESTAS), "la versión forma parte de la huella");
});

test("9. ver_oficina del MCP y /api/oficina devuelven la misma vista", async () => {
  const oficina = { estado: "lista", salas: [], respuestas: { negocio: "X" }, costo: { costoUsd: 0.01 } };
  const r = await atenderMcp({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ver_oficina", arguments: { id: "a" } } }, { leer: async () => vistaPublica(oficina) });
  const vista = JSON.parse(r.result.content[0].text);
  assert.deepEqual(vista, vistaPublica(oficina));
  assert.ok(!("respuestas" in vista) && vista.costoMedido && vista.negocio === "X");
});
