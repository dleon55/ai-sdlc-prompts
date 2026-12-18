// Contador anonimo de uso del servidor MCP (paquete npm ai-sdlc-prompts-mcp).
//
// Por que existe: npm cuenta descargas (espejos, caches de CI, bots), no
// personas. El servidor MCP manda, como maximo una vez al dia por
// instalacion, {v, os, id}: version, process.platform y un UUID aleatorio
// que genera y guarda la propia instalacion (no se deriva de la maquina ni
// del usuario). Codigo del cliente: dleon55/ai-sdlc-mcp, src/telemetry.js.
//
// Que se guarda, y nada mas:
//   - mcp_uso_dia: (dia, version, so) -> n. Pings por dia ~ instalaciones
//     activas ese dia (el cliente manda uno al dia).
//   - mcp_instalaciones: sha256(id) -> primer dia, ultimo dia, dias activos.
//     Es lo que separa personas de bots: una instalacion efimera (CI que no
//     puso CI=true, un espejo) aparece un solo dia; una real vuelve.
//     Se guarda el hash, no el id, para que el id no quede en claro en la
//     base (ni en un respaldo o una consulta). No es anonimato frente a
//     quien tiene el id: con el archivo de la instalacion se calcula el
//     hash y se encuentra su fila.
//     Las instalaciones vistas un solo dia se borran a los
//     DIAS_RETENCION_EFIMERAS dias (SQL_PURGAR_EFIMERAS): ya cumplieron su
//     papel (contar que no volvieron) y no hay razon para guardar su hash.
// Sin IP (nginx no registra esta ruta: access_log off y error_log a
// /dev/null), sin user-agent, sin cookie, sin usuario.
//
// Lo invalido se descarta en silencio y la respuesta es siempre 204, aun si
// la base falla (registrarPingMcp): el cliente no lee la respuesta y no hay
// que dar pistas a quien prueba.
import { createHash } from "node:crypto";

// Valores posibles de process.platform en Node.
const SISTEMAS = new Set([
  "aix", "android", "darwin", "freebsd", "haiku", "linux", "openbsd", "sunos", "win32", "cygwin", "netbsd",
]);
// Solo la linea publicada (1.x.y, sin prerelease): una version inventada no
// abre filas nuevas en mcp_uso_dia.
const VERSION = /^1\.\d{1,3}\.\d{1,3}$/;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export type PingMcp = { version: string; so: string; idHash: string };

/** Valida el cuerpo de POST /api/mcp/ping. Devuelve null si no se cuenta. */
export function validarPingMcp(cuerpo: unknown): PingMcp | null {
  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) return null;
  const c = cuerpo as Record<string, unknown>;
  const id = typeof c.id === "string" ? c.id.toLowerCase() : "";
  if (!UUID_V4.test(id)) return null;
  const version = typeof c.v === "string" && VERSION.test(c.v) ? c.v : "";
  if (!version) return null;
  const soCrudo = typeof c.os === "string" ? c.os : "";
  const so = SISTEMAS.has(soCrudo) ? soCrudo : "otro";
  return { version, so, idHash: createHash("sha256").update(id).digest("hex") };
}

// Dia de Mexico, como embudo_eventos_dia, para que los dos tableros cuadren.
export const SQL_REGISTRAR_PING = `
with dia as (select (now() at time zone 'America/Mexico_City')::date as d),
uso as (
  insert into mcp_uso_dia (dia, version, so, n)
  select d, $1, $2, 1 from dia
  on conflict (dia, version, so) do update set n = mcp_uso_dia.n + 1
  returning 1
)
insert into mcp_instalaciones (id_hash, primer_dia, ultimo_dia, dias, version, so)
select $3, d, d, 1, $1, $2 from dia
on conflict (id_hash) do update set
  dias = mcp_instalaciones.dias + (case when mcp_instalaciones.ultimo_dia < excluded.ultimo_dia then 1 else 0 end),
  ultimo_dia = greatest(mcp_instalaciones.ultimo_dia, excluded.ultimo_dia),
  version = excluded.version,
  so = excluded.so`;

export const DIAS_RETENCION_EFIMERAS = 30;

// Va en su propia sentencia, despues del registro: si fuera un CTE de la
// misma sentencia, una instalacion que vuelve tras mas de 30 dias seria
// borrada y actualizada a la vez (Postgres no define ese orden).
export const SQL_PURGAR_EFIMERAS = `
delete from mcp_instalaciones
where dias = 1
  and primer_dia < (now() at time zone 'America/Mexico_City')::date - ${DIAS_RETENCION_EFIMERAS}`;

type Consultable = { query: (sql: string, params?: unknown[]) => Promise<unknown> };

/** Registra un ping valido y purga las efimeras. Nunca lanza: un fallo de
 * base se registra solo con su codigo (sin cuerpo, hash ni mensaje) y la
 * ruta responde 204 igual. */
export async function registrarPingMcp(
  db: Consultable,
  cuerpo: unknown,
  log: (mensaje: string) => void = (m) => console.error(m),
): Promise<void> {
  const ping = validarPingMcp(cuerpo);
  if (!ping) return;
  try {
    await db.query(SQL_REGISTRAR_PING, [ping.version, ping.so, ping.idHash]);
    await db.query(SQL_PURGAR_EFIMERAS);
  } catch (error) {
    const codigo = (error as { code?: unknown } | null)?.code;
    log(`mcp/ping: fallo de base (${typeof codigo === "string" && /^[0-9A-Z]{5}$/.test(codigo) ? codigo : "sin_codigo"})`);
  }
}
