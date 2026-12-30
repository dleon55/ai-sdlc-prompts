import test from "node:test";
import assert from "node:assert/strict";
import { validarEvento } from "../src/eventos.ts";

test("acepta un evento permitido con plan y fuente validos", () => {
  assert.deepEqual(validarEvento({ e: "plan_cta_click", plan: "free", src: "landing_hero" }), {
    evento: "plan_cta_click",
    plan: "free",
    fuente: "landing_hero",
  });
});

test("cuenta el clic al WhatsApp de ventas", () => {
  assert.deepEqual(validarEvento({ e: "whatsapp_click", plan: "pro", src: "pricing_footer" }), {
    evento: "whatsapp_click",
    plan: "pro",
    fuente: "pricing_footer",
  });
});

test("descarta eventos fuera de la lista y cuerpos que no son objeto", () => {
  assert.equal(validarEvento({ e: "cualquier_cosa" }), null);
  assert.equal(validarEvento({ e: "" }), null);
  assert.equal(validarEvento(null), null);
  assert.equal(validarEvento("plan_cta_click"), null);
  assert.equal(validarEvento({ e: ["plan_cta_click"] }), null);
});

test("plan y fuente invalidos se guardan vacios, no se descarta el evento", () => {
  assert.deepEqual(validarEvento({ e: "purchase", plan: "gratis'; drop", src: "Con-Mayusculas" }), {
    evento: "purchase",
    plan: "",
    fuente: "",
  });
  assert.deepEqual(validarEvento({ e: "signup_started", src: "x".repeat(33) }), {
    evento: "signup_started",
    plan: "",
    fuente: "",
  });
});

test("nunca devuelve campos extra del cuerpo (ni correo ni usuario)", () => {
  const ev = validarEvento({ e: "pricing_view", email: "a@b.c", user_id: "u1", src: "pricing" });
  assert.deepEqual(Object.keys(ev!).sort(), ["evento", "fuente", "plan"]);
});
