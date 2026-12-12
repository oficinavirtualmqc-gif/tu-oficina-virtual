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
  pintarSugerencias(id);
  mostrar("preguntas");
  $("#formulario").querySelector("input, textarea")?.focus();
}

let respuestasEnviadas = null;
let inicioArmado = null;

// ---------- Paso 2: preguntas ----------
// Sugerencias por perfil: se tocan para agregarlas, y la persona puede escribir lo suyo.
const SUGERENCIAS = {
  oferta: {
    coach: ["Sesiones 1 a 1", "Programa de 8 semanas", "Libro o cuaderno de trabajo", "Taller en línea"],
    infoproductor: ["Curso en línea", "Ebook", "Membresía mensual", "Mentoría grupal"],
    fundacion: ["Talleres para la comunidad", "Becas", "Despensas", "Voluntariado"],
    micro: ["Productos hechos a mano", "Venta por mayoreo", "Envíos a domicilio", "Pedidos por WhatsApp"],
    consultorio: ["Consulta individual", "Terapia de pareja", "Sesión en línea", "Valoración inicial"],
    estetica: ["Corte de cabello", "Manicure y pedicure", "Faciales", "Paquetes para novias"],
    escuela: ["Clases de inglés", "Regularización", "Cursos de verano", "Clases en línea"],
    restaurante: ["Desayunos", "Comida corrida", "Pedidos para llevar", "Eventos y banquetes"],
  },
  clientes: {
    coach: ["Mujeres emprendedoras", "Profesionistas", "Personas que quieren cambiar de hábitos"],
    infoproductor: ["Principiantes", "Emprendedores", "Estudiantes", "Profesionistas"],
    fundacion: ["Niñas y niños", "Mujeres", "Personas adultas mayores", "Familias de la comunidad"],
    micro: ["Familias", "Tiendas y negocios", "Clientes por mayoreo", "Turistas"],
    consultorio: ["Adultos", "Adolescentes", "Parejas", "Familias"],
    estetica: ["Mujeres", "Hombres", "Novias", "Clientes de la colonia"],
    escuela: ["Niñas y niños", "Adolescentes", "Adultos", "Madres y padres de familia"],
    restaurante: ["Oficinistas de la zona", "Familias", "Estudiantes", "Turistas"],
  },
  ciudad: ["Ciudad de México", "Guadalajara", "Monterrey", "Puebla", "Querétaro", "Mérida", "Oaxaca", "León", "Toluca", "Tijuana"],
};

// Tipos de contacto: cada uno acepta solo su formato.
const CONTACTOS = {
  whatsapp: { nombre: "WhatsApp", tipo: "tel", modo: "tel", ejemplo: "55 1234 5678", ayuda: "10 dígitos, con o sin espacios", valido: (v) => /^\+?(52\s?)?\d{10}$/.test(v.replace(/[\s()-]/g, "")) },
  correo: { nombre: "Correo", tipo: "email", modo: "email", ejemplo: "hola@minegocio.com", ayuda: "Un correo válido", valido: (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) },
  instagram: { nombre: "Instagram", tipo: "text", modo: "text", ejemplo: "@minegocio", ayuda: "Tu usuario, con o sin @", valido: (v) => /^@?[a-z0-9._]{2,30}$/i.test(v) },
  facebook: { nombre: "Facebook", tipo: "text", modo: "text", ejemplo: "Mi Negocio", ayuda: "El nombre de tu página", valido: (v) => v.length >= 2 },
  web: { nombre: "Página web", tipo: "url", modo: "url", ejemplo: "https://minegocio.com", ayuda: "Empieza con https://", valido: (v) => /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(v) },
};

// Reglas por campo: qué caracteres acepta y qué pide.
const REGLAS = {
  negocio: { valido: (v) => /\p{L}/u.test(v), error: "El nombre del negocio debe llevar letras." },
  oferta: { valido: (v) => v.length >= 3, error: "Cuéntanos un poco más de lo que ofreces." },
  clientes: { valido: (v) => v.length >= 3, error: "Cuéntanos a quién le vendes o a quién ayudas." },
  ciudad: { valido: (v) => /^[\p{L}][\p{L}\s.,'-]*$/u.test(v), error: "La ciudad solo lleva letras, sin números." },
};

// Lista desplegable de sugerencias: al elegir una, se agrega al campo (que sigue siendo editable).
function selector(campo, lista, { reemplaza = false, texto = "Elige una sugerencia…" } = {}) {
  const sel = document.createElement("select");
  sel.className = "sugerencias";
  sel.setAttribute("aria-label", `Sugerencias para: ${campo.closest(".campo")?.querySelector("label")?.textContent ?? ""}`);
  sel.add(new Option(texto, ""));
  for (const s of lista) sel.add(new Option(s, s));
  sel.addEventListener("change", () => {
    const s = sel.value;
    if (!s) return;
    const actual = campo.value.trim();
    if (reemplaza) campo.value = s;
    else if (!actual.toLowerCase().includes(s.toLowerCase())) campo.value = actual ? `${actual}, ${s}` : s;
    sel.value = "";
    campo.dispatchEvent(new Event("input"));
    campo.focus();
  });
  return sel;
}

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

    const ayuda = document.createElement("small");
    let campo;
    if (p.opciones) {
      campo = document.createElement("select");
      for (const o of p.opciones) {
        const op = document.createElement("option");
        op.value = o;
        op.textContent = o.charAt(0).toUpperCase() + o.slice(1);
        campo.appendChild(op);
      }
      ayuda.textContent = "Así te hablarán tus textos y mensajes.";
    } else if (p.id === "contacto") {
      // Primero el tipo de contacto; el campo cambia de formato según el tipo.
      const tipo = document.createElement("select");
      tipo.id = "c-contacto-tipo";
      tipo.setAttribute("aria-label", "Tipo de contacto");
      for (const [id, c] of Object.entries(CONTACTOS)) tipo.add(new Option(c.nombre, id));
      campo = document.createElement("input");
      const ajustar = () => {
        const c = CONTACTOS[tipo.value];
        campo.type = c.tipo;
        campo.inputMode = c.modo;
        campo.placeholder = c.ejemplo;
        campo.autocomplete = c.tipo === "email" ? "email" : c.tipo === "tel" ? "tel" : "off";
        ayuda.textContent = `${c.ayuda}. Si no quieres darlo, déjalo vacío.`;
      };
      tipo.addEventListener("change", () => { campo.value = ""; ajustar(); });
      const fila = document.createElement("div");
      fila.className = "fila-contacto";
      fila.append(tipo, campo);
      campo.id = `c-${p.id}`;
      campo.name = p.id;
      campo.maxLength = p.max;
      div.appendChild(fila);
      ajustar();
    } else {
      campo = document.createElement(p.area ? "textarea" : "input");
      if (!p.area) campo.type = "text";
      campo.maxLength = p.max;
      if (p.obligatoria) campo.required = true;
      if (p.id === "ciudad") campo.autocomplete = "address-level2";
      if (p.id === "negocio") campo.autocomplete = "organization";
      ayuda.textContent = p.id === "oferta" ? "Elige de la lista o escribe lo tuyo. Si pones precios, que sean los reales: no inventamos ninguno." : `Máximo ${p.max} caracteres`;
    }
    if (p.id !== "contacto") {
      campo.id = `c-${p.id}`;
      campo.name = p.id;
      div.appendChild(campo);
    }
    // Las sugerencias del perfil se pintan al elegirlo (ver pintarSugerencias).
    if (SUGERENCIAS[p.id]) {
      const lugar = document.createElement("div");
      lugar.id = `sug-${p.id}`;
      div.appendChild(lugar);
    }
    // Quita el aviso de error en cuanto la persona corrige.
    campo.addEventListener("input", () => campo.removeAttribute("aria-invalid"));
    div.appendChild(ayuda);
    form.appendChild(div);
  }
}

function pintarSugerencias(perfil) {
  for (const id of ["oferta", "clientes", "ciudad"]) {
    const lugar = $(`#sug-${id}`);
    if (!lugar) continue;
    const lista = Array.isArray(SUGERENCIAS[id]) ? SUGERENCIAS[id] : SUGERENCIAS[id][perfil] ?? [];
    lugar.replaceChildren(selector($(`#c-${id}`), lista, id === "ciudad" ? { reemplaza: true, texto: "Elige tu ciudad…" } : { texto: "Elige de la lista (puedes elegir varias)…" }));
  }
}

function leerRespuestas() {
  const datos = {};
  for (const p of PREGUNTAS) {
    datos[p.id] = $(`#c-${p.id}`).value.trim().replace(/\s+/g, " ");
  }
  // El contacto se guarda con su tipo, por ejemplo "WhatsApp 55 1234 5678".
  if (datos.contacto) datos.contacto = `${CONTACTOS[$("#c-contacto-tipo").value].nombre} ${datos.contacto}`;
  return datos;
}

function validar(respuestas) {
  for (const p of PREGUNTAS) {
    let v = respuestas[p.id];
    const campo = $(`#c-${p.id}`);
    const marcar = (msj) => { campo.setAttribute("aria-invalid", "true"); campo.focus(); return msj; };
    if (p.obligatoria && !v) return marcar(`Falta responder: ${p.texto}`);
    if (v.length > p.max) return marcar(`"${p.texto}" pasa de ${p.max} caracteres`);
    if (!v) continue;
    if (p.id === "contacto") {
      const c = CONTACTOS[$("#c-contacto-tipo").value];
      v = $("#c-contacto").value.trim();
      if (!c.valido(v)) return marcar(`El ${c.nombre} no tiene el formato correcto. Ejemplo: ${c.ejemplo}`);
    } else if (REGLAS[p.id] && !REGLAS[p.id].valido(v)) {
      return marcar(REGLAS[p.id].error);
    }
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

// Pantalla final: celebra, resume lo entregado y lleva a la oficina.
function crear(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos.filter(Boolean));
  return e;
}

function procesarFin(f) {
  mostrar("fin");
  const vaciar = (id) => { const e = $(id); e.replaceChildren(); return e; };
  const cabeza = $("#fin-cabeza"), titulo = $("#fin-titulo"), motivo = $("#fin-motivo"), icono = $("#fin-icono");
  const cifras = vaciar("#fin-cifras"), equipo = vaciar("#fin-equipo"), siguiente = vaciar("#fin-siguiente"), enlace = vaciar("#fin-enlace");
  $("#fin-costo").textContent = "";
  const negocio = respuestasEnviadas?.negocio;

  if (f.estado === "lista") {
    cabeza.className = "fin-cabeza ok";
    icono.textContent = "🎉";
    titulo.textContent = negocio ? `¡Listo! La oficina de ${negocio} ya está armada` : "¡Listo! Tu oficina ya está armada";
    motivo.textContent = f.reutilizada
      ? "Ya la habíamos armado con estas mismas respuestas, así que te la entregamos sin volver a gastar."
      : "Tu equipo trabajó, el águila revisó cada sala y todo quedó como borrador: nada se envió ni se publicó en tu nombre.";

    const salas = f.salas ?? [];
    const segundos = inicioArmado ? Math.round((Date.now() - inicioArmado) / 1000) : null;
    const usd = f.costo?.costoUsd;
    const cifra = (valor, texto) => crear("div", { className: "cifra" }, crear("strong", { textContent: valor }), crear("span", { textContent: texto }));
    if (salas.length) cifras.append(cifra(String(salas.length), salas.length === 1 ? "sala entregada" : "salas entregadas"));
    if (f.vueltas) cifras.append(cifra(String(f.vueltas), f.vueltas === 1 ? "revisión del águila" : "revisiones del águila"));
    if (segundos && !f.reutilizada) cifras.append(cifra(segundos >= 60 ? `${Math.floor(segundos / 60)} min ${segundos % 60} s` : `${segundos} s`, "de trabajo"));
    if (typeof usd === "number") cifras.append(cifra(`$${usd.toFixed(2)}`, "costo en IA (USD)"));

    // Quién trabajó: un personaje por sala, más el águila que aprobó.
    if (salas.length) {
      equipo.append(crear("h4", { textContent: "Esto te entregó tu equipo" }));
      const lista = crear("ul", { className: "fin-salas" });
      for (const s of [...salas, { nombre: "Revisó y aprobó todo", tipo: "verificador" }]) {
        const p = PERSONAJES.find((x) => x.tipo === s.tipo);
        const img = crear("img", { src: `personajes/${p?.imagen ?? "nala.png"}`, alt: "", loading: "lazy" });
        img.onerror = () => img.replaceWith(crear("span", { className: "sin-foto", textContent: (p?.nombre ?? "?")[0] }));
        lista.append(crear("li", {}, img, crear("div", {}, crear("strong", { textContent: s.nombre }), crear("small", { textContent: p ? `${p.nombre} · ${p.papel}` : "" }))));
      }
      equipo.append(lista);
    }

    siguiente.append(
      crear("h4", { textContent: "Lo que sigue" }),
      crear("ol", {},
        crear("li", { textContent: "Revisa cada sala y copia lo que te guste." }),
        crear("li", { textContent: "Completa lo marcado [POR CONFIRMAR]: son datos que no nos diste." }),
        crear("li", { textContent: "Pon los precios de tu catálogo y pide un video o una ficha de Mercado Libre por chat." }),
      ),
    );

    if (f.id) {
      enlace.append(
        crear("a", { className: "boton-principal", href: `oficina/?id=${encodeURIComponent(f.id)}`, textContent: "Ver mi oficina →" }),
        crear("p", { className: "ayuda", textContent: "Guarda este enlace: tu oficina estará disponible 7 días." }),
      );
    }
  } else {
    // Llegar al tope diario no es una falla de seguridad: se explica aparte y con calma.
    if (f.origen === "tope") {
      cabeza.className = "fin-cabeza aviso-tope";
      icono.textContent = "⏳";
      titulo.textContent = "Llegaste al límite de hoy para este tipo de negocio";
      motivo.textContent = f.motivo || "Vuelve mañana para armar más.";
      siguiente.append(crear("p", { className: "ayuda", textContent: "Cada oficina usa IA real, así que ponemos un límite diario para cuidar el gasto. Las oficinas que ya armaste siguen disponibles 7 días con su enlace." }));
      armando = false;
      $("#armar").disabled = false;
      return;
    }
    const detenida = f.estado === "detenida" || f.estado === "invalida";
    cabeza.className = "fin-cabeza alerta";
    icono.textContent = detenida ? "⛔" : "⚠️";
    titulo.textContent = f.estado === "invalida" ? "Faltan datos para armar tu oficina" : detenida ? "Tu oficina se detuvo por seguridad" : "No se pudo armar tu oficina";
    motivo.textContent = f.motivo || (f.estado === "invalida" ? "Revisa tus respuestas:" : "Algo no salió bien. Intenta de nuevo en un momento.");
    if (Array.isArray(f.errores) && f.errores.length) {
      enlace.append(crear("ul", { className: "fin-errores" }, ...f.errores.map((e) => crear("li", { textContent: e }))));
    }
    siguiente.append(crear("p", { className: "ayuda", textContent: detenida ? "No se gastó de más: el sistema se frena antes de seguir cuando algo no está bien. Puedes corregir tus respuestas y volver a intentarlo." : "Tus respuestas siguen guardadas en el formulario." }));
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
  respuestasEnviadas = respuestas;
  const err = $("#error-formulario");
  if (error) {
    err.textContent = error;
    err.hidden = false;
    return;
  }
  err.hidden = true;
  armando = true;
  inicioArmado = Date.now();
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
  $("#c-contacto-tipo")?.dispatchEvent(new Event("change"));
  perfilElegido = null;
  for (const b of document.querySelectorAll(".perfil")) b.classList.remove("elegido");
  mostrar("perfil");
});

// ---------- Arranque ----------
pintarPerfiles();
pintarFormulario();
mostrar("perfil");
