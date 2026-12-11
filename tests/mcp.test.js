import { test } from "node:test";
import assert from "node:assert/strict";
import { atenderMcp } from "../src/mcp.js";

const deps = {
  armar: async (perfil) => ({ id: "abc", estado: "lista", perfil }),
  leer: async (id) => (id === "abc" ? { estado: "lista" } : null),
};

test("MCP: initialize, tools/list y notificaciones", async () => {
  const ini = await atenderMcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, deps);
  assert.equal(ini.result.serverInfo.name, "tu-oficina-virtual");
  assert.ok(ini.result.capabilities.tools);
  const lista = await atenderMcp({ jsonrpc: "2.0", id: 2, method: "tools/list" }, deps);
  assert.deepEqual(lista.result.tools.map((t) => t.name), ["listar_perfiles", "armar_oficina", "ver_oficina"]);
  assert.equal(await atenderMcp({ jsonrpc: "2.0", method: "notifications/initialized" }, deps), null);
});

test("MCP: armar_oficina y ver_oficina", async () => {
  const armar = await atenderMcp({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "armar_oficina", arguments: { perfil: "micro", respuestas: {} } } }, deps);
  assert.equal(armar.result.isError, false);
  assert.equal(JSON.parse(armar.result.content[0].text).id, "abc");
  const ver = await atenderMcp({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "ver_oficina", arguments: { id: "nope" } } }, deps);
  assert.equal(ver.result.isError, true);
});

test("MCP: errores de protocolo", async () => {
  assert.equal((await atenderMcp({ id: 5, method: "x" }, deps)).error.code, -32600);
  assert.equal((await atenderMcp({ jsonrpc: "2.0", id: 6, method: "x" }, deps)).error.code, -32601);
});
