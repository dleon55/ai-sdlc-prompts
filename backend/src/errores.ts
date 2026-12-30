// Errores de JavaScript del navegador (issue #293).
//
// Por que existe: si el login, el modal de un prompt o el pago fallan en el
// navegador de alguien, el servidor no se entera. El sitio manda cada error
// a POST /api/errores y aqui se guarda como CONTADOR POR DIA: (dia, pagina,
// mensaje, archivo, linea, navegador) -> n.
//
// Sin IP, usuario, cookie ni user-agent completo (solo familia y version
// mayor). El mensaje es el unico texto libre: el navegador lo limpia antes
// de enviarlo (build.py, ERRORES_JS) y aqui se limpia otra vez, porque
// cualquiera puede llamar a esta ruta sin pasar por el sitio.
//
// Siempre se responde 204, se guarde o no.

const PAGINAS = new Set(["/", "/en/", "/app", "/precios.html"]);
const ARCHIVO = /^(?:https:\/\/[a-z0-9.-]{1,60}|\/[\w./-]{0,79})$/;
const MAX_MENSAJE = 160;

/** Quita del mensaje lo que podria venir de una persona o ser un secreto. */
export function limpiarMensaje(crudo: string): string {
  return crudo
    .slice(0, 1000)
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    // Texto citado: JSON.parse, por ejemplo, cita lo que intento leer.
    .replace(/"[^"]*"?|“[^”]*”?|«[^»]*»?|`[^`]*`?/g, "[texto]")
    // Entre comillas simples solo se conserva un nombre de propiedad.
    .replace(/'([^']*)'/g, (_t, x: string) => (/^[A-Za-z_$][\w$]{0,29}$/.test(x) ? `(${x})` : "[texto]"))
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, "[url]")
    .replace(/\S+@\S+/g, "[correo]")
    .replace(/\b(bearer|basic)\s+\S+/gi, "$1 [oculto]")
    .replace(/([\w.-]+)\s*=\s*[^\s;&,]+/g, "$1=[oculto]")
    .replace(/[\w.~+/-]{25,}/g, "[oculto]")
    .replace(/\d{5,}/g, "[num]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MENSAJE);
}

/** Familia y version mayor. Nunca el user-agent completo. */
export function navegador(ua: string): string {
  const familias: Array<[string, RegExp]> = [
    ["Edge", /\bEdg(?:A|iOS)?\/(\d{1,3})/],
    ["Opera", /\bOPR\/(\d{1,3})/],
    ["Samsung", /\bSamsungBrowser\/(\d{1,3})/],
    ["Firefox", /\b(?:Firefox|FxiOS)\/(\d{1,3})/],
    ["Chrome", /\b(?:Chrome|CriOS)\/(\d{1,3})/],
    ["Safari", /\bVersion\/(\d{1,3})\S* (?:Mobile\/\S+ )?Safari\//],
  ];
  if (/bot|crawl|spider|headless|externalhit|meta-web/i.test(ua)) return "robot";
  for (const [nombre, patron] of familias) {
    const m = patron.exec(ua);
    if (m) return `${nombre} ${m[1]}`;
  }
  return "otro";
}

export type ErrorCliente = { pagina: string; mensaje: string; archivo: string; linea: number; navegador: string };

/** Valida el cuerpo de POST /api/errores. Devuelve null si no se guarda. */
export function validarError(cuerpo: unknown, ua: string): ErrorCliente | null {
  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) return null;
  const c = cuerpo as Record<string, unknown>;
  const mensaje = typeof c.m === "string" ? limpiarMensaje(c.m) : "";
  if (!mensaje) return null;
  return {
    pagina: typeof c.p === "string" && PAGINAS.has(c.p) ? c.p : "otra",
    mensaje,
    archivo: typeof c.f === "string" && ARCHIVO.test(c.f) ? c.f : "",
    linea: Number.isInteger(c.l) && (c.l as number) > 0 && (c.l as number) < 1_000_000 ? (c.l as number) : 0,
    navegador: navegador(ua),
  };
}

export const DIAS_RETENCION_ERRORES = 90;
/** Tope de errores distintos por dia: la ruta es publica y no debe poder
 * llenar la base. Pasado el tope, lo nuevo se suma en una sola fila. */
export const MAX_DISTINTOS_POR_DIA = 300;

// Dia de Mexico, como embudo_eventos_dia.
export const SQL_REGISTRAR_ERROR = `
with d as (select (now() at time zone 'America/Mexico_City')::date as dia),
cabe as (
  select (select count(*) from errores_cliente e, d where e.dia = d.dia) < ${MAX_DISTINTOS_POR_DIA}
    or exists (
      select 1 from errores_cliente e, d
      where e.dia = d.dia and e.pagina = $1 and e.mensaje = $2 and e.archivo = $3
        and e.linea = $4::int and e.navegador = $5
    ) as si
)
insert into errores_cliente (dia, pagina, mensaje, archivo, linea, navegador, n)
select d.dia,
  case when si then $1 else 'otra' end,
  case when si then $2 else '(tope diario de errores distintos)' end,
  case when si then $3 else '' end,
  case when si then $4::int else 0 end,
  case when si then $5 else 'otro' end,
  1
from d, cabe
on conflict (dia, pagina, mensaje, archivo, linea, navegador) do update set n = errores_cliente.n + 1`;

export const SQL_PURGAR_ERRORES = `
delete from errores_cliente
where dia < (now() at time zone 'America/Mexico_City')::date - ${DIAS_RETENCION_ERRORES}`;

type Consultable = { query: (sql: string, params?: unknown[]) => Promise<unknown> };

/** Guarda un error valido. Nunca lanza: si la base falla (por ejemplo, la
 * tabla aun no existe) solo se registra el codigo de Postgres. */
export async function registrarError(
  db: Consultable,
  cuerpo: unknown,
  ua: string,
  log: (mensaje: string) => void = (m) => console.error(m),
): Promise<void> {
  const e = validarError(cuerpo, ua);
  if (!e) return;
  try {
    await db.query(SQL_REGISTRAR_ERROR, [e.pagina, e.mensaje, e.archivo, e.linea, e.navegador]);
    await db.query(SQL_PURGAR_ERRORES);
  } catch (error) {
    const codigo = (error as { code?: unknown } | null)?.code;
    log(`errores: fallo de base (${typeof codigo === "string" && /^[0-9A-Z]{5}$/.test(codigo) ? codigo : "sin_codigo"})`);
  }
}
