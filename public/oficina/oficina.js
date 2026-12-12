// "Ver mi oficina": muestra lo que entregó cada sala, el costo en IA y la bitácora.
// Lee GET /api/oficina/:id. Todo el texto viene de la IA, así que se pinta con textContent (nunca innerHTML).

const PERSONAJES = {
  nala: ["Nala", "nala.png"],
  redes: ["Zorrita", "redes.png"],
  catalogo: ["Conejita", "catalogo.png"],
  clientes: ["Perrito", "clientes.png"],
  multimedia: ["Búho", "multimedia.png"],
  ml: ["Mapache", "ml.png"],
  perchi: ["Perchi", "perchi.png"],
  fondos: ["Panda", "fondos.png"],
  jovenes: ["Cachorro de jaguar", "jovenes.png"],
  relaciones: ["Oso", "relaciones.png"],
  exportacion: ["Tortuga", "exportacion.png"],
};

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  Object.assign(n, props);
  n.append(...hijos);
  return n;
};

const esSvg = (t) => /^\s*<svg[\s>]/i.test(t) && /<\/svg>\s*$/i.test(t);

// El SVG de la IA se muestra como <img> (los scripts dentro de una imagen no se ejecutan).
function imagenSvg(svg) {
  return el("img", { className: "pieza", alt: "Pieza gráfica de tu negocio", src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) });
}

// Convierte el SVG a PNG en el navegador: sin costo y sin mandar nada a otro servicio.
function descargarPng(svg, nombre) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 1080;
    c.height = img.naturalHeight || 1080;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => bajar(b, `${nombre}.png`), "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function bajar(blob, nombre) {
  const a = el("a", { href: URL.createObjectURL(blob), download: nombre });
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}

// Texto con [POR CONFIRMAR] resaltado (con nodos de texto, nunca innerHTML).
function textoConMarcas(texto) {
  const pre = el("pre");
  for (const parte of texto.split(/(\[POR CONFIRMAR\])/)) {
    pre.append(parte === "[POR CONFIRMAR]" ? el("mark", { textContent: parte }) : document.createTextNode(parte));
  }
  return pre;
}

function pintarSala(sala, resultado, i) {
  const [nombre, imagen] = PERSONAJES[sala.tipo] ?? [sala.tipo, ""];
  const foto = el("img", { src: `../personajes/${imagen}`, alt: "" });
  foto.onerror = () => foto.replaceWith(el("span", { className: "sin-foto", textContent: nombre[0] }));
  const entregables = resultado?.entregables ?? [];
  const pendientes = resultado?.pendientes ?? [];
  const porConfirmar = entregables.reduce((n, e) => n + (esSvg(e.contenido) ? 0 : (e.contenido.match(/\[POR CONFIRMAR\]/g) ?? []).length), 0);
  const estado = !resultado ? ["falta", "Sin entrega"] : porConfirmar || pendientes.length ? ["revisar", `${porConfirmar + pendientes.length} por completar`] : ["ok", "Listo ✓"];

  const caja = el("article", { className: "sala", id: `sala-${sala.id}` },
    el("div", { className: "sala-cabeza" }, foto,
      el("div", { className: "sala-nombre" }, el("h3", { textContent: sala.nombre }), el("small", { textContent: `${nombre} · ${entregables.length} ${entregables.length === 1 ? "entrega" : "entregas"}` })),
      el("span", { className: `insignia ${estado[0]}`, textContent: estado[1] })));

  entregables.forEach((e, j) => {
    const det = el("details", { className: "entregable", open: i === 0 && j === 0 || esSvg(e.contenido) }, el("summary", { textContent: e.titulo }));
    if (esSvg(e.contenido)) {
      det.append(imagenSvg(e.contenido), el("button", { type: "button", className: "boton-sec", textContent: "⬇ Descargar PNG", onclick: () => descargarPng(e.contenido, e.titulo.replace(/\W+/g, "-")) }));
    } else {
      det.append(textoConMarcas(e.contenido), el("button", { type: "button", className: "copiar", textContent: "📋 Copiar", onclick: (ev) => navigator.clipboard?.writeText(e.contenido).then(() => (ev.target.textContent = "✓ Copiado")) }));
    }
    caja.append(det);
  });
  if (pendientes.length) caja.append(el("p", { className: "pendientes", textContent: "Falta que nos digas: " + pendientes.join(" · ") }));
  if (!resultado) caja.append(el("p", { className: "pendientes", textContent: "Esta sala no entregó nada." }));
  return caja;
}

function kit(oficina) {
  const partes = [`# Mi oficina virtual: ${oficina.perfil}`, "", "Todo es borrador: revisa y aprueba antes de usarlo.", ""];
  for (const s of oficina.salas) {
    partes.push(`## ${s.nombre}`, "");
    for (const e of oficina.resultados?.[s.id]?.entregables ?? []) {
      partes.push(`### ${e.titulo}`, "", esSvg(e.contenido) ? "(Pieza gráfica: descárgala como PNG desde la página.)" : e.contenido, "");
    }
  }
  return new Blob([partes.join("\n")], { type: "text/markdown;charset=utf-8" });
}

async function cargar() {
  const id = new URLSearchParams(location.search).get("id");
  const error = $("#error");
  if (!id || !/^[0-9a-f]{24}$/.test(id)) {
    $("#subtitulo").textContent = "";
    error.textContent = "Falta el enlace de tu oficina. Arma una nueva desde el inicio.";
    error.hidden = false;
    return;
  }
  const r = await fetch(`../api/oficina/${id}`);
  if (!r.ok) {
    $("#subtitulo").textContent = "";
    error.textContent = "Esta oficina no existe o ya expiró (duran 7 días).";
    error.hidden = false;
    return;
  }
  const o = await r.json();

  $("#titulo").textContent = o.negocio ? `La oficina de ${o.negocio}` : o.estado === "lista" ? "Tu oficina está lista" : "Tu oficina se detuvo";
  $("#subtitulo").textContent = [o.perfil, o.estado === "lista" ? "revisada y aprobada por el águila" : ""].filter(Boolean).join(" · ");
  $("#estado").textContent = o.estado === "lista" ? "✓ Oficina lista" : "⛔ Oficina detenida";
  $("#estado").classList.add(o.estado === "lista" ? "ok" : "alerta");
  document.title = `${o.negocio ?? "Mi oficina"} · Tu Oficina Virtual`;
  // Fila del equipo: cada personaje lleva a su sala.
  for (const s of o.salas ?? []) {
    const [nombre, imagen] = PERSONAJES[s.tipo] ?? [s.tipo, ""];
    const img = el("img", { src: `../personajes/${imagen}`, alt: "" });
    img.onerror = () => img.replaceWith(el("span", { className: "sin-foto", textContent: nombre[0] }));
    $("#equipo").append(el("li", {}, el("a", { href: `#sala-${s.id}`, title: `${nombre}: ${s.nombre}` }, img, el("span", { textContent: nombre }))));
  }
  if (o.estado !== "lista") {
    error.textContent = o.motivo ?? "Se detuvo por seguridad.";
    error.hidden = false;
  }

  $("#r-salas").textContent = String(o.salas?.length ?? 0);
  $("#r-vueltas").textContent = String(o.vueltas ?? 1);
  $("#r-costo").textContent = `$${(o.costo?.costoUsd ?? 0).toFixed(2)}`;
  $("#resumen").hidden = false;

  const cont = $("#salas");
  (o.salas ?? []).forEach((s, i) => cont.append(pintarSala(s, o.resultados?.[s.id], i)));

  if (o.estado === "lista") {
    const b = $("#kit");
    b.hidden = false;
    b.onclick = () => bajar(kit(o), "mi-oficina.md");
  }

  $("#menu").hidden = false;
  window.dispatchEvent(new CustomEvent("oficina-cargada", { detail: { id, oficina: o } }));

  const lista = $("#bitacora");
  for (const e of o.bitacora ?? []) lista.append(el("li", { textContent: e.texto }));
  $("#bitacora-caja").hidden = !(o.bitacora ?? []).length;
}

cargar().catch(() => {
  $("#error").textContent = "No pudimos cargar tu oficina. Intenta de nuevo.";
  $("#error").hidden = false;
});
