# Pago con correo, sin entrar antes con GitHub

Aprobado por David el 30-nov-2026 («sí, o con Stripe»). Esta página elige la opción y explica cómo funciona.

## Problema

Hasta ahora, «Suscribirme» sin sesión mandaba a GitHub antes de abrir el pago. En la semana del 22 al 29 de noviembre hubo unas 20 IP en `/precios.html` (≈6 con JavaScript), 4 entradas a `/api/auth/login` y 0 pagos. Pedir una cuenta antes de cobrar es fricción, y no todo el que compra prompts tiene GitHub a la mano.

## Opciones

| | **Paddle (actual)** | **Stripe** |
|---|---|---|
| Qué ya existe en el código | Checkout Paddle.js en `precios.html`, webhook con firma HMAC e idempotencia por `event_id` (`backend/src/routes/webhooks/paddle.ts`, `apply_paddle_subscription_event`), precios mensual y anual configurados, compra real verificada el 31-oct (compra, reembolso y cancelación). | Nada en este repo. Otras apps de Lion Systems (CotizaAI, WebAudit, Form2PDF) sí cobran con Stripe, pero no comparten código con este backend. |
| Comerciante registrado (merchant of record) | **Paddle.** Vende a su nombre y nos liquida. | **Lion Systems / David.** Vendemos nosotros. |
| Quién cobra y entera el IVA o el impuesto de cada país | **Paddle**: calcula, cobra y declara el impuesto de cada país («We collect the correct rate of tax… submit sales tax returns», paddle.com/pricing). Para el SAT, Paddle es un cliente extranjero: un CFDI mensual a Paddle (dictamen del 13-nov). | **Nosotros**: IVA 16 % en México y, en otros países, registrarnos o dejar de venderles. Stripe Tax ayuda a calcular, pero no declara por nosotros. Además habría que emitir CFDI a cada cliente que lo pida. |
| Comisión (páginas públicas, 30-nov-2026) | «5% + 50¢» por transacción, con impuestos incluidos en el servicio. | «3.6% + MXN3.00» por tarjeta nacional, «+ 0.5%» por internacional y «+ 2%» si hay conversión de moneda. Todo más IVA («Todas las comisiones excluyen el IVA»). Stripe Tax: «0.5%» por transacción desde el Dashboard. |
| Esfuerzo | Pequeño: tabla de pendientes, token de reclamo, una ruta y cambios en el checkout. Sin claves nuevas. | Grande: checkout, webhook, portal de cliente, impuestos, CFDI y migración de la única suscripción. Claves nuevas de Stripe. |

En un pago de USD 9, Stripe sale más barato en comisión pura. A cambio, el IVA, las declaraciones en otros países y los CFDI quedan de nuestro lado, y hoy no hay contador (ver memoria «Claude asesor fiscal»).

## Recomendación: Paddle

Paddle ya resuelve el IVA y es el comerciante registrado. No hay ningún bloqueo real: Paddle.js acepta abrir el checkout sin cliente previo (pide el correo ahí mismo). Por eso nos quedamos con Paddle.

## Cómo funciona

1. **Sin sesión, «Suscribirme» abre Paddle directamente.** Antes, el navegador genera un token al azar (32 bytes, base64url), lo guarda en `localStorage` y lo manda en `customData.claim_token`. Paddle pide el correo y la tarjeta.
2. **Webhook.** Paddle copia `custom_data` a la suscripción y lo devuelve en cada `subscription.*`. Si el evento no trae `user_id` pero sí un token válido, `apply_paddle_claim_event` guarda la suscripción en `pending_subscriptions`. Esa tabla sólo tiene el **sha256** del token y los identificadores de Paddle: ni correo ni nombre. Conserva la idempotencia por `event_id` y el orden por `occurred_at`.
3. **Activación.** Al volver con `?checkout=success`, la página marca el token como pagado y muestra «Entrar con GitHub para activar mi Pro». Tras el login regresa a precios y llama `POST /api/checkout/claim {token}`, que requiere sesión.
   - `claim_pending_subscription` mueve la suscripción a `subscriptions` con ese `user_id` y borra la pendiente. El token sólo sirve una vez.
   - Responde `202` mientras el webhook no llega (la página reintenta con espera creciente) y `409` si la cuenta ya tiene **otra** suscripción activa. En ese caso no se pisa nada (sería un doble cobro) y la página manda a soporte.
4. Los eventos posteriores de esa suscripción (renovación, cancelación) traen el mismo token. Si ya se reclamó, actualizan `subscriptions`; si no, la pendiente.
5. **Con sesión, el flujo no cambia** (`customData.user_id`).

**Correo distinto en GitHub y en Paddle:** no importa. La liga se hace por el token, no por el correo. GitHub muchas veces ni siquiera entrega el correo con el permiso `read:user`.

## Pendiente o fuera de alcance

- **Enlace mágico al correo** (para activar desde otro navegador o si se borró el token): este backend no tiene proveedor de correo. Hace falta una clave propia de Resend u otro proveedor para AI-SDLC; no se reutilizan las de otras apps. Mientras tanto, soporte@ liga la suscripción a mano por su `paddle_subscription_id`.
- **Prueba en el sandbox de Paddle antes de producción:** en el servidor y en GitHub sólo hay configuración de producción. No existen token de cliente, precio ni secreto de webhook de sandbox. Hasta tenerlos (los crea David en sandbox-vendors.paddle.com), las pruebas son con Postgres real y webhooks firmados localmente (`backend/test/pagoConCorreo.test.ts`).
- Si se borra `localStorage` entre el pago y el login, la suscripción queda pendiente y la resuelve soporte. Lo resolverá el enlace mágico.
