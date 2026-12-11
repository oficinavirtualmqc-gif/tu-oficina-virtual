// Respuestas de demostración para el servidor local: cada sala entrega un borrador creíble
// usando SOLO los datos que dio el usuario. Sirve para probar la interfaz y los "ojos" sin gastar en la API.
// Todo lo que el usuario no dio va como [POR CONFIRMAR], igual que en el producto real.

import { crearSimulador } from "../tests/simulador.js";

const ESPERA_MS = Number(process.env.ESPERA_MS ?? 700); // pausa por llamada, para ver a los personajes trabajar en vivo (0 en el simulador)

function leerRespuestas(peticion) {
  const c = peticion.messages[0].content;
  const texto = Array.isArray(c) ? c.filter((b) => b.type === "text").map((b) => b.text).join("\n") : c;
  const m = texto.match(/<respuestas_del_usuario>([\s\S]*?)<\/respuestas_del_usuario>/);
  try {
    return m ? JSON.parse(m[1]) : {};
  } catch {
    return {};
  }
}

const vacio = { activar: false, motivo: "" };

function svg(r) {
  const nombre = (r.negocio || "Tu negocio").replace(/[<&>"]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#fef8ee"/><circle cx="540" cy="430" r="250" fill="#f57ab4"/><text x="540" y="450" font-family="Georgia, serif" font-size="74" text-anchor="middle" fill="#fff">${nombre}</text><text x="540" y="820" font-family="Arial, sans-serif" font-size="44" text-anchor="middle" fill="#2a2622">Te esperamos</text><rect x="340" y="880" width="400" height="8" fill="#fbc857"/></svg>`;
}

function porSala(nombreSala, r) {
  const n = r.negocio || "tu negocio";
  const sala = nombreSala.toLowerCase();
  const contacto = r.contacto || "[POR CONFIRMAR: contacto]";
  if (sala.includes("asistente"))
    return [{ titulo: "Plan de tu primera semana", contenido: `Lunes: revisa y aprueba los borradores de ${n}.\nMartes: publica el primer post.\nMiércoles: prueba tu asistente de WhatsApp con 3 preguntas reales.\nJueves: publica el segundo post.\nViernes: revisa mensajes pendientes.\nSábado: publica el tercer post.\nDomingo: descansa; tu oficina sigue lista.` }];
  if (sala.includes("whatsapp") || sala.includes("dudas") || sala.includes("informes") || sala.includes("pedidos") || sala.includes("beneficiarios"))
    return [
      { titulo: "Instrucciones del asistente", contenido: `Eres el asistente de ${n} en ${r.ciudad || "[POR CONFIRMAR: ciudad]"}. Tono ${r.tono || "cercano"}. Respondes con lo que ofrece: ${r.oferta || "[POR CONFIRMAR]"}. Si no sabes algo, lo pasas a una persona.` },
      { titulo: "Respuestas frecuentes", contenido: `¿Qué ofrecen? ${r.oferta || "[POR CONFIRMAR]"}\n¿Dónde están? ${r.ciudad || "[POR CONFIRMAR]"}\n¿Cómo los contacto? ${contacto}\n¿Horario? [POR CONFIRMAR]` },
    ];
  if (sala.includes("redes") || sala.includes("contenido") || sala.includes("difusión"))
    return [
      { titulo: "Post 1", contenido: `Conoce ${n}: ${r.oferta || "lo que hacemos"}. Pensado para ${r.clientes || "ti"}. Escríbenos. #${n.replace(/\W/g, "")}` },
      { titulo: "Post 2", contenido: `Detrás de ${n} hay manos y corazón en ${r.ciudad || "nuestra ciudad"}.` },
      { titulo: "Post 3", contenido: `¿Ya nos conoces? Comparte con alguien que lo necesite.` },
      { titulo: "Calendario de 7 días", contenido: "Mar: Post 1 · Jue: Post 2 · Sáb: Post 3 · Resto: responder comentarios." },
    ];
  if (sala.includes("catálogo") || sala.includes("menú") || sala.includes("servicios"))
    return [{ titulo: "Tu catálogo", contenido: `${n}\n\n${r.oferta || "[POR CONFIRMAR: productos]"}\n\nPrecios: solo los que nos diste. Lo demás, [POR CONFIRMAR].` }];
  if (sala.includes("diseño") || sala.includes("fotos"))
    return [{ titulo: "Pieza gráfica 1080x1080", contenido: svg(r) }];
  if (sala.includes("tienda") || sala.includes("ventas en línea"))
    return [{ titulo: "Ficha para Mercado Libre", contenido: `Título: ${n} - ${(r.oferta || "producto").slice(0, 30)}\nDescripción: ${r.oferta || "[POR CONFIRMAR]"}\nCaracterísticas: [POR CONFIRMAR]` }];
  if (sala.includes("agenda") || sala.includes("citas"))
    return [{ titulo: "Mensajes de citas", contenido: `Confirmación: "Hola, tu cita en ${n} quedó agendada para [fecha]."\nRecordatorio: "Te esperamos mañana en ${n}."\nLista de espera: "Te avisamos si se libera un espacio."` }];
  if (sala.includes("fondos"))
    return [{ titulo: "Carta breve a donantes", contenido: `En ${n} acompañamos a ${r.clientes || "nuestra comunidad"}. Tu apoyo hace posible: ${r.oferta || "[POR CONFIRMAR]"}. Tipos de apoyo a buscar: fundaciones empresariales, donativos en especie, voluntariado corporativo.` }];
  if (sala.includes("alumnos") || sala.includes("voluntarios"))
    return [{ titulo: "Bienvenida", contenido: `¡Bienvenida a ${n}! Esta semana: 1) presentarte, 2) revisar el material, 3) hacer tu primera actividad.` }];
  if (sala.includes("aliados"))
    return [{ titulo: "Correo para proponer una alianza", contenido: `Asunto: Alianza con ${n}\nHola, en ${n} trabajamos con ${r.clientes || "[POR CONFIRMAR]"}. Nos gustaría conversar sobre cómo colaborar.` }];
  if (sala.includes("pagos") || sala.includes("compras") || sala.includes("números"))
    return [{ titulo: "Hoja de registro", contenido: "Fecha | Concepto | Monto | Estado\n(vacía para que la llenes)\n\nRecordatorio amable: \"Hola, te recordamos tu pago pendiente. ¡Gracias!\"" }];
  return [{ titulo: nombreSala, contenido: `Borrador de ${nombreSala} para ${n} [POR CONFIRMAR]` }];
}

// Respuestas de los flujos de después (catálogo final, video para redes, foto a Mercado Libre).
function flujo(papel, r, entrada) {
  const n = r.negocio || "tu negocio";
  if (papel.startsWith("Eres la Conejita, del catálogo")) {
    const productos = (r.oferta || "").split(/,|\n|;| y /).map((t) => t.trim()).filter(Boolean).map((t) => {
      const m = t.match(/\$\s?(\d+(?:\.\d+)?)/);
      return { nombre: t.replace(/\$\s?\d+(?:\.\d+)?/, "").trim() || t, descripcion: `${t.replace(/\$\s?\d+(?:\.\d+)?/, "").trim()} de ${n}.`, precio: m ? m[1] : "" };
    });
    return { emergencia: vacio, productos };
  }
  if (papel.startsWith("Eres la Zorrita, de redes. La persona te pide un video")) {
    const cambio = /Cambio que pide: (.+)/.exec(entrada)?.[1];
    return {
      emergencia: vacio,
      escenas: [
        { texto_en_pantalla: `Así se hace en ${n}`, imagen_sugerida: "Tus manos trabajando, de cerca" },
        { texto_en_pantalla: (r.oferta || "Lo que hacemos").split(",")[0].replace(/\$\s?\d+/, "").trim(), imagen_sugerida: "El producto terminado, con luz natural" },
        { texto_en_pantalla: "Escríbenos hoy", imagen_sugerida: "Tú sonriendo a la cámara" },
      ],
      locucion: `En ${n} hacemos ${(r.oferta || "lo que nos gusta").replace(/\$\s?\d+/g, "").replace(/\s+,/g, ",")} con cariño para ${r.clientes || "ti"}. Escríbenos y te contamos más.${cambio ? " " + cambio : ""}`,
      texto_post: `Detrás de cada pedido de ${n} hay manos y cariño. ¿Ya nos conoces? Escríbenos.`,
      hashtags: ["#hechoamano", "#emprendedoras", `#${n.replace(/\W/g, "")}`],
    };
  }
  if (papel.startsWith("Eres el Mapache, de ventas en línea")) {
    const dice = /Mensaje de la persona: (.+)/.exec(entrada)?.[1]?.replace("(solo la foto)", "").replace(/\$?\s*\d+.*/, "").trim();
    return {
      emergencia: vacio,
      es_producto: true,
      titulo: (dice || `Producto artesanal ${n}`).slice(0, 60),
      descripcion: `${dice || "Producto artesanal"} de ${n}. Hecho a mano.\n(Modo demostración: con la IA real, el Mapache describe lo que se ve en la foto.)`,
      caracteristicas: ["Hecho a mano", `Marca: ${n}`, "Medidas: [POR CONFIRMAR]", "Material: [POR CONFIRMAR]"],
      categoria_sugerida: "Artesanías",
    };
  }
  return null;
}

export function crearSimuladorDemo() {
  const base = crearSimulador({
    salaResponde: (sala, peticiones) => ({ emergencia: vacio, entregables: porSala(sala, leerRespuestas(peticiones.at(-1))), pendientes: [] }),
  });
  const conEspera = (fn) => async (p) => {
    await new Promise((r) => setTimeout(r, ESPERA_MS));
    const datos = flujo(p.system[1].text, leerRespuestas(p), Array.isArray(p.messages[0].content) ? p.messages[0].content.at(-1).text : p.messages[0].content);
    if (datos) {
      base.peticiones.push(p);
      return { model: p.model, stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(datos) }], usage: { input_tokens: 300, output_tokens: 250, cache_creation_input_tokens: 0, cache_read_input_tokens: 900 } };
    }
    return fn(p);
  };
  return {
    peticiones: base.peticiones,
    messages: { create: conEspera(base.messages.create) },
    beta: { messages: { create: conEspera(base.beta.messages.create) } },
  };
}
