import { Router } from "express";
import { pool } from "../db.ts";
import { asincrono } from "../asincrono.ts";
import { validarEvento } from "../eventos.ts";
import { registrarPingMcp } from "../usoMcp.ts";
import { registrarError } from "../errores.ts";

// Rutas sin autenticacion. Ninguna de las dos expone datos de usuarios
// individuales.
export const publicRouter = Router();

// Puerto de track_prompt_copy(text[]) -- incrementa el contador de cada
// prompt_id copiado. Sin validar que los ids sean reales (mismo riesgo
// aceptado y declarado en el original: en el peor caso, una fila con un
// id inventado en una tabla de solo lectura administrativa).
publicRouter.post("/prompt-stats/track", asincrono(async (req, res) => {
  const promptIds = Array.isArray(req.body?.promptIds) ? req.body.promptIds : [];
  for (const rawId of promptIds) {
    const promptId = typeof rawId === "string" ? rawId.trim() : "";
    if (!promptId) continue;
    await pool.query(
      `insert into prompt_copy_stats (prompt_id, copy_count, updated_at)
       values ($1, 1, now())
       on conflict (prompt_id) do update set
         copy_count = prompt_copy_stats.copy_count + 1,
         updated_at = now()`,
      [promptId],
    );
  }
  res.status(204).end();
}));

// Eventos propios del embudo: contador por dia, sin datos de la persona
// (ver src/eventos.ts). Siempre 204, se cuente o no: el navegador lo manda
// con sendBeacon y no lee la respuesta.
publicRouter.post("/eventos", asincrono(async (req, res) => {
  const ev = validarEvento(req.body);
  if (ev) {
    await pool.query(
      `insert into embudo_eventos_dia (dia, evento, plan, fuente, n)
       values ((now() at time zone 'America/Mexico_City')::date, $1, $2, $3, 1)
       on conflict (dia, evento, plan, fuente) do update set n = embudo_eventos_dia.n + 1`,
      [ev.evento, ev.plan, ev.fuente],
    );
  }
  res.status(204).end();
}));

// Errores de JavaScript del navegador (ver src/errores.ts). Siempre 204,
// tambien si la base falla: registrarError no lanza.
publicRouter.post("/errores", asincrono(async (req, res) => {
  await registrarError(pool, req.body, req.get("user-agent") ?? "");
  res.status(204).end();
}));

// Contador anonimo de uso del servidor MCP (ver src/usoMcp.ts). Siempre
// 204, tambien si la base falla: registrarPingMcp no lanza.
publicRouter.post("/mcp/ping", asincrono(async (req, res) => {
  await registrarPingMcp(pool, req.body);
  res.status(204).end();
}));

// Plazas del programa Fundador -- expone UNICAMENTE el agregado (nunca
// filas ni columnas de usuarios). Un lugar se consume al crearse la
// suscripcion y no se libera al cancelar: evita "reciclar" una promesa
// condicionada a suscripcion activa sin interrupcion.
const FOUNDING_TOTAL = 50;

publicRouter.get("/founding/spots-left", asincrono(async (_req, res) => {
  const { rows } = await pool.query<{ count: string }>("select count(*)::int as count from subscriptions");
  const used = Number(rows[0]!.count);
  res.json({ total: FOUNDING_TOTAL, left: Math.max(0, FOUNDING_TOTAL - used) });
}));

publicRouter.get("/health", asincrono(async (_req, res) => {
  await pool.query("select 1");
  res.json({ ok: true });
}));
