// Eventos propios del embudo (sin GA4).
//
// El sitio ya manda a GA4 cada clic de plan, apertura de checkout, compra,
// etc. Pero GA4 no se puede leer sin acceso a la consola y sus dimensiones
// personalizadas nunca se registraron, asi que el embudo despues de
// /precios.html era invisible. Aqui cada evento de GA se refleja tambien
// en la base propia como un CONTADOR POR DIA: sin IP, sin user-agent, sin
// usuario, sin cookie. Solo (dia, evento, plan, fuente) -> n.
//
// Lista cerrada de eventos: lo que no esta aqui se descarta en silencio
// (responde 204 igual, para no dar pistas a quien prueba nombres). El
// unico campo libre es `fuente`, acotado a [a-z_]{1,32}.

export const EVENTOS_PERMITIDOS = new Set([
  "landing_view",
  "app_view",
  "plan_cta_click",
  "pricing_cta_click",
  "pricing_view",
  "signup_started",
  "checkout_login_required",
  "checkout_open_requested",
  "checkout_opened",
  "checkout_blocked",
  "checkout_unavailable",
  "checkout_load_error",
  "purchase",
  "founder_banner_shown",
  "guided_route_started",
  "trial_renewal_limit",
  "b2b_audit_cta_click",
  "whatsapp_click",
]);

const PLANES = new Set(["free", "pro", "enterprise", "monthly", "annual"]);
const FUENTE = /^[a-z_]{1,32}$/;

export type EventoValido = { evento: string; plan: string; fuente: string };

/** Valida el cuerpo de POST /api/eventos. Devuelve null si no se cuenta. */
export function validarEvento(cuerpo: unknown): EventoValido | null {
  if (!cuerpo || typeof cuerpo !== "object") return null;
  const c = cuerpo as Record<string, unknown>;
  const evento = typeof c.e === "string" ? c.e : "";
  if (!EVENTOS_PERMITIDOS.has(evento)) return null;
  const planCrudo = typeof c.plan === "string" ? c.plan : "";
  const plan = PLANES.has(planCrudo) ? planCrudo : "";
  const fuenteCruda = typeof c.src === "string" ? c.src : "";
  const fuente = FUENTE.test(fuenteCruda) ? fuenteCruda : "";
  return { evento, plan, fuente };
}
