// Pago con correo, sin sesion (docs/pago-con-correo.md).
//
// El navegador que abre el checkout de Paddle genera un token al azar
// (32 bytes, base64url) y lo manda en custom_data.claim_token. Paddle lo
// copia a la suscripcion y lo devuelve en cada webhook. El backend solo
// guarda su sha256: quien tenga el token (el mismo navegador que pago) puede
// ligar la suscripcion a su cuenta de GitHub, y nadie mas.
import { createHash } from "node:crypto";
import { Router } from "express";
import { requireAuth } from "../auth/middleware.ts";
import { asincrono } from "../asincrono.ts";
import { pool } from "../db.ts";

// 32 bytes en base64url = 43 caracteres. Se admite un margen, nunca menos de
// 128 bits de azar: un token corto se podria adivinar.
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;

export function tokenValido(valor: unknown): valor is string {
  return typeof valor === "string" && TOKEN_RE.test(valor);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export type ResultadoReclamo = "linked" | "not_found" | "conflict";

export async function reclamar(userId: string, token: string): Promise<ResultadoReclamo> {
  const { rows } = await pool.query<{ r: ResultadoReclamo }>(
    "select claim_pending_subscription($1, $2) as r",
    [userId, hashToken(token)],
  );
  return rows[0]!.r;
}

export const checkoutRouter = Router();
checkoutRouter.use(requireAuth);

// POST /api/checkout/claim {token}
//   200 {status:"linked"}    -> la suscripcion ya es de esta cuenta
//   202 {status:"pending"}   -> aun no llega el webhook (reintentar) o el token ya se uso
//   409 {status:"conflict"}  -> la cuenta ya tiene otra suscripcion activa
checkoutRouter.post("/claim", asincrono(async (req, res) => {
  const token = req.body?.token;
  if (!tokenValido(token)) {
    res.status(400).json({ error: "token invalido" });
    return;
  }
  const r = await reclamar(req.session!.userId, token);
  if (r === "linked") res.status(200).json({ status: "linked" });
  else if (r === "conflict") res.status(409).json({ status: "conflict" });
  else res.status(202).json({ status: "pending" });
}));
