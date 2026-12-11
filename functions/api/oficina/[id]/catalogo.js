// POST /api/oficina/:id/catalogo  { accion: "preparar" | "guardar" | "aprobar", productos? }
// preparar: la Conejita estructura el catálogo (IA) · guardar: el usuario pone precios · aprobar: se publica
import { leerOficina, guardarOficina, crearCliente } from "../../../../src/servicio.js";
import { visitanteDe, revisarCupo, registrarUso } from "../../../../src/limites.js";
import { costoMedido } from "../../../../src/oficina/paquetes.js";
import { prepararCatalogo, guardarPrecios, aprobarCatalogo, faltanPrecios, ErrorFlujo } from "../../../../src/flujos/index.js";
import { Emergencia } from "../../../../src/motor/llm.js";
import { crearConectores } from "../../../../src/conectores/index.js";

export async function onRequestPost({ request, params, env }) {
  const id = String(params.id);
  const oficina = await leerOficina(env, id);
  if (!oficina) return Response.json({ error: "No existe o ya expiró." }, { status: 404 });
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  try {
    let catalogo;
    if (cuerpo.accion === "preparar" && !oficina.catalogo) {
      const visitante = await visitanteDe(request);
      const cupo = await revisarCupo(env, visitante, "mensaje");
      if (!cupo.ok) return Response.json({ error: cupo.motivo }, { status: 429 });
      const antes = costoMedido(oficina).total;
      catalogo = await prepararCatalogo(oficina, { cliente: await crearCliente(env), env });
      await registrarUso(env, visitante, "mensaje", costoMedido(oficina).total - antes);
    } else if (cuerpo.accion === "preparar") catalogo = await prepararCatalogo(oficina, { cliente: await crearCliente(env), env });
    else if (cuerpo.accion === "guardar") catalogo = guardarPrecios(oficina, cuerpo.productos);
    else if (cuerpo.accion === "aprobar") {
      if (Array.isArray(cuerpo.productos)) guardarPrecios(oficina, cuerpo.productos);
      catalogo = await aprobarCatalogo(oficina, id, { conectores: crearConectores(env) });
    } else return Response.json({ error: "Acción desconocida" }, { status: 400 });
    await guardarOficina(env, id, oficina);
    return Response.json({ catalogo, faltan: faltanPrecios(catalogo) });
  } catch (e) {
    if (e instanceof ErrorFlujo) return Response.json({ error: e.message, catalogo: oficina.catalogo ?? null }, { status: 422 });
    if (e instanceof Emergencia) return Response.json({ error: `Se detuvo por seguridad: ${e.motivo}` }, { status: 409 });
    console.error(e);
    return Response.json({ error: "Algo falló de nuestro lado. Intenta de nuevo." }, { status: 500 });
  }
}
