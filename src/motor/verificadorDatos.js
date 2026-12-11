// Verificador de datos: código, sin IA. Aplica las reglas de bloqueo (reglas/bloqueo.json).
// Es gratis y va antes del águila: si encuentra algo, la vuelta regresa a Nala sin gastar.

import REGLAS from "../../reglas/bloqueo.json" with { type: "json" };

const compilar = (lista) => lista.map((r) => ({ id: r.id, re: new RegExp(r.patron, "i") }));
const SECRETOS = compilar(REGLAS.secretos);
const SENSIBLES = compilar(REGLAS.datosSensibles);

const RE_CORREO = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Teléfono: 8 a 10 dígitos con separadores típicos y lada opcional (+52). No toma fechas (2026-12-11) ni folios largos.
const RE_TELEFONO = /(?<![\d-])(?:\+?52[\s.-]?)?(?:\(?\d{2,3}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}(?![\d-])/g;
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$|^\d{2}[/-]\d{2}[/-]\d{4}$/;
const RE_PRECIO = /\$\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:pesos|mxn|usd|dólares)\b/gi;

const soloDigitos = (s) => s.replace(/\D/g, "");
const numero = (s) => soloDigitos(s.split(".")[0]);
// Números completos que escribió el usuario ("1,200" → "1200"), para comparar precios entero contra entero.
const numerosDe = (texto) => new Set((texto.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => numero(n)));

function textoDe(valor) {
  if (typeof valor === "string") return valor;
  if (Array.isArray(valor)) return valor.map(textoDe).join("\n");
  if (valor && typeof valor === "object") return Object.values(valor).map(textoDe).join("\n");
  return "";
}

// En piezas SVG/HTML (búho) los números de las etiquetas (1080, coordenadas) no son teléfonos ni precios:
// para buscar datos inventados solo cuenta el texto visible. Los secretos se buscan en todo el contenido.
const textoVisible = (s) => (/<svg[\s>]|<\/?[a-z][^>]*>/i.test(s) ? s.replace(/<[^>]*>/g, " ") : s);

/** Revisa lo que escribió el usuario ANTES de mandarlo a la IA (privacidad). */
export function revisarEntrada(respuestas) {
  const texto = textoDe(respuestas);
  for (const r of [...SECRETOS, ...SENSIBLES]) {
    if (r.re.test(texto)) {
      return { regla: r.id, motivo: `Tus respuestas parecen incluir un dato sensible (${r.id}). Bórralo y vuelve a intentar: no lo mandamos a ninguna IA.` };
    }
  }
  return null;
}

/**
 * Revisa los entregables de cada sala.
 * @returns {{ emergencia: null | {regla, motivo, sala}, porSala: Record<string, string[]> }}
 */
export function verificarDatos(resultados, respuestas) {
  const fuente = textoDe(respuestas);
  const fuenteMin = fuente.toLowerCase();
  const digitosFuente = soloDigitos(fuente);
  const numerosFuente = numerosDe(fuente);
  const porSala = {};

  for (const [salaId, salida] of Object.entries(resultados)) {
    const crudo = textoDe(salida?.entregables ?? salida);
    const texto = textoVisible(crudo);
    const problemas = [];

    for (const r of [...SECRETOS, ...SENSIBLES]) {
      if (r.re.test(crudo)) {
        return { emergencia: { regla: r.id, sala: salaId, motivo: `La sala ${salaId} produjo algo que rompe la regla "${r.id}".` }, porSala };
      }
    }

    for (const frase of REGLAS.frasesProhibidas) {
      if (texto.toLowerCase().includes(frase.toLowerCase())) problemas.push(`Frase prohibida: "${frase.trim()}". No prometas resultados.`);
    }

    for (const correo of texto.match(RE_CORREO) ?? []) {
      if (!fuenteMin.includes(correo.toLowerCase())) problemas.push(`Correo inventado: ${correo}. Usa [POR CONFIRMAR].`);
    }
    for (const tel of texto.match(RE_TELEFONO) ?? []) {
      if (RE_FECHA.test(tel.trim())) continue;
      const d = soloDigitos(tel);
      if (d.length >= 8 && !digitosFuente.includes(d.slice(-8))) problemas.push(`Teléfono inventado: ${tel.trim()}. Usa [POR CONFIRMAR].`);
    }
    for (const precio of texto.match(RE_PRECIO) ?? []) {
      const n = numero(precio);
      if (n && !numerosFuente.has(n)) problemas.push(`Precio que el usuario no dio: ${precio.trim()}. Usa [POR CONFIRMAR].`);
    }

    if (problemas.length) porSala[salaId] = problemas;
  }
  return { emergencia: null, porSala };
}
