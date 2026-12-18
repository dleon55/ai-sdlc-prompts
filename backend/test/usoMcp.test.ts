import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { validarPingMcp, SQL_REGISTRAR_PING } from "../src/usoMcp.ts";

const ID = "3f2c8a1e-5b7d-4c9e-8f10-2a3b4c5d6e7f";

test("acepta el cuerpo que manda el servidor MCP y guarda solo el hash del id", () => {
  const ping = validarPingMcp({ v: "1.1.0", os: "linux", id: ID });
  assert.deepEqual(ping, {
    version: "1.1.0",
    so: "linux",
    idHash: createHash("sha256").update(ID).digest("hex"),
  });
  assert.ok(!JSON.stringify(ping).includes(ID), "el id crudo no sale del validador");
});

test("descarta cuerpos sin id UUID v4 o sin version semver", () => {
  for (const cuerpo of [
    null, "x", [], {},
    { v: "1.1.0", os: "linux" },
    { v: "1.1.0", os: "linux", id: "no-es-uuid" },
    { v: "1.1.0", os: "linux", id: "3f2c8a1e-5b7d-1c9e-8f10-2a3b4c5d6e7f" }, // v1, no v4
    { v: "1.1.0", os: "linux", id: ID + "x" },
    { v: "latest", os: "linux", id: ID },
    { v: "1.1.0'; drop table x;--", os: "linux", id: ID },
    { v: 110, os: "linux", id: ID },
  ]) {
    assert.equal(validarPingMcp(cuerpo), null, JSON.stringify(cuerpo));
  }
});

test("un sistema operativo desconocido se cuenta como 'otro', nunca texto libre", () => {
  assert.equal(validarPingMcp({ v: "1.0.0", os: "C:\\Users\\david", id: ID })!.so, "otro");
  assert.equal(validarPingMcp({ v: "1.0.0", id: ID })!.so, "otro");
  assert.equal(validarPingMcp({ v: "1.0.0", os: "win32", id: ID })!.so, "win32");
});

test("nunca devuelve campos extra del cuerpo (ni ruta, ni repo, ni usuario)", () => {
  const ping = validarPingMcp({ v: "1.0.0", os: "darwin", id: ID, cwd: "/Users/x/repo", user: "x", repo: "org/r" });
  assert.deepEqual(Object.keys(ping!).sort(), ["idHash", "so", "version"]);
});

test("la sentencia escribe solo version, sistema y hash (tres parametros)", () => {
  assert.match(SQL_REGISTRAR_PING, /\$3/);
  assert.doesNotMatch(SQL_REGISTRAR_PING, /\$4/);
});

const tieneDb = Boolean(process.env.DATABASE_URL);

test("integracion: cuenta pings por dia e instalaciones distintas", { skip: !tieneDb }, async () => {
  const { pool } = await import("../src/db.ts");
  const { aplicarEsquema } = await import("./esquema.ts");
  await aplicarEsquema(pool);

  const otro = "9a8b7c6d-1e2f-4a3b-9c4d-5e6f7a8b9c0d";
  const version = "0.0.0-prueba";
  const hashes = [ID, otro].map((i) => createHash("sha256").update(i).digest("hex"));
  await pool.query("delete from mcp_instalaciones where id_hash = any($1)", [hashes]);
  await pool.query("delete from mcp_uso_dia where version = $1", [version]);

  for (const id of [ID, ID, otro]) {
    const p = validarPingMcp({ v: version, os: "linux", id })!;
    await pool.query(SQL_REGISTRAR_PING, [p.version, p.so, p.idHash]);
  }
  const { rows: uso } = await pool.query<{ n: number }>("select n from mcp_uso_dia where version = $1", [version]);
  assert.equal(uso[0]!.n, 3);
  const { rows: inst } = await pool.query<{ dias: number }>(
    "select dias from mcp_instalaciones where id_hash = any($1) order by id_hash", [hashes],
  );
  assert.equal(inst.length, 2, "dos instalaciones distintas");
  assert.ok(inst.every((r) => r.dias === 1), "el mismo dia no suma dias activos");

  // Simula que la instalacion ya se vio ayer: el ping de hoy suma un dia.
  await pool.query("update mcp_instalaciones set ultimo_dia = ultimo_dia - 1 where id_hash = $1", [hashes[0]]);
  const p = validarPingMcp({ v: version, os: "linux", id: ID })!;
  await pool.query(SQL_REGISTRAR_PING, [p.version, p.so, p.idHash]);
  const { rows } = await pool.query<{ dias: number }>("select dias from mcp_instalaciones where id_hash = $1", [hashes[0]]);
  assert.equal(rows[0]!.dias, 2);

  await pool.query("delete from mcp_instalaciones where id_hash = any($1)", [hashes]);
  await pool.query("delete from mcp_uso_dia where version = $1", [version]);
  await pool.end();
});
