// Pago con correo, sin sesion (docs/pago-con-correo.md).
//
// Lo de logica pura corre siempre. Lo que toca la base corre si hay
// DATABASE_URL (Postgres de backend/docker-compose.yml), como integration.test.ts.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { randomBytes } from "node:crypto";
import express from "express";
import { hashToken, tokenValido } from "../src/checkout/claim.ts";

const SECRETO = "secreto-de-prueba-solo-local";
process.env.PADDLE_WEBHOOK_SECRET = SECRETO;
const tieneDb = Boolean(process.env.DATABASE_URL);

function nuevoToken(): string {
  return randomBytes(32).toString("base64url");
}

test("el token exige al menos 128 bits y solo base64url", () => {
  assert.equal(tokenValido(nuevoToken()), true);
  assert.equal(tokenValido("corto"), false);
  assert.equal(tokenValido("a".repeat(31)), false);
  assert.equal(tokenValido("x".repeat(40) + "'; drop table users;--"), false);
  assert.equal(tokenValido(undefined), false);
  assert.equal(hashToken("abc"), hashToken("abc"));
  assert.notEqual(hashToken("abc"), hashToken("abd"));
  assert.equal(hashToken("abc").length, 64);
});

test("webhook + reclamo contra Postgres real", { skip: !tieneDb }, async (t) => {
  const { pool } = await import("../src/db.ts");
  const { aplicarEsquema } = await import("./esquema.ts");
  const { paddleWebhookRouter, hmacHex } = await import("../src/routes/webhooks/paddle.ts");
  const { reclamar } = await import("../src/checkout/claim.ts");
  await aplicarEsquema(pool);

  const app = express();
  app.use("/wh", express.text({ type: () => true }), paddleWebhookRouter);
  const server = http.createServer(app);
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/wh`;
  t.after(async () => {
    server.close();
    await pool.query("delete from users where github_id like 'test-correo-%'");
    await pool.query("delete from pending_subscriptions where paddle_subscription_id like 'sub_correo_%'");
    await pool.query("delete from paddle_webhook_events where event_id like 'evt_correo_%'");
    await pool.end();
  });

  const sufijo = randomBytes(4).toString("hex");
  async function enviar(cuerpo: object, firma?: string) {
    const raw = JSON.stringify(cuerpo);
    const ts = Math.floor(Date.now() / 1000);
    const h1 = firma ?? (await hmacHex(SECRETO, `${ts}:${raw}`));
    const r = await fetch(url, { method: "POST", body: raw, headers: { "Paddle-Signature": `ts=${ts};h1=${h1}` } });
    return { status: r.status, texto: await r.text() };
  }
  function evento(id: string, sub: string, token: string, status = "active", occurred = new Date().toISOString(), tipo = "subscription.created") {
    return {
      event_id: `evt_correo_${id}_${sufijo}`,
      event_type: tipo,
      occurred_at: occurred,
      data: {
        id: `sub_correo_${sub}_${sufijo}`,
        customer_id: `ctm_correo_${sub}`,
        status,
        custom_data: { claim_token: token },
        current_billing_period: { ends_at: new Date(Date.now() + 30 * 864e5).toISOString() },
      },
    };
  }
  async function usuario(nombre: string, email: string | null) {
    const { rows } = await pool.query<{ id: string }>(
      `insert into users (github_id, github_login, email) values ($1, $2, $3) returning id`,
      [`test-correo-${nombre}-${sufijo}`, nombre, email],
    );
    return rows[0]!.id;
  }

  await t.test("firma invalida: 401 y no se crea nada", async () => {
    const tok = nuevoToken();
    const r = await enviar(evento("falso", "falso", tok), "0".repeat(64));
    assert.equal(r.status, 401);
    const { rows } = await pool.query("select 1 from pending_subscriptions where claim_hash = $1", [hashToken(tok)]);
    assert.equal(rows.length, 0);
  });

  await t.test("pago sin sesion queda pendiente; el mismo evento dos veces no se aplica dos veces", async () => {
    const tok = nuevoToken();
    const ev = evento("a1", "a", tok);
    assert.deepEqual(await enviar(ev), { status: 200, texto: "OK" });
    assert.deepEqual(await enviar(ev), { status: 200, texto: "Already processed" });
    const { rows } = await pool.query("select status from pending_subscriptions where claim_hash = $1", [hashToken(tok)]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "active");
    // El token en claro no se guarda en ninguna parte.
    const { rows: crudo } = await pool.query("select 1 from pending_subscriptions where claim_hash = $1", [tok]);
    assert.equal(crudo.length, 0);
  });

  await t.test("cuenta de GitHub con correo distinto al del pago: liga por el token, no por el correo", async () => {
    const tok = nuevoToken();
    await enviar(evento("b1", "b", tok));
    const uid = await usuario("distinto", "otro-correo@example.com");
    assert.equal(await reclamar(uid, tok), "linked");
    const { rows } = await pool.query("select status from subscriptions where user_id = $1", [uid]);
    assert.equal(rows[0].status, "active");
    // Token de un solo uso.
    assert.equal(await reclamar(uid, tok), "not_found");
    // Los eventos posteriores de esa suscripcion actualizan la fila ya ligada.
    const r = await enviar(evento("b2", "b", tok, "canceled", new Date(Date.now() + 1000).toISOString(), "subscription.canceled"));
    assert.equal(r.status, 200);
    const { rows: despues } = await pool.query("select status from subscriptions where user_id = $1", [uid]);
    assert.equal(despues[0].status, "canceled");
  });

  await t.test("token ajeno o inexistente no liga nada", async () => {
    const uid = await usuario("intruso", null);
    assert.equal(await reclamar(uid, nuevoToken()), "not_found");
    const { rows } = await pool.query("select 1 from subscriptions where user_id = $1", [uid]);
    assert.equal(rows.length, 0);
  });

  await t.test("cuenta ya existente con suscripcion cancelada: el pago nuevo la reemplaza", async () => {
    const uid = await usuario("existente", "persona@example.com");
    await pool.query(
      `insert into subscriptions (user_id, paddle_subscription_id, paddle_customer_id, status)
       values ($1, $2, 'ctm_viejo', 'canceled')`,
      [uid, `sub_correo_viejo_${sufijo}`],
    );
    const tok = nuevoToken();
    await enviar(evento("c1", "c", tok));
    assert.equal(await reclamar(uid, tok), "linked");
    const { rows } = await pool.query("select paddle_subscription_id, status from subscriptions where user_id = $1", [uid]);
    assert.equal(rows[0].paddle_subscription_id, `sub_correo_c_${sufijo}`);
    assert.equal(rows[0].status, "active");
  });

  await t.test("cuenta con otra suscripcion activa: conflicto, no se pisa (seria doble cobro)", async () => {
    const uid = await usuario("doble", null);
    await pool.query(
      `insert into subscriptions (user_id, paddle_subscription_id, paddle_customer_id, status)
       values ($1, $2, 'ctm_x', 'active')`,
      [uid, `sub_correo_activa_${sufijo}`],
    );
    const tok = nuevoToken();
    await enviar(evento("d1", "d", tok));
    assert.equal(await reclamar(uid, tok), "conflict");
    const { rows } = await pool.query("select 1 from pending_subscriptions where claim_hash = $1", [hashToken(tok)]);
    assert.equal(rows.length, 1, "la suscripcion nueva sigue pendiente para que soporte la resuelva");
  });

  await t.test("eventos fuera de orden: uno viejo no pisa el estado nuevo", async () => {
    const tok = nuevoToken();
    const ahora = Date.now();
    await enviar(evento("e2", "e", tok, "canceled", new Date(ahora).toISOString(), "subscription.canceled"));
    await enviar(evento("e1", "e", tok, "active", new Date(ahora - 60_000).toISOString()));
    const { rows } = await pool.query("select status from pending_subscriptions where claim_hash = $1", [hashToken(tok)]);
    assert.equal(rows[0].status, "canceled");
  });

  await t.test("con user_id el flujo de siempre no cambia", async () => {
    const uid = await usuario("consesion", null);
    const ev = evento("f1", "f", nuevoToken());
    (ev.data.custom_data as Record<string, string>).user_id = uid;
    assert.equal((await enviar(ev)).status, 200);
    const { rows } = await pool.query("select status from subscriptions where user_id = $1", [uid]);
    assert.equal(rows[0].status, "active");
    const { rows: pend } = await pool.query("select 1 from pending_subscriptions where paddle_subscription_id = $1", [ev.data.id]);
    assert.equal(pend.length, 0);
  });
});
