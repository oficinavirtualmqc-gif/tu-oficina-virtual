// Esquemas JSON de las salidas estructuradas. Evitan respuestas mal formadas (y reintentos pagados).

const texto = { type: "string" };
const listaTexto = { type: "array", items: texto };
const obj = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const emergencia = obj({ activar: { type: "boolean" }, motivo: texto });

export const ESQUEMA_ORQUESTADORA = obj({
  emergencia,
  resumen: texto,
  encargos: { type: "array", items: obj({ sala_id: texto, instruccion: texto }) },
});

export const ESQUEMA_PLANIFICADOR = obj({
  emergencia,
  planes: { type: "array", items: obj({ sala_id: texto, pasos: listaTexto, criterios_listo: listaTexto }) },
});

export const ESQUEMA_SALA = obj({
  emergencia,
  entregables: { type: "array", items: obj({ titulo: texto, contenido: texto }) },
  pendientes: listaTexto,
});

export const ESQUEMA_VERIFICADORA = obj({
  emergencia,
  aprobado: { type: "boolean" },
  revision: { type: "array", items: obj({ sala_id: texto, pasa: { type: "boolean" }, problemas: listaTexto }) },
});

// ---- Flujos después de armar la oficina (catálogo final, video para redes, foto a Mercado Libre) ----

export const ESQUEMA_CATALOGO = obj({
  emergencia,
  productos: { type: "array", items: obj({ nombre: texto, descripcion: texto, precio: texto }) },
});

export const ESQUEMA_VIDEO = obj({
  emergencia,
  escenas: { type: "array", items: obj({ texto_en_pantalla: texto, imagen_sugerida: texto }) },
  locucion: texto,
  texto_post: texto,
  hashtags: listaTexto,
});

export const ESQUEMA_FICHA_ML = obj({
  emergencia,
  es_producto: { type: "boolean" },
  titulo: texto,
  descripcion: texto,
  caracteristicas: listaTexto,
  categoria_sugerida: texto,
});
