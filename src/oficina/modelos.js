// Modelo + esfuerzo de cada papel. Un solo lugar para cambiarlos.
// Regla del mentor (live día 1): planear con un modelo inteligente, implementar con uno
// barato y verificar otra vez con uno inteligente. Opus en "extra high" es su mejor costo-beneficio.

export const PAPELES = {
  orquestador: { modelo: "claude-opus-5-5", esfuerzo: "xhigh", maxTokens: 16000 },
  planificador: { modelo: "claude-sonnet-5-5", esfuerzo: "medium", maxTokens: 16000 },
  sala: { modelo: "claude-haiku-5-5", esfuerzo: "low", maxTokens: 8000 },
  verificador: { modelo: "claude-opus-5-5", esfuerzo: "high", maxTokens: 16000 },
  chatWhatsapp: { modelo: "claude-haiku-5-5", esfuerzo: "low", maxTokens: 1000 },
};

// USD por millón de tokens (tabla de precios de Anthropic, nov-2026).
// Escritura en caché ≈ 1.25 × entrada; lectura de caché = precio publicado.
export const PRECIOS = {
  "claude-opus-5-5": { entrada: 4.0, salida: 20.0, lecturaCache: 0.2 },
  "claude-sonnet-5-5": { entrada: 2.0, salida: 10.0, lecturaCache: 0.1 },
  "claude-haiku-5-5": { entrada: 0.1, salida: 0.5, lecturaCache: 0.01 },
};

// Modelos que aceptan el respaldo del servidor si el modelo se niega a responder.
export const CON_RESPALDO = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

// Límites del ciclo (sección 6 del plan).
export const LIMITES = {
  vueltasMaximas: 3,
  topeUsdPorOficina: 1.0,
  // Topes del servicio (PLAN §8.8). Se pueden cambiar con variables: OFICINAS_POR_VISITANTE,
  // MENSAJES_POR_VISITANTE y TOPE_MENSUAL_USD. Los valores finales los decide Arely [POR CONFIRMAR].
  oficinasPorVisitanteAlDia: 10,
  mensajesConIaPorVisitanteAlDia: 30,
  topeUsdMensual: 20,
};

// Versión del "equipo": si cambian modelos o prompts, cambia la huella y no se reutilizan oficinas viejas.
export const VERSION_EQUIPO = "2026-12-12.2";
