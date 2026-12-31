# Backend de AI-SDLC Pro

API propia del sitio `prompts.lionsystems.com.mx`: login con GitHub, base de
datos PostgreSQL propia, prueba gratuita, feedback y webhook de Paddle. No
depende de ningún proveedor de backend externo.

No requiere paso de build: corre con el *type stripping* nativo de Node
(`--experimental-strip-types`, Node >= 22.6).

## Rutas

| Ruta | Sesión | Para qué |
|---|---|---|
| `GET /api/auth/login?volver=/ruta` | — | Inicia el login con GitHub; tras él, vuelve a `/ruta` (solo rutas del propio sitio) |
| `GET /api/auth/callback` | — | Vuelta de GitHub; crea la sesión (cookie `httpOnly`) |
| `GET /api/auth/session` | opcional | `{user}` o `{user:null}` |
| `POST /api/auth/logout` | — | Cierra la sesión |
| `GET /api/trial/status` · `POST /api/trial/feedback` | sí | Prueba gratuita y su renovación con feedback |
| `GET/POST/PUT /api/projects` · `DELETE /api/projects/:id` | sí | Proyectos del usuario |
| `GET/PUT /api/project-prompt-state` | sí | Progreso por proyecto y prompt |
| `POST /api/prompt-stats/track` | — | Contador de copias |
| `POST /api/errores` | — | Errores de JavaScript del navegador: `{p, m, f, l}`, siempre 204. Ver `src/errores.ts` y «Errores del navegador» abajo |
| `POST /api/mcp/ping` | — | Conteo anónimo del servidor MCP: `{v, os, id}`, siempre 204. Ver `src/usoMcp.ts` y «Uso del servidor MCP» abajo |
| `GET /api/founding/spots-left` | — | Plazas del programa Fundador |
| `POST /api/webhooks/paddle` | firma HMAC | Eventos de suscripción de Paddle |
| `GET /api/health` | — | Salud |

## Producción

- VM `34.51.112.6`, servicio systemd `ai-sdlc-api`, usuario `ai-sdlc-backend`,
  código en `/opt/ai-sdlc-backend/app/backend`, Node 22 dedicado en
  `/opt/ai-sdlc-backend/node` (el Node del sistema es otro y lo usa PM2).
- Escucha solo en `127.0.0.1:8787`; nginx publica `/api/` del mismo dominio.
- Base `ai_sdlc_pro` (rol `ai_sdlc_backend`) en el PostgreSQL nativo de la VM,
  con respaldo diario en `pg_backup.sh`.
- `.env` (root, 600) con `NODE_ENV=production`, `PUBLIC_BASE_URL` y
  `FRONTEND_URL` en HTTPS, la OAuth App de producción y el secreto de la
  notificación de Paddle. Ver `.env.example`.
- Aviso por correo antes de cada renovación: requiere `PADDLE_API_KEY`,
  `RESEND_API_KEY` y `EMAIL_FROM` (`../docs/paddle-integration.md` §9).

## Uso del servidor MCP

El paquete npm `ai-sdlc-prompts-mcp` (repo `dleon55/ai-sdlc-mcp`, desde la
1.1.0) manda como máximo un ping al día por instalación a
`https://prompts.lionsystems.com.mx/api/mcp/ping` con su versión, el sistema
operativo y un UUID aleatorio de la instalación. Aquí se guarda solo:

- `mcp_uso_dia (dia, version, so, n)`: pings por día de México ≈
  instalaciones activas ese día.
- `mcp_instalaciones (id_hash, primer_dia, ultimo_dia, dias, version, so)`:
  el SHA-256 del id (nunca el id en claro), para contar instalaciones
  distintas y cuántas vuelven otro día. El hash no anonimiza frente a quien
  tiene el id: con él se calcula el hash y se encuentra su fila. Las
  instalaciones vistas un solo día se borran a los 30 días
  (`SQL_PURGAR_EFIMERAS`, después de cada ping).

nginx no registra esa ruta (`access_log off` y `error_log /dev/null` en
`nginx_prompts.conf`, para que tampoco quede la IP en los avisos de
`limiting requests` ni en los errores de upstream), así que no queda IP en
ningún lado. Lo inválido (incluida una versión que no sea `1.x.y`) se
descarta y la respuesta es 204 igual; si la base falla también es 204 y el
log del backend guarda solo el código de error de Postgres.

Consultas útiles:

```sql
-- Instalaciones activas por día (últimos 30)
select dia, sum(n) as activas from mcp_uso_dia
where dia > current_date - 30 group by dia order by dia;

-- ¿Personas o bots? Distintas en 30 días y cuántas se vieron en 2+ días
select count(*) as distintas,
       count(*) filter (where dias >= 2) as recurrentes
from mcp_instalaciones where ultimo_dia > current_date - 30;
```

Cualquiera puede mandar ids inventados; nginx lo acota con una zona propia
para esta ruta (`ai_sdlc_mcp_ping`: 1 petición por minuto por IP, ráfaga de 5),
pero la cifra es un indicador, no una auditoría. El número que importa es
`recurrentes`: inflarlo exige volver a mandar el mismo id en días distintos.

### Desplegarlo (paso de David)

1. Fusionar este PR en `main`.
2. En la VM: actualizar `/opt/ai-sdlc-backend/app` al `main` nuevo, correr
   `npm run migrate` (crea las dos tablas; idempotente) y
   `sudo systemctl restart ai-sdlc-api`.
3. Aplicar `nginx_prompts.conf` (el deploy lo hace con
   `scripts/aplicar-nginx.sh`; valida con `nginx -t` antes de recargar).
4. Comprobar: `curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{}' https://prompts.lionsystems.com.mx/api/mcp/ping`
   debe dar `204`.
5. Hasta que esto esté desplegado, el servidor MCP 1.1.0 recibe 404 y lo
   ignora en silencio: se puede publicar en cualquier orden, pero los conteos
   empiezan cuando el receptor exista.

## Errores del navegador

La portada, `/app` y `/precios.html` mandan a `POST /api/errores` cada error de
JavaScript (`ERRORES_JS` en `build.py`), con un tope de 20 por visita. La tabla
`errores_cliente` guarda conteos por día, sin IP, usuario ni cookie, y se purga
a los 90 días. El mensaje se limpia en el navegador y otra vez en el servidor.
nginx no registra esta ruta (`access_log off`), para que la IP tampoco quede
en sus logs.

Se despliega en este orden: `npm run migrate` (crea la tabla; idempotente),
reiniciar el backend y publicar el sitio. Si el sitio sale antes, no se rompe
nada: los errores se pierden hasta que exista la ruta.

Medición diaria («errores del navegador: N»), en solo lectura:

```sql
select dia, sum(n) as errores, count(*) as distintos
from errores_cliente
where dia >= (now() at time zone 'America/Mexico_City')::date - 7 and navegador <> 'robot'
group by dia order by dia;

select pagina, mensaje, archivo, linea, navegador, n
from errores_cliente
where dia = (now() at time zone 'America/Mexico_City')::date - 1
order by n desc limit 10;
```

## Levantarlo en local

1. Postgres: uno propio en `localhost:5432`, o `docker compose up -d`.
2. `cp .env.example .env` y completar como mínimo `DATABASE_URL` y
   `JWT_SIGNING_SECRET` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
   Para el login hace falta una OAuth App de GitHub con callback
   `http://localhost:8787/api/auth/callback`.
3. `npm install`
4. `npm run migrate` — aplica `src/schema.sql` (idempotente).
5. `npm run dev`

## Pruebas

```bash
set -a; source .env; set +a
npm test
```

Las de lógica pura corren siempre; las de integración se saltan si no hay
`DATABASE_URL`. El CI del repositorio no ejecuta `backend/`: hay que correrlas
en local antes de abrir el PR.
