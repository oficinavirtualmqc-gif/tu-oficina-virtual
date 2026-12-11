import { test } from "node:test";
import assert from "node:assert/strict";
import { armarOficina } from "../src/motor/ciclo.js";
import { verificarDatos } from "../src/motor/verificadorDatos.js";
import { crearSimulador, RESPUESTAS } from "./simulador.js";

test("el operador apaga todo con ALTO: no se llama a la IA", async () => {
  const cliente = crearSimulador();
  const r = await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente, env: { ALTO: "1" } });
  assert.equal(r.estado, "detenida");
  assert.equal(r.origen, "operador");
  assert.equal(cliente.peticiones.length, 0);
});

test("datos sensibles en las respuestas: se detiene antes de mandar nada a la IA", async () => {
  const cliente = crearSimulador();
  const r = await armarOficina({ perfilId: "micro", respuestas: { ...RESPUESTAS, contacto: "tarjeta 4152 3134 5678 9012" }, cliente });
  assert.equal(r.estado, "detenida");
  assert.match(r.origen, /^recepcion:tarjeta/);
  assert.equal(cliente.peticiones.length, 0);
});

test("el agente aprieta el botón de emergencia y la oficina se detiene", async () => {
  const cliente = crearSimulador({
    salaResponde: (sala) => (sala === "Fondos y convocatorias" ? { emergencia: { activar: true, motivo: "Me piden inventar una convocatoria" }, entregables: [], pendientes: [] } : null),
  });
  const r = await armarOficina({ perfilId: "fundacion", respuestas: RESPUESTAS, cliente });
  assert.equal(r.estado, "detenida");
  assert.equal(r.origen, "sala:fondos");
  assert.match(r.motivo, /convocatoria/);
});

test("regla de bloqueo: una llave en un entregable aprieta el botón sola", async () => {
  const cliente = crearSimulador({
    salaResponde: (sala) => (sala === "Redes sociales" ? { emergencia: { activar: false, motivo: "" }, entregables: [{ titulo: "x", contenido: "usa sk-ant-abcdefghijklmnop" }], pendientes: [] } : null),
  });
  const r = await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente });
  assert.equal(r.estado, "detenida");
  assert.equal(r.origen, "reglas:llave_anthropic");
});

test("tope de gasto por oficina", async () => {
  const cliente = crearSimulador();
  const r = await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente, env: { TOPE_USD: "0.000001" } });
  assert.equal(r.estado, "detenida");
  assert.equal(r.origen, "tope");
});

test("verificador de datos: acepta lo que dio el usuario y marca lo inventado", () => {
  const ok = verificarDatos({ a: { entregables: [{ contenido: "Cajeta $120. WhatsApp 55 1234 5678" }] } }, RESPUESTAS);
  assert.deepEqual(ok.porSala, {});
  const mal = verificarDatos({ a: { entregables: [{ contenido: "Llama al 55 9999 0000, escribe a hola@dulces.mx. Resultados garantizados" }] } }, RESPUESTAS);
  assert.equal(mal.porSala.a.length, 3);
});

test("la respuesta trae el costo y la bitácora para mostrarlos", async () => {
  const cliente = crearSimulador();
  const r = await armarOficina({ perfilId: "consultorio", respuestas: RESPUESTAS, cliente });
  assert.ok(r.costo.costoUsd > 0);
  assert.ok(r.costo.tokensDeCache > 0);
  assert.ok(r.bitacora.some((e) => e.quien === "verificador" && e.fase === "aprueba"));
});
