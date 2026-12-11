// POST /api/oficina/:id/chat  { mensaje, imagen? }  → el chat con tu equipo (como Telegram)
// Videos para redes y fotos a Mercado Libre; nada se publica sin un "sí" del usuario.
import { leerOficina, guardarOficina, crearCliente } from "../../../../src/servicio.js";
import { visitanteDe, revisarCupo, registrarUso } from "../../../../src/limites.js";
import { costoMedido } from "../../../../src/oficina/paquetes.js";
import { atenderChat } from "../../../../src/flujos/index.js";
import { crearConectores } from "../../../../src/conectores/index.js";

export async function onRequestPost({ request, params, env }) {
  const id = String(params.id);
  const oficina = await leerOficina(env, id);
  if (!oficina) return Response.json({ error: "No existe o ya expiró." }, { status: 404 });
  if (oficina.estado !== "lista") return Response.json({ error: "Esta oficina no se terminó de armar." }, { status: 409 });
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const visitante = await visitanteDe(request);
  const cupo = await revisarCupo(env, visitante, "mensaje");
  if (!cupo.ok) return Response.json({ respuestas: [{ de: "nala", texto: `⛔ ${cupo.motivo}` }] });
  try {
    const antes = costoMedido(oficina).total;
    const respuestas = await atenderChat(oficina, { mensaje: cuerpo.mensaje, imagen: cuerpo.imagen }, { cliente: await crearCliente(env), env, conectores: crearConectores(env) });
    await guardarOficina(env, id, oficina);
    const gasto = costoMedido(oficina).total - antes;
    if (gasto > 0) await registrarUso(env, visitante, "mensaje", gasto);
    return Response.json({ respuestas, modo: crearConectores(env).modo });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Algo falló de nuestro lado. Intenta de nuevo." }, { status: 500 });
  }
}
