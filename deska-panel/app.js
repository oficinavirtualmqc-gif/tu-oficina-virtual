// Panel de Deska: el mismo producto dentro del lienzo. Llama a la API pública (host declarado en panel.json → network).
// El formulario sigue al del sitio (public/app.js): tarjetas de negocio, sugerencias por giro, tipo de contacto y avisos.
const API = "https://tov-deskathon.pages.dev";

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

const PREGUNTAS = [
  { id: "negocio", texto: "¿Cómo se llama tu negocio o tu causa?", max: 80, obligatoria: true },
  { id: "oferta", texto: "¿Qué ofreces? Si quieres, escribe precios.", max: 1500, obligatoria: true, area: true },
  { id: "clientes", texto: "¿A quién le vendes o a quién ayudas?", max: 400, obligatoria: true, area: true },
  { id: "ciudad", texto: "¿En qué ciudad estás?", max: 80, obligatoria: true },
  { id: "contacto", texto: "¿Cómo te contactan? (WhatsApp, correo, redes)", max: 200, obligatoria: false },
  { id: "tono", texto: "¿Qué tono prefieres?", max: 40, obligatoria: true, opciones: ["cercano", "profesional", "divertido", "elegante"] },
];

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

const REGLAS = {
  negocio: { valido: (v) => /\p{L}/u.test(v), error: "El nombre del negocio debe llevar letras." },
  oferta: { valido: (v) => v.length >= 3, error: "Cuéntanos un poco más de lo que ofreces." },
  clientes: { valido: (v) => v.length >= 3, error: "Cuéntanos a quién le vendes o a quién ayudas." },
  ciudad: { valido: (v) => /^[\p{L}][\p{L}\s.,'-]*$/u.test(v), error: "La ciudad solo lleva letras, sin números." },
};

const $ = (s) => document.querySelector(s);
const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
let perfilElegido = null;

// ---------- Paso 1: tarjetas de negocio ----------
for (const p of PERFILES) {
  const b = crear("button", { type: "button", className: "perfil" });
  b.dataset.id = p.id;
  b.append(crear("strong", { textContent: p.nombre }), crear("span", { textContent: p.ejemplo }));
  b.addEventListener("click", () => elegir(p.id));
  $("#perfiles").append(b);
}

function elegir(id) {
  perfilElegido = id;
  for (const b of document.querySelectorAll(".perfil")) b.classList.toggle("elegido", b.dataset.id === id);
  pintarSugerencias(id);
  $("#paso-perfil").hidden = true;
  $("#f").hidden = false;
  $("#pasos").replaceChildren();
  $("#c-negocio").focus();
}

$("#volver").addEventListener("click", () => {
  $("#f").hidden = true;
  $("#paso-perfil").hidden = false;
});

// ---------- Paso 2: las 6 preguntas ----------
function selector(campo, lista, { reemplaza = false, texto }) {
  const sel = crear("select", { className: "sugerencias" });
  sel.setAttribute("aria-label", "Sugerencias");
  sel.add(new Option(texto, ""));
  for (const s of lista) sel.add(new Option(s, s));
  sel.addEventListener("change", () => {
    const s = sel.value;
    if (!s) return;
    const actual = campo.value.trim();
    if (reemplaza) campo.value = s;
    else if (!actual.toLowerCase().includes(s.toLowerCase())) campo.value = actual ? `${actual}, ${s}` : s;
    sel.value = "";
    campo.removeAttribute("aria-invalid");
    campo.focus();
  });
  return sel;
}

for (const p of PREGUNTAS) {
  const div = crear("div", { className: "campo" });
  div.append(crear("label", { htmlFor: `c-${p.id}`, textContent: p.texto + (p.obligatoria ? "" : " (opcional)") }));
  const ayuda = crear("small");
  let campo;
  if (p.opciones) {
    campo = crear("select");
    for (const o of p.opciones) campo.add(new Option(o.charAt(0).toUpperCase() + o.slice(1), o));
    ayuda.textContent = "Así te hablarán tus textos y mensajes.";
    div.append(campo);
  } else if (p.id === "contacto") {
    const tipo = crear("select", { id: "c-contacto-tipo" });
    tipo.setAttribute("aria-label", "Tipo de contacto");
    for (const [id, c] of Object.entries(CONTACTOS)) tipo.add(new Option(c.nombre, id));
    campo = crear("input");
    const ajustar = () => {
      const c = CONTACTOS[tipo.value];
      campo.type = c.tipo;
      campo.inputMode = c.modo;
      campo.placeholder = c.ejemplo;
      ayuda.textContent = `${c.ayuda}. Si no quieres darlo, déjalo vacío.`;
    };
    tipo.addEventListener("change", () => { campo.value = ""; ajustar(); });
    const fila = crear("div", { className: "fila-contacto" });
    fila.append(tipo, campo);
    div.append(fila);
    ajustar();
  } else {
    campo = crear(p.area ? "textarea" : "input");
    if (!p.area) campo.type = "text";
    ayuda.textContent = p.id === "oferta" ? "Elige de la lista o escribe lo tuyo. Si pones precios, que sean los reales: no inventamos ninguno." : `Máximo ${p.max} caracteres`;
    div.append(campo);
  }
  campo.id = `c-${p.id}`;
  campo.maxLength = p.max;
  campo.addEventListener("input", () => campo.removeAttribute("aria-invalid"));
  if (SUGERENCIAS[p.id]) div.append(crear("div", { id: `sug-${p.id}` }));
  div.append(ayuda);
  $("#preguntas").append(div);
}

function pintarSugerencias(perfil) {
  for (const id of ["oferta", "clientes", "ciudad"]) {
    const lista = Array.isArray(SUGERENCIAS[id]) ? SUGERENCIAS[id] : SUGERENCIAS[id][perfil] ?? [];
    $(`#sug-${id}`).replaceChildren(selector($(`#c-${id}`), lista, id === "ciudad" ? { reemplaza: true, texto: "Elige tu ciudad…" } : { texto: "Elige de la lista (puedes elegir varias)…" }));
  }
}

function leerYValidar() {
  const datos = {};
  for (const p of PREGUNTAS) {
    const campo = $(`#c-${p.id}`);
    const v = campo.value.trim().replace(/\s+/g, " ");
    const marcar = (msj) => { campo.setAttribute("aria-invalid", "true"); campo.focus(); throw new Error(msj); };
    if (p.obligatoria && !v) marcar(`Falta responder: ${p.texto}`);
    if (v.length > p.max) marcar(`"${p.texto}" pasa de ${p.max} caracteres.`);
    if (v && p.id === "contacto") {
      const c = CONTACTOS[$("#c-contacto-tipo").value];
      if (!c.valido(v)) marcar(`El ${c.nombre} no tiene el formato correcto. Ejemplo: ${c.ejemplo}`);
      datos.contacto = `${c.nombre} ${v}`;
      continue;
    }
    if (v && REGLAS[p.id] && !REGLAS[p.id].valido(v)) marcar(REGLAS[p.id].error);
    datos[p.id] = v;
  }
  return datos;
}

// ---------- Paso 3: los agentes trabajan ----------
const pasos = $("#pasos");
function anotar(texto, clase = "") {
  pasos.append(crear("li", { className: clase, textContent: texto }));
}

// Dentro de Deska no se abren pestañas (window.open, target=_blank): el enlace se abre con deska.openUrl,
// desde un clic y con el permiso "open-url" declarado en panel.json.
function verOficina(url) {
  const boton = crear("button", { type: "button", className: "ver", textContent: "Ver mi oficina →" });
  boton.addEventListener("click", async () => {
    try {
      await window.deska.openUrl(url);
    } catch (e) {
      anotar(`No se pudo abrir el enlace (${e?.code ?? e?.message ?? "error"}). Ábrelo en tu navegador: ${url}`, "alto");
    }
  });
  pasos.append(boton);
}

await window.deska?.ready();

$("#f").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const error = $("#error");
  error.hidden = true;
  let respuestas;
  try {
    respuestas = leerYValidar();
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
    return;
  }
  $("#armar").disabled = true;
  $("#volver").disabled = true;
  pasos.innerHTML = "";
  anotar("Tu equipo está trabajando: tarda unos minutos.");
  try {
    const r = await fetch(`${API}/api/armar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ perfil: perfilElegido, respuestas }) });
    if (!r.ok) throw new Error((await r.json()).motivo ?? `Error ${r.status}`);
    const lector = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = "";
    for (;;) {
      const { value, done } = await lector.read();
      if (done) break;
      resto += value;
      const bloques = resto.split("\n\n");
      resto = bloques.pop();
      for (const b of bloques) {
        const tipo = b.match(/^event: (\w+)/m)?.[1];
        const datos = JSON.parse(b.match(/^data: (.*)$/m)?.[1] ?? "{}");
        if (tipo === "paso") anotar(datos.texto, datos.fase === "alto" ? "alto" : "");
        if (tipo === "fin") {
          if (datos.estado === "lista") {
            anotar(`¡Listo! Tu oficina está armada. Costo en IA: $${datos.costo?.costoUsd ?? 0} USD.`);
            verOficina(`${API}/oficina/?id=${encodeURIComponent(datos.id)}`);
          }
          else anotar(`Se detuvo: ${datos.motivo ?? (datos.errores ?? []).join(" ")}`, "alto");
        }
      }
    }
  } catch (e) {
    anotar(`No se pudo armar: ${e.message}`, "alto");
  } finally {
    $("#armar").disabled = false;
    $("#volver").disabled = false;
  }
});
