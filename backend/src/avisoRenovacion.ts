// Correo previo a cada renovacion: importe, fecha y como cancelar.
//
// Los terminos prometen que llega "al menos 5 dias naturales antes" (LFPC,
// art. 76 Bis fr. VIII). Lo mandamos nosotros porque Paddle no cubre el caso:
// su recordatorio solo sale en suscripciones de 6 meses o mas y en los paises
// donde la ley lo exige; las mensuales nunca lo reciben
// (paddle.com/help > "Which emails will customers receive on Paddle Billing?").
//
// Si se va a cobrar, cuando y cuanto (con el impuesto que Paddle calcula) se
// le pregunta a la API de Paddle justo antes de enviar, no a nuestra tabla:
// quien cancela sigue `active` hasta el fin del periodo y aqui no se ve.
//
// Idempotente y recuperable: una fila por suscripcion, dia de renovacion (el
// que dice el correo, en Ciudad de Mexico) e importe. Sin `enviado_en` se
// reintenta, asi que un reinicio o una caida del correo retrasan el aviso pero
// no lo pierden. Si cambia la fecha o el importe se avisa lo nuevo, aunque sea
// volver a algo ya avisado: vale lo ultimo que se le dijo al cliente.
import type { Pool } from "pg";
import type { ClaveAlerta, DetalleAlerta, ResultadoAlerta } from "./routes/webhooks/alertas.ts";
import { mensajeDe } from "./routes/webhooks/alertas.ts";

const DIA_MS = 86_400_000;
/** Lo que prometen los terminos. */
export const DIAS_PROMETIDOS = 5;
/** Cuando se empieza a intentar: tres dias de margen para reintentos. */
export const DIAS_ANTICIPACION = 8;
/** Un intento sin enviar mas viejo que esto fallo o murio. */
export const RECLAMO_VENCIDO_MS = 30 * 60_000;
export const INTERVALO_MS = 60 * 60_000;
const SOPORTE = "soporte@lionsystems.com.mx";

type Json = Record<string, unknown>;
const objeto = (v: unknown): Json => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : {});
const texto = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

export interface Renovacion {
  renuevaEn: Date;
  /** Importe en la unidad minima de la moneda (centavos), con impuestos. */
  importe: number;
  moneda: string;
  /** Enlace de Paddle para cancelar, sin el token temporal. */
  enlaceCancelar: string | null;
  clienteId: string | null;
}

export interface Correo {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}

type Alertar = (entrada: { clave: ClaveAlerta; detalle: DetalleAlerta }) => Promise<ResultadoAlerta>;

export interface Dependencias {
  db: Pool;
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  alertar: Alertar;
  ahora?: () => Date;
}

/** Paddle separa sandbox y produccion por host; la clave dice de cual es. */
export function baseDePaddle(apiKey: string): string {
  return apiKey.startsWith("pdl_sdbx_") ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";
}

function sinToken(enlace: unknown): string | null {
  try {
    const url = new URL(String(enlace));
    if (url.protocol !== "https:" || !/(^|\.)paddle\.com$/.test(url.hostname)) return null;
    // El token caduca y abre la sesion del cliente: no va en un correo. Sin
    // el, el portal pide confirmar el correo.
    url.searchParams.delete("token");
    return url.toString();
  } catch {
    return null;
  }
}

/** El proximo cobro de una suscripcion de Paddle, o null si no habra. */
export function proximaRenovacion(suscripcion: unknown): Renovacion | null {
  const s = objeto(suscripcion);
  if (!["active", "trialing", "past_due"].includes(String(s.status))) return null;
  // Cancelacion o pausa programada: no hay siguiente cobro que avisar.
  if (["cancel", "pause"].includes(String(objeto(s.scheduled_change).action))) return null;
  const fecha = texto(s.next_billed_at);
  if (!fecha || Number.isNaN(Date.parse(fecha))) return null;
  const totales = objeto(objeto(objeto(s.next_transaction).details).totals);
  const importe = Number(texto(totales.grand_total));
  const moneda = texto(totales.currency_code) ?? texto(s.currency_code);
  if (texto(totales.grand_total) === null || !Number.isInteger(importe) || !moneda) {
    throw new Error("Paddle no devolvio el importe de la siguiente transaccion");
  }
  if (importe <= 0) return null;
  return {
    renuevaEn: new Date(fecha),
    importe,
    moneda,
    enlaceCancelar: sinToken(objeto(s.management_urls).cancel),
    clienteId: texto(s.customer_id),
  };
}

function dinero(importe: number, moneda: string, idioma: string): string {
  const formato = new Intl.NumberFormat(idioma, { style: "currency", currency: moneda, currencyDisplay: "code" });
  const decimales = formato.resolvedOptions().maximumFractionDigits ?? 2;
  const numero = new Intl.NumberFormat(idioma, { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
    .format(importe / 10 ** decimales);
  return `${numero} ${moneda}`;
}

const ZONA = "America/Mexico_City";
/** AAAA-MM-DD en Ciudad de Mexico: el dia que lee el cliente. */
const diaDe = (f: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(f);

const fechaLarga = (f: Date, idioma: string) =>
  new Intl.DateTimeFormat(idioma, { timeZone: ZONA, day: "numeric", month: "long", year: "numeric" })
    .format(f);

const mismoImporte = (a: Avisado, r: Renovacion) => a.importe === r.importe && a.moneda === r.moneda;

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Lo que dijo un aviso: dia (AAAA-MM-DD), importe y moneda. */
export interface Avisado {
  dia: string;
  importe: number;
  moneda: string;
}

/**
 * El correo va en español e ingles: no guardamos el idioma del cliente.
 * `sustituye` es lo que se le dijo antes y ya no vale; se cita lo que cambio.
 */
export function armarCorreo(para: string, r: Renovacion, sustituye: Avisado | null = null): Correo {
  const antes = (idioma: string, y: string): string | null => {
    if (!sustituye) return null;
    const cambios = [];
    if (sustituye.dia !== diaDe(r.renuevaEn)) cambios.push(fechaLarga(new Date(`${sustituye.dia}T18:00:00Z`), idioma));
    if (!mismoImporte(sustituye, r)) cambios.push(dinero(sustituye.importe, sustituye.moneda, idioma));
    return cambios.join(y) || null;
  };
  const antesEs = antes("es-MX", " y ");
  const antesEn = antes("en-US", " and ");
  const es = { fecha: fechaLarga(r.renuevaEn, "es-MX"), total: dinero(r.importe, r.moneda, "es-MX") };
  const en = { fecha: fechaLarga(r.renuevaEn, "en-US"), total: dinero(r.importe, r.moneda, "en-US") };
  const viaEs = r.enlaceCancelar
    ? `en ${r.enlaceCancelar}`
    : "con el enlace de gestión que viene en tu recibo de Paddle";
  const viaEn = r.enlaceCancelar
    ? `at ${r.enlaceCancelar}`
    : "with the management link in your Paddle receipt";
  const bloques = [
    [
      `Tu suscripción a AI-SDLC Pro se renueva automáticamente el ${es.fecha}.` +
        (antesEs ? ` Este aviso sustituye al anterior, que decía ${antesEs}.` : ""),
      `Monto: ${es.total}, impuestos incluidos. Lo cobra Paddle, el vendedor, a tu método de pago registrado.`,
      "Si quieres seguir, no tienes que hacer nada.",
      `Para cancelar, sin penalización: ${viaEs}, o responde este correo o escribe a ${SOPORTE} y lo cancelamos por ti. ` +
        "Hazlo antes de esa fecha. No se hace este cargo y conservas el plan hasta el final del periodo que ya pagaste.",
    ],
    [
      `Your AI-SDLC Pro subscription renews automatically on ${en.fecha} (Mexico City time).` +
        (antesEn ? ` This notice replaces the previous one, which said ${antesEn}.` : ""),
      `Amount: ${en.total}, taxes included. Paddle, the seller, charges it to your payment method on file.`,
      "If you want to continue, you do not need to do anything.",
      `To cancel, with no penalty: ${viaEn}, or reply to this email or write to ${SOPORTE} and we will cancel it for you. ` +
        "Do it before that date. This charge is not made and you keep the plan until the end of the period you already paid for.",
    ],
  ];
  const parrafo = (p: string) => {
    const seguro = escapar(p);
    if (!r.enlaceCancelar) return `<p>${seguro}</p>`;
    const enlace = escapar(r.enlaceCancelar);
    return `<p>${seguro.replace(enlace, `<a href="${enlace}">${enlace}</a>`)}</p>`;
  };
  return {
    para,
    asunto: `AI-SDLC Pro se renueva el ${es.fecha}: ${es.total} / Renewal notice`,
    texto: bloques.map((b) => b.join("\n\n")).join("\n\n———\n\n") + "\n\nAI-SDLC Pro · Lion Systems",
    html:
      '<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;' +
      'color:#0b1324;max-width:560px;margin:0 auto;padding:24px">' +
      bloques.map((b, i) => `<div lang="${i ? "en" : "es"}">${b.map(parrafo).join("")}</div>`).join("<hr>") +
      "<p>AI-SDLC Pro · Lion Systems</p></body></html>",
  };
}

async function leerPaddle(ruta: string, apiKey: string, fetchImpl: typeof fetch): Promise<Json> {
  const r = await fetchImpl(baseDePaddle(apiKey) + ruta, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Paddle respondio ${r.status}`);
  return objeto(objeto(await r.json()).data);
}

async function enviarCorreo(c: Correo, llave: string, env: NodeJS.ProcessEnv, fetchImpl: typeof fetch): Promise<void> {
  const r = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      // Misma llave en cada intento: si morimos entre "Resend lo acepto" y
      // "lo anotamos", el reintento no manda una segunda copia (24 h).
      "Idempotency-Key": llave,
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [c.para],
      reply_to: SOPORTE,
      subject: c.asunto,
      text: c.texto,
      html: c.html,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Resend respondio ${r.status}`);
}

/**
 * Aparta el aviso. null = ya se envio, u otro intento lo tiene. Uno enviado se
 * aparta de nuevo solo si despues se aviso otra cosa y Paddle regreso a esta;
 * lleva otro id para que Resend no lo tome por repetido.
 */
async function reclamar(db: Pool, suscripcion: string, r: Renovacion, ahora: Date): Promise<string | null> {
  const { rows } = await db.query<{ id: string }>(
    `insert into avisos_renovacion (paddle_subscription_id, renueva_en, importe, moneda, reclamado_en)
     values ($1, $2, $3, $4, $5)
     on conflict (paddle_subscription_id, renueva_en, importe, moneda) do update set
       reclamado_en = excluded.reclamado_en, intentos = avisos_renovacion.intentos + 1,
       id = case when avisos_renovacion.enviado_en is null then avisos_renovacion.id else gen_random_uuid() end,
       enviado_en = null
     where avisos_renovacion.reclamado_en < $6
       and (avisos_renovacion.enviado_en is null or exists (
         select 1 from avisos_renovacion otro
          where otro.paddle_subscription_id = avisos_renovacion.paddle_subscription_id
            and otro.enviado_en > avisos_renovacion.enviado_en))
     returning id`,
    [suscripcion, diaDe(r.renuevaEn), r.importe, r.moneda, ahora, new Date(ahora.getTime() - RECLAMO_VENCIDO_MS)],
  );
  return rows[0]?.id ?? null;
}

/** Lo que dice el ultimo aviso enviado, si su dia aun no pasa y ya no es lo bueno. */
async function avisoQueSustituye(db: Pool, suscripcion: string, r: Renovacion, ahora: Date): Promise<Avisado | null> {
  // pg devuelve bigint como texto.
  const { rows } = await db.query<{ dia: string; importe: string; moneda: string }>(
    `select to_char(renueva_en, 'YYYY-MM-DD') as dia, importe, moneda from avisos_renovacion
      where paddle_subscription_id = $1 and enviado_en is not null
      order by enviado_en desc limit 1`,
    [suscripcion],
  );
  if (!rows[0] || rows[0].dia < diaDe(ahora)) return null;
  const previo = { ...rows[0], importe: Number(rows[0].importe) };
  return previo.dia === diaDe(r.renuevaEn) && mismoImporte(previo, r) ? null : previo;
}

/**
 * La misma alerta, una vez cada 24 horas: la pasada es cada hora y el alertador
 * solo quita repetidos durante una hora. Una que no llego al webhook no cuenta
 * y se intenta en la pasada siguiente.
 */
export function unaVezAlDia(alertar: Alertar, ahora: () => Date = () => new Date()): Alertar {
  const dichas = new Map<string, number>();
  return async (entrada) => {
    const { id, motivo, tarde, faltan } = entrada.detalle;
    const clave = JSON.stringify([entrada.clave, id, motivo, tarde, faltan]);
    const t = ahora().getTime();
    for (const [k, visto] of dichas) if (t - visto >= DIA_MS) dichas.delete(k);
    if (dichas.has(clave)) return "deduplicada";
    const resultado = await alertar(entrada);
    if (resultado === "enviada" || resultado === "solo_log") dichas.set(clave, t);
    return resultado;
  };
}

export const VARIABLES = ["PADDLE_API_KEY", "RESEND_API_KEY", "EMAIL_FROM"] as const;

/**
 * Una pasada por las suscripciones vigentes. Una que falle no deja sin aviso
 * a las demas.
 */
export async function avisarRenovaciones(deps: Dependencias): Promise<{ enviados: number; fallidos: number }> {
  const { db, env, alertar } = deps;
  const fetchImpl = deps.fetchImpl ?? globalThis.fetch;
  const ahora = deps.ahora?.() ?? new Date();
  const resultado = { enviados: 0, fallidos: 0 };

  const { rows } = await db.query<{ id: string; email: string | null }>(
    `select s.paddle_subscription_id as id, u.email
       from subscriptions s join users u on u.id = s.user_id
      where s.status in ('active', 'past_due')`,
  );
  if (rows.length === 0) return resultado;

  const faltan = VARIABLES.filter((v) => !env[v]?.trim());
  if (faltan.length > 0) {
    await alertar({
      clave: "aviso_renovacion",
      detalle: { id: "configuracion", motivo: "avisos de renovacion sin enviar", faltan: faltan.join(", ") },
    });
    return { enviados: 0, fallidos: rows.length };
  }
  const apiKey = env.PADDLE_API_KEY!.trim();

  for (const fila of rows) {
    let tarde = false;
    try {
      const r = proximaRenovacion(
        await leerPaddle(`/subscriptions/${encodeURIComponent(fila.id)}?include=next_transaction`, apiKey, fetchImpl),
      );
      if (!r) continue;
      const faltaMs = r.renuevaEn.getTime() - ahora.getTime();
      if (faltaMs <= 0 || faltaMs > DIAS_ANTICIPACION * DIA_MS) continue;
      tarde = faltaMs < DIAS_PROMETIDOS * DIA_MS;

      const sustituye = await avisoQueSustituye(db, fila.id, r, ahora);
      const id = await reclamar(db, fila.id, r, ahora);
      if (!id) continue;
      // El correo con el que pago (ahi llegan sus recibos); el de GitHub, que
      // puede venir vacio, solo como respaldo.
      const cliente = r.clienteId
        ? texto((await leerPaddle(`/customers/${encodeURIComponent(r.clienteId)}`, apiKey, fetchImpl)).email)
        : null;
      const para = cliente ?? fila.email;
      if (!para) throw new Error("la suscripcion no tiene correo");

      await enviarCorreo(armarCorreo(para, r, sustituye), `ai-sdlc-renovacion-${id}`, env, fetchImpl);
      await db.query("update avisos_renovacion set enviado_en = now() where id = $1", [id]);
      resultado.enviados += 1;
      if (tarde) {
        await alertar({
          clave: "aviso_renovacion",
          detalle: { id: fila.id, motivo: "enviado con menos de 5 dias de anticipacion", renueva: r.renuevaEn.toISOString() },
        });
      }
    } catch (error) {
      resultado.fallidos += 1;
      await alertar({
        clave: "aviso_renovacion",
        detalle: { id: fila.id, motivo: "no se pudo enviar; se reintenta", tarde, error_message: mensajeDe(error) },
      });
    }
  }
  if (resultado.enviados || resultado.fallidos) console.log("avisos de renovacion:", JSON.stringify(resultado));
  return resultado;
}

/** Pasada cada hora, con una primera al minuto de arrancar. */
export function iniciarAvisosDeRenovacion(entrada: Dependencias): void {
  const deps = { ...entrada, alertar: unaVezAlDia(entrada.alertar, entrada.ahora) };
  let corriendo = false;
  const pasada = async () => {
    if (corriendo) return;
    corriendo = true;
    try {
      await avisarRenovaciones(deps);
    } catch (error) {
      await deps.alertar({
        clave: "aviso_renovacion",
        detalle: { id: "pasada", motivo: "la pasada fallo", error_message: mensajeDe(error) },
      });
    } finally {
      corriendo = false;
    }
  };
  setTimeout(() => void pasada(), 60_000).unref();
  setInterval(() => void pasada(), INTERVALO_MS).unref();
}
