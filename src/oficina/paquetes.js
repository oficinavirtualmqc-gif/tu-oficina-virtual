// Paquetes estándar de Tu Oficina Virtual y cómo se calcula el costo de cada cliente.
// Los PRECIOS DE VENTA los decide Arely: hasta entonces van como [POR CONFIRMAR].
// El costo de IA no se inventa: se MIDE en cada oficina (oficina.costo y oficina.costosFlujos).

export const POR_CONFIRMAR = "[POR CONFIRMAR]";

export const PAQUETES = [
  {
    id: "esencial",
    nombre: "Esencial",
    para: "Quien empieza y necesita responder y publicar con constancia.",
    incluye: ["Plan de la primera semana", "Asistente de WhatsApp con 8 respuestas frecuentes", "3 posts y calendario de 7 días"],
    flujos: [],
    salas: "núcleo",
    instalacion: POR_CONFIRMAR,
    soporte: POR_CONFIRMAR,
    precio: POR_CONFIRMAR,
  },
  {
    id: "negocio",
    nombre: "Negocio",
    para: "Quien ya vende y quiere su oficina completa para su giro.",
    incluye: ["Todo lo de Esencial", "Todas las salas de su giro (catálogo, citas, alumnos, donantes, etc.)", "Catálogo final: pone precios y aprueba antes de publicar"],
    flujos: ["catálogo"],
    salas: "perfil completo",
    instalacion: POR_CONFIRMAR,
    soporte: POR_CONFIRMAR,
    precio: POR_CONFIRMAR,
  },
  {
    id: "completo",
    nombre: "Completo",
    para: "Quien quiere operar desde el celular: videos y ventas en línea por chat.",
    incluye: ["Todo lo de Negocio", "Videos para redes con voz (ElevenLabs), por chat y con aprobación (hoy en modo demostración)", "Foto del producto por Telegram → publicación en Mercado Libre, con aprobación (hoy en modo demostración)"],
    flujos: ["catálogo", "video para redes", "foto a Mercado Libre"],
    salas: "perfil completo",
    instalacion: POR_CONFIRMAR,
    soporte: POR_CONFIRMAR,
    precio: POR_CONFIRMAR,
  },
];

export const REGLAS_DE_COSTO = [
  "Todo es 100 % remoto. La sesión presencial es opcional, con costo adicional, en la oficina del Centro.",
  "Las herramientas las paga el cliente con sus propias cuentas: API de Claude, ElevenLabs, Mercado Libre (sus comisiones) y redes.",
  "Costo de IA por cliente = costo medido al armar su oficina + costo medido de sus flujos del mes.",
  "Precio de venta = costo de IA medido + instalación + soporte. Se cotiza para cada negocio.",
];

/**
 * Costo de IA medido de una oficina, separado por concepto. Sirve para estandarizar el costo de cada paquete.
 * @returns {{ armado: number, flujos: Record<string, number>, total: number }}
 */
export function costoMedido(oficina) {
  const armado = oficina?.costo?.costoUsd ?? 0;
  const flujos = {};
  for (const f of oficina?.costosFlujos ?? []) flujos[f.flujo] = Number(((flujos[f.flujo] ?? 0) + f.costoUsd).toFixed(4));
  const total = Number((armado + Object.values(flujos).reduce((s, v) => s + v, 0)).toFixed(4));
  return { armado, flujos, total };
}

/** Qué paquete corresponde a lo que una oficina ya usó. */
export function paqueteSugerido(oficina) {
  const usados = Object.keys(costoMedido(oficina).flujos);
  if (usados.some((f) => f !== "catálogo")) return "completo";
  if (oficina?.salas?.some((s) => !["nala", "clientes", "redes"].includes(s.tipo))) return "negocio";
  return "esencial";
}
