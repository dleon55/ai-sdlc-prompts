import test from "node:test";
import assert from "node:assert/strict";
import {
  armarCorreo, avisarRenovaciones, baseDePaddle, iniciarAvisosDeRenovacion, proximaRenovacion, unaVezAlDia,
} from "../src/avisoRenovacion.ts";
import { crearAlertador } from "../src/routes/webhooks/alertas.ts";
import type { DetalleAlerta } from "../src/routes/webhooks/alertas.ts";

const AHORA = new Date("2026-12-24T18:00:00Z");
const DIA = 86_400_000;
const en = (dias: number) => new Date(AHORA.getTime() + dias * DIA);

function suscripcion(dias: number, extra: Record<string, unknown> = {}) {
  return {
    status: "active",
    customer_id: "ctm_aviso",
    currency_code: "USD",
    next_billed_at: en(dias).toISOString(),
    scheduled_change: null,
    management_urls: { cancel: "https://buyer-portal.paddle.com/subscriptions/sub_1/cancel?token=secreto&x=1" },
    next_transaction: { details: { totals: { grand_total: "900", currency_code: "USD" } } },
    ...extra,
  };
}

test("lee importe, fecha y enlace de Paddle, sin el token del enlace", () => {
  assert.deepEqual(proximaRenovacion(suscripcion(7)), {
    renuevaEn: en(7),
    importe: 900,
    moneda: "USD",
    enlaceCancelar: "https://buyer-portal.paddle.com/subscriptions/sub_1/cancel?x=1",
    clienteId: "ctm_aviso",
  });
  const ajeno = proximaRenovacion(suscripcion(7, { management_urls: { cancel: "https://paddle.com.evil.test/x" } }));
  assert.equal(ajeno!.enlaceCancelar, null);
});

test("no hay aviso si no habra cobro", () => {
  for (const extra of [
    { scheduled_change: { action: "cancel", effective_at: en(7).toISOString() }, next_billed_at: null, next_transaction: null },
    { scheduled_change: { action: "pause", effective_at: en(7).toISOString() } },
    { status: "canceled" },
    { status: "paused" },
    { next_billed_at: null },
  ]) {
    assert.equal(proximaRenovacion(suscripcion(7, extra)), null, JSON.stringify(extra));
  }
});

test("sin importe falla en vez de anunciar un monto inventado", () => {
  assert.throws(() => proximaRenovacion(suscripcion(7, { next_transaction: null })), /importe/);
});

test("la clave decide el ambiente de Paddle", () => {
  assert.equal(baseDePaddle("pdl_sdbx_apikey_x"), "https://sandbox-api.paddle.com");
  assert.equal(baseDePaddle("pdl_live_apikey_x"), "https://api.paddle.com");
});

test("el correo dice monto, fecha y como cancelar, en español e ingles", () => {
  const c = armarCorreo("a@example.test", proximaRenovacion(suscripcion(7))!);
  for (const cuerpo of [c.texto, c.html]) {
    for (const frase of [
      "31 de diciembre de 2026", "9.00 USD", "impuestos incluidos", "sin penalización",
      "conservas el plan hasta el final del periodo que ya pagaste", "soporte@lionsystems.com.mx",
      "December 31, 2026", "taxes included", "no penalty", "buyer-portal.paddle.com",
    ]) assert.ok(cuerpo.includes(frase), frase);
    assert.ok(!cuerpo.includes("secreto"));
  }
  assert.match(c.asunto, /31 de diciembre de 2026: 9\.00 USD/);
  // Monedas sin centavos: 900 yenes, no 9.
  const yen = armarCorreo("a@example.test", { ...proximaRenovacion(suscripcion(7))!, moneda: "JPY" });
  assert.ok(yen.texto.includes("900 JPY"));
});

test("el servicio alerta una vez al dia, no cada hora, si faltan variables", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: AHORA });
  const mensajes: string[] = [];
  // El alertador real, para que cuente tambien su propia ventana de una hora.
  const alertar = crearAlertador({
    webhookUrl: "https://alertas.example.test/x",
    log: () => {},
    fetchImpl: (async (_url: unknown, init?: RequestInit) => {
      mensajes.push(String(init!.body));
      return new Response("{}");
    }) as typeof fetch,
  });
  const db = { query: async () => ({ rows: [{ id: "sub_1", email: "a@example.test" }] }) } as never;
  iniciarAvisosDeRenovacion({ db, env: {}, alertar });
  for (let hora = 0; hora < 47; hora += 1) {
    // Los temporizadores reales se atrasan unos milisegundos.
    t.mock.timers.tick(3_600_000 + 5);
    await new Promise((r) => setImmediate(r));
  }
  assert.equal(mensajes.length, 2);
  assert.match(mensajes[0]!, /PADDLE_API_KEY, RESEND_API_KEY, EMAIL_FROM/);
});

test("una alerta que no llego se repite; otro motivo no espera", async () => {
  let resultado: "enviada" | "fallo_webhook" = "fallo_webhook";
  let llamadas = 0;
  const alertar = unaVezAlDia(async () => { llamadas += 1; return resultado; }, () => AHORA);
  const alerta = (motivo: string) => alertar({ clave: "aviso_renovacion", detalle: { id: "sub_1", motivo } });
  await alerta("a");
  resultado = "enviada";
  await alerta("a");
  assert.equal(await alerta("a"), "deduplicada");
  await alerta("b");
  assert.equal(llamadas, 3);
});

// Vacia `subscriptions`: solo corre contra una base local de pruebas.
const baseLocal = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(process.env.DATABASE_URL ?? "");

test("envio contra Postgres real", { skip: !baseLocal }, async (t) => {
  const { pool } = await import("../src/db.ts");
  const { aplicarEsquema } = await import("./esquema.ts");
  await aplicarEsquema(pool);

  const env = { PADDLE_API_KEY: "pdl_sdbx_x", RESEND_API_KEY: "re_x", EMAIL_FROM: "AI-SDLC Pro <a@example.test>" };
  let paddle: Record<string, unknown> = {};
  let correoCliente: string | null = "paga@example.test";
  let resend: () => Response | Promise<Response> = () => new Response("{}");
  let enviados: { llave: string; para: string; texto: string }[] = [];
  let alertas: DetalleAlerta[] = [];

  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.startsWith("https://sandbox-api.paddle.com/subscriptions/")) {
      assert.ok(u.endsWith("?include=next_transaction"));
      const id = u.split("/subscriptions/")[1]!.split("?")[0]!;
      const data = paddle[id];
      return data ? Response.json({ data }) : new Response("", { status: 404 });
    }
    if (u.startsWith("https://sandbox-api.paddle.com/customers/")) return Response.json({ data: { email: correoCliente } });
    assert.equal(u, "https://api.resend.com/emails");
    const h = init!.headers as Record<string, string>;
    const cuerpo = JSON.parse(String(init!.body));
    enviados.push({ llave: h["Idempotency-Key"]!, para: cuerpo.to[0], texto: cuerpo.text });
    return resend();
  }) as typeof fetch;

  const pasada = (ahora = AHORA, conEnv: NodeJS.ProcessEnv = env) =>
    avisarRenovaciones({
      db: pool, env: conEnv, fetchImpl, ahora: () => ahora,
      alertar: async ({ clave, detalle }) => {
        assert.equal(clave, "aviso_renovacion");
        alertas.push(detalle);
        return "enviada";
      },
    });

  async function preparar(...dias: (number | Record<string, unknown>)[]) {
    await pool.query("delete from users where github_id like 'aviso-%'");
    await pool.query("delete from avisos_renovacion where paddle_subscription_id like 'sub_aviso_%'");
    // Las demas pruebas dejan suscripciones activas en la misma base.
    await pool.query("delete from subscriptions");
    paddle = {}; enviados = []; alertas = []; correoCliente = "paga@example.test";
    resend = () => new Response("{}");
    for (const [i, d] of dias.entries()) {
      const { rows } = await pool.query<{ id: string }>(
        "insert into users (github_id, github_login, email) values ($1, $1, $2) returning id",
        [`aviso-${i}`, `github-${i}@example.test`],
      );
      await pool.query(
        `insert into subscriptions (user_id, paddle_subscription_id, paddle_customer_id, status)
         values ($1, $2, 'ctm_aviso', 'active')`,
        [rows[0]!.id, `sub_aviso_${i}`],
      );
      paddle[`sub_aviso_${i}`] = typeof d === "number" ? suscripcion(d) : suscripcion(7, d);
    }
  }

  await t.test("una sola vez, aunque dos pasadas corran a la vez", async () => {
    await preparar(7);
    await Promise.all([pasada(), pasada()]);
    await pasada(new Date(AHORA.getTime() + 2 * 3_600_000));
    await pasada(en(1));
    assert.deepEqual(enviados.map((e) => e.para), ["paga@example.test"]);
    assert.deepEqual(alertas, []);
  });

  await t.test("espera a 8 dias antes y vuelve a avisar en el siguiente periodo", async () => {
    await preparar(30);
    await pasada();
    assert.equal(enviados.length, 0);
    await pasada(en(22));
    assert.equal(enviados.length, 1);
    paddle.sub_aviso_0 = suscripcion(60);
    await pasada(en(52));
    assert.equal(enviados.length, 2);
  });

  await t.test("la misma fecha a otra hora no es otro aviso", async () => {
    await preparar(7);
    await pasada();
    paddle.sub_aviso_0 = suscripcion(7 + 1 / 24);
    await pasada(en(1));
    assert.equal(enviados.length, 1);
  });

  await t.test("si la fecha cambia avisa la nueva, y otra vez si regresa", async () => {
    await preparar(7);
    await pasada();
    paddle.sub_aviso_0 = suscripcion(8);
    await pasada(en(1));
    paddle.sub_aviso_0 = suscripcion(7);
    await Promise.all([pasada(en(2)), pasada(en(2))]);
    await pasada(en(2.1));
    assert.equal(enviados.length, 3);
    assert.ok(!enviados[0]!.texto.includes("sustituye"));
    assert.match(enviados[1]!.texto, /el 1 de enero de 2027\. Este aviso sustituye al anterior, que decía 31 de diciembre de 2026\./);
    assert.match(enviados[2]!.texto, /el 31 de diciembre de 2026\. Este aviso sustituye al anterior, que decía 1 de enero de 2027\./);
    // Con la llave del primero, Resend lo tomaria por repetido.
    assert.equal(new Set(enviados.map((e) => e.llave)).size, 3);
  });

  await t.test("si el importe cambia avisa el nuevo, y otra vez si regresa", async () => {
    const cobro = (total: string, dias = 7) =>
      suscripcion(dias, { next_transaction: { details: { totals: { grand_total: total, currency_code: "USD" } } } });
    await preparar(7);
    await pasada();
    paddle.sub_aviso_0 = cobro("1200");
    resend = () => new Response("", { status: 500 });
    await pasada(en(1));
    resend = () => new Response("{}");
    await pasada(en(1.1));
    paddle.sub_aviso_0 = cobro("900");
    await Promise.all([pasada(en(2)), pasada(en(2))]);
    await pasada(en(2.1));
    assert.equal(enviados.length, 4);
    // El reintento tambien dice que sustituye, y con la misma llave.
    assert.equal(enviados[1]!.llave, enviados[2]!.llave);
    for (const e of enviados.slice(1, 3)) {
      assert.match(e.texto, /Este aviso sustituye al anterior, que decía 9\.00 USD\.[^]*Monto: 12\.00 USD/);
      assert.match(e.texto, /This notice replaces the previous one, which said 9\.00 USD\./);
    }
    assert.match(enviados[3]!.texto, /que decía 12\.00 USD\.[^]*Monto: 9\.00 USD/);
    assert.equal(new Set(enviados.map((e) => e.llave)).size, 3);

    paddle.sub_aviso_0 = cobro("1200", 8);
    await pasada(en(3));
    assert.match(enviados[4]!.texto, /que decía 31 de diciembre de 2026 y 9\.00 USD\./);
    assert.match(enviados[4]!.texto, /which said December 31, 2026 and 9\.00 USD\./);
  });

  await t.test("quien cancelo no recibe nada, aunque aqui siga activo", async () => {
    await preparar({ scheduled_change: { action: "cancel" }, next_billed_at: null, next_transaction: null });
    assert.deepEqual(await pasada(), { enviados: 0, fallidos: 0 });
    assert.equal(enviados.length, 0);
  });

  await t.test("reintenta un rechazo con la misma llave, no antes de media hora", async () => {
    await preparar(7);
    resend = () => new Response("", { status: 500 });
    assert.deepEqual(await pasada(), { enviados: 0, fallidos: 1 });
    await pasada(new Date(AHORA.getTime() + 60_000));
    assert.equal(enviados.length, 1);
    resend = () => new Response("{}");
    assert.deepEqual(await pasada(new Date(AHORA.getTime() + 3_600_000)), { enviados: 1, fallidos: 0 });
    assert.equal(enviados[0]!.llave, enviados[1]!.llave);
    assert.equal(alertas.length, 1);
  });

  await t.test("una suscripcion que falla no deja sin aviso a las demas", async () => {
    await preparar(7, 6);
    delete paddle.sub_aviso_0;
    assert.deepEqual(await pasada(), { enviados: 1, fallidos: 1 });
    assert.equal(alertas[0]!.id, "sub_aviso_0");
  });

  await t.test("con menos de 5 dias avisa igual y alerta al operador", async () => {
    await preparar(3);
    assert.deepEqual(await pasada(), { enviados: 1, fallidos: 0 });
    assert.match(String(alertas[0]!.motivo), /menos de 5 dias/);
  });

  await t.test("si Paddle no da el correo usa el de la cuenta", async () => {
    await preparar(7);
    correoCliente = null;
    await pasada();
    assert.equal(enviados[0]!.para, "github-0@example.test");
  });

  await t.test("sin configurar no envia, y lo dice", async () => {
    await preparar(7);
    assert.deepEqual(await pasada(AHORA, { ...env, PADDLE_API_KEY: "" }), { enviados: 0, fallidos: 1 });
    assert.equal(enviados.length, 0);
    assert.match(String(alertas[0]!.faltan), /PADDLE_API_KEY/);
  });

  await preparar();
  await pool.end();
});
