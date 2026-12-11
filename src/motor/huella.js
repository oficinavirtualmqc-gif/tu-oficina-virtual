// "Misma entrada, misma oficina": huella SHA-256 de perfil + respuestas normalizadas.
// Si alguien repite exactamente lo mismo, se entrega la oficina ya armada sin volver a gastar.

export async function huella(perfilId, respuestas) {
  const normal = Object.keys(respuestas)
    .sort()
    .map((k) => `${k}=${String(respuestas[k]).trim().toLowerCase().replace(/\s+/g, " ")}`)
    .join("|");
  const bytes = new TextEncoder().encode(`${perfilId}|${normal}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
}
