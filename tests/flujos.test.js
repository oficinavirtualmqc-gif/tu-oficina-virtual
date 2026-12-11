import { test } from "node:test";
import assert from "node:assert/strict";
process.env.ESPERA_MS = "0";
const { crearSimuladorDemo } = await import("../scripts/simulador-demo.js");
const { armarOficina } = await import("../src/motor/ciclo.js");
const { prepararCatalogo, guardarPrecios, aprobarCatalogo, catalogoPublico, faltanPrecios, atenderChat, ErrorFlujo } = await import("../src/flujos/index.js");
const { crearConectores } = await import("../src/conectores/index.js");
const { costoMedido, paqueteSugerido } = await import("../src/oficina/paquetes.js");

const RESP = { negocio: "Dulces Doña Mary", oferta: "Cajeta artesanal $120, obleas, jamoncillo", clientes: "Familias", ciudad: "CDMX", contacto: "WhatsApp 55 1234 5678", tono: "cercano" };
const FOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

async function oficinaLista(perfilId = "micro") {
  const cliente = crearSimuladorDemo();
  const r = await armarOficina({ perfilId, respuestas: RESP, cliente });
  return { oficina: { ...r, respuestas: RESP }, cliente, conectores: crearConectores() };
}

test("catálogo: solo trae los precios que el usuario dio; no se publica hasta poner todos", async () => {
  const { oficina, cliente, conectores } = await oficinaLista();
  const cat = await prepararCatalogo(oficina, { cliente });
  assert.equal(cat.productos.length, 3);
  assert.equal(cat.productos[0].precio, 120);
  assert.equal(cat.productos[1].precio, null, "obleas no tenía precio: queda vacío");
  assert.deepEqual(faltanPrecios(cat), ["obleas", "jamoncillo"]);
  await assert.rejects(aprobarCatalogo(oficina, "x", { conectores }), ErrorFlujo);
  assert.equal(catalogoPublico(oficina), null, "sin aprobar no se ve en público");

  guardarPrecios(oficina, [{ precio: 120 }, { precio: "45" }, { precio: "", incluir: false }]);
  await aprobarCatalogo(oficina, "x", { conectores });
  const pub = catalogoPublico(oficina);
  assert.equal(pub.productos.length, 2);
  assert.equal(pub.productos[1].precio, 45);
  assert.throws(() => guardarPrecios(oficina, [{ precio: 1 }, { precio: 1 }, { precio: 1 }]), ErrorFlujo, "ya aprobado no se cambia");
  assert.throws(() => guardarPrecios({ catalogo: { estado: "borrador", productos: [{ nombre: "a" }] } }, [{ precio: "-5" }]), ErrorFlujo);
});

test("video para redes: guion + voz y solo se programa con un sí", async () => {
  const { oficina, cliente, conectores } = await oficinaLista();
  const [r1] = await atenderChat(oficina, { mensaje: "Hazme un video de mi cajeta" }, { cliente, conectores });
  assert.equal(r1.tarjeta.tipo, "video");
  assert.equal(r1.tarjeta.voz.servicio, "ElevenLabs");
  assert.ok(r1.tarjeta.escenas.length >= 3);
  const [r2] = await atenderChat(oficina, { mensaje: "Que diga que hacemos envíos" }, { cliente, conectores });
  assert.equal(r2.tarjeta.tipo, "video", "un cambio rehace el video, no publica");
  const [r3] = await atenderChat(oficina, { mensaje: "sí, publícalo" }, { cliente, conectores });
  assert.equal(r3.tarjeta.tipo, "publicado");
  assert.equal(r3.tarjeta.simulado, true);
  assert.equal(oficina.chat.flujo, null);
});

test("foto por Telegram → ficha de Mercado Libre → pide precio → publica con un sí", async () => {
  const { oficina, cliente, conectores } = await oficinaLista();
  const [r1] = await atenderChat(oficina, { mensaje: "Cajeta en frasco", imagen: FOTO }, { cliente, conectores });
  assert.equal(r1.tarjeta.tipo, "ficha_ml");
  assert.equal(r1.tarjeta.precio, null, "no inventa precio");
  const peticionFoto = cliente.peticiones.at(-1);
  assert.equal(peticionFoto.messages[0].content[0].type, "image", "el Mapache recibe la foto");
  const [rSi] = await atenderChat(oficina, { mensaje: "sí" }, { cliente, conectores });
  assert.match(rSi.texto, /precio/, "sin precio no publica: lo pide");
  const [r2] = await atenderChat(oficina, { mensaje: "350" }, { cliente, conectores });
  assert.equal(r2.tarjeta.precio, 350);
  const [r3] = await atenderChat(oficina, { mensaje: "sí" }, { cliente, conectores });
  assert.equal(r3.tarjeta.tipo, "publicado");
  assert.match(r3.tarjeta.id, /^MLM-SIM-/);
  assert.ok(!JSON.stringify(oficina).includes("iVBORw0KGgo"), "la foto no se guarda");
});

test("chat: dato sensible, foto inválida, cancelar y botón ALTO", async () => {
  const { oficina, cliente, conectores } = await oficinaLista();
  const antes = cliente.peticiones.length;
  const [r1] = await atenderChat(oficina, { mensaje: "mi tarjeta es 4152 3134 5678 9012" }, { cliente, conectores });
  assert.match(r1.texto, /⛔/);
  const [r2] = await atenderChat(oficina, { mensaje: "", imagen: "data:text/html;base64,PGh0bWw+" }, { cliente, conectores });
  assert.match(r2.texto, /JPG, PNG o WEBP/);
  assert.equal(cliente.peticiones.length, antes, "nada de eso llamó a la IA");
  await atenderChat(oficina, { mensaje: "hazme un reel" }, { cliente, conectores });
  const [r3] = await atenderChat(oficina, { mensaje: "no, cancela" }, { cliente, conectores });
  assert.match(r3.texto, /cancelé/);
  const [r4] = await atenderChat(oficina, { mensaje: "hazme un video" }, { cliente, conectores, env: { ALTO: "1" } });
  assert.match(r4.texto, /⛔/);
});

test("costos: se mide cada flujo y se sugiere el paquete", async () => {
  const { oficina, cliente, conectores } = await oficinaLista();
  assert.equal(paqueteSugerido(oficina), "negocio");
  await prepararCatalogo(oficina, { cliente });
  await atenderChat(oficina, { mensaje: "hazme un video" }, { cliente, conectores });
  const c = costoMedido(oficina);
  assert.ok(c.flujos["catálogo"] > 0 && c.flujos["video para redes"] > 0);
  assert.ok(c.total > c.armado);
  assert.equal(paqueteSugerido(oficina), "completo");
});
