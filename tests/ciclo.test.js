import { test } from "node:test";
import assert from "node:assert/strict";
import { armarOficina } from "../src/motor/ciclo.js";
import { PERFILES } from "../src/oficina/perfiles.js";
import { PAPELES } from "../src/oficina/modelos.js";
import { crearSimulador, RESPUESTAS } from "./simulador.js";

const vacio = { activar: false, motivo: "" };

test("todos los perfiles arman su oficina completa", async () => {
  for (const perfilId of Object.keys(PERFILES)) {
    const cliente = crearSimulador();
    const r = await armarOficina({ perfilId, respuestas: RESPUESTAS, cliente });
    assert.equal(r.estado, "lista", `${perfilId}: ${r.motivo}`);
    assert.deepEqual(Object.keys(r.resultados).sort(), PERFILES[perfilId].salas.map((s) => s.id).sort());
  }
});

test("núcleo común: todos los perfiles traen plan de la semana, WhatsApp y redes", () => {
  for (const [perfilId, perfil] of Object.entries(PERFILES)) {
    const tipos = perfil.salas.map((s) => s.tipo);
    for (const tipo of ["nala", "clientes", "redes"]) {
      assert.ok(tipos.includes(tipo), `${perfilId} no tiene la sala de ${tipo}`);
    }
    const ids = perfil.salas.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `${perfilId} repite una sala`);
  }
});

test("cada papel usa el modelo y esfuerzo del plan (orquestar/verificar caro, construir barato)", async () => {
  const cliente = crearSimulador();
  await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente });
  const porPapel = (inicio) => cliente.peticiones.filter((p) => p.system[1].text.startsWith(inicio));
  assert.equal(porPapel("Eres Nala")[0].model, PAPELES.orquestador.modelo);
  assert.equal(porPapel("Eres Nala")[0].output_config.effort, "xhigh");
  assert.equal(porPapel("Eres el Águila")[0].model, PAPELES.verificador.modelo);
  for (const p of cliente.peticiones.filter((p) => p.messages[0].content.includes("\nSala: "))) {
    assert.equal(p.model, "claude-haiku-5-5");
    assert.equal(p.output_config.effort, "low");
  }
});

test("caché: el bloque común es idéntico en todas las llamadas y los datos van al final", async () => {
  const cliente = crearSimulador();
  await armarOficina({ perfilId: "coach", respuestas: RESPUESTAS, cliente });
  const comunes = new Set(cliente.peticiones.map((p) => p.system[0].text));
  assert.equal(comunes.size, 1);
  for (const p of cliente.peticiones) {
    assert.deepEqual(p.system[0].cache_control, { type: "ephemeral" });
    assert.ok(!p.system.some((b) => b.text.includes(RESPUESTAS.negocio)), "los datos del usuario no van en el system");
  }
});

test("un precio inventado regresa a Nala y solo se rehace esa sala", async () => {
  let intentos = 0;
  const cliente = crearSimulador({
    salaResponde: (sala) => {
      if (sala !== "Catálogo") return null;
      intentos++;
      const contenido = intentos === 1 ? "Cajeta $120, mermelada $99" : "Cajeta $120, mermelada [POR CONFIRMAR]";
      return { emergencia: vacio, entregables: [{ titulo: "Catálogo", contenido }], pendientes: [] };
    },
  });
  const r = await armarOficina({ perfilId: "micro", respuestas: RESPUESTAS, cliente });
  assert.equal(r.estado, "lista");
  assert.equal(r.vueltas, 2);
  assert.equal(intentos, 2);
  const nala = cliente.peticiones.filter((p) => p.system[1].text.startsWith("Eres Nala, la orquestadora"));
  assert.equal(nala.length, 2, "el reporte regresó a Nala");
  assert.match(nala[1].messages[0].content, /Precio que el usuario no dio: \$99/);
  const salas2 = cliente.peticiones.filter((p) => p.messages[0].content.includes("\nSala: ")).length;
  assert.equal(salas2, PERFILES.micro.salas.length + 1, "solo se rehizo la sala que falló");
  const aguila = cliente.peticiones.filter((p) => p.system[1].text.startsWith("Eres el Águila"));
  assert.equal(aguila.length, 1, "el águila no se pagó en la vuelta que el código ya rechazó");
});

test("el águila rechaza, Nala corrige y al final se aprueba", async () => {
  let revisiones = 0;
  const cliente = crearSimulador({
    aguilaResponde: () => {
      revisiones++;
      return revisiones === 1
        ? { emergencia: vacio, aprobado: false, revision: [{ sala_id: "redes", pasa: false, problemas: ["Faltan hashtags"] }] }
        : { emergencia: vacio, aprobado: true, revision: [] };
    },
  });
  const r = await armarOficina({ perfilId: "estetica", respuestas: RESPUESTAS, cliente });
  assert.equal(r.estado, "lista");
  assert.equal(revisiones, 2);
});

test("tope de vueltas: si el águila sigue con observaciones, se entrega con ellas marcadas (no se aprieta el botón)", async () => {
  const cliente = crearSimulador({
    aguilaResponde: () => ({ emergencia: vacio, aprobado: false, revision: [{ sala_id: "redes", pasa: false, problemas: ["mal"] }] }),
  });
  const r = await armarOficina({ perfilId: "restaurante", respuestas: RESPUESTAS, cliente });
  assert.equal(r.estado, "lista");
  assert.equal(r.vueltas, 3);
  assert.deepEqual(r.observaciones, { redes: ["mal"] });
  assert.ok(r.bitacora.some((e) => /con observaciones/.test(e.texto)));
});

test("en vueltas de corrección el águila recibe los problemas que señaló y solo revisa eso", async () => {
  const cliente = crearSimulador({
    aguilaResponde: () => ({ emergencia: vacio, aprobado: false, revision: [{ sala_id: "redes", pasa: false, problemas: ["post 5 insinúa un local"] }] }),
  });
  await armarOficina({ perfilId: "restaurante", respuestas: RESPUESTAS, cliente });
  const aguila = cliente.peticiones.filter((p) => JSON.stringify(p).includes("Vuelta de corrección"));
  assert.ok(aguila.length >= 1, "el águila recibe la vuelta de corrección");
  assert.ok(JSON.stringify(aguila[0]).includes("post 5 insinúa un local"), "con los problemas que señaló antes");
});
