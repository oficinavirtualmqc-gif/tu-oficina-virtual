// Los perfiles y sus salas: los 7 de la demo de manosquecuentan.org/oficina-virtual más Infoproductor (Arely, 2026-12-11).
// `tipo` dice qué personaje (agente) atiende la sala.
// Núcleo común (decisión de Arely, 2026-12-11): todos los perfiles tienen Asistente personal
// (plan de la semana), WhatsApp y redes. El resto de las salas es lo propio de cada giro.

const sala = (id, nombre, tipo) => ({ id, nombre, tipo });

export const PERFILES = {
  coach: {
    nombre: "Coach que vende productos",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("redes", "Contenido para redes", "redes"),
      sala("catalogo", "Catálogo", "catalogo"),
      sala("whatsapp", "Atención por WhatsApp", "clientes"),
      sala("diseno", "Diseño y multimedia", "multimedia"),
      sala("tienda", "Tienda en línea", "ml"),
    ],
  },
  infoproductor: {
    nombre: "Infoproductor (cursos y productos digitales)",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("catalogo", "Catálogo de cursos y productos digitales", "catalogo"),
      sala("whatsapp", "Ventas y dudas por WhatsApp", "clientes"),
      sala("redes", "Contenido que vende", "redes"),
      sala("diseno", "Diseño de lanzamiento", "multimedia"),
      sala("alumnos", "Bienvenida a alumnos", "jovenes"),
    ],
  },
  fundacion: {
    nombre: "Fundación o asociación",
    salas: [
      sala("asistente", "Asistente de dirección", "nala"),
      sala("whatsapp", "Atención a beneficiarios", "clientes"),
      sala("redes", "Redes y causa", "redes"),
      sala("fondos", "Fondos y convocatorias", "fondos"),
      sala("voluntarios", "Voluntarios y servicio social", "jovenes"),
      sala("aliados", "Aliados", "relaciones"),
    ],
  },
  micro: {
    nombre: "Microemprendedor",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("catalogo", "Catálogo", "catalogo"),
      sala("whatsapp", "WhatsApp y clientes", "clientes"),
      sala("redes", "Redes sociales", "redes"),
      sala("diseno", "Fotos y diseño", "multimedia"),
      sala("tienda", "Ventas en línea", "ml"),
    ],
  },
  consultorio: {
    nombre: "Consultorio o terapeuta",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("agenda", "Agenda y recordatorios", "perchi"),
      sala("whatsapp", "Dudas de pacientes", "clientes"),
      sala("redes", "Contenido educativo", "redes"),
    ],
  },
  estetica: {
    nombre: "Estética, spa o barbería",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("agenda", "Agenda y citas", "perchi"),
      sala("redes", "Redes y promociones", "redes"),
      sala("catalogo", "Menú de servicios", "catalogo"),
      sala("whatsapp", "WhatsApp y clientas", "clientes"),
    ],
  },
  escuela: {
    nombre: "Escuela, academia o cursos",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("whatsapp", "Informes e inscripciones", "clientes"),
      sala("redes", "Difusión de cursos", "redes"),
      sala("alumnos", "Alumnos y tareas", "jovenes"),
      sala("pagos", "Pagos y reportes", "exportacion"),
    ],
  },
  restaurante: {
    nombre: "Restaurante, café o comida",
    salas: [
      sala("asistente", "Asistente personal", "nala"),
      sala("catalogo", "Menú digital", "catalogo"),
      sala("whatsapp", "Pedidos por WhatsApp", "clientes"),
      sala("redes", "Redes que antojan", "redes"),
      sala("compras", "Compras y números", "exportacion"),
    ],
  },
};

// Las 6 preguntas del ajolote (recepción).
export const PREGUNTAS = [
  { id: "negocio", texto: "¿Cómo se llama tu negocio o tu causa?", max: 80, obligatoria: true },
  { id: "oferta", texto: "¿Qué ofreces? Si quieres, escribe precios.", max: 1500, obligatoria: true },
  { id: "clientes", texto: "¿A quién le vendes o a quién ayudas?", max: 400, obligatoria: true },
  { id: "ciudad", texto: "¿En qué ciudad estás?", max: 80, obligatoria: true },
  { id: "contacto", texto: "¿Cómo te contactan? (WhatsApp, correo, redes)", max: 200, obligatoria: false },
  { id: "tono", texto: "¿Qué tono prefieres?", max: 40, obligatoria: true, opciones: ["cercano", "profesional", "divertido", "elegante"] },
];

export function validarRespuestas(perfilId, respuestas) {
  const errores = [];
  if (!PERFILES[perfilId]) errores.push(`Perfil desconocido: ${perfilId}`);
  for (const p of PREGUNTAS) {
    const v = respuestas?.[p.id];
    if (p.obligatoria && (typeof v !== "string" || !v.trim())) errores.push(`Falta: ${p.texto}`);
    if (typeof v === "string" && v.length > p.max) errores.push(`Muy largo: ${p.texto}`);
    if (p.opciones && v && !p.opciones.includes(v)) errores.push(`Tono no válido: ${v}`);
  }
  return errores;
}
