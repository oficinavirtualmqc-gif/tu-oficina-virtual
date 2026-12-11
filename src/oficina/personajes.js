// Los personajes de nuestra oficina, ahora como tipos de agente del producto.
// Cada sala de cada perfil usa uno de estos tipos (ver perfiles.js).

export const PERSONAJES = {
  recepcion: { nombre: "Ajolote", imagen: "lobby.png", papel: "Recepción: hace las 6 preguntas", usaIA: false },
  nala: { nombre: "Nala", imagen: "nala.png", papel: "Orquestadora y asistente personal" },
  redes: { nombre: "Zorrita", imagen: "redes.png", papel: "Redes y contenido" },
  catalogo: { nombre: "Conejita", imagen: "catalogo.png", papel: "Catálogo o menú" },
  clientes: { nombre: "Perrito", imagen: "clientes.png", papel: "Atención por WhatsApp" },
  multimedia: { nombre: "Búho", imagen: "multimedia.png", papel: "Diseño (HTML/SVG, sin generar imágenes)" },
  ml: { nombre: "Mapache", imagen: "ml.png", papel: "Tienda en línea" },
  perchi: { nombre: "Perchi", imagen: "perchi.png", papel: "Agenda y recordatorios" },
  fondos: { nombre: "Panda", imagen: "fondos.png", papel: "Fondos y convocatorias (no inventa convocatorias)" },
  jovenes: { nombre: "Cachorro de jaguar", imagen: "jovenes.png", papel: "Voluntarios o alumnos" },
  relaciones: { nombre: "Oso", imagen: "relaciones.png", papel: "Aliados" },
  exportacion: { nombre: "Tortuga", imagen: "exportacion.png", papel: "Pagos, compras y números" },
  verificador: { nombre: "Águila", imagen: "verificador.png", papel: "Verificadora" },
};

// Qué entrega cada tipo de agente. Es el encargo base que el planificador detalla.
export const ENTREGA = {
  nala: "Resumen de su oficina y plan de su primera semana, día por día.",
  redes: "3 publicaciones listas (texto, sugerencia de imagen y hashtags) y un calendario de 7 días.",
  catalogo: "Su catálogo o menú: cada producto o servicio con nombre, descripción corta y precio solo si el usuario lo dio.",
  clientes: "El system prompt del asistente de WhatsApp del negocio y 8 respuestas frecuentes.",
  multimedia: "Una pieza gráfica en SVG de 1080x1080 con los colores del negocio, su nombre y un mensaje corto.",
  ml: "3 fichas para Mercado Libre: título de máximo 60 caracteres, descripción y características.",
  perchi: "Mensajes de confirmación de cita, recordatorio un día antes y aviso de lista de espera.",
  fondos: "Carta a donantes y lista de TIPOS de apoyo que conviene buscar. Nunca nombres de convocatorias, montos ni fechas inventados.",
  jovenes: "Mensaje de bienvenida y lista de tareas de la primera semana.",
  relaciones: "Borrador de correo para proponer una alianza a un tipo de aliado.",
  exportacion: "Hoja de registro (columnas y ejemplo vacío) y un recordatorio amable de pago.",
};
