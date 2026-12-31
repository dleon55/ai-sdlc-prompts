# Changelog — AI-SDLC Pro

Todos los cambios notables de este proyecto están documentados aquí.  
Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.1.0/).  
Este proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

---

## [Unreleased]

### Added
- **Correo antes de cada renovación (2026-12-24)**: el backend avisa al menos 5 días naturales antes, con monto, fecha y cómo cancelar, en español e inglés. Lee la suscripción en Paddle antes de enviar (no avisa a quien canceló), envía una sola vez por fecha de renovación, avisa si la fecha o el importe cambian o regresan, y reintenta si falla. La misma alerta al operador sale como máximo una vez al día. Tabla nueva `avisos_renovacion` (`npm run migrate`) y variables `PADDLE_API_KEY`, `RESEND_API_KEY` y `EMAIL_FROM`. **Hay que desplegar el backend antes de publicar las páginas** (`docs/paddle-integration.md` §9).

### Changed
- **Límite de responsabilidad en los términos (2026-12-25)**: no aplica si hubo dolo, mala fe o negligencia grave, ni en lo que la ley no permita limitar. En español e inglés.
- **Reembolso por fallas del servicio (2026-12-25)**: si el servicio, o una parte importante, no funciona por causa nuestra más de un día hábil desde que se reporta, le pedimos a Paddle en un máximo de 5 días hábiles la parte proporcional de todos los días afectados. Términos y reembolsos, en español e inglés (`FALLA_SERVICIO_ES/EN`).

### Fixed
- **Precio, renovación y cancelación en las páginas (2026-12-24)**: decían que el precio era «antes de impuestos», pero en México Paddle cobra 9 y 90 USD con el IVA incluido (verificado con `Paddle.PricePreview`). Precios, equipos, términos y reembolsos dicen ahora lo que se cobra. Un solo texto (`AVISO_RENOVACION_ES/EN`) explica el aviso previo y que quien cancela, sin penalización, conserva el plan hasta el final del periodo pagado. Privacidad declara a Resend y el aviso de renovación. Fecha de las páginas legales: 24 de diciembre de 2026. No cambian los precios. Términos y privacidad publican el domicilio (`LEGAL_ENTITY["domicilio"]`), y la política de reembolsos promete pedirle el reembolso a Paddle en un máximo de 5 días hábiles.

### Removed
- **Servidor MCP retirado de este repositorio (2026-11-20)**: el código, su historial y la publicación (npm `ai-sdlc-prompts-mcp` y registro MCP, workflow `publish.yml` con tag `v*`) viven en [dleon55/ai-sdlc-mcp](https://github.com/dleon55/ai-sdlc-mcp) desde la 1.0.3. Se eliminan `mcp-server/`, `.github/workflows/publish-mcp.yml` y el job `mcp-server-test` de `deploy.yml`. `build.py` ya no escribe `mcp-server/data/prompts-full.json`: el export se genera con `scripts/exportar-datos-mcp.sh <ruta>` para copiarlo vía PR al repo nuevo (`docs/publicar-mcp.md`). Las pruebas de paridad del contrato y de licencia del paquete se corren ahora contra el paquete publicado en npm (`tests/conftest.py`). La portada enlaza también al repo nuevo. LICENSE §2 remite a ese repositorio.

### Added
- **Ejemplo del reporte del servicio (2026-12-30)**: `equipos.html` muestra el antes y después medido en `dleon55/ai-sdlc-mcp` (7 y 3 PR), con sus límites y aclarando que no es un cliente.
- **Precio de lanzamiento del servicio (2026-12-30)**: `equipos.html` y `precios.html` dicen, junto a los $18,000 MXN + IVA, que es precio de lanzamiento para los primeros 3 clientes y que después sube.
- **Servicio de 2 semanas para equipos (2026-12-30)**: `equipos.html` abre con el servicio a precio cerrado ($18,000 MXN + IVA, hasta 10 desarrolladores), su alcance, el pago 50/50 y el botón de WhatsApp. `precios.html` y la portada lo enlazan. La página cuenta visitas (`landing_view`, fuente `equipos`) y clics (`whatsapp_click`, fuente `equipos_servicio`) solo en el backend propio, sin Google.
- **Skills para Claude Code y Codex (2026-11-13, spec E2)**: `tools/build_skills.py` genera desde `prompts-index.json` y `ai_sdlc_pro_prompts/` el repo público `dleon55/ai-sdlc-skills`: dos plugins (`ai-sdlc-es`, `ai-sdlc-en`) con 18 skills por idioma (una por sección) y los 112 prompts como `references/` sin cambios, más `00-framework.md`, un marketplace de plugins de Claude Code, `install.sh` para `~/.claude/skills` o `~/.agents/skills` (Codex) y `validate_skills.py` (frontmatter, enlaces, atribución, secretos, código de la plataforma). Sólo se publica el cuerpo CC BY 4.0 (§1 de LICENSE, que ahora incluye el repo de skills); el generador y la plataforma siguen siendo propietarios y no se copian. CTA a precios con UTM `utm_source=github&utm_medium=skills` en README, plugins y nota final de cada referencia; `SKILL.md` sólo lleva la línea de atribución. Determinista; `tests/test_build_skills.py`. Procedimiento en `docs/publicar-skills.md` y `scripts/publicar-skills.sh`.
- **Errores del navegador (2026-12-28, issue #293)**: la portada, `/app` y precios mandan cada error de JavaScript a `POST /api/errores`, que lo guarda como conteo por día en la tabla nueva `errores_cliente` (página, mensaje limpio, archivo, línea y navegador). Sin cookies, tokens, usuario ni IP; tope de 20 por visita y de 300 distintos por día; se borra a los 90 días. El aviso de privacidad lo declara (fecha: 28 de diciembre de 2026). Requiere `npm run migrate` y reiniciar el backend.
- **Anuncio del revisor de PR (2026-12-27)**: sección nueva en `equipos.html` con un ejemplo del comentario, y una línea en la portada (ES/EN), sobre `npx ai-sdlc-prompts-mcp init --pr-check` (paquete 1.3.0). Dice también lo que no hace: no corre los comandos ni sustituye la revisión humana.
- **Ayuda por WhatsApp para comprar (2026-12-24)**: enlace discreto al WhatsApp de ventas de Lion Systems en la tarjeta del plan Pro de `precios.html`, en el precio por equipo de `equipos.html` y en el pie de la portada, precios, equipos y páginas legales, en español e inglés. Cada enlace abre el chat diciendo de qué producto viene la persona. El número se define solo en `WHATSAPP_VENTAS_NUMERO` (`build.py`). Evento nuevo `whatsapp_click` en la lista cerrada del backend.

### Fixed
- **Vista previa al compartir (2026-12-31)**: `equipos.html` y `precios.html` llevan `og:*` y `twitter:*`; antes el enlace salía en Facebook y WhatsApp sin imagen ni descripción.
- **IP real detrás de Cloudflare (2026-12-28)**: el dominio pasa por Cloudflare, pero nginx tomaba la IP del borde como la del visitante, así que personas distintas compartían los límites de `/api/`, del contador MCP y de errores. `nginx_prompts.conf` recupera la IP con `CF-Connecting-IP`, aceptada solo desde los rangos de Cloudflare. Como el registro general pasa a guardar la IP real (visitas, unos 9 días; errores de nginx, hasta que otros más recientes los reemplazan), el aviso de privacidad declara los registros del servidor y a Cloudflare como encargado. `/api/mcp/ping` y `/api/errores` siguen sin registro.

### Changed
- **La prueba Pro tiene tope de renovaciones (2026-11-13, spec E1)**: decisión del titular. Antes, `POST /api/trial/feedback` renovaba una semana sin tope, sin exigir que la prueba hubiera vencido y sin mirar si ya pagaba: cualquier usuario renovaba cada semana para siempre con una estrella. Ahora la prueba es **1 semana + `TRIAL_MAX_RENEWALS` renovaciones** (por omisión 1: dos semanas). Solo renueva si la prueba ya venció o vence en ≤ 48 h y no hay suscripción activa; si no, responde `409` con `reason` (`renewal_limit`, `trial_active` o `subscribed`). El feedback se guarda siempre. La condición va en el `WHERE` del `UPDATE`, así que dos envíos simultáneos no renuevan dos veces. `GET /api/trial/status` añade `renewals_left` y `max_renewals`. **Transición**: quien ya tenía la prueba conserva su semana vigente y, hasta `TRIAL_GRACE_UNTIL` (por omisión 30-nov-2026, fin del día en hora de México), una renovación de cortesía aunque ya hubiera agotado el tope; se registra en la columna nueva `user_trial.courtesy_renewal_at` (`npm run migrate`, idempotente). Con las renovaciones agotadas, el muro de la app ofrece «Pasar a Pro» con enlace a `/precios.html`; copiar prompts y el proyecto 1 siguen gratis. Precios, términos y privacidad (ES/EN) dejan de prometer «renovar cada semana mientras dure el piloto» y declaran el fin del piloto; fecha de las páginas legales: 13 de noviembre de 2026. Las pruebas del backend corren en serie (`--test-concurrency=1`): con dos archivos que escriben en la misma base, aplicar el esquema en paralelo provocaba *deadlocks* intermitentes.
- **Privacidad se atiende en soporte@ (2026-11-03)**: decisión del titular. `LEGAL_ENTITY["correo_privacidad"]` pasa a `soporte@lionsystems.com.mx`; el aviso de privacidad ya no remite a `privacidad@` para derechos ARCO, revocación ni dudas, y el párrafo de contacto deja de repetir el mismo correo dos veces. Fecha de las páginas legales: 3 de noviembre de 2026. Solo cambia el medio de contacto (no finalidades, datos ni transferencias): no es un cambio sustancial que obligue a avisar por correo. Prueba nueva: ninguna página legal publica `privacidad@`.
- **Un solo precio y política de reembolsos única (2026-11-02)**: el plan Pro es USD 9/mes o USD 90/año (price ids live verificados con `Paddle.PricePreview`). `build.py` usa 9 como precio por defecto (antes 1, por lo que los HTML versionados decían "$1 USD/mes") y se retira el precio tachado "antes $19" (`PRECIO_LISTA_USD`), que nunca se cobró. Reembolsos, por decisión del titular: no hay reembolsos una vez activada la suscripción, salvo cargo duplicado o error técnico comprobable (íntegro); cancelar detiene renovaciones y conserva el acceso hasta el fin del periodo pagado; sin perjuicio de los derechos del comprador ante la ley o los términos de Paddle (Merchant of Record). Sustituye la ventana de 14 días y el plazo de 2 días hábiles. Un solo texto (`POLITICA_REEMBOLSO_ES/EN`) en términos y reembolsos.

### Added
- **Servidor MCP en el registro oficial (1.0.2, 2026-11-01)**: `mcp-server/server.json` y `mcpName` en el paquete; el tag `mcp-v*` publica en npm y registra `io.github.dleon55/ai-sdlc-prompts` en registry.modelcontextprotocol.io con OIDC (sin token), con el publicador fijado y su firma Sigstore verificada. Ver `docs/publicar-mcp.md`.

### Changed
- **Título y descripción para buscadores orientados a seguridad (2026-11-01)**: Search Console mostraba la página con 2,882 impresiones en posición 7.5 y 2 clics, para búsquedas en inglés sobre seguridad de dependencias y respuesta a incidentes. El título (≤60 caracteres, con el número de prompts calculado) y la descripción (≤155) de ES y EN ahora nombran el modelado de amenazas (13.4), el análisis de dependencias (13.2) y la respuesta a incidentes (11.4), y que copiar los prompts es gratis.
- **El sitio sale de Supabase por completo hacia el backend propio (2026-10-25, issue #241)**: decisión del titular sin migración de datos (no había usuarios reales). Login con GitHub implementado por `backend/` (`/api/auth/login`, `/callback`, `/session`, `/logout`) con sesión en cookie httpOnly `ai_sdlc_session` (SameSite=Lax, Secure en producción); prueba Pro y feedback (`/api/trial/*`), proyectos (`/api/projects`), progreso por prompt (`/api/project-prompt-state`), estadísticas de copia (`/api/prompt-stats/track`), plazas fundadoras (`/api/founding/spots-left`) y el webhook de Paddle (`POST /api/webhooks/paddle`, misma lógica: firma HMAC, ventana de 300 s, idempotencia por `event_id`, `adjustment.created` solo registra y alerta) pasan al backend propio sobre PostgreSQL 16 nativo en la VM (base `ai_sdlc_pro`, en el respaldo diario `pg_backup.sh`). El sitio conserva el fail-open: si el backend no responde, sigue funcionando desde `localStorage`.
  - Se elimina el directorio `supabase/` (SQL, migraciones, Edge Function `paddle-webhook`, `functions/.env.example`) y el job de CI `deploy-supabase-function`, con lo que deja de hacer falta el secreto `SUPABASE_ACCESS_TOKEN`. El despliegue del backend sigue siendo manual.
  - nginx publica el backend en `/api/` (proxy a `127.0.0.1:8787`, límite de 10 r/s por IP con ráfaga 30); la CSP ya no permite Supabase ni cdn.jsdelivr.net.
  - Aviso de privacidad actualizado (25 de octubre de 2026): Supabase deja de figurar como encargado; Google Cloud aloja servidor y base de datos en México.
  - Se retira sin haberse ejecutado el script de migración de datos de la entrada siguiente (#248) y la aceptación de sesiones de Supabase en el backend (#250): no hay nada que migrar (PR #252).
  - Documentación reescrita: `docs/auth-setup.md`, `docs/trial-gate-setup.md`, `docs/paddle-integration.md`, `README.md`, `docs/requirements/` y `docs/PLAN_MIGRACION_SUPABASE_A_LOCAL.md` (marcado como registro histórico).

### Added
- **Script de migración de datos reales de Supabase (Fase 3 de `docs/PLAN_MIGRACION_SUPABASE_A_LOCAL.md`, issue #241)**: `backend/scripts/migrar-datos-supabase.ts` exporta `auth.users`+`auth.identities` (GitHub) y las 7 tablas con uso real hacia el Postgres propio del backend, conservando los mismos UUID de usuario/proyecto (crítico: Paddle ya los tiene guardados para renovaciones futuras). Dry-run por defecto; `--apply` escribe de verdad, con `on conflict do nothing` en cada insert para poder re-correrlo sin duplicar si se interrumpe a medias. **No se ha ejecutado todavía contra la Supabase real** — el supuesto sobre la forma de `auth.identities.identity_data` para GitHub no se pudo verificar contra una fila real; el propio script documenta la consulta de verificación manual previa a usar `--apply` en producción. Probado end-to-end (`backend/test/migracion.test.ts`) contra dos Postgres reales con un esquema de origen que imita el de Supabase: dry-run no escribe, `--apply` conserva el UUID exacto de usuario/proyecto/suscripción, y una segunda corrida no duplica nada.

### Fixed
- **`backend/test/integration.test.ts` no limpiaba sus propios datos de prueba**: una segunda corrida contra la misma base de Postgres persistente (cualquier entorno de desarrollo que no se destruya entre corridas) chocaba con "duplicate key" en `subscriptions` y con el evento de `paddle_webhook_events` ya marcado como procesado de la corrida anterior — la prueba de idempotencia del webhook terminaba reportando lo contrario de lo que afirmaba probar. Se agregó una limpieza de los `github_id`/`event_id` fijos de prueba al inicio del test; verificado corriendo la suite completa dos veces seguidas (24/24 ambas veces).

### Changed
- **`00-B-02-gobernanza-ia-agentes` y `00-C-03-configuracion-por-agente` distinguen Claude Code de Claude chat/API**: ambos prompts trataban "Claude" como un único mecanismo configurable con un system prompt pegado a mano, sin reflejar que Claude Code (CLI/IDE) lee automáticamente un archivo `CLAUDE.md` en la raíz del repositorio — un mecanismo basado en archivo, análogo a `AGENTS.md` (Codex), `.windsurfrules` (Windsurf) y `.cursorrules` (Cursor), no al system prompt pegado manualmente que sigue aplicando a Claude vía chat/API. Se agregó `CLAUDE.md` como entregable de gobernanza en `00-B-02` (ítem 4 de la lista, fila en la tabla de salida esperada) y un bloque dedicado "CLAUDE CODE" en `00-C-03` (contenido, archivo a crear, fila en la tabla comparativa de mecanismos), dejando el bloque "CLAUDE — CHAT / API" existente sin ambigüedad sobre qué cubre. Se corrigió además la referencia a OpenAI Codex, que decía "API / GitHub Copilot X" (Codex no es una variante de Copilot) por "CLI / API — agente de código de OpenAI". No se agregaron agentes nuevos a la lista (Copilot, Claude, Codex, Windsurf, Cursor, Antigravity sigue vigente); el conteo de 112 prompts no cambia.

### Added
- **Brechas transversales de cobro (issue #232, diseño `DISENO_COBRO_TRANSVERSAL_2026-10-18`)**:
  - *T1 Legal*: `LEGAL_ENTITY` en `build.py` es el único punto de verdad de la identidad (nombre fiscal, responsable con RFC, correos `privacidad@`/`soporte@`, encargados Paddle/Supabase/GitHub/Google Analytics/Google Cloud, fecha 18 de octubre de 2026, domicilio `None` hasta que el titular elija uno de notificaciones). `privacidad.html` renderiza los encargados desde ahí, dirige las solicitudes ARCO a `privacidad@lionsystems.com.mx` y deja de afirmar un "contador local de copias" que ya no existe. `precios.html`, `terminos.html` y `reembolsos.html` declaran que el precio es antes de impuestos, que Paddle aplica el IVA del país y emite el recibo, y que no se emite CFDI (`NOTA_IMPUESTOS_ES/EN`, un solo texto para las tres).
  - *T3 Reembolsos*: la Edge Function registra `adjustment.created` en `paddle_webhook_events` como procesado sin tocar `subscriptions`, lo escribe en el log y avisa al operador; el acceso se degrada solo con `subscription.canceled`. Runbook en `docs/paddle-integration.md` §7.
  - *T4 Guardas*: `scripts/verificar-precio-publicado.sh` + paso `Smoke test precio publicado` en `deploy.yml` (job `deploy-gcp`): descarga `/precios.html`, `/terminos.html` y `/reembolsos.html` de producción y falla si alguna publica un precio distinto de `PADDLE_PRICE_AMOUNT_USD` (lee la nueva `<meta name="precio-mensual-usd">`), o si `precios.html` publica un anual distinto de `PADDLE_PRICE_AMOUNT_ANNUAL_USD` (`<meta name="precio-anual-usd">`). `build.py` valida la configuración de Paddle **antes** de escribir nada y sale con código 1 si `PADDLE_ENVIRONMENT=production` lleva el centinela `PENDIENTE_CONFIGURAR`; antes el error llegaba al final, con `index.html` ya reescrito.
  - *T5 Alertas*: `supabase/functions/paddle-webhook/alertas.ts` — `alertar({clave, detalle})` con log estructurado + `POST` JSON a `ALERTAS_WEBHOOK_URL` (secreto opcional de Supabase, documentado en `docs/paddle-integration.md` §8 y `supabase/functions/.env.example`), deduplicación de 1 h por clave+`event_id`, filtro de claves con pinta de secreto, `POST` con tope de 2.5 s, URL del destino tachada en los logs y garantía de no lanzar. Se dispara antes de cada 500 y cuando la llamada al RPC lanza. Probado en Node con type stripping (`tests/js/test_alertas_runtime.js`).
  - *T7 Conversión*: evento GA4 `purchase` (`value` = `PADDLE_PRICE_AMOUNT_USD` o el anual, `currency` USD, `items`) cuando `pxPollPro` confirma la suscripción — nunca al abrir el checkout, y solo si este navegador abrió el checkout (marca `AI_SDLC_checkout_plan`, que se consume); se limpia `?checkout=success` para no contarla dos veces. Las CTAs a lionsystems.com.mx (landing, precios y pie) llevan `utm_source`, `utm_medium` y `utm_product=ai-sdlc-pro` desde `LIONSYSTEMS_*_CTA_URL`.
  - Pruebas: `tests/test_cobro_transversal.py` (identidad, encargados, impuestos, coherencia de precio, script de smoke ejecutado de verdad contra `file://`, salida no-cero del build, Edge Function, workflow) y bloque `purchase` en `tests/js/test_precios_runtime.js`.
- **Programa Fundador — mecanismo de precio congelado resuelto e infraestructura del contador (decisión 2026-08-09)**: se verificó que el "precio congelado de por vida" no requiere código de cobro — en Paddle Billing los cambios de precio solo afectan suscripciones nuevas (grandfathering por defecto); al terminar el piloto se crea un price nuevo y se actualiza `PADDLE_PRICE_ID`, sin migrar jamás a la cohorte fundadora. Decisión de producto "a": los suscriptores 51+ previos a la subida también conservan su precio (default de Paddle, más generoso que lo prometido, cero churn inducido). Lo que sí faltaba y se implementó: `subscriptions.created_at` (orden de llegada de la cohorte, fijado al primer insert) y el RPC público de solo-agregado `founding_spots_left()` (`supabase/migrations/20260809_founding_members.sql`, también en el `subscriptions.sql` base para instalaciones nuevas), más el banner Fundador en `/precios` (`build.py`) — oculto por defecto y fail-closed: solo aparece con lugares reales devueltos por el RPC y checkout de Paddle configurado, nunca con números inventados. Un lugar se consume al crearse la suscripción y no se libera al cancelar. Actualizados `docs/marketing/early-adopters-program.md` (mecanismo y checklist), `docs/paddle-integration.md` (paso de migración) y `docs/STRATEGY.md` (decisión registrada + ítem 13).

### Changed
- **Términos, reembolsos y precios cubren el plan anual (issue #236)**: cuando `PADDLE_PRICE_ID_ANNUAL` está configurado, `terminos.html` declara el precio anual (cobrado por adelantado), la renovación cada año y que al cancelar se conserva el acceso hasta el fin del año pagado; `reembolsos.html` aclara que los 14 días aplican igual al anual (devolución del pago anual completo) y que pasada la ventana no se prorratea el periodo en curso, sea mes o año; el pie de `precios.html` deja de decir «se renueva mensualmente». Paridad ES/EN. Las tres páginas emiten `<meta name="precio-anual-usd">` y `scripts/verificar-precio-publicado.sh` la compara en las tres (antes solo en `precios.html`). Sin plan anual el HTML generado es idéntico al anterior. Pruebas en `tests/test_cobro_transversal.py`.
- **Los documentos vivos dejan de hardcodear "$1 USD/mes" como precio vigente**: al activar el banner del Programa Fundador en producción se detectó que la prosa de `docs/STRATEGY.md`, `docs/requirements/BusinessRules.md` (MR-02/MR-09), `docs/paddle-integration.md`, `README.md`, `docs/gumroad-listing.md`, el `LEEME` del pack (`build_gumroad_pack.py`) y los materiales de campaña (`early-adopters-program.md`, `outreach-ctos.md`) seguía citando $1 USD/mes, mientras el sitio en producción cobra y publica $9 USD/mes (ancla $19) desde `PADDLE_PRICE_AMOUNT_USD` — el mismo defecto de precio-en-prosa que ya se había corregido dentro de `build.py`. Ahora la prosa apunta a `/precios` como fuente de verdad (citando $9 solo con fecha "al 2026-08-09" donde el copy necesita un número, con instrucción explícita de verificar contra la página antes de publicar), y las menciones históricas de $1 quedan marcadas como históricas ("entonces"). Ningún cambio en el sitio generado: el monto ya derivaba de la configuración.
- **Precisión de la escala de autonomía en materiales de marketing**: `docs/marketing/dev-to-article.md` y el post 3.2 de `docs/marketing/linkedin-posts.md` parafraseaban A2 como "ejecutar cambios acotados de bajo riesgo" y A3 como "ejecución con supervisión mínima", cuando la escala canónica de `00-framework.md` define A2 = Ejecutar controlado (editar/validar solo en workspace o rama aislada) y A3 = Publicar (commit, push, PR o despliegue, con aprobación explícita o política preautorizada). Corregidos ambos para citar la escala real antes de su publicación — el público objetivo es técnico y puede verificar contra el catálogo.
- **Gumroad ratificado como canal de adquisición (decisión 2026-08-09)**: se restaura `docs/gumroad-listing.md` (archivado el 2026-08-02) con el material de publicación actualizado al modelo vigente — "pay what you want" con mínimo $0, conteo corregido a 112 prompts, descripción que declara explícitamente que el contenido es el mismo disponible gratis en el sitio (se vende la copia offline organizada y el apoyo al proyecto, no exclusividad). La decisión queda registrada en `docs/STRATEGY.md` ("Decisiones registradas" + ítem 8 del Sprint 2 + sección "Canal alternativo") y MR-04 en `docs/requirements/BusinessRules.md` se actualiza en consecuencia: Gumroad es adquisición, no ingreso, y la publicación es manual del propietario (no hay API de Gumroad sin sus credenciales). El .zip se regenera con `build_gumroad_pack.py`, sin cambios en el script.
- **"Ruta rápida — riesgo bajo" en 8 prompts de diseño/planificación**: el preámbulo obligatorio del framework (`00-framework.md`) ya decía "diseña lo necesario... no generes artefactos ceremoniales que no aporten a la tarea", pero los prompts más pesados de la cadena (`00-D-01` a `00-D-05`, `04-01-diseno-solucion`, `05-01-plan-implementacion`, `05-02-riesgos-implementacion`) trataban el documento completo del prompt anterior como precondición dura sin importar el riesgo real del cambio — contradiciendo su propio principio. Se agregó una nota breve y consistente a cada uno (ES/EN) dando permiso explícito de resumir el resultado en un párrafo corto o una lista de 3-5 puntos para cambios de riesgo bajo, reservando el documento/proceso completo para cambios de riesgo medio/alto. No cambia el contrato editorial de ningún prompt (mismo tipo, riesgo y autonomía declarados) — solo hace explícito, dentro de cada prompt pesado, el permiso que el framework ya otorgaba mediante `12-orquestador` y su propio preámbulo.
- **Fusión de 4 prompts del clúster de revisión pre-merge en uno solo (115 → 112 prompts)**: mismo reporte de uso real que motivó el rediseño de `06-03` — `08-01-revision-estatica`, `08-02-cumplimiento-requerimiento`, `09-01-integracion-ramas` y `09-02-monitoreo-ci` eran 4 prompts de solo lectura (A0/A1), evaluados en el mismo momento real de trabajo (revisar un PR antes de mergear), repartidos en 4 documentos distintos sin necesidad — el mismo criterio de "bloque sin dependencia" aplicado a la ejecución de tareas aplica también al **catálogo**: si 4 evaluaciones no dependen entre sí y ocurren en el mismo momento, deben vivir en un solo prompt, no cuatro. Se fusionaron en `08-01-revision-completa-pr` (ES/EN), que entrega en una sola pasada: calidad estática, cumplimiento de requerimiento, riesgo de integración de ramas y estado de CI, con un veredicto único "listo para merge: sí/no/condicional". **Ruptura deliberada de IDs**: los 3 archivos eliminados dejan de existir — cualquier integración externa (vía servidor MCP u otro consumidor) que referenciara esos IDs por nombre debe migrar a `08-01-revision-completa-pr`. Actualizadas todas las referencias cruzadas "siguiente prompt recomendado" en `02-07`, `06-02`, `07-12`, `08-04`, `09-04` y el índice de `00-framework.md`; podados de `TOKEN_REGISTRY` en `build.py` los 2 alias (`PR OR INTEGRATION BRANCH`, `RUTAS DE ARCHIVOS MODIFICADOS`) que solo se usaban en los prompts fusionados. Actualizado el conteo de 115→112 en `README.md`, `docs/STRATEGY.md`, `docs/marketing/*.md`, `mcp-server/README.md` y `mcp-server/package.json`; las 4 menciones de "115" antes hardcodeadas en `build.py` (meta description y copy de `/precios`) ahora leen `TOTAL_PROMPTS` dinámicamente para no volver a quedar obsoletas.
- `06-03-coordinacion-programa-multiagente` (ES/EN): rediseñado el patrón de asignación de trabajo tras reporte de uso real de que el avance por ciclo era mínimo — la unidad de asignación deja de ser la actividad individual y pasa a ser el **bloque** de actividades sin dependencia entre sí, sin necesidad de revisión intermedia y sin superposición de archivo/módulo; se genera un solo prompt por agente por bloque, no uno por actividad aislada. Se agregó advertencia explícita de "cuándo NO usarlo" (un solo agente trabajando secuencialmente, sin flota real que coordinar) para evitar pagar el costo de coordinación sin el beneficio de paralelismo real. El paso de reemisión del plan ahora abre con un resumen de "Avance de este ciclo" antes del plan completo, para que el progreso real sea visible de inmediato en vez de quedar enterrado en la tabla completa.

### Added
- Materiales Sprint 4 (issues #13, #14): `docs/marketing/outreach-ctos.md` (plantillas de mensaje directo para CTOs/Tech Leads en LinkedIn, criterio de búsqueda de prospectos, sin lista de nombres inventada) y `docs/marketing/early-adopters-program.md` (programa "Fundador": congela el precio Individual vigente $1 USD/mes de por vida para los primeros 50 Pro, en vez del precio desactualizado del issue original que contradecía `/precios`). Ambos documentan explícitamente qué falta de decisión/implementación humana antes de anunciarse (mecanismo técnico de precio por cohorte en Paddle, lista real de prospectos).
- Materiales de lanzamiento Sprint 3 (issues #10, #11, #12): `docs/marketing/linkedin-posts.md` (3 plantillas + 6 posts redactados: caso de uso, antes/después de prompt, tip multi-agente), `docs/marketing/dev-to-article.md` (artículo técnico completo listo para Dev.to/Hashnode, keywords SEO de `docs/STRATEGY.md`) y `docs/marketing/producthunt-launch.md` (tagline, descripción, comentario de apertura y checklist de lanzamiento). `docs/marketing/assets/` incluye 3 capturas reales de la app (Playwright contra el build local) reutilizadas en los tres materiales. Ningún contenido se publicó automáticamente — Dev.to/Hashnode, LinkedIn y ProductHunt no ofrecen publicación sin las credenciales de la cuenta del propietario; queda pendiente la publicación manual.
- `build_gumroad_pack.py` (issue #9): script que empaqueta el catálogo completo (115 prompts ES+EN + framework de contexto multi-agente) en `dist/ai-sdlc-pro-pack-completo.zip`, listo para subir manualmente a Gumroad — reutiliza el mismo filtro de prompts "reales" que `count_prompts()` en `build.py`. `docs/gumroad-listing.md` documenta el texto de listado (título, precio $499 MXN, descripción) y el checklist de publicación manual; la descripción declara explícitamente que el contenido es el mismo disponible gratis en el sitio (repositorio público, mismo criterio de honestidad ya aplicado al muro Free/Pro de la plataforma en #7) — lo que se vende es la copia offline organizada, no exclusividad de contenido.

### Changed
- Rediseño del muro Free/Pro (issue #7, "Opción B"): al confirmar que el repositorio es **público** (el texto de los 115 prompts ya es legible por cualquiera en GitHub o vía el servidor MCP sin autenticación), el gate dejó de aplicarse a la **copia de prompts** — ahora siempre gratis e ilimitada, con o sin sesión — y pasó a aplicarse a la **plataforma**: crear un 2do proyecto (o duplicar uno existente) y guardar personalización (`custom_additions`)/resultados de IA (`ai_output`) con contenido no vacío requieren sesión + prueba Pro activa o suscripción. El primer proyecto (variables, checklist de progreso, modo guiado) sigue siendo gratis para siempre sin cuenta. Sin cambios de esquema en Supabase — reutiliza `check_trial_status()`/`submit_feedback_and_renew()` existentes; `check_anon_usage()`/`anon_usage` quedan sin uso. Actualizados `docs/STRATEGY.md`, `docs/trial-gate-setup.md`, `README.md`, la página `/precios` y la sección legal de `terminos.html` para reflejar el nuevo modelo.

## [1.10.0] — 2026-07-30

### Added
- `17-08-retrospectiva-equipo-sprint` (114 → 115 prompts): retrospectiva de proceso de equipo al cierre de cada sprint/iteración — seguimiento real de las acciones de mejora de la retrospectiva anterior (completada/parcial/no iniciada, con evidencia), qué funcionó y qué no según lo reportado por el equipo, patrones recurrentes citados contra retrospectivas anteriores, y acciones de mejora priorizadas con responsable y criterio de verificación. Distinto de `11-07-sre-postmortem-runbook` (post-mortem de un solo incidente técnico), `17-07-revision-exito-post-lanzamiento` (KPIs de negocio, no proceso de equipo) y `14-02-psp-tsp-metricas-calidad` (métricas individuales, no discusión cualitativa de equipo). `00-B-04-metodologia-framework` ahora lo recomienda como siguiente paso al cierre del primer sprint, cerrando el enlace faltante entre definir la ceremonia y ejecutarla.
- `11-15-plan-recuperacion-desastres-continuidad` (113 → 114 prompts): plan de recuperación ante desastres y continuidad de negocio (DR/BCP) — validación de RTO/RPO objetivo vs. capacidad real, secuencia de recuperación de dependencias críticas, procedimiento de failover, cadencia de pruebas de backup-restore y criterios de activación/failback. Distinto de `11-04-incident-response` (incidente ya en curso de alcance acotado) y de `11-09-runbook-rollback` (reversión de un solo despliegue reciente) — cierra la última brecha real detectada en una nueva ronda de auditoría de completitud tras el cierre de #137-#141.
- Seis prompts nuevos cerrando la auditoría final de completitud de la biblioteca (107 → 113 prompts): `00-D-05-viabilidad-business-case` (estudio de viabilidad y business case previo al Project Charter — técnica, económica, operativa y legal/regulatoria, con recomendación go/no-go), `02-07-matriz-trazabilidad-requerimientos` (matriz de trazabilidad agregada de todo el proyecto, requerimiento → diseño → implementación → prueba, distinta del cumplimiento por issue de `08-02`), `13-09-dpia-privacidad-datos` (evaluación de impacto de privacidad de datos, base legal, derechos del titular y retención, distinta del threat modeling de seguridad de `13-04`), `10-05-documentacion-api-publica` (documentación de referencia para desarrolladores externos, distinta del diseño de contrato de `04-06` y de la documentación técnica interna de `10-01`), `10-06-materiales-capacitacion-rollout` (materiales de capacitación y plan de rollout para usuarios finales, distinto del onboarding técnico interno de `17-01`), y `17-07-revision-exito-post-lanzamiento` (revisión de realización de beneficios contra los KPIs del Project Charter, semanas/meses después del lanzamiento, distinta del postmortem de incidentes de `11-07` y del reporte de estado en vivo de `17-06`).
- Fase 4 (final) de la capa de gestión de proyecto (issue #138): modo guiado / ruta de proyecto. Nuevo modal ("🧭" junto al selector de proyecto) que recorre paso a paso el orden curado del framework (00-D → 01 → 02 → ... → 17, el mismo en que ya se generan las secciones) con botones Anterior/Siguiente, un atajo "Ir al primero no usado" para retomar donde se quedó, y el estado de uso (✓) de cada paso tomado de la Fase 1. Decisión de diseño documentada: la ruta NO deriva un orden del grafo de "siguiente prompt recomendado" (puede tener ramas o ciclos, ej. el enrutamiento dinámico de `12-orquestador`, sin un único "siguiente" sin una heurística arbitraria) — ese enlace sigue disponible como atajo paralelo dentro del modal ⓘ de cada prompt. Cierra el backlog completo de gestión de proyecto abierto en #137-#140.
- Fases 2 y 3 de la capa de gestión de proyecto (issues #137, #140): personalización por proyecto y guardado de resultados de IA. En el modal ⓘ de cada prompt, dos campos nuevos de texto libre por (proyecto, prompt): "Adiciones personalizadas" (#137, `custom_additions`), que se anexan al final del prompt ya resuelto **solo al copiarlo** — nunca modifican el texto canónico del prompt en el repositorio; y "Resultado de la IA para este proyecto" (#140, `ai_output`), almacenamiento puro de lo que el usuario pega tras ejecutar el prompt en su agente — la herramienta nunca invoca ningún modelo de IA. Ambos con el mismo patrón de auto-guardado (`localStorage` + sync a Supabase con sesión) y sin pisarse entre sí ni con el estado de progreso de la Fase 1. Export/import de proyectos sube a `ai_sdlc_export_version: 2` para incluir este estado; exports v1 previos se siguen importando sin cambios.
- Fase 1 de la capa de gestión de proyecto (issue #139): checklist de progreso por proyecto. Cada copia de un prompt marca automáticamente `used_at` (primera vez únicamente, no se pisa en copias repetidas) en `project_prompt_state`; el panel de variables muestra una barra de progreso agregada ("X / 107 prompts usados en este proyecto") y el modal de información ⓘ de cada prompt muestra su estado de uso en el proyecto activo con un botón para marcar/desmarcar manualmente (por si el prompt se ejecutó fuera de la herramienta). Sincroniza con Supabase solo si hay sesión, mismo patrón fire-and-forget que `trackPromptCopy()`; funciona igual en modo anónimo con `localStorage`. Base para el modo guiado (#138), que reutilizará este mismo estado.
- Fase 0 de la capa de gestión de proyecto (issues #137, #138, #139, #140): nueva tabla `project_prompt_state` (`supabase/project_prompt_state.sql`) con estado por (proyecto, prompt) — `used_at` para el checklist de progreso (#139), `custom_additions` para personalización aditiva sin tocar el prompt canónico (#137), `ai_output` para guardar resultados de IA pegados manualmente (#140). RLS por relación indirecta con `projects.user_id` (esta tabla no tiene columna `user_id` propia). Sin cambios de UI todavía — es solo el esquema base; requiere ejecutarse una vez en el SQL Editor de Supabase, igual que `schema.sql`/`trial_gate.sql`/`subscriptions.sql`.
- `11-14-migracion-cutover-plataforma` (106 → 107 prompts): plan de migración y cutover de un sistema/plataforma/stack antiguo a uno nuevo (estrategia de datos big-bang vs. incremental, dual-write, verificación de consistencia, cutover progresivo con rollback por etapa). Cierra el hueco entre el diseño de arquitectura (`00-D-02`/`04-01`) y el decomiso del sistema origen (`11-11`), y es distinto de `08-05` que solo revisa la seguridad de un cambio de esquema de BD ya escrito. Issue #141.
- Cuatro prompts nuevos para cerrar brechas adicionales de cobertura del ciclo de vida del proyecto (102 → 106 prompts), detectadas en una segunda pasada de auditoría más allá de las 9 categorías originales: `00-D-04-registro-riesgos-proyecto` (registro de riesgos de todo el proyecto en formato RAID — riesgos, supuestos, incidentes y dependencias — distinto del análisis de riesgos por feature de `05-02`), `04-06-diseno-contrato-api` (diseño de contrato de API nueva desde cero: catálogo de endpoints con esquemas de request/response y matriz de errores, distinto de `04-05` que solo versiona/depreca una API ya existente), `04-07-diseno-modelo-datos` (diseño detallado de esquema de base de datos: entidades, relaciones, normalización e índices justificados por patrón de consulta, distinto del esbozo de alto nivel de `00-D-02` y de la revisión de seguridad de migraciones de `08-05`), y `07-15-plan-maestro-pruebas` (estrategia de QA de todo el proyecto: niveles de prueba, cobertura objetivo, criterios de entrada/salida, distinto de la detección de stack de `07-00` y del diseño por tipo de prueba de `07-01`-`07-14`).
- Dos prompts nuevos para cerrar brechas de cobertura del ciclo de vida del proyecto (100 → 102 prompts): `02-06-requerimientos-no-funcionales` (catálogo de RNF — rendimiento, disponibilidad, escalabilidad, seguridad, usabilidad, mantenibilidad, portabilidad y compliance — con umbral medible y método de verificación por requerimiento) y `00-D-03-plan-trabajo-proyecto` (plan de trabajo de todo el proyecto: EDT/WBS, estimación, dependencias, cronograma con ruta crítica y asignación de recursos, distinto del plan de implementación por feature de `05-01`).
- Muro de registro + prueba de 1 semana + renovación por feedback: un visitante anónimo puede copiar 10 prompts libremente (contados por IP en Supabase, no por `localStorage`, acumulados de por vida); al 11vo intento se exige iniciar sesión con GitHub, lo que activa 1 semana de acceso completo. Al vencer, se bloquea la copia hasta enviar una breve retroalimentación (calificación 1-5 + comentario), que renueva otra semana al instante. Fail-open ante cualquier error de red o de configuración pendiente — nunca bloquea a un usuario real por una falla transitoria. Ver `docs/trial-gate-setup.md` y `supabase/trial_gate.sql`. (Nota: el modelo original de esta sección, aún sin desplegar entonces, era de 2 copias / 1 mes; se ajustó a 10 copias / 1 semana antes del piloto, para tener un ciclo de retroalimentación más frecuente.)
- Página `/precios.html`: explica el periodo de prueba vigente (10 copias gratis, 1 semana con registro, renovable por feedback) sin comprometerse a precios fijos todavía — los planes de pago se decidirán con datos reales del piloto.
- Suscripción de pago vía Paddle Billing ($1 USD/mes introductorio): un usuario logueado puede suscribirse desde `/precios.html`; una Supabase Edge Function (`supabase/functions/paddle-webhook/`) recibe y verifica la firma HMAC del webhook de Paddle y actualiza la tabla `subscriptions` (RLS sin políticas de escritura de cliente, mismo patrón que `user_trial`). `check_trial_status()` revisa suscripción activa antes que el estado de la prueba gratuita, dando acceso ilimitado sin tocar el código del cliente. Desplegado automáticamente vía CI (job `deploy-supabase-function`). Ver `docs/paddle-integration.md`.
- Indicador de administrador "prompts más copiados": nueva tabla `prompt_copy_stats` y función `track_prompt_copy()` (security definer, sin políticas de cliente) que registra qué prompts se copian más, sin afectar el flujo de copiado (fire-and-forget). Alimenta el criterio de activación de la Fase 2 (issue #7: gate Free/Pro por prompt, aún no implementada). Ver `supabase/prompt_copy_stats.sql`.
- Registro de usuarios opcional vía Supabase Auth + GitHub OAuth, sin backend propio: sincroniza proyectos/variables entre dispositivos para quien inicia sesión, mientras el uso anónimo con `localStorage` sigue funcionando exactamente igual. Configurado y activo en producción (ver `docs/auth-setup.md` y `supabase/schema.sql`); si `SUPABASE_URL`/`SUPABASE_ANON_KEY` volvieran al centinela `PENDIENTE_CONFIGURAR`, la función queda inerte de nuevo sin ninguna petición de red nueva.
- Panel de variables: amplía los catálogos de compliance y metodología, permite selección múltiple y admite valores personalizados mediante “Otro”.
- Panel de variables: agrega `Workspace / subproyecto`, `Estándar / compliance`, `Documentos a revisar` y `Nivel de profundidad`.
- Panel de variables: agrega `Entrada principal`, `Objetivo específico` y `Responsable / assignee`, con migración automática de proyectos guardados.
- Panel de variables: agrega asignaciones adicionales `TOKEN=valor` para configurar placeholders específicos sin soporte canónico.
- Copiado: detecta placeholders pendientes y muestra una advertencia sin bloquear la copia.
- Pruebas de contrato para evitar campos sin UI, alias ambiguos y regresiones en prompts de triage y análisis de requerimientos.

### Fixed
- `resolvePrompt()`: corrige doble sustitución cruzada entre variables — si el valor de un campo contenía literalmente el placeholder de otro campo procesado después (ej. `repositorio = "mi-repo [STACK]"`), ese texto recién insertado volvía a sustituirse, corrompiendo silenciosamente el valor del usuario. La sustitución ahora ocurre en una sola pasada de regex sobre el texto original, nunca sobre texto ya sustituido.
- `resolvePrompt()`: corrige un falso bloqueo de "placeholder obligatorio sin resolver" cuando un campo requerido se llenaba con un valor idéntico a su propio token (ej. `entrada = "[ENTRADA PRINCIPAL]"`) — la detección de placeholders sin resolver para campos conocidos ahora se basa en si el campo quedó vacío, no en re-escanear el texto ya sustituido.
- Panel de variables: al borrar el proyecto **activo**, el panel ahora se resincroniza con el proyecto sobreviviente (`syncPanelToProject()`) — antes seguía mostrando los valores del proyecto recién eliminado, y editar cualquier campo después sobrescribía silenciosamente las variables del proyecto que sí sobrevivió.
- GitHub Pages: agrega `404.html` (copia de `index.html`) al artefacto publicado — el botón principal de la landing (`href="/app"`, ruteo client-side) devolvía un 404 real de GitHub Pages por falta de rewrite, aunque funcionaba correctamente en producción (GCP/Nginx con `try_files`).
- Modal de modo guiado (🧭): ahora cierra con Escape y con clic fuera del modal, igual que el resto de los overlays — quedó fuera de ambos mecanismos al agregarse después de que se escribiera ese código compartido.
- Barra flotante de multi-select (`.ms-bar`): ya no se corta en los bordes en viewports móviles (~375px) — el contador de seleccionados y el botón "Limpiar selección" quedaban inalcanzables.
- Onboarding: el paso 5 (captura de email) ahora es bilingüe ES/EN — antes era el único paso solo en español, rompiendo la paridad justo en el paso más accionable del wizard.
- Selector de nivel de autonomía y chips de filtro A0-A3: el selector de variables ahora antepone el código (`A0 — solo análisis`, etc.) y los chips de filtro tienen un `title` explicando cada código — antes solo se explicaban una vez en el modal de onboarding, sin forma de consultarlos después.
- Modal de gestión de proyectos: el botón de eliminar ahora tiene color distintivo en reposo (antes solo cambiaba de color al pasar el mouse encima, igual que las demás acciones no destructivas).
- Panel de variables: muestra opciones explícitas de compliance y alinea las etiquetas de objetivo puntual y profundidad con la fórmula del framework.
- Framework `00`: usa tokens configurables independientes y evita reutilizar `tipo de proyecto` como workspace o `componentes` como documentos.
- `02-02` Análisis técnico profundo: elimina contenido duplicado y corrige la referencia del diseño de solución de `02-04` a `04-01`.
- Refuerza el análisis de código existente con preflight Git, alcance explícito, evidencia trazable, flujo por capas, contratos, datos, seguridad, observabilidad, pruebas y riesgos.
- Mantiene paridad funcional entre las versiones en español e inglés y regenera `index.html`.
- Variables: evita sustituciones semánticamente incorrectas de tokens genéricos como `[NOMBRE]`, `[TIPO]`, `[NIVEL]`, `[SEVERIDAD]` e `[INDICAR]`.
- Copiado: conserva el módulo configurado por el usuario en lugar de sobrescribirlo siempre con el título del prompt.
- Prompts `02-04` y `02-05`: normaliza sus entradas a variables configurables desde la interfaz.
- Multi-select: la selección por sección y el contador ya no duplican los prompts. Cada prompt renderiza una card ES y otra EN (ocultas por CSS) con el mismo `data-pid`; ahora la selección se acota al idioma visible y el copiado deduplica por `pid`, evitando que "seleccionar toda la sección" copie cada prompt dos veces y deje el checkbox de sección atascado en estado indeterminado.
- Copiado: la advertencia de placeholders pendientes ahora también detecta alias que empiezan en minúscula (p. ej. `[ej. Python + FastAPI + PostgreSQL / ...]`, `[frontend SPA / API REST / ...]`), que el regex previo (exigía mayúscula inicial) dejaba pasar sin aviso.
- Índice del framework `00-framework.md` / `00-framework.en.md`: se completa con los 10 prompts faltantes en ES (`07-12`, `08-04`, `11-07`, `11-08`, secciones 14 y 15, `02-05`) y se reconstruye el índice EN, que omitía 30 prompts (secciones 13, 14, 15, `00-D` y varios de 07/10/11). Ambos catálogos listan ahora los 75 prompts.
- `README.md`: corrige el conteo (64 → 75 prompts, 17 → 19 grupos), agrega las secciones 14 y 15 a la tabla, actualiza los conteos de las secciones 02/07/08/11 y el tamaño del artefacto `index.html`.

## [1.9.2] — 2026-04-22

### Changed
- UX/UI: nuevo acceso flotante de **Variables rápidas** para editar las variables más usadas sin regresar al inicio del scroll
- `build.py`: sincronización bidireccional entre panel completo y acceso rápido, manteniendo el contrato actual basado en `localStorage`
- `build.py`: el CTA del panel cambia de **“Aplicar al copiar”** a **“Listo”** para reflejar que las variables ya se guardan automáticamente

## [1.9.1] — 2026-04-22

### Added
- **2 nuevos prompts — Triage de backlog GitHub Issues** (1 tema × ES+EN):
  - `02-04` — Triage y planificación de backlog de GitHub Issues: análisis de issues filtrados por componente, responsable, label o estatus pendiente; normalización, categorización, priorización, dependencias, riesgos y plan de atención con tareas, responsables y entregables
- Ejemplos de entrada listos para usar con `gh issue list` y con exportaciones JSON/CSV/tabla de issues

### Changed
- `README.md`: conteo actualizado a **64 prompts / 17 grupos** (antes 63/17)
- `README.md`: sección `02` actualizada para reflejar el nuevo prompt de triage de backlog
- `00-framework.md` y `00-framework.en.md`: índice actualizado con la entrada `02-04`

## [1.9.0] — 2026-04-19

### Added
- **4 nuevos prompts — Priority 4: Definición de proyecto (sección 00-D)** (2 temas × ES+EN):
  - `00-D-01` — Project Charter: documento fundacional del proyecto — objetivos SMART, alcance IN/OUT, stakeholders, entregables con criterios de aceptación, hitos, presupuesto, riesgos iniciales, modelo de gobierno y firmas
  - `00-D-02` — Stack y Arquitectura Inicial: selección justificada de tecnologías por capa, topología de infraestructura con diagrama Mermaid C4, patrones arquitectónicos, modelo de datos, seguridad por diseño, estrategia de escalabilidad/resiliencia, deuda técnica anticipada y plan de evolución
- Todos los prompts incluyen versión bilingüe (ES + EN)
- `00-framework.md` actualizado con sección `── DEFINICIÓN DE PROYECTO (00-D)` y entradas 00-D-01, 00-D-02

## [1.8.0] — 2026-04-19

### Added
- **6 nuevos prompts — Priority 3: Observabilidad, Performance en producción, Patch Management** (3 temas × ES+EN):
  - `10-04` — Observabilidad / Instrumentación: pilares RED+USE métricas, logs estructurados, trazas distribuidas, SLOs con error budget, alertas accionables, diseño de dashboards y stack OpenTelemetry
  - `11-05` — Performance en producción: diagnóstico por capa (app/BD/caché/red), análisis de trazas y logs, profiling seguro, plan de optimización priorizado (tabla PERF-XXX), mejoras estructurales
  - `11-06` — Gestión de parches y actualizaciones: inventario por gestor de paquetes/contenedores/SO, matriz de prioridad semver × categoría, plan de aplicación por entorno con rollback, auditoría y automatización preventiva (Dependabot/Renovate)
- Todos los prompts incluyen versión bilingüe (ES + EN)
- `00-framework.md` actualizado con 10-04, 11-05, 11-06

## [1.7.0] — 2026-04-19

### Added
- **8 nuevos prompts — Priority 2: DAST, Pentesting, Secrets, Performance** (4 temas × ES+EN):
  - `13-05` — DAST / Análisis Dinámico de Seguridad: superficie de ataque, transporte TLS, autenticación/sesión, inyección, control de acceso, exposición de información
  - `13-06` — Ethical Hacking / Pentesting: alcance y reglas de compromiso, reconocimiento OSINT, explotación controlada, cadenas de ataque, informe técnico + resumen ejecutivo
  - `13-08` — Gestión de Secretos y Credenciales: detección en código/historial/CI-CD, clasificación, evaluación de prácticas, plan de remediación, política de rotación
  - `07-11` — Implementación de pruebas de performance: scripts ejecutables k6/Locust/JMeter/Artillery para load/stress/spike/soak/benchmark con thresholds codificados e integración CI/CD
- Todos los prompts incluyen versión bilingüe (ES + EN)
- `00-framework.md` actualizado con 07-11, 13-05, 13-06, 13-08

## [1.6.0] — 2026-04-19

### Added
- **5 nuevos prompts — Sección 13: Seguridad y DevSecOps** (nueva sección AppSec — Priority 1):
  - `13-01` — SAST / Análisis estático de seguridad de código: revisión OWASP Top 10, herramientas recomendadas por lenguaje, tabla de hallazgos con CVSS
  - `13-02` — SCA / Análisis de composición de software: inventario de dependencias, CVEs, riesgos de licencia, cadena de suministro
  - `13-03` — Revisión Secure SDLC: checklist OWASP SAMM / NIST SSDF / MS SDL por fase del ciclo de desarrollo
  - `13-04` — Modelado de amenazas — STRIDE: DFD, árbol de ataques, tabla de amenazas con vector CVSS y mitigación
  - `13-07` — Gestión de vulnerabilidades y CVEs: triage, puntuación CVSS v3.1, análisis de explotabilidad (KEV/EPSS), backlog de seguridad, métricas MTTD/MTTR
- Nueva sección `13` registrada en `build.py` (SECTION_META, SECTION_LABEL, SECTION_COLOR, ICON_PATH)
- Todos los prompts incluyen versión bilingüe (ES + EN)

## [1.5.0] — 2026-04-18

### Added
- **5 nuevos prompts — Fase 7: Implementación de pruebas** (ciclo SDLC completo):
  - `07-00` — Detección de stack de pruebas: genera perfil reutilizable del framework de pruebas del proyecto (frameworks, convenciones, CI/CD, estado actual)
  - `07-07` — Implementación de pruebas unitarias: genera código ejecutable AAA a partir del diseño `07-01`
  - `07-08` — Implementación de pruebas de integración: genera código ejecutable con fixtures/containers a partir del diseño `07-02`
  - `07-09` — Implementación de pruebas E2E: genera scripts automatizados (Playwright/Cypress/Selenium) a partir del diseño `07-03`
  - `07-10` — Implementación de smoke tests: genera script ejecutable en pipeline (< 15 min) a partir del diseño `07-04`
- Todos los prompts incluyen versión bilingüe (ES + EN)
- Prompts `07-07` al `07-10` referencian obligatoriamente el perfil de `07-00` como contexto previo

### Changed
- `00-framework.md`: índice actualizado con entradas 7.0 — 7.10 (5 nuevas filas)
- `README.md`: conteo actualizado a **49 prompts / 15 grupos** (antes 44/15)

### Notes
- Los prompts `07-01` al `07-04` (diseño de pruebas) permanecen sin cambios
- El grupo 07-Pruebas ahora cubre el ciclo completo: Diseño → Detección de stack → Implementación
- Flujo recomendado: `07-00` (una vez por proyecto) → `07-0x` Diseño → `07-0x+6` Implementación

---

## [1.4.0] — 2026-04-11

### Added
- **Onboarding guiado**: welcome banner + overlay de bienvenida con guía de primeros pasos (pasos 1-4)
  - Dismissable — se guarda en `localStorage` (`AI_SDLC_v1_onboarded`)
  - Responsive: adaptado para móvil/tablet
- **4 nuevos prompts**:
  - `04-04` — Architecture Decision Records (ADR) con plantilla numerada ADR-NNN
  - `07-06` — Pruebas de performance/carga (load, stress, spike, soak) + scripts k6
  - `09-04` — Promotion checklist: dev → staging → prod con go/no-go y rollback
  - `11-04` — Runbook de incident response SEV1-4, escalación, post-mortem blameless
- **Pipeline CI/CD dual** en `.github/workflows/deploy.yml`:
  - Job `build`: Python 3.11 + QA gate (`verify_clean.py`) + artefacto compartido
  - Job `deploy-pages`: GitHub Pages (ambiente de staging/pruebas)
  - Job `deploy-gcp`: Producción GCP vía SSH/SCP (requiere secrets `GCP_SSH_KEY`, `GCP_HOST`, `GCP_USER`, `GCP_PORT`)
  - `concurrency: deploy-main` — previene deploys paralelos

### Fixed
- 6 bugs en `renderProjectsModal()` / sincronización JS↔HTML del onboarding
- CSS: clases del onboarding alineadas con estructura HTML

### Changed
- README: conteo actualizado a **45 prompts / 15 grupos** (antes 33/12)
- README: sección de funcionalidades actualizada con 12 variables de panel y onboarding
- `00-framework.md`: índice actualizado con 4 nuevas entradas

---

## [1.3.0] — 2026-04-10

### Added
- Panel de variables extendido con campos adicionales: **stack tecnológico** y **configuración de agentes IA**
  - Campos nuevos integrados en el sistema de proyectos (`AI_SDLC_v1_projects`)
  - Variables disponibles para sustitución en prompts de la sección 00-B y 00-C
- `verify_clean.py` integrado al pipeline CI como QA gate (step "Validate prompts")
  - Ahora emite `sys.exit(1)` ante prompts contaminados — el CI falla correctamente

### Fixed
- `StrictHostKeyChecking=no` → `StrictHostKeyChecking=accept-new` en `deploy-to-gcp.sh` (3 ocurrencias) — mitigación MITM
- `verify_clean.py` excluido incorrectamente de git tracking — removido de `.gitignore`

---

## [1.2.0] — 2026-04-10

### Added
- **Sistema de Proyectos** (estilo Postman/Codex): múltiples proyectos con sets de variables independientes
  - CRUD completo: crear, renombrar, eliminar, duplicar, establecer como default
  - Quick-switcher `<select>` en la cabecera del panel de variables
  - Modal de gestión de proyectos (botón ⚙)
  - Persistencia en `localStorage` (`AI_SDLC_v1_projects`, `AI_SDLC_v1_active`)
- **Despliegue GCP Producción**: `https://prompts.lionsystems.com.mx`
  - Servidor Nginx 1.22.1 en GCP (`34.51.112.6:2288`)
  - TLS/HTTPS con Let's Encrypt (Certbot, auto-renew — expira 2026-07-10)
  - Security headers: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`
  - HTTP 301 → HTTPS redirect
- `deploy-to-gcp.sh` — script reproducible de re-despliegue manual
- `nginx_prompts.conf` — configuración Nginx versionada en el repositorio

### Fixed
- `SyntaxError: Unexpected string` (línea 151 del JS embebido): `\'` en Python triple-quoted string se consumía como secuencia de escape, generando `''` adyacentes en el JS → todo el JS del sitio dejaba de funcionar. **Fix:** `\'` → `\\'` en 5 líneas de `renderProjectsModal()`.

### Changed
- `getVarValues()` ahora lee desde `getActiveProject().vars` (localStorage) en lugar del DOM
- `clearVars()` ahora limpia sólo `project.vars` del proyecto activo, no los inputs del DOM directamente

---

## [1.1.0] — 2026-04-10

### Added
- Sidebar colapsable (toggle hamburger)
- Diseño responsive para móvil/tablet
- Secciones de framework nuevas:
  - `00-B` — Scaffolding de repositorio
  - `00-C` — Gobernanza multi-agente IA
- `docs/MT-001-publicacion-github-pages.md` — primera memoria técnica (arquitectura GitHub Pages + CI/CD)

### Changed
- Sidebar: navegación con scroll posicional mejorado

---

## [1.0.0] — 2026-04-10

### Added
- **33 prompts** organizados en **12 secciones** del ciclo SDLC:
  - 00-Framework, 01-Arranque, 02-Análisis, 03-Implementación, 04-Pruebas, 05-CI/CD, 06-Integración, 07-Documentación, 08-Incidentes, 09-Orquestador, 10-Remediación
- `build.py` — generador Python → `index.html` autocontenido (sin CDN, sin dependencias externas)
- Panel de variables con 7 campos: `{{REPO}}`, `{{ISSUE}}`, `{{STACK}}`, `{{EQUIPO}}`, `{{PRIORIDAD}}`, `{{MODULO}}`, `{{CONTEXTO}}`
- Botón "Copiar prompt" con sustitución de variables
- Modo multi-selección para copiar varios prompts concatenados
- Barra de búsqueda / filtro de prompts en tiempo real
- Modal ⓘ de información con contexto de uso por prompt
- Campo fórmula en prompts (bloques "Usa el prompt" separados del texto limpio)
- GitHub Pages CI/CD via `.github/workflows/deploy.yml`
- `verify_clean.py` — script de validación: 0 prompts contaminados con marcadores de uso
- `extract_vars.py` — análisis de tokens y variables por sección
