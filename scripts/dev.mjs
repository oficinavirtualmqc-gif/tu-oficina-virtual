// Servidor local para probar el producto completo sin Cloudflare.
// Usa las MISMAS funciones que en producción (functions/) con un KV en memoria.
//
//   node scripts/dev.mjs            → IA simulada (sin costo, sin red)
//   node scripts/dev.mjs --real     → API real de Claude (necesita ANTHROPIC_API_KEY en el entorno; cuesta)
//
// Abre http://localhost:8788

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { onRequestPost as armar } from "../functions/api/armar.js";
import { onRequestGet as verOficina } from "../functions/api/oficina/[id].js";
import { onRequestPost as mcp } from "../functions/mcp.js";
import { onRequestPost as catalogo } from "../functions/api/oficina/[id]/catalogo.js";
import { onRequestPost as chat } from "../functions/api/oficina/[id]/chat.js";
import { onRequestGet as verCatalogo } from "../functions/api/catalogo/[id].js";
import { onRequestGet as verPaquetes } from "../functions/api/paquetes.js";
import { crearSimuladorDemo } from "./simulador-demo.js";

const PUERTO = Number(process.env.PORT ?? 8788);
const PUBLICO = fileURLToPath(new URL("../public/", import.meta.url));
const real = process.argv.includes("--real");

const memoria = new Map();
const env = {
  OFICINAS: {
    async get(k, tipo) {
      const v = memoria.get(k);
      return v == null ? null : tipo === "json" ? JSON.parse(v) : v;
    },
    async put(k, v) {
      memoria.set(k, v);
    },
  },
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  ALTO: process.env.ALTO,
  ...(real ? {} : { CLIENTE_SIMULADO: crearSimuladorDemo() }),
};

if (real && !env.ANTHROPIC_API_KEY) {
  console.error("Falta ANTHROPIC_API_KEY en el entorno para el modo --real.");
  process.exit(1);
}

const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };

async function aRequest(req) {
  const cuerpo = req.method === "GET" || req.method === "HEAD" ? undefined : await new Promise((ok) => {
    const partes = [];
    req.on("data", (c) => partes.push(c));
    req.on("end", () => ok(Buffer.concat(partes)));
  });
  return new Request(`http://localhost:${PUERTO}${req.url}`, { method: req.method, headers: req.headers, body: cuerpo });
}

async function enviar(res, respuesta) {
  res.writeHead(respuesta.status, Object.fromEntries(respuesta.headers));
  if (!respuesta.body) return res.end();
  for await (const parte of respuesta.body) res.write(parte);
  res.end();
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PUERTO}`);
    if (url.pathname === "/api/armar" && req.method === "POST") return enviar(res, await armar({ request: await aRequest(req), env }));
    const m = url.pathname.match(/^\/api\/oficina\/([^/]+)$/);
    if (m) return enviar(res, await verOficina({ params: { id: m[1] }, env }));
    const f = url.pathname.match(/^\/api\/oficina\/([^/]+)\/(catalogo|chat)$/);
    if (f && req.method === "POST") return enviar(res, await (f[2] === "catalogo" ? catalogo : chat)({ request: await aRequest(req), params: { id: f[1] }, env }));
    const c = url.pathname.match(/^\/api\/catalogo\/([^/]+)$/);
    if (c) return enviar(res, await verCatalogo({ params: { id: c[1] }, env }));
    if (url.pathname === "/api/paquetes") return enviar(res, await verPaquetes());
    if (url.pathname === "/mcp" && req.method === "POST") return enviar(res, await mcp({ request: await aRequest(req), env }));

    let ruta = normalize(join(PUBLICO, decodeURIComponent(url.pathname)));
    if (!ruta.startsWith(normalize(PUBLICO))) return res.writeHead(403).end();
    if (ruta.endsWith("\\") || ruta.endsWith("/")) ruta = join(ruta, "index.html");
    const datos = await readFile(ruta).catch(() => null);
    if (!datos) return res.writeHead(404).end("No encontrado");
    res.writeHead(200, { "content-type": TIPOS[extname(ruta)] ?? "application/octet-stream" });
    res.end(datos);
  } catch (e) {
    console.error(e);
    res.writeHead(500).end("Error");
  }
}).listen(PUERTO, () => console.log(`Tu Oficina Virtual en http://localhost:${PUERTO} (${real ? "IA REAL" : "IA simulada, sin costo"})`));
