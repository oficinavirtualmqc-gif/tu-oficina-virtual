// Panel de Deska: el mismo producto dentro del lienzo. Llama a la API pública (host declarado en panel.json → network).
const API = "https://tov-deskathon.pages.dev";

const PREGUNTAS = [
  ["negocio", "¿Cómo se llama tu negocio o tu causa?", "input"],
  ["oferta", "¿Qué ofreces? Si quieres, escribe precios.", "textarea"],
  ["clientes", "¿A quién le vendes o a quién ayudas?", "input"],
  ["ciudad", "¿En qué ciudad estás?", "input"],
  ["contacto", "¿Cómo te contactan? (opcional)", "input"],
];

const $ = (s) => document.querySelector(s);
const caja = $("#preguntas");
for (const [id, texto, tipo] of PREGUNTAS) {
  caja.insertAdjacentHTML("beforeend", `<label for="${id}">${texto}</label><${tipo} id="${id}" ${id === "contacto" ? "" : "required"}></${tipo}>`);
}
caja.insertAdjacentHTML("beforeend", `<label for="tono">¿Qué tono prefieres?</label><select id="tono"><option>cercano</option><option>profesional</option><option>divertido</option><option>elegante</option></select>`);

const pasos = $("#pasos");
function anotar(texto, clase = "") {
  const li = document.createElement("li");
  li.className = clase;
  li.textContent = texto;
  pasos.append(li);
}

// Dentro de Deska no se abren pestañas (window.open, target=_blank): el enlace se abre con deska.openUrl,
// desde un clic y con el permiso "open-url" declarado en panel.json.
function verOficina(url) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "ver";
  boton.textContent = "Ver mi oficina";
  boton.addEventListener("click", async () => {
    try {
      await window.deska.openUrl(url);
    } catch (e) {
      anotar(`No se pudo abrir el enlace (${e?.code ?? e?.message ?? "error"}). Ábrelo en tu navegador: ${url}`, "alto");
    }
  });
  pasos.append(boton);
}

await window.deska?.ready();

$("#f").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  $("#armar").disabled = true;
  pasos.innerHTML = "";
  const respuestas = Object.fromEntries([...PREGUNTAS.map(([id]) => id), "tono"].map((id) => [id, $(`#${id}`).value.trim()]));
  try {
    const r = await fetch(`${API}/api/armar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ perfil: $("#perfil").value, respuestas }) });
    if (!r.ok) throw new Error((await r.json()).motivo ?? `Error ${r.status}`);
    const lector = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = "";
    for (;;) {
      const { value, done } = await lector.read();
      if (done) break;
      resto += value;
      const bloques = resto.split("\n\n");
      resto = bloques.pop();
      for (const b of bloques) {
        const tipo = b.match(/^event: (\w+)/m)?.[1];
        const datos = JSON.parse(b.match(/^data: (.*)$/m)?.[1] ?? "{}");
        if (tipo === "paso") anotar(datos.texto, datos.fase === "alto" ? "alto" : "");
        if (tipo === "fin") {
          if (datos.estado === "lista") {
            anotar(`Tu oficina está lista. Costo en IA: $${datos.costo?.costoUsd ?? 0} USD.`);
            verOficina(`${API}/oficina/?id=${encodeURIComponent(datos.id)}`);
          }
          else anotar(`Se detuvo: ${datos.motivo ?? (datos.errores ?? []).join(" ")}`, "alto");
        }
      }
    }
  } catch (e) {
    anotar(`No se pudo armar: ${e.message}`, "alto");
  } finally {
    $("#armar").disabled = false;
  }
});
