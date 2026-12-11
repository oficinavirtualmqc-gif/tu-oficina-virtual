// Flujos después de armar la oficina. En todos, la IA propone y el usuario aprueba:
//   1. Catálogo final: la Conejita estructura el catálogo, el usuario pone precios y aprueba antes de publicar.
//   2. Chat (como Telegram): "hazme un video" → guion + voz (ElevenLabs) → "sí" → se programa en redes.
//   3. Chat (como Telegram): foto del producto → el Mapache la ve y arma la ficha → pide precio → "sí" → Mercado Libre.
// Cada flujo pasa por el verificador de datos (sin IA) y respeta el botón de emergencia (ALTO).

import { LIMITES } from "../oficina/modelos.js";
import { CATALOGO_ESTRUCTURADO, GUIONISTA_VIDEO, MAPACHE_FOTO } from "../../prompts/index.js";
import { ESQUEMA_CATALOGO, ESQUEMA_VIDEO, ESQUEMA_FICHA_ML } from "../motor/esquemas.js";
import { llamarAgente, Emergencia, Medidor } from "../motor/llm.js";
import { revisarEntrada, verificarDatos } from "../motor/verificadorDatos.js";

const etiquetar = (respuestas) => `<respuestas_del_usuario>\n${JSON.stringify(respuestas, null, 2)}\n</respuestas_del_usuario>`;
const MAX_IMAGEN = 1_500_000; // caracteres en base64 (~1.1 MB)
const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];

export class ErrorFlujo extends Error {}

function nuevoMedidor(env) {
  return new Medidor(Number(env.TOPE_USD) || LIMITES.topeUsdPorOficina);
}

/** Suma el costo de un flujo al registro de costos de la oficina (para estandarizar costos por paquete). */
function sumarCosto(oficina, flujo, medidor) {
  const r = medidor.resumen();
  oficina.costosFlujos ??= [];
  oficina.costosFlujos.push({ flujo, costoUsd: r.costoUsd, llamadas: r.llamadas });
}

// Una llamada con el verificador de datos: si inventa algo, se le pide una corrección (una sola vez).
async function llamarVerificado({ fuente, ...args }) {
  let datos = await llamarAgente(args);
  let revision = verificarDatos({ x: datos }, fuente);
  if (revision.emergencia) throw new Emergencia(revision.emergencia.motivo, "reglas");
  if (revision.porSala.x) {
    datos = await llamarAgente({ ...args, entrada: `${args.entrada}\n\nCorrige esto (usa [POR CONFIRMAR] o quítalo):\n- ${revision.porSala.x.join("\n- ")}` });
    revision = verificarDatos({ x: datos }, fuente);
    if (revision.emergencia || revision.porSala.x) throw new Emergencia("El agente insistió en usar datos que no diste. Se detuvo por seguridad.", "reglas");
  }
  return datos;
}

// ------------------------------------------------------------------ 1. Catálogo final

export const tieneCatalogo = (oficina) => oficina.salas?.some((s) => s.tipo === "catalogo");

const aPrecio = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : NaN;
};

/** La Conejita convierte su catálogo en una lista; los precios que el usuario no dio quedan vacíos. */
export async function prepararCatalogo(oficina, { cliente, env = {} }) {
  if (!tieneCatalogo(oficina)) throw new ErrorFlujo("Esta oficina no tiene sala de catálogo.");
  if (oficina.catalogo?.estado === "aprobado") return oficina.catalogo;
  const sala = oficina.salas.find((s) => s.tipo === "catalogo");
  const texto = (oficina.resultados?.[sala.id]?.entregables ?? []).map((e) => `${e.titulo}\n${e.contenido}`).join("\n\n");
  const medidor = nuevoMedidor(env);
  const datos = await llamarVerificado({
    cliente, env, medidor, papel: "sala", quien: "catalogo:estructura",
    prompt: CATALOGO_ESTRUCTURADO, esquema: ESQUEMA_CATALOGO, fuente: oficina.respuestas,
    entrada: `Catálogo armado:\n${texto}\n\n${etiquetar(oficina.respuestas)}`,
  });
  // Un precio solo se acepta si el usuario lo escribió (el verificador ya lo revisó; aquí se normaliza).
  const productos = (datos.productos ?? []).slice(0, 40).map((p) => {
    const precio = aPrecio(p.precio);
    return { nombre: p.nombre.slice(0, 80), descripcion: p.descripcion.slice(0, 160), precio: Number.isNaN(precio) ? null : precio, incluir: true };
  });
  sumarCosto(oficina, "catálogo", medidor);
  oficina.catalogo = { estado: "borrador", productos, actualizado: new Date().toISOString() };
  return oficina.catalogo;
}

/** El usuario pone o corrige precios y elige qué productos entran. No llama a la IA. */
export function guardarPrecios(oficina, cambios) {
  const cat = oficina.catalogo;
  if (!cat) throw new ErrorFlujo("Primero prepara el catálogo.");
  if (cat.estado === "aprobado") throw new ErrorFlujo("El catálogo ya está aprobado y publicado.");
  if (!Array.isArray(cambios) || cambios.length !== cat.productos.length) throw new ErrorFlujo("La lista de precios no coincide con el catálogo.");
  cambios.forEach((c, i) => {
    const precio = aPrecio(c?.precio);
    if (Number.isNaN(precio)) throw new ErrorFlujo(`Precio no válido en "${cat.productos[i].nombre}".`);
    cat.productos[i].precio = precio;
    cat.productos[i].incluir = c?.incluir !== false;
  });
  cat.actualizado = new Date().toISOString();
  return cat;
}

export function faltanPrecios(catalogo) {
  return (catalogo?.productos ?? []).filter((p) => p.incluir && !(p.precio > 0)).map((p) => p.nombre);
}

/** Aprobar = publicar. Solo si todos los productos incluidos tienen precio. */
export async function aprobarCatalogo(oficina, id, { conectores }) {
  const cat = oficina.catalogo;
  if (!cat) throw new ErrorFlujo("Primero prepara el catálogo.");
  if (!cat.productos.some((p) => p.incluir)) throw new ErrorFlujo("Incluye al menos un producto.");
  const faltan = faltanPrecios(cat);
  if (faltan.length) throw new ErrorFlujo(`Falta el precio de: ${faltan.join(", ")}.`);
  cat.publicacion = await conectores.catalogo.publicar({ id });
  cat.estado = "aprobado";
  return cat;
}

/** Lo que ve cualquiera en el catálogo publicado: solo lo aprobado. */
export function catalogoPublico(oficina) {
  if (oficina?.catalogo?.estado !== "aprobado") return null;
  return {
    negocio: oficina.respuestas?.negocio ?? "",
    ciudad: oficina.respuestas?.ciudad ?? "",
    contacto: oficina.respuestas?.contacto ?? "",
    productos: oficina.catalogo.productos.filter((p) => p.incluir).map(({ nombre, descripcion, precio }) => ({ nombre, descripcion, precio })),
    aprobado: oficina.catalogo.publicacion?.aprobadoEn,
  };
}

// ------------------------------------------------------------------ 2 y 3. Chat (Telegram)

const FIN = "(?=$|[\\s,.!¡?¿])";
const SI = new RegExp(`^\\s*(s[ií]|ok|okay|va|dale|apruebo|aprobado|adelante|publ[ií]ca(lo)?|perfecto|de acuerdo)${FIN}`, "i");
const NO = new RegExp(`^\\s*(no|cancela|cancelar|olv[ií]dalo|alto)${FIN}`, "i");
const PIDE_VIDEO = /\b(video|reel|tiktok|short)s?\b/i;
const PRECIO = /\$?\s*(\d{1,6}(?:[.,]\d{1,2})?)/;

function leerImagen(imagen) {
  if (!imagen) return null;
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(imagen);
  if (!m || !TIPOS_IMAGEN.includes(m[1])) throw new ErrorFlujo("La foto debe ser JPG, PNG o WEBP.");
  if (m[2].length > MAX_IMAGEN) throw new ErrorFlujo("La foto pesa demasiado. Mándala más chica (máximo 1 MB).");
  return { media_type: m[1], data: m[2] };
}

const AYUDA = 'Puedo ayudarte con dos cosas: escribe "hazme un video de …" para preparar un video para tus redes, o mándame la foto de un producto y preparo su publicación para Mercado Libre. Nada se publica sin que me digas "sí".';

/**
 * Atiende un mensaje del chat. Guarda en la oficina el historial y el borrador en curso (nunca la foto).
 * @returns {Promise<Array<{de: string, texto: string, tarjeta?: object}>>} respuestas nuevas
 */
export async function atenderChat(oficina, { mensaje = "", imagen }, { cliente, env = {}, conectores }) {
  mensaje = String(mensaje).slice(0, 600);
  const chat = (oficina.chat ??= { mensajes: [], flujo: null });
  const decir = [];
  const responde = (quien, texto, tarjeta) => decir.push({ de: quien, texto, ...(tarjeta ? { tarjeta } : {}) });
  chat.mensajes.push({ de: "usuario", texto: mensaje || "(foto)", ...(imagen ? { foto: true } : {}) });

  const sensible = revisarEntrada({ mensaje });
  if (sensible) {
    responde("nala", `⛔ ${sensible.motivo}`);
    chat.mensajes.push(...decir);
    return decir;
  }

  const fuente = { ...oficina.respuestas, chat: chat.mensajes.filter((m) => m.de === "usuario").map((m) => m.texto).join("\n") };
  const medidor = nuevoMedidor(env);
  const flujo = chat.flujo;

  try {
    if (imagen) {
      // ---- Foto → ficha de Mercado Libre
      const foto = leerImagen(imagen);
      const ficha = await llamarVerificado({
        cliente, env, medidor, papel: "sala", quien: "ml:foto", imagen: foto,
        prompt: MAPACHE_FOTO, esquema: ESQUEMA_FICHA_ML, fuente,
        entrada: `Mensaje de la persona: ${mensaje || "(solo la foto)"}\n\n${etiquetar(oficina.respuestas)}`,
      });
      if (!ficha.es_producto) {
        responde("ml", "No alcanzo a ver un producto para vender en esta foto. ¿Me mandas otra, con el producto al centro y buena luz?");
      } else {
        const precio = PRECIO.test(mensaje) && /\$|precio|cuesta|vale/i.test(mensaje) ? Number(PRECIO.exec(mensaje)[1].replace(",", ".")) : null;
        const { emergencia: _e, es_producto: _p, ...limpia } = ficha;
        chat.flujo = { tipo: "ml", paso: precio ? "aprobar" : "precio", ficha: { ...limpia, precio } };
        responde("ml", precio ? `Listo. Así quedaría tu publicación a $${precio}. ¿La publico en Mercado Libre? Responde "sí" o dime qué cambio.` : "Armé tu ficha con lo que se ve en la foto. ¿Qué precio le pongo? (solo el número, por ejemplo 350)", { tipo: "ficha_ml", ...chat.flujo.ficha });
      }
    } else if (flujo && NO.test(mensaje)) {
      chat.flujo = null;
      responde("nala", "Listo, lo cancelé. No se publicó nada.");
    } else if (flujo?.tipo === "ml" && flujo.paso === "precio") {
      const m = PRECIO.exec(mensaje);
      if (!m) responde("ml", "Escríbeme solo el precio en pesos, por ejemplo 350.");
      else {
        flujo.ficha.precio = Number(m[1].replace(",", "."));
        flujo.paso = "aprobar";
        responde("ml", `Precio: $${flujo.ficha.precio}. ¿La publico en Mercado Libre? Responde "sí" o dime qué cambio.`, { tipo: "ficha_ml", ...flujo.ficha });
      }
    } else if (flujo?.paso === "aprobar" && SI.test(mensaje)) {
      if (flujo.tipo === "ml") {
        const r = await conectores.mercadoLibre.publicar(flujo.ficha);
        responde("ml", `Publicado en Mercado Libre${r.simulado ? " (modo demostración: no se publicó de verdad)" : ""}. Folio ${r.id}.`, { tipo: "publicado", destino: "Mercado Libre", ...r });
      } else {
        const r = await conectores.redes.programar({ plataformas: ["Instagram", "Facebook", "TikTok"], texto: flujo.video.texto_post, video: flujo.video });
        responde("redes", `Video programado en tus redes${r.simulado ? " (modo demostración: no se publicó de verdad)" : ""}. Folio ${r.id}.`, { tipo: "publicado", destino: r.plataformas.join(", "), ...r });
      }
      chat.flujo = null;
    } else if (flujo?.tipo === "ml" && flujo.paso === "aprobar" && PRECIO.test(mensaje) && /\$|precio|\d/.test(mensaje)) {
      flujo.ficha.precio = Number(PRECIO.exec(mensaje)[1].replace(",", "."));
      responde("ml", `Cambié el precio a $${flujo.ficha.precio}. ¿Ahora sí la publico?`, { tipo: "ficha_ml", ...flujo.ficha });
    } else if (PIDE_VIDEO.test(mensaje) || (flujo?.tipo === "video" && flujo.paso === "aprobar")) {
      // ---- Video para redes: guion (Zorrita) → voz (ElevenLabs) → aprobación
      const cambio = flujo?.tipo === "video" ? `\nCambio que pide: ${mensaje}\nVersión anterior: ${JSON.stringify(flujo.video)}` : "";
      const video = await llamarVerificado({
        cliente, env, medidor, papel: "sala", quien: "redes:video",
        prompt: GUIONISTA_VIDEO, esquema: ESQUEMA_VIDEO, fuente,
        entrada: `Pedido: ${flujo?.pedido ?? mensaje}${cambio}\n\n${etiquetar(oficina.respuestas)}`,
      });
      const voz = await conectores.voz.generar({ texto: video.locucion, tono: oficina.respuestas?.tono });
      const { emergencia: _e, ...guion } = video;
      chat.flujo = { tipo: "video", paso: "aprobar", pedido: flujo?.pedido ?? mensaje, video: { ...guion, voz } };
      responde("redes", 'Preparé tu video. Revísalo: si te gusta responde "sí" y lo programo en tus redes, o dime qué le cambio.', { tipo: "video", ...chat.flujo.video });
    } else {
      responde("nala", AYUDA);
    }
  } catch (e) {
    if (e instanceof Emergencia) {
      chat.flujo = null;
      responde("nala", `⛔ Me detuve por seguridad: ${e.motivo}`);
    } else if (e instanceof ErrorFlujo) {
      responde("nala", e.message);
    } else throw e;
  } finally {
    if (medidor.llamadas.length) sumarCosto(oficina, medidor.llamadas[0].quien.startsWith("ml") ? "foto a Mercado Libre" : "video para redes", medidor);
  }

  chat.mensajes.push(...decir);
  chat.mensajes = chat.mensajes.slice(-40);
  return decir;
}
