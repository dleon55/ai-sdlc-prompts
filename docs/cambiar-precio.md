# Cómo cambiar el precio de la suscripción

> El precio **cobrado** y el **comunicado** están atados a la misma
> configuración a propósito. No los edites por separado: `terminos.html` y
> `reembolsos.html` derivan del mismo valor que el checkout, así que un
> cambio mal hecho deja documentos legales contradiciendo al sitio — el
> mismo defecto que ya ocurrió con el `$499` de Gumroad.

## Variables

Todas viven en **GitHub → Settings → Secrets and variables → Actions →
Variables** (repositorio, no Environment).

| Variable | Ejemplo | Qué hace |
|---|---|---|
| `PADDLE_PRICE_ID` | `pri_01abc…` | Qué se cobra |
| `PADDLE_PRICE_AMOUNT_USD` | `9` | Qué precio se muestra, en el sitio **y en los documentos legales** |
| `PADDLE_PRICE_ID_ANNUAL` | `pri_01xyz…` | *Opcional.* Plan anual |
| `PADDLE_PRICE_AMOUNT_ANNUAL_USD` | `90` | *Opcional.* Monto anual mostrado |

Las dos anuales se exigen **juntas o ninguna**: un id sin monto pintaría un
botón sin precio, y un monto sin id abriría un checkout vacío. El build
falla si solo pones una.

Si no defines nada, el build usa `9` — el precio vigente (USD 9/mes; el
anual, USD 90/año, solo aparece con sus dos variables). Este mecanismo no
cambia lo que se cobra por accidente.

## Procedimiento para subir el precio

1. **Crea un precio nuevo en Paddle.** No edites el existente: los precios
   ya usados por suscripciones activas no deben mutarse. Catalog →
   Products → *AI-SDLC Pro* → New price.

2. **Los suscriptores actuales no se ven afectados.** Conservan el precio
   con el que se suscribieron mientras no cancelen. Eso cumple la promesa
   de `docs/marketing/early-adopters-program.md` sin trabajo extra.

3. **Actualiza las variables** con el nuevo `pri_` y el nuevo monto. Las
   dos, en el mismo cambio.

4. **Merge a `main`.** El deploy regenera el sitio y los tres documentos
   legales con el precio nuevo, de forma coherente.

5. **Verifica en producción** que `precios.html`, `terminos.html` y
   `reembolsos.html` digan el mismo número. Lo hace solo el smoke test
   `Smoke test precio publicado` de `deploy.yml` (job `deploy-gcp`, después
   del reemplazo atómico): descarga las tres páginas y falla el deploy si
   alguna publica un precio distinto de `PADDLE_PRICE_AMOUNT_USD`. Para
   correrlo a mano:

   ```bash
   PADDLE_PRICE_AMOUNT_USD=9 scripts/verificar-precio-publicado.sh
   # o contra el build local:
   PADDLE_PRICE_AMOUNT_USD=9 SITIO_URL=file://$PWD scripts/verificar-precio-publicado.sh
   ```

   El script lee la etiqueta `<meta name="precio-mensual-usd">` que
   `build.py` emite en esas tres páginas (y solo en esas) y además exige
   que el número aparezca en el texto visible. Con plan anual, compara
   también `<meta name="precio-anual-usd">` de `precios.html` con
   `PADDLE_PRICE_AMOUNT_ANNUAL_USD` (vacía = sin plan anual, y entonces la
   página no debe declararlo):

   ```bash
   PADDLE_PRICE_AMOUNT_USD=9 PADDLE_PRICE_AMOUNT_ANNUAL_USD=90 scripts/verificar-precio-publicado.sh
   ```

Las tres páginas dicen también que **en México el precio publicado es el
total, con IVA incluido**, y que en otros países Paddle incluye o suma el
impuesto; Paddle emite el recibo y no se emite CFDI. Ese texto vive una sola
vez en `build.py` (`NOTA_IMPUESTOS_ES/EN`) y depende del `tax_mode` de los
price ids. **Al cambiar un precio o su `tax_mode`, vuelve a comprobarlo**: en
la consola del navegador, con `precios.html` publicado abierto,

```js
await Paddle.PricePreview({ items: [{ priceId: "pri_…", quantity: 1 }], address: { countryCode: "MX" } })
```

`details.totals.total` debe ser igual al precio publicado (comprobado el
2026-12-24: 900 y 9000 centavos de USD, con 124 y 1241 de IVA dentro).

## Sin precio tachado

Hasta noviembre de 2026 `precios.html` mostraba un ancla tachada ("antes
$19 USD", constante `PRECIO_LISTA_USD`). Era solo comunicación: $19 nunca
se cobró. Se retiró el 2026-11-02 para publicar un solo precio. No la
reintroduzcas sin un precio que de verdad se haya cobrado.

## Por qué el plan anual importa

Paddle cobra **5% + $0.50 USD por transacción**. La parte fija es la que
duele en tickets bajos:

| Precio | Comisión | Neto | Margen |
|---|---|---|---|
| $1/mes | $0.55 | $0.45 | 45% |
| $9/mes | $0.95 | $8.05 | 89% |
| $90/año | $5.00 | $85.00 | 94% |

Facturar una vez al año en vez de doce ahorra **11 cargos fijos de $0.50**.
A $1/mes eso casi duplica lo que te queda; a $9/mes ya es marginal.

Paddle mismo lo dice en su página de precios: *"If you're selling products
under $10 […] book a demo for custom pricing"*.
