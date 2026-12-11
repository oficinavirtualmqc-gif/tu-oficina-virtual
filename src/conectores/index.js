// Conectores con servicios externos: voz (ElevenLabs), redes sociales, Mercado Libre y catálogo público.
// HOY TODOS SON SIMULADOS ("modo demostración"): devuelven lo que devolvería el servicio real,
// pero no publican nada. Para conectar uno real se reemplaza solo su función, con las llaves
// guardadas como secretos (las paga el cliente) y SIEMPRE después de la aprobación del usuario.

const ahora = () => new Date().toISOString();
const idSimulado = (prefijo) => `${prefijo}-SIM-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

export const MODO = "demostración";

export function crearConectores(env = {}) {
  return {
    modo: MODO,

    voz: {
      // Real: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id} con ELEVENLABS_API_KEY (del cliente).
      async generar({ texto, tono }) {
        const palabras = texto.trim().split(/\s+/).length;
        return { servicio: "ElevenLabs", simulado: true, voz: tono === "formal" ? "voz serena" : "voz cercana", duracionSeg: Math.max(5, Math.round(palabras / 2.5)), audioUrl: null };
      },
    },

    redes: {
      // Real: API de Meta (Instagram/Facebook) o la herramienta de programación del cliente.
      async programar({ plataformas, texto, video }) {
        return { simulado: true, id: idSimulado("POST"), plataformas, programadoPara: "[POR CONFIRMAR: fecha que elija el usuario]", texto, conVideo: !!video, aprobadoEn: ahora() };
      },
    },

    mercadoLibre: {
      // Real: POST https://api.mercadolibre.com/items con el token OAuth de la cuenta del vendedor.
      async publicar({ titulo, precio, descripcion }) {
        return { simulado: true, id: idSimulado("MLM"), titulo, precio, descripcion, estado: "activa (simulada)", aprobadoEn: ahora() };
      },
    },

    catalogo: {
      // Real: la misma página /catalogo/?id=… ya funciona; publicarla es dejarla visible.
      async publicar({ id }) {
        return { simulado: false, enlace: `/catalogo/?id=${id}`, aprobadoEn: ahora() };
      },
    },
  };
}
