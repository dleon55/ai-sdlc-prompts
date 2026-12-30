import test from "node:test";
import assert from "node:assert/strict";
import {
  limpiarMensaje, navegador, validarError, registrarError,
  SQL_REGISTRAR_ERROR, SQL_PURGAR_ERRORES, MAX_DISTINTOS_POR_DIA,
} from "../src/errores.ts";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.7444.60 Safari/537.36";

test("conserva lo que sirve para encontrar la falla", () => {
  assert.equal(
    limpiarMensaje("TypeError: Cannot read properties of undefined (reading 'title')"),
    "TypeError: Cannot read properties of undefined (reading (title))",
  );
  assert.equal(limpiarMensaje("ReferenceError: initAuth is not defined"), "ReferenceError: initAuth is not defined");
});

test("quita cookies, tokens, correos, URL y texto de la persona", () => {
  const casos: Array<[string, string]> = [
    ["fallo con ai_sdlc_session=eyJhbGciOi.abc.def; path=/", "eyJhbGciOi"],
    ["Authorization: Bearer abc123", "abc123"],
    ["token gho_16C7e42F292c6912E7710c838347Ae178B4a invalido", "gho_16C7"],
    ["no existe ana.perez+x@empresa.com.mx", "empresa"],
    ["GET https://prompts.lionsystems.com.mx/app?email=ana&code=99", "ana"],
    [`Unexpected token 'M', "Mi proyecto secreto"... is not valid JSON`, "secreto"],
    [`Unexpected token 'M', "Mi proyecto secreto`, "secreto"],
    ["valor 'Mi proyecto secreto' no valido", "secreto"],
    ["telefono 5512345678", "5512345678"],
  ];
  for (const [crudo, secreto] of casos) {
    const limpio = limpiarMensaje(crudo);
    assert.ok(limpio.length > 0);
    assert.ok(!limpio.includes(secreto), `${crudo} -> ${limpio}`);
  }
});

test("recorta el mensaje", () => {
  assert.equal(limpiarMensaje("ab ".repeat(5000)).length <= 160, true);
});

test("del navegador solo queda familia y version mayor", () => {
  assert.equal(navegador(CHROME), "Chrome 142");
  assert.equal(navegador(CHROME + " Edg/142.0.1"), "Edge 142");
  assert.equal(navegador("Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0"), "Firefox 140");
  assert.equal(
    navegador("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"),
    "Safari 18",
  );
  assert.equal(navegador("Mozilla/5.0 (compatible; Googlebot/2.1) Chrome/142.0"), "robot");
  assert.equal(navegador(""), "otro");
});

test("pagina, archivo y linea fuera de forma no pasan como texto libre", () => {
  assert.deepEqual(validarError({ m: "Error: x", p: "/app?token=1", f: "/a?b=c", l: "7" }, CHROME), {
    pagina: "otra", mensaje: "Error: x", archivo: "", linea: 0, navegador: "Chrome 142",
  });
  assert.deepEqual(validarError({ m: "Error: x", p: "/app", f: "/index.html", l: 7, cookie: "a=b", user: "ana" }, CHROME), {
    pagina: "/app", mensaje: "Error: x", archivo: "/index.html", linea: 7, navegador: "Chrome 142",
  });
  for (const malo of [null, "x", [], {}, { m: "" }, { m: 7 }]) assert.equal(validarError(malo, CHROME), null);
});

test("si la base falla no lanza y solo registra el codigo", async () => {
  const mensajes: string[] = [];
  const db = { query: async () => { throw Object.assign(new Error("detalle privado"), { code: "42P01" }); } };
  await registrarError(db, { m: "Error: x" }, CHROME, (m) => mensajes.push(m));
  assert.deepEqual(mensajes, ["errores: fallo de base (42P01)"]);
});

test("integracion: suma repetidos, respeta el tope diario y purga lo viejo", { skip: !process.env.DATABASE_URL }, async () => {
  const { pool } = await import("../src/db.ts");
  const { aplicarEsquema } = await import("./esquema.ts");
  await aplicarEsquema(pool);
  const cliente = await pool.connect();
  try {
    // Todo dentro de una transaccion que se revierte: no toca otras filas.
    await cliente.query("begin");
    await cliente.query("delete from errores_cliente");
    const cuerpo = { m: "Error: uno", p: "/app", f: "/index.html", l: 12 };
    await registrarError(cliente, cuerpo, CHROME);
    await registrarError(cliente, cuerpo, CHROME);
    const { rows } = await cliente.query("select pagina, mensaje, archivo, linea, navegador, n from errores_cliente");
    assert.deepEqual(rows, [{ pagina: "/app", mensaje: "Error: uno", archivo: "/index.html", linea: 12, navegador: "Chrome 142", n: 2 }]);

    for (let i = 1; i <= MAX_DISTINTOS_POR_DIA + 4; i++) {
      await cliente.query(SQL_REGISTRAR_ERROR, ["/", `Error: ${i}`, "", i, "otro"]);
    }
    const { rows: total } = await cliente.query("select count(*)::int as filas from errores_cliente");
    assert.equal(total[0].filas, MAX_DISTINTOS_POR_DIA + 1);
    const { rows: tope } = await cliente.query("select n from errores_cliente where mensaje like '(tope%'");
    assert.equal(tope[0].n, 5);
    await registrarError(cliente, cuerpo, CHROME);
    const { rows: conocido } = await cliente.query("select n from errores_cliente where mensaje = 'Error: uno'");
    assert.equal(conocido[0].n, 3, "un error ya visto se sigue contando pasado el tope");

    await cliente.query("update errores_cliente set dia = dia - 91 where mensaje = 'Error: uno'");
    await cliente.query(SQL_PURGAR_ERRORES);
    const { rowCount } = await cliente.query("select 1 from errores_cliente where mensaje = 'Error: uno'");
    assert.equal(rowCount, 0);
  } finally {
    await cliente.query("rollback");
    cliente.release();
    await pool.end();
  }
});
