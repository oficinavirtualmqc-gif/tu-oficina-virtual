// Interfaz de Tu Oficina Virtual: elegir perfil, 6 preguntas y ver a los personajes trabajar en vivo.
// Habla con POST /api/armar (Server-Sent Events: eventos "paso" y "fin").

const PERFILES = [
  { id: "coach", nombre: "Coach que vende productos", ejemplo: "Cursos, asesorías, productos digitales" },
  { id: "infoproductor", nombre: "Infoproductor", ejemplo: "Cursos en línea, ebooks, membresías" },
  { id: "fundacion", nombre: "Fundación o asociación", ejemplo: "Causas, donativos, voluntarios" },
  { id: "micro", nombre: "Microemprendedor", ejemplo: "Venta de productos por WhatsApp y redes" },
  { id: "consultorio", nombre: "Consultorio o terapeuta", ejemplo: "Citas, recordatorios, pacientes" },
  { id: "estetica", nombre: "Estética, spa o barbería", ejemplo: "Citas, promociones, servicios" },
  { id: "escuela", nombre: "Escuela, academia o cursos", ejemplo: "Inscripciones, alumnos, pagos" },
  { id: "restaurante", nombre: "Restaurante, café o comida", ejemplo: "Menú, pedidos, redes" },
];

// Las 6 preguntas del ajolote (mismas que src/oficina/perfiles.js).
const PREGUNTAS = [
  { id: "negocio", texto: "¿Cómo se llama tu negocio o tu causa?", max: 80, obligatoria: true },
  { id: "oferta", texto: "¿Qué ofreces? Si quieres, escribe precios.", max: 1500, obligatoria: true, area: true },
  { id: "clientes", texto: "¿A quién le vendes o a quién ayudas?", max: 400, obligatoria: true, area: true },
  { id: "ciudad", texto: "¿En qué ciudad estás?", max: 80, obligatoria: true },
  { id: "contacto", texto: "¿Cómo te contactan? (WhatsApp, correo, redes)", max: 200, obligatoria: false },
  { id: "tono", texto: "¿Qué tono prefieres?", max: 40, obligatoria: true, opciones: ["cercano", "profesional", "divertido", "elegante"] },
];

// Personajes visibles en la sala de trabajo, por tipo de agente (src/oficina/personajes.js).
const PERSONAJES = [
  { tipo: "nala", nombre: "Nala", papel: "Orquestadora", imagen: "nala.png" },
  { tipo: "redes", nombre: "Zorrita", papel: "Redes y contenido", imagen: "redes.png" },
  { tipo: "catalogo", nombre: "Conejita", papel: "Catálogo o menú", imagen: "catalogo.png" },
  { tipo: "clientes", nombre: "Perrito", papel: "Atención por WhatsApp", imagen: "clientes.png" },
  { tipo: "multimedia", nombre: "Búho", papel: "Diseño", imagen: "multimedia.png" },
  { tipo: "ml", nombre: "Mapache", papel: "Tienda en línea", imagen: "ml.png" },
  { tipo: "perchi", nombre: "Perchi", papel: "Agenda y recordatorios", imagen: "perchi.png" },
  { tipo: "fondos", nombre: "Panda", papel: "Fondos y convocatorias", imagen: "fondos.png" },
  { tipo: "jovenes", nombre: "Cachorro de jaguar", papel: "Voluntarios o alumnos", imagen: "jovenes.png" },
  { tipo: "relaciones", nombre: "Oso", papel: "Aliados", imagen: "relaciones.png" },
  { tipo: "exportacion", nombre: "Tortuga", papel: "Pagos y números", imagen: "exportacion.png" },
  { tipo: "verificador", nombre: "Águila", papel: "Verificadora", imagen: "verificador.png" },
];

const $ = (sel) => document.querySelector(sel);
const pasos = {
  perfil: $("#paso-perfil"),
  preguntas: $("#paso-preguntas"),
  trabajo: $("#paso-trabajo"),
  fin: $("#paso-fin"),
};

let perfilElegido = null;
let armando = false;

function mostrar(paso) {
  for (const [nombre, sec] of Object.entries(pasos)) {
    sec.hidden = nombre !== paso;
    sec.classList.toggle("activo", nombre === paso);
  }
  // La portada va arriba: al cambiar de paso, se baja a la sección del formulario, no al inicio de la página.
  document.getElementById("arma")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Paso 1: perfiles ----------
function pintarPerfiles() {
  const cont = $("#perfiles");
  cont.innerHTML = "";
  for (const p of PERFILES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "perfil";
    b.dataset.id = p.id;
    b.innerHTML = `<strong></strong><span></span>`;
    b.querySelector("strong").textContent = p.nombre;
    b.querySelector("span").textContent = p.ejemplo;
    b.addEventListener("click", () => elegirPerfil(p.id));
    cont.appendChild(b);
  }
}

function elegirPerfil(id) {
  perfilElegido = id;
  for (const b of document.querySelectorAll(".perfil")) {
    b.classList.toggle("elegido", b.dataset.id === id);
  }
  mostrar("preguntas");
  $("#formulario").querySelector("input, textarea")?.focus();
}

// ---------- Paso 2: preguntas ----------
function pintarFormulario() {
  const form = $("#formulario");
  form.innerHTML = "";
  for (const p of PREGUNTAS) {
    const div = document.createElement("div");
    div.className = "campo";
    const label = document.createElement("label");
    label.htmlFor = `c-${p.id}`;
    label.textContent = p.texto + (p.obligatoria ? "" : " (opcional)");
    div.appendChild(label);

    let campo;
    if (p.opciones) {
      campo = document.createElement("select");
      campo.id = `c-${p.id}`;
      campo.name = p.id;
      for (const o of p.opciones) {
        const op = document.createElement("option");
        op.value = o;
        op.textContent = o.charAt(0).toUpperCase() + o.slice(1);
        campo.appendChild(op);
      }
    } else {
      campo = document.createElement(p.area ? "textarea" : "input");
      campo.id = `c-${p.id}`;
      campo.name = p.id;
      campo.maxLength = p.max;
      if (!p.area) campo.type = "text";
      if (p.obligatoria) campo.required = true;
    }
    div.appendChild(campo);

    const ayuda = document.createElement("small");
    ayuda.textContent = `Máximo ${p.max} caracteres`;
    div.appendChild(ayuda);
    form.appendChild(div);
  }
}

function leerRespuestas() {
  const datos = {};
  for (const p of PREGUNTAS) {
    datos[p.id] = $(`#c-${p.id}`).value.trim();
  }
  return datos;
}

function validar(respuestas) {
  for (const p of PREGUNTAS) {
    const v = respuestas[p.id];
    if (p.obligatoria && !v) return `Falta responder: ${p.texto}`;
    if (v.length > p.max) return `"${p.texto}" pasa de ${p.max} caracteres`;
  }
  return null;
}

// ---------- Paso 3: trabajo en vivo ----------
function pintarPersonajes() {
  const cont = $("#personajes");
  cont.innerHTML = "";
  for (const p of PERSONAJES) {
    const d = document.createElement("div");
    d.className = "personaje";
    d.dataset.tipo = p.tipo;
    const img = document.createElement("img");
    img.src = `personajes/${p.imagen}`;
    img.alt = p.nombre;
    img.onerror = () => img.remove();
    const nombre = document.createElement("strong");
    nombre.textContent = p.nombre;
    const papel = document.createElement("small");
    papel.textContent = p.papel;
    d.append(img, nombre, papel);
    cont.appendChild(d);
  }
  $("#bitacora").innerHTML = "";
}

function marcarPersonaje(tipo, estado) {
  const el = document.querySelector(`.personaje[data-tipo="${tipo}"]`);
  if (!el) return;
  el.classList.remove("trabaja", "listo");
  if (estado) el.classList.add(estado);
}

function anotar(texto) {
  const li = document.createElement("li");
  li.textContent = texto;
  $("#bitacora").appendChild(li);
  li.scrollIntoView({ block: "nearest" });
}

function procesarPaso(e) {
  // Cada evento lo emite el motor: { quien, sala?, fase, texto, vuelta? }
  if (e.fase === "construye") marcarPersonaje(e.quien, "trabaja");
  if (e.fase === "listo") marcarPersonaje(e.quien, "listo");
  if (e.fase === "aprueba") marcarPersonaje("verificador", "listo");
  if (e.fase === "verifica") marcarPersonaje("verificador", "trabaja");
  if (e.fase === "orquesta" || e.fase === "replanea") marcarPersonaje("nala", "trabaja");
  if (e.fase === "alto") anotar("⛔ Botón de emergencia: la oficina se detuvo por seguridad.");
  if (e.texto) anotar(e.texto);
}

function procesarFin(f) {
  mostrar("fin");
  const titulo = $("#fin-titulo");
  const motivo = $("#fin-motivo");
  const costo = $("#fin-costo");
  const enlace = $("#fin-enlace");
  enlace.innerHTML = "";

  if (f.estado === "lista") {
    titulo.textContent = "Tu oficina está lista";
    motivo.textContent = f.reutilizada
      ? "Esta oficina ya estaba armada con las mismas respuestas: no se volvió a gastar."
      : "Cada sala ya trabajó. Nada se envió ni se publicó en tu nombre: todo es borrador para que lo apruebes.";
    const usd = f.costo?.costoUsd;
    costo.textContent = typeof usd === "number" ? `Costo en IA de tu oficina: $${usd.toFixed(2)} USD` : "";
    if (f.id) {
      const a = document.createElement("a");
      a.href = `oficina/?id=${encodeURIComponent(f.id)}`;
      a.textContent = "Ver mi oficina";
      enlace.appendChild(a);
    }
  } else {
    titulo.textContent = f.estado === "detenida" ? "Oficina detenida" : "No se pudo armar";
    motivo.textContent = f.motivo || "Algo no salió bien. Intenta de nuevo en un momento.";
    costo.textContent = "";
    if (Array.isArray(f.errores) && f.errores.length) {
      const ul = document.createElement("ul");
      for (const err of f.errores) {
        const li = document.createElement("li");
        li.textContent = err;
        ul.appendChild(li);
      }
      enlace.appendChild(ul);
    }
  }
  armando = false;
  $("#armar").disabled = false;
}

// Lee el stream SSE de POST /api/armar y despacha los eventos.
async function armar(respuestas) {
  const res = await fetch("/api/armar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ perfil: perfilElegido, respuestas }),
  });

  if (!res.ok || !res.body) {
    let motivo = "No se pudo conectar. Intenta de nuevo.";
    try {
      const j = await res.json();
      if (j.motivo) motivo = j.motivo;
    } catch {}
    procesarFin({ estado: "detenida", motivo });
    return;
  }

  const lector = res.body.getReader();
  const dec = new TextDecoder();
  let buffer = "";
  let terminado = false;

  while (true) {
    const { value, done } = await lector.read();
    if (done) break;
    buffer += dec.decode(value, { stream: true });

    let corte;
    while ((corte = buffer.indexOf("\n\n")) !== -1) {
      const bloque = buffer.slice(0, corte);
      buffer = buffer.slice(corte + 2);
      let tipo = "message";
      const datos = [];
      for (const linea of bloque.split("\n")) {
        if (linea.startsWith("event:")) tipo = linea.slice(6).trim();
        else if (linea.startsWith("data:")) datos.push(linea.slice(5).trimStart());
      }
      if (!datos.length) continue;
      const payload = JSON.parse(datos.join("\n"));
      if (tipo === "paso") procesarPaso(payload);
      else if (tipo === "fin") { terminado = true; procesarFin(payload); }
    }
  }

  if (!terminado) {
    procesarFin({ estado: "error", motivo: "La conexión se cortó antes de terminar. Intenta de nuevo." });
  }
}

// ---------- Eventos ----------
$("#formulario").addEventListener("submit", (ev) => {
  ev.preventDefault();
  if (armando) return;
  const respuestas = leerRespuestas();
  const error = validar(respuestas);
  const err = $("#error-formulario");
  if (error) {
    err.textContent = error;
    err.hidden = false;
    return;
  }
  err.hidden = true;
  armando = true;
  $("#armar").disabled = true;
  pintarPersonajes();
  mostrar("trabajo");
  armar(respuestas).catch(() => {
    procesarFin({ estado: "error", motivo: "Algo falló de nuestro lado. Intenta de nuevo en un momento." });
  });
});

$("#volver").addEventListener("click", () => mostrar("perfil"));

$("#otra").addEventListener("click", () => {
  $("#formulario").reset();
  perfilElegido = null;
  for (const b of document.querySelectorAll(".perfil")) b.classList.remove("elegido");
  mostrar("perfil");
});

// ---------- Arranque ----------
pintarPerfiles();
pintarFormulario();
mostrar("perfil");
