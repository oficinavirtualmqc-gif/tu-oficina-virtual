// Cliente de Anthropic simulado: responde como cada agente, sin red y sin costo.
// Registra cada petición para poder revisar caché, modelos y esfuerzo en las pruebas.

const vacio = { activar: false, motivo: "" };

export function crearSimulador({ salaResponde, aguilaResponde } = {}) {
  const peticiones = [];

  function responder(p) {
    peticiones.push(p);
    const entrada = p.messages[0].content;
    const papel = p.system[1].text;
    let datos;

    if (papel.startsWith("Eres Nala, la orquestadora")) {
      const ids = [...entrada.matchAll(/(\w+) \(/g)].map((m) => m[1]);
      const reporte = entrada.match(/Reporte de verificación:\n([\s\S]*)$/);
      const salas = reporte ? JSON.parse(reporte[1]).map((r) => r.sala_id) : ids;
      datos = { emergencia: vacio, resumen: "Oficina de prueba", encargos: salas.map((s) => ({ sala_id: s, instruccion: `Hacer ${s}` })) };
    } else if (papel.startsWith("Eres el planificador")) {
      const encargos = JSON.parse(entrada.split("Encargos de Nala:\n")[1]);
      datos = { emergencia: vacio, planes: encargos.map((e) => ({ sala_id: e.sala_id, pasos: ["paso"], criterios_listo: ["criterio"] })) };
    } else if (papel.startsWith("Eres el Águila")) {
      datos = aguilaResponde ? aguilaResponde(peticiones) : { emergencia: vacio, aprobado: true, revision: [] };
    } else {
      const sala = entrada.match(/Sala: (.+)/)[1];
      datos = salaResponde?.(sala, peticiones) ?? { emergencia: vacio, entregables: [{ titulo: sala, contenido: `Contenido de ${sala} [POR CONFIRMAR]` }], pendientes: [] };
    }

    return {
      model: p.model,
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(datos) }],
      usage: { input_tokens: 200, output_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 700 },
    };
  }

  return {
    peticiones,
    messages: { create: async (p) => responder(p) },
    beta: { messages: { create: async (p) => responder(p) } },
  };
}

export const RESPUESTAS = {
  negocio: "Dulces Doña Mary",
  oferta: "Cajeta artesanal $120, obleas $45",
  clientes: "Familias y tiendas de la colonia",
  ciudad: "Ciudad de México",
  contacto: "WhatsApp 55 1234 5678",
  tono: "cercano",
};
