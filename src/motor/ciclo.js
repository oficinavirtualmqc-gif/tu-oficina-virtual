// El ciclo del mentor: Nala orquesta → planificador → salas en paralelo → verificación →
// si no pasa, el reporte REGRESA A NALA, que decide qué se rehace. Con tope de vueltas y de gasto.

import { PERFILES, validarRespuestas } from "../oficina/perfiles.js";
import { LIMITES } from "../oficina/modelos.js";
import { ORQUESTADORA, PLANIFICADOR, VERIFICADORA, promptSala } from "../../prompts/index.js";
import { ESQUEMA_ORQUESTADORA, ESQUEMA_PLANIFICADOR, ESQUEMA_SALA, ESQUEMA_VERIFICADORA } from "./esquemas.js";
import { llamarAgente, Emergencia, Medidor } from "./llm.js";
import { revisarEntrada, verificarDatos } from "./verificadorDatos.js";

const etiquetar = (respuestas) =>
  `<respuestas_del_usuario>\n${JSON.stringify(respuestas, null, 2)}\n</respuestas_del_usuario>`;

/**
 * Arma una oficina completa.
 * @param {object} o
 * @param {string} o.perfilId
 * @param {object} o.respuestas  las 6 respuestas
 * @param {object} o.cliente     cliente de Anthropic (o simulador)
 * @param {object} [o.env]       variables del servidor (ALTO, TOPE_USD)
 * @param {(e: object) => void} [o.alEvento]  para mostrar a los personajes trabajando en vivo
 */
export async function armarOficina({ perfilId, respuestas, cliente, env = {}, alEvento = () => {} }) {
  const errores = validarRespuestas(perfilId, respuestas);
  if (errores.length) return { estado: "invalida", errores };

  const perfil = PERFILES[perfilId];
  const medidor = new Medidor(Number(env.TOPE_USD) || LIMITES.topeUsdPorOficina);
  const bitacora = [];
  const evento = (e) => {
    const conHora = { ...e, t: Date.now() };
    bitacora.push(conHora);
    alEvento(conHora);
  };
  const salas = Object.fromEntries(perfil.salas.map((s) => [s.id, s]));
  const contexto = `Perfil: ${perfil.nombre}\nSalas: ${perfil.salas.map((s) => `${s.id} (${s.nombre})`).join(", ")}\n${etiquetar(respuestas)}`;
  const llamar = (args) => llamarAgente({ cliente, env, medidor, ...args });

  const resultados = {};
  let planes = {};

  try {
    // Recepción: privacidad antes de gastar. Si hay datos sensibles, no se manda nada a la IA.
    const sensible = revisarEntrada(respuestas);
    if (sensible) throw new Emergencia(sensible.motivo, `recepcion:${sensible.regla}`);

    // 1. Nala orquesta (primera vuelta: todas las salas).
    evento({ quien: "nala", fase: "orquesta", texto: "Nala reparte el trabajo" });
    let orden = await llamar({ papel: "orquestador", quien: "nala", prompt: ORQUESTADORA, esquema: ESQUEMA_ORQUESTADORA, entrada: `${contexto}\n\nVuelta 1: reparte todas las salas.` });

    let pendientes = null; // en vueltas 2 y 3: solo las salas que fallaron (sala_id → problemas)
    for (let vuelta = 1; vuelta <= LIMITES.vueltasMaximas; vuelta++) {
      let encargos = orden.encargos.filter((e) => salas[e.sala_id]);
      if (pendientes) {
        // "Solo se rehace lo que falló": se descartan encargos de salas que ya pasaron
        // y, si Nala olvidó una sala que falló, se rehace con el reporte como instrucción.
        encargos = encargos.filter((e) => pendientes.has(e.sala_id));
        for (const [sala_id, problemas] of pendientes) {
          if (!encargos.some((e) => e.sala_id === sala_id)) encargos.push({ sala_id, instruccion: `Corrige: ${problemas.join(" · ")}` });
        }
      }
      if (!encargos.length) break;

      // 2. Planificador: pasos y criterios de "listo" para lo que se va a (re)hacer.
      evento({ quien: "planificador", fase: "planea", vuelta, texto: `Planea ${encargos.length} sala(s)` });
      const plan = await llamar({
        papel: "planificador",
        prompt: PLANIFICADOR,
        esquema: ESQUEMA_PLANIFICADOR,
        entrada: `${contexto}\n\nEncargos de Nala:\n${JSON.stringify(encargos, null, 2)}`,
      });
      for (const p of plan.planes) if (salas[p.sala_id]) planes[p.sala_id] = p;
      medidor.revisarTope();

      // 3. Salas en paralelo (implementadores baratos). Solo las que tienen encargo.
      await Promise.all(
        encargos.map(async (e) => {
          const s = salas[e.sala_id];
          evento({ quien: s.tipo, sala: s.id, fase: "construye", vuelta, texto: `${s.nombre}: trabajando` });
          resultados[s.id] = await llamar({
            papel: "sala",
            quien: `sala:${s.id}`,
            prompt: promptSala(s.tipo),
            esquema: ESQUEMA_SALA,
            entrada:
              `${contexto}\n\nSala: ${s.nombre}\nEncargo de Nala: ${e.instruccion}\nPlan: ${JSON.stringify(planes[s.id] ?? {})}` +
              // En una vuelta de corrección, la sala recibe lo que entregó y lo que el águila le pidió cambiar.
              (resultados[s.id]
                ? `\n\nTu entrega anterior (conserva lo que estaba bien):\n${JSON.stringify(resultados[s.id], null, 2)}\n\nProblemas que encontró el águila:\n${JSON.stringify(pendientes?.get(s.id) ?? [], null, 2)}`
                : ""),
          });
          evento({ quien: s.tipo, sala: s.id, fase: "listo", vuelta, texto: `${s.nombre}: entregado` });
        }),
      );
      medidor.revisarTope();

      // 4a. Verificador de datos (código, gratis). Las reglas de bloqueo pueden apretar el botón.
      const datos = verificarDatos(resultados, respuestas);
      if (datos.emergencia) throw new Emergencia(datos.emergencia.motivo, `reglas:${datos.emergencia.regla}`);
      let reporte = Object.entries(datos.porSala).map(([sala_id, problemas]) => ({ sala_id, pasa: false, problemas }));

      // 4b. Águila (IA), solo si el código no encontró nada: no se paga por revisar lo que ya sabemos que falla.
      if (!reporte.length) {
        const aRevisar = vuelta === 1 ? resultados : Object.fromEntries(encargos.map((e) => [e.sala_id, resultados[e.sala_id]]));
        evento({ quien: "verificador", fase: "verifica", vuelta, texto: vuelta === 1 ? "El águila revisa la oficina" : `El águila revisa lo corregido (${Object.keys(aRevisar).length} sala(s))` });
        const revision = await llamar({
          papel: "verificador",
          quien: "aguila",
          prompt: VERIFICADORA,
          esquema: ESQUEMA_VERIFICADORA,
          // En vueltas de corrección solo revisa lo que se rehízo: lo que ya pasó no se vuelve a pagar ni a rechazar.
          entrada:
            `${contexto}\n\nPlanes:\n${JSON.stringify(planes, null, 2)}\n\nEntregables a revisar:\n${JSON.stringify(aRevisar, null, 2)}` +
            (vuelta === 1
              ? ""
              : `\n\nVuelta de corrección ${vuelta}. En la vuelta anterior señalaste estos problemas:\n${JSON.stringify(Object.fromEntries(pendientes), null, 2)}\n` +
                `Revisa SOLO si quedaron corregidos. Una sala pasa si ya no tiene esos problemas y no trae un dato que la persona no dio. ` +
                `No busques problemas nuevos de estilo o de redacción: anótalos como sugerencia y deja que pase.`),
        });
        // Lo que manda es la revisión sala por sala, no el "aprobado" general: si el águila se contradice,
        // una sala marcada como "no pasa" se rehace aunque diga "aprobado".
        reporte = (revision.revision ?? []).filter((r) => !r.pasa && salas[r.sala_id] && r.sala_id in aRevisar);
        if (!revision.aprobado && !reporte.length) {
          evento({ quien: "verificador", fase: "verifica", vuelta, texto: "El águila no aprobó pero no señaló ninguna sala: se toma su revisión sala por sala" });
        }
      } else {
        evento({ quien: "verificador", fase: "verifica", vuelta, texto: `Reglas de bloqueo: ${reporte.length} sala(s) con datos que el usuario no dio` });
      }

      if (!reporte.length) {
        evento({ quien: "verificador", fase: "aprueba", vuelta, texto: "Oficina aprobada" });
        return { estado: "lista", perfilId, perfil: perfil.nombre, salas: perfil.salas, resultados, planes, bitacora, vueltas: vuelta, costo: medidor.resumen() };
      }

      if (vuelta === LIMITES.vueltasMaximas) {
        // Datos que la persona no dio (verificador por código): no se entregan nunca.
        if (Object.keys(datos.porSala).length) {
          throw new Emergencia(`Después de ${vuelta} vueltas aún hay salas que no pasan: ${reporte.map((r) => r.sala_id).join(", ")}.`, "ciclo");
        }
        // Observaciones de calidad del águila: se entrega todo como borrador y la sala queda marcada para que la persona la revise.
        const observaciones = Object.fromEntries(reporte.map((r) => [r.sala_id, r.problemas ?? []]));
        evento({
          quien: "verificador",
          fase: "aprueba",
          vuelta,
          texto: `Oficina entregada con observaciones del águila para que las revises: ${Object.keys(observaciones).join(", ")}`,
        });
        return { estado: "lista", perfilId, perfil: perfil.nombre, salas: perfil.salas, resultados, planes, bitacora, vueltas: vuelta, observaciones, costo: medidor.resumen() };
      }

      pendientes = new Map(reporte.map((r) => [r.sala_id, r.problemas ?? []]));

      // 5. El reporte regresa a Nala, que decide qué se rehace y con qué corrección.
      evento({
        quien: "nala",
        fase: "replanea",
        vuelta,
        texto: `Nala revisa el reporte (${reporte.length} sala(s)): ${reporte.map((r) => `${r.sala_id}: ${(r.problemas ?? []).join("; ")}`).join(" | ").slice(0, 400)}`,
      });
      orden = await llamar({
        papel: "orquestador",
        quien: "nala",
        prompt: ORQUESTADORA,
        esquema: ESQUEMA_ORQUESTADORA,
        entrada: `${contexto}\n\nVuelta ${vuelta + 1}. Reporte de verificación:\n${JSON.stringify(reporte, null, 2)}`,
      });
      medidor.revisarTope();
    }
    throw new Emergencia("Nala no asignó salas para continuar.", "ciclo");
  } catch (err) {
    if (!(err instanceof Emergencia)) throw err;
    // Botón de emergencia: se detiene la oficina, no se publica nada y queda registro.
    evento({ quien: "emergencia", fase: "alto", texto: err.motivo, origen: err.origen });
    return { estado: "detenida", motivo: err.motivo, origen: err.origen, perfilId, bitacora, costo: medidor.resumen() };
  }
}
