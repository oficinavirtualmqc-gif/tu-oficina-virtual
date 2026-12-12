// Flujos de "Ver mi oficina": catálogo final con precios, chat con el equipo (video y Mercado Libre) y costos.
// Todo el texto que viene de la IA se pinta con textContent (nunca innerHTML).

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  Object.assign(n, props);
  n.append(...hijos.filter((h) => h !== null && h !== undefined));
  return n;
};
const pesos = (n) => (n > 0 ? `$${Number(n).toLocaleString("es-MX", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}` : "—");
const NOMBRES = { nala: "Nala", redes: "Zorrita", ml: "Mapache", usuario: "Tú" };
const FOTOS = { nala: "nala.png", redes: "redes.png", ml: "ml.png" };

let ID = null;

async function post(ruta, cuerpo) {
  const r = await fetch(`../api/oficina/${ID}/${ruta}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos.error ?? "Algo falló. Intenta de nuevo."), { datos });
  return datos;
}

// ---------------------------------------------------------------- Catálogo final

let catalogo = null;

function leerFilas() {
  return [...document.querySelectorAll("#cat-filas tr")].map((tr) => ({
    incluir: tr.querySelector("input[type=checkbox]").checked,
    precio: tr.querySelector("input[type=number]").value,
  }));
}

function pintarVista() {
  const filas = leerFilas();
  const vista = $("#cat-vista");
  vista.replaceChildren(el("h4", { textContent: $("#titulo").dataset.negocio || "Mi catálogo" }));
  const faltan = [];
  catalogo.productos.forEach((p, i) => {
    if (!filas[i]?.incluir) return;
    const precio = Number(filas[i].precio);
    if (!(precio > 0)) faltan.push(p.nombre);
    vista.append(el("div", { className: "producto" }, el("div", {}, el("strong", { textContent: p.nombre }), el("p", { textContent: p.descripcion })), el("span", { className: precio > 0 ? "precio" : "precio falta", textContent: precio > 0 ? pesos(precio) : "Falta precio" })));
  });
  const ninguno = !filas.some((f) => f.incluir);
  $("#cat-faltan").textContent = ninguno ? "Incluye al menos un producto." : faltan.length ? `Falta el precio de: ${faltan.join(", ")}.` : "Todo listo para aprobar.";
  $("#cat-aprobar").disabled = ninguno || faltan.length > 0;
}

function pintarCatalogo(cat) {
  catalogo = cat;
  $("#cat-preparar").hidden = true;
  if (cat.estado === "aprobado") {
    $("#cat-editor").hidden = true;
    const p = $("#cat-publicado");
    p.hidden = false;
    p.replaceChildren("✅ Catálogo aprobado y publicado. ", el("a", { href: `../catalogo/?id=${ID}`, textContent: "Ver mi catálogo público", target: "_blank", rel: "noopener" }));
    return;
  }
  $("#cat-editor").hidden = false;
  $("#cat-filas").replaceChildren(
    ...cat.productos.map((p) =>
      el(
        "tr",
        {},
        el("td", {}, el("input", { type: "checkbox", checked: p.incluir, onchange: pintarVista, ariaLabel: `Incluir ${p.nombre}` })),
        el("td", {}, el("strong", { textContent: p.nombre }), el("br"), el("small", { textContent: p.descripcion })),
        el("td", {}, el("input", { type: "number", min: "1", step: "0.01", inputMode: "decimal", value: p.precio ?? "", placeholder: "Precio", oninput: pintarVista, ariaLabel: `Precio de ${p.nombre}` })),
      ),
    ),
  );
  pintarVista();
}

async function accionCatalogo(accion, boton) {
  const error = $("#cat-error");
  error.hidden = true;
  boton.disabled = true;
  const texto = boton.textContent;
  if (accion === "preparar") boton.textContent = "La Conejita está ordenando tu catálogo…";
  try {
    const r = await post("catalogo", accion === "preparar" ? { accion } : { accion, productos: leerFilas() });
    pintarCatalogo(r.catalogo);
    if (accion === "preparar") refrescarCostos();
    if (accion === "guardar") $("#cat-faltan").textContent = "Precios guardados. " + $("#cat-faltan").textContent;
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
  } finally {
    boton.textContent = texto;
    boton.disabled = false;
    if (catalogo && accion !== "preparar") pintarVista();
  }
}

// ---------------------------------------------------------------- Chat

function tarjeta(t) {
  if (!t) return null;
  if (t.tipo === "video") {
    const caja = el("div", { className: "tarjeta" }, el("strong", { textContent: "🎬 Video vertical para redes" }));
    const escenas = el("ol", { className: "escenas" });
    for (const e of t.escenas ?? []) escenas.append(el("li", {}, el("b", { textContent: e.texto_en_pantalla }), el("small", { textContent: ` · Graba: ${e.imagen_sugerida}` })));
    caja.append(escenas, el("p", {}, el("b", { textContent: "Voz: " }), document.createTextNode(t.locucion)));
    const escuchar = el("button", { type: "button", className: "boton-sec", textContent: "▶ Escuchar (voz de prueba)" });
    escuchar.onclick = () => {
      if (!("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(t.locucion);
      u.lang = "es-MX";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    };
    caja.append(escuchar, el("small", { className: "pendientes", textContent: ` ${t.voz?.servicio ?? "ElevenLabs"} (${t.voz?.simulado ? "simulado" : "real"}): ${t.voz?.voz ?? ""}, ~${t.voz?.duracionSeg ?? "?"} s. Aquí suena la voz del navegador.` }));
    caja.append(el("p", {}, el("b", { textContent: "Publicación: " }), document.createTextNode(`${t.texto_post} ${(t.hashtags ?? []).join(" ")}`)));
    return caja;
  }
  if (t.tipo === "ficha_ml") {
    const caja = el("div", { className: "tarjeta" }, el("strong", { textContent: "🛒 Ficha para Mercado Libre" }));
    caja.append(el("p", {}, el("b", { textContent: t.titulo })), el("pre", { textContent: t.descripcion }));
    const lista = el("ul");
    for (const c of t.caracteristicas ?? []) lista.append(el("li", { textContent: c }));
    caja.append(lista, el("p", {}, el("b", { textContent: "Precio: " }), document.createTextNode(t.precio ? pesos(t.precio) : "falta (dímelo)")));
    return caja;
  }
  if (t.tipo === "publicado") {
    return el("div", { className: "tarjeta publicado" }, el("strong", { textContent: `✅ Publicado en ${t.destino}` }), el("small", { textContent: ` · Folio ${t.id}${t.simulado ? " · modo demostración" : ""}` }));
  }
  return null;
}

function mensaje(m, { desplazar = true } = {}) {
  const quien = m.de ?? "nala";
  const li = el("li", { className: quien === "usuario" ? "yo" : "ellos" });
  if (quien !== "usuario" && FOTOS[quien]) {
    const img = el("img", { src: `../personajes/${FOTOS[quien]}`, alt: "" });
    img.onerror = () => img.remove();
    li.append(img);
  }
  li.append(el("div", { className: "burbuja" }, el("small", { textContent: NOMBRES[quien] ?? quien }), el("p", { textContent: m.foto ? `📷 ${m.texto}` : m.texto }), tarjeta(m.tarjeta)));
  $("#chat-mensajes").append(li);
  // Solo durante la conversación: al abrir la oficina, la página se queda arriba.
  if (desplazar) li.scrollIntoView({ block: "nearest" });
}

// Achica la foto en el navegador (máx. 1024 px, JPG): pesa menos y no se guarda en ningún lado.
function prepararFoto(archivo) {
  return new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, 1024 / Math.max(img.width, img.height));
      const c = el("canvas", { width: Math.round(img.width * escala), height: Math.round(img.height * escala) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => mal(new Error("No pude leer esa foto."));
    img.src = URL.createObjectURL(archivo);
  });
}

async function enviarChat(ev) {
  ev.preventDefault();
  const entrada = $("#chat-texto");
  const archivo = $("#chat-foto").files[0];
  const texto = entrada.value.trim();
  if (!texto && !archivo) return;
  const boton = $("#chat-enviar");
  boton.disabled = true;
  try {
    const imagen = archivo ? await prepararFoto(archivo) : undefined;
    mensaje({ de: "usuario", texto: texto || "(foto)", foto: !!archivo });
    entrada.value = "";
    $("#chat-foto").value = "";
    $("#chat-foto-nombre").hidden = true;
    const escribiendo = el("li", { className: "ellos escribiendo", textContent: "Tu equipo está trabajando…" });
    $("#chat-mensajes").append(escribiendo);
    try {
      const r = await post("chat", { mensaje: texto, imagen });
      r.respuestas.forEach(mensaje);
      refrescarCostos();
    } finally {
      escribiendo.remove();
    }
  } catch (e) {
    mensaje({ de: "nala", texto: e.message });
  } finally {
    boton.disabled = false;
    entrada.focus();
  }
}

// ---------------------------------------------------------------- Costos

function pintarCostos(o) {
  const c = o.costoMedido ?? { armado: o.costo?.costoUsd ?? 0, flujos: {}, total: o.costo?.costoUsd ?? 0 };
  const usd = (n) => `$${Number(n).toFixed(4)} USD`;
  const filas = [["Armar la oficina", c.armado], ...Object.entries(c.flujos)];
  $("#costos-filas").replaceChildren(
    ...filas.map(([k, v]) => el("tr", {}, el("td", { textContent: k }), el("td", { textContent: usd(v) }))),
    el("tr", { className: "total" }, el("td", { textContent: "Total de IA medido" }), el("td", { textContent: usd(c.total) })),
  );
  const nombres = { esencial: "Esencial", negocio: "Negocio", completo: "Completo" };
  $("#costos-paquete").textContent = `Por lo que usa esta oficina, le corresponde el paquete ${nombres[o.paqueteSugerido] ?? "—"}. Precio de venta: [POR CONFIRMAR].`;
}

async function refrescarCostos() {
  const r = await fetch(`../api/oficina/${ID}`);
  if (r.ok) pintarCostos(await r.json());
}

// ---------------------------------------------------------------- Arranque

window.addEventListener("oficina-cargada", ({ detail: { id, oficina } }) => {
  ID = id;
  $("#titulo").dataset.negocio = oficina.negocio ?? "";
  if (oficina.estado !== "lista") {
    $("#seccion-chat").hidden = true;
    return;
  }
  if (oficina.salas?.some((s) => s.tipo === "catalogo")) {
    $("#seccion-catalogo").hidden = false;
    $("#menu-catalogo").hidden = false;
    $("#cat-preparar").onclick = (e) => accionCatalogo("preparar", e.currentTarget);
    $("#cat-guardar").onclick = (e) => accionCatalogo("guardar", e.currentTarget);
    $("#cat-aprobar").onclick = (e) => accionCatalogo("aprobar", e.currentTarget);
    if (oficina.catalogo) pintarCatalogo(oficina.catalogo);
  }
  for (const m of oficina.chat?.mensajes ?? []) mensaje(m, { desplazar: false });
  if (!oficina.chat?.mensajes?.length) mensaje({ de: "nala", texto: "¡Hola! Soy Nala. Pídeme un video para tus redes o mándame la foto de un producto para Mercado Libre. Nada se publica sin tu «sí»." }, { desplazar: false });
  $("#chat-form").onsubmit = enviarChat;
  $("#chat-foto").onchange = (e) => {
    const f = e.target.files[0];
    $("#chat-foto-nombre").hidden = !f;
    $("#chat-foto-nombre").textContent = f ? `📷 Foto lista: ${f.name}. Escribe qué es (opcional) y envía.` : "";
  };
  pintarCostos(oficina);
});
