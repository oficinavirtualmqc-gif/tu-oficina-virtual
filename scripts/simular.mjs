// Simulador del ecosistema: revisa que todas las piezas estén bien armadas entre sí
// y recorre cada perfil de punta a punta por las MISMAS funciones de producción.
// IA simulada: sin red y sin costo.   Uso: npm run simular
//
// Escribe el reporte en docs/capturas/SIMULACION.md y termina con código 1 si algo falla.

import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";

process.env.ESPERA_MS = "0";
const { crearSimuladorDemo } = await import("./simulador-demo.js");
const { PERFILES, PREGUNTAS } = await import("../src/oficina/perfiles.js");
const { PERSONAJES, ENTREGA } = await import("../src/oficina/personajes.js");
const { PAPELES } = await import("../src/oficina/modelos.js");
const { promptSala } = await import("../prompts/index.js");
const { onRequestPost: armar } = await import("../functions/api/armar.js");
const { onRequestGet: verOficina } = await import("../functions/api/oficina/[id].js");
const { onRequestPost: mcp } = await import("../functions/mcp.js");

const raiz = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const existe = (p) => access(raiz(p)).then(() => true, () => false);
const texto = (p) => readFile(raiz(p), "utf8");

const resultados = []; // { grupo, prueba, ok, detalle }
const revisar = (grupo, prueba, ok, detalle = "") => resultados.push({ grupo, prueba, ok: !!ok, detalle });

function crearEnv(extra = {}) {
  const memoria = new Map();
  return {
    OFICINAS: {
      get: async (k, t) => (memoria.has(k) ? (t === "json" ? JSON.parse(memoria.get(k)) : memoria.get(k)) : null),
      put: async (k, v) => void memoria.set(k, v),
    },
    CLIENTE_SIMULADO: crearSimuladorDemo(),
    ...extra,
  };
}

const RESPUESTAS = {
  negocio: "Dulces Doña Mary",
  oferta: "Cajeta artesanal $120, obleas $45",
  clientes: "Familias y tiendas de la colonia",
  ciudad: "Ciudad de México",
  contacto: "WhatsApp 55 1234 5678",
  tono: "cercano",
};

async function armarPorApi(env, perfil, respuestas) {
  const req = new Request("http://local/api/armar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ perfil, respuestas }) });
  const res = await armar({ request: req, env });
  const cuerpo = await res.text();
  if (!res.headers.get("content-type")?.includes("event-stream")) return { status: res.status, fin: JSON.parse(cuerpo), pasos: [] };
  const eventos = cuerpo.split("\n\n").filter(Boolean).map((b) => ({ tipo: b.match(/^event: (\w+)/m)?.[1], datos: JSON.parse(b.match(/^data: (.*)$/m)?.[1] ?? "null") }));
  return { status: res.status, fin: eventos.find((e) => e.tipo === "fin")?.datos, pasos: eventos.filter((e) => e.tipo === "paso").map((e) => e.datos) };
}

async function leerPorApi(env, id) {
  const res = await verOficina({ params: { id }, env });
  return { status: res.status, oficina: await res.json() };
}

async function llamarMcp(env, cuerpo) {
  const res = await mcp({ request: new Request("http://local/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) }), env });
  return res.json();
}

// ---------- 1. Piezas: que todo esté conectado ----------
const ids = Object.keys(PERFILES);
const tiposUsados = new Set(ids.flatMap((id) => PERFILES[id].salas.map((s) => s.tipo)));

for (const tipo of tiposUsados) {
  revisar("Piezas", `El personaje "${tipo}" existe`, PERSONAJES[tipo]);
  revisar("Piezas", `"${tipo}" tiene entregable definido`, ENTREGA[tipo]);
  revisar("Piezas", `"${tipo}" tiene system prompt`, (() => { try { return promptSala(tipo).length > 50; } catch { return false; } })());
  revisar("Piezas", `Imagen de "${tipo}" en public/personajes`, await existe(`public/personajes/${PERSONAJES[tipo]?.imagen}`), PERSONAJES[tipo]?.imagen);
}
revisar("Piezas", "Imagen del águila verificadora", await existe("public/personajes/verificador.png"), "pendiente: tarea 3 del reparto (generar el águila)");
for (const papel of ["orquestador", "planificador", "sala", "verificador"]) revisar("Piezas", `Modelo asignado a ${papel}`, PAPELES[papel]?.modelo, PAPELES[papel]?.modelo);

const appJs = await texto("public/app.js");
const oficinaJs = await texto("public/oficina/oficina.js");
const panelHtml = await texto("deska-panel/index.html");
const panelJson = JSON.parse(await texto("deska-panel/panel.json"));
for (const id of ids) {
  revisar("Pantallas", `La interfaz ofrece el perfil "${id}"`, appJs.includes(`id: "${id}"`));
  revisar("Pantallas", `El panel de Deska ofrece el perfil "${id}"`, panelHtml.includes(`value="${id}"`));
}
for (const tipo of tiposUsados) revisar("Pantallas", `"Ver mi oficina" conoce a "${tipo}"`, new RegExp(`\\b${tipo}: \\[`).test(oficinaJs));
for (const p of PREGUNTAS) revisar("Pantallas", `La interfaz pregunta "${p.id}"`, appJs.includes(`"${p.id}"`) || appJs.includes(`id: "${p.id}"`));
revisar("Pantallas", "panel.json es válido y tiene nombre", panelJson?.name || panelJson?.nombre || panelJson?.title);

// ---------- 2. Punta a punta: cada perfil ----------
for (const id of ids) {
  const env = crearEnv();
  const { fin, pasos } = await armarPorApi(env, id, RESPUESTAS);
  const ok = fin?.estado === "lista";
  revisar("Punta a punta", `${id}: la oficina queda lista`, ok, fin?.motivo ?? (fin?.errores ?? []).join(" "));
  if (!ok) continue;
  const { status, oficina } = await leerPorApi(env, fin.id);
  revisar("Punta a punta", `${id}: "Ver mi oficina" la encuentra`, status === 200);
  const vacias = oficina.salas.filter((s) => !(oficina.resultados?.[s.id]?.entregables ?? []).length).map((s) => s.nombre);
  revisar("Punta a punta", `${id}: todas las salas entregaron algo`, !vacias.length, vacias.join(", "));
  const tipos = oficina.salas.map((s) => s.tipo);
  revisar("Punta a punta", `${id}: núcleo (plan, WhatsApp, redes)`, ["nala", "clientes", "redes"].every((t) => tipos.includes(t)));
  revisar("Punta a punta", `${id}: no expone las respuestas crudas`, !("respuestas" in oficina));
  revisar("Punta a punta", `${id}: costo visible`, typeof oficina.costo?.costoUsd === "number", `$${oficina.costo?.costoUsd}`);
  revisar("Punta a punta", `${id}: se ve a los personajes trabajar`, pasos.some((p) => p.fase === "construye") && pasos.some((p) => p.fase === "aprueba"));
  const inventado = JSON.stringify(oficina.resultados).match(/\$\s?(\d+)/g)?.filter((m) => !["120", "45"].includes(m.replace(/\D/g, "")));
  revisar("Punta a punta", `${id}: no hay precios inventados`, !inventado?.length, inventado?.join(" "));
}

// ---------- 3. Reutilizar sin volver a gastar ----------
{
  const env = crearEnv();
  await armarPorApi(env, "micro", RESPUESTAS);
  const antes = env.CLIENTE_SIMULADO.peticiones.length;
  const { fin } = await armarPorApi(env, "micro", RESPUESTAS);
  revisar("Ahorro", "Mismas respuestas → misma oficina sin llamar a la IA", fin?.reutilizada && env.CLIENTE_SIMULADO.peticiones.length === antes);
}

// ---------- 4. Seguridad y botón de emergencia ----------
{
  const env = crearEnv();
  const { fin } = await armarPorApi(env, "escuela", { ...RESPUESTAS, contacto: "tarjeta 4152 3134 5678 9012" });
  revisar("Seguridad", "Tarjeta en las respuestas → se detiene sin llamar a la IA", fin?.estado === "detenida" && env.CLIENTE_SIMULADO.peticiones.length === 0, fin?.motivo);
}
{
  const env = crearEnv({ ALTO: "1" });
  const { status } = await armarPorApi(env, "micro", RESPUESTAS);
  revisar("Seguridad", "Botón de emergencia del operador (ALTO) → servicio en pausa", status === 503 && env.CLIENTE_SIMULADO.peticiones.length === 0);
}
{
  const env = crearEnv();
  const { status } = await leerPorApi(env, "../../etc");
  revisar("Seguridad", "Un enlace de oficina inválido no lee nada", status === 404);
}
{
  const env = crearEnv();
  const { fin } = await armarPorApi(env, "no-existe", RESPUESTAS);
  revisar("Seguridad", "Perfil inexistente → se rechaza", fin?.estado !== "lista");
}

// ---------- 5. MCP: otros agentes pueden usarlo ----------
{
  const env = crearEnv();
  const ini = await llamarMcp(env, { jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  revisar("MCP", "initialize responde", ini?.result?.serverInfo?.name);
  const lista = await llamarMcp(env, { jsonrpc: "2.0", id: 2, method: "tools/list" });
  const nombres = (lista?.result?.tools ?? []).map((t) => t.name);
  revisar("MCP", "Expone listar_perfiles, armar_oficina y ver_oficina", ["listar_perfiles", "armar_oficina", "ver_oficina"].every((n) => nombres.includes(n)), nombres.join(", "));
  const enumMcp = lista?.result?.tools?.find((t) => t.name === "armar_oficina")?.inputSchema?.properties?.perfil?.enum ?? [];
  revisar("MCP", "armar_oficina acepta los mismos perfiles", ids.every((i) => enumMcp.includes(i)));
  const armado = await llamarMcp(env, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "armar_oficina", arguments: { perfil: "infoproductor", respuestas: RESPUESTAS } } });
  const r = JSON.parse(armado?.result?.content?.[0]?.text ?? "{}");
  revisar("MCP", "armar_oficina arma una oficina y da su enlace", r.estado === "lista" && /\/oficina\/\?id=[0-9a-f]{24}$/.test(r.enlace ?? ""), r.enlace);
  const visto = await llamarMcp(env, { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "ver_oficina", arguments: { id: r.id } } });
  revisar("MCP", "ver_oficina la encuentra", !visto?.result?.isError);
}

// ---------- 6. Flujos después de armar: catálogo final, video para redes, foto a Mercado Libre, costos ----------
{
  const { onRequestPost: catalogo } = await import("../functions/api/oficina/[id]/catalogo.js");
  const { onRequestPost: chat } = await import("../functions/api/oficina/[id]/chat.js");
  const { onRequestGet: verCatalogo } = await import("../functions/api/catalogo/[id].js");
  const { onRequestGet: verPaquetes } = await import("../functions/api/paquetes.js");
  const pedir = async (fn, id, cuerpo) => {
    const res = await fn({ request: new Request("http://local/x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) }), params: { id }, env });
    return { status: res.status, datos: await res.json() };
  };
  const env = crearEnv();
  const conPrecioFaltante = { ...RESPUESTAS, oferta: "Cajeta artesanal $120, obleas, jamoncillo" };
  const { fin } = await armarPorApi(env, "micro", conPrecioFaltante);
  const id = fin.id;

  const prep = await pedir(catalogo, id, { accion: "preparar" });
  const prods = prep.datos.catalogo?.productos ?? [];
  revisar("Flujos", "Catálogo: la Conejita lo ordena en productos", prods.length === 3);
  revisar("Flujos", "Catálogo: solo trae el precio que dio el usuario", prods[0]?.precio === 120 && prods[1]?.precio === null);
  const sinPrecio = await pedir(catalogo, id, { accion: "aprobar" });
  revisar("Flujos", "Catálogo: no se publica si falta un precio", sinPrecio.status === 422, sinPrecio.datos.error);
  revisar("Flujos", "Catálogo: sin aprobar no es público", (await verCatalogo({ params: { id }, env })).status === 404);
  const ok = await pedir(catalogo, id, { accion: "aprobar", productos: [{ precio: 120 }, { precio: 45 }, { precio: 60 }] });
  const publico = await (await verCatalogo({ params: { id }, env })).json();
  revisar("Flujos", "Catálogo: aprobado con precios → página pública", ok.status === 200 && publico.productos?.length === 3 && publico.productos[2].precio === 60);

  const v1 = await pedir(chat, id, { mensaje: "Hazme un video de mi cajeta" });
  const tv = v1.datos.respuestas?.[0]?.tarjeta;
  revisar("Flujos", "Video: guion con escenas, locución y voz (ElevenLabs)", tv?.tipo === "video" && tv.escenas?.length >= 3 && tv.voz?.servicio === "ElevenLabs");
  const v2 = await pedir(chat, id, { mensaje: "sí, publícalo" });
  revisar("Flujos", "Video: con un «sí» se programa en redes (demostración)", v2.datos.respuestas?.[0]?.tarjeta?.tipo === "publicado");

  const foto = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const m1 = await pedir(chat, id, { mensaje: "Cajeta en frasco", imagen: foto });
  const tf = m1.datos.respuestas?.[0]?.tarjeta;
  revisar("Flujos", "Telegram → ML: el Mapache recibe la foto y arma la ficha", tf?.tipo === "ficha_ml" && env.CLIENTE_SIMULADO.peticiones.at(-1).messages[0].content[0].type === "image");
  revisar("Flujos", "Telegram → ML: no inventa el precio, lo pide", tf?.precio === null);
  const m2 = await pedir(chat, id, { mensaje: "sí" });
  revisar("Flujos", "Telegram → ML: sin precio no publica", !m2.datos.respuestas?.[0]?.tarjeta);
  await pedir(chat, id, { mensaje: "350" });
  const m3 = await pedir(chat, id, { mensaje: "sí" });
  revisar("Flujos", "Telegram → ML: con precio y «sí» se publica (demostración)", m3.datos.respuestas?.[0]?.tarjeta?.id?.startsWith("MLM-SIM-"));
  const guardada = await env.OFICINAS.get(id);
  revisar("Flujos", "La foto no se guarda en ningún lado", !guardada.includes("iVBORw0KGgo"));

  const { oficina } = await leerPorApi(env, id);
  const cm = oficina.costoMedido;
  revisar("Costos", "Se mide el costo de armar y de cada flujo", cm?.armado > 0 && ["catálogo", "video para redes", "foto a Mercado Libre"].every((f) => cm.flujos?.[f] > 0), JSON.stringify(cm?.flujos));
  revisar("Costos", "Se sugiere el paquete según lo que usa", oficina.paqueteSugerido === "completo");
  const paq = await (await verPaquetes()).json();
  revisar("Costos", "3 paquetes estándar con precio [POR CONFIRMAR]", paq.paquetes?.length === 3 && paq.paquetes.every((p) => p.precio === "[POR CONFIRMAR]"));
  revisar("Pantallas", "Existen las páginas de catálogo público y paquetes", (await existe("public/catalogo/index.html")) && (await existe("public/paquetes/index.html")));
}

// ---------- Reporte ----------
const fallas = resultados.filter((r) => !r.ok);
const grupos = [...new Set(resultados.map((r) => r.grupo))];
const lineas = [
  "# Simulación del ecosistema",
  "",
  `Fecha: ${new Date().toISOString().slice(0, 10)} · IA simulada (sin costo) · \`npm run simular\``,
  "",
  `**${resultados.length - fallas.length} de ${resultados.length} revisiones pasan.**`,
  "",
  "| Grupo | Pasan |",
  "|---|---|",
  ...grupos.map((g) => { const r = resultados.filter((x) => x.grupo === g); return `| ${g} | ${r.filter((x) => x.ok).length}/${r.length} |`; }),
  "",
  fallas.length ? "## Lo que falta o falla" : "## Todo está bien armado",
  "",
  ...fallas.map((f) => `- **${f.grupo}:** ${f.prueba}${f.detalle ? ` — ${f.detalle}` : ""}`),
  "",
];
await writeFile(raiz("docs/capturas/SIMULACION.md"), lineas.join("\n"));

for (const g of grupos) {
  const r = resultados.filter((x) => x.grupo === g);
  console.log(`${r.every((x) => x.ok) ? "✔" : "✖"} ${g}: ${r.filter((x) => x.ok).length}/${r.length}`);
}
for (const f of fallas) console.log(`   ✖ ${f.prueba}${f.detalle ? ` — ${f.detalle}` : ""}`);
console.log(`\n${resultados.length - fallas.length}/${resultados.length} revisiones pasan. Reporte: docs/capturas/SIMULACION.md`);
process.exit(fallas.length ? 1 : 0);
