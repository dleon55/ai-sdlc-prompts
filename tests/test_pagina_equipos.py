"""equipos.html: oferta «AI-SDLC para equipos» (campaña aisdlc-equipos-dic26).

La pagina cita el precio por persona, asi que debe decir exactamente lo
mismo que precios.html y salir de la misma configuracion; tampoco puede
prometer un plan de equipo con un solo cobro, porque no existe.
"""
import json
import re
from pathlib import Path

import build

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")


def _meta_precio(html):
    m = re.search(r'<meta name="precio-mensual-usd" content="([^"]+)">', html)
    assert m, "sin meta de precio"
    return m.group(1)


def test_page_on_disk_is_the_current_build():
    assert (ROOT / "equipos.html").read_text(encoding="utf-8") == build.build_equipos_page()


def test_price_matches_pricing_page_and_config():
    html = build.build_equipos_page()
    mensual = build.precio_mensual_usd()
    assert _meta_precio(html) == mensual
    assert _meta_precio(build.build_precios_page()) == mensual
    assert mensual + " USD al mes" in html and mensual + " USD per month" in html
    assert build._usd_por_personas(mensual, 10) + " USD al mes" in html


def test_team_examples_are_per_person_arithmetic():
    assert build._usd_por_personas("9", 5) == "45"
    assert build._usd_por_personas("9", 10) == "90"
    assert build._usd_por_personas("9.5", 3) == "28.50"


def test_prompt_count_matches_the_library():
    indice = json.loads((ROOT / "prompts-index.json").read_text(encoding="utf-8"))
    prompts = indice["prompts"] if isinstance(indice, dict) and "prompts" in indice else indice
    assert len(prompts) == build.EQUIPOS_NUM_PROMPTS


def test_route_prompts_exist_in_library_and_page():
    indice = json.loads((ROOT / "prompts-index.json").read_text(encoding="utf-8"))
    prompts = indice["prompts"] if isinstance(indice, dict) and "prompts" in indice else indice
    ids = {p["id"] for p in prompts}
    html = build.build_equipos_page()
    assert len(build.EQUIPOS_RUTA_PROMPTS) == 5
    for pid in build.EQUIPOS_RUTA_PROMPTS + ("02-02-analisis-tecnico",):
        assert pid in ids, f"{pid} no existe en la biblioteca"
        assert "<code>" + pid + "</code>" in html


def test_stack_profiles_in_both_languages():
    html = build.build_equipos_page()
    for stack in (".NET (ASP.NET Core)", "Node + Express", "React", "Angular"):
        assert html.count("<strong>" + stack + ":</strong>") == 2, stack
    for cmd in ("dotnet test", "npx tsc --noEmit", "npm run build", "ng test --watch=false"):
        assert cmd in html


def test_no_single_team_billing_or_cfdi_promise():
    html = build.build_equipos_page()
    assert build.NOTA_IMPUESTOS_ES in html and build.NOTA_IMPUESTOS_EN in html
    for frase in ("factura única", "un solo cobro", "Sí emitimos CFDI", "precio fijo por equipo"):
        assert frase not in html
    assert "por persona" in html and "per person" in html


def test_published_by_workflow_and_sitemap():
    assert "cp equipos.html dist/equipos.html" in WORKFLOW
    assert "${D}/equipos.html" in WORKFLOW
    assert "equipos.html no se publico" in WORKFLOW
    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    assert "<loc>https://prompts.lionsystems.com.mx/equipos.html</loc>" in sitemap


def test_workflow_has_no_literal_backslash_n_in_shell_lines():
    """Regresion del 29-nov: un salto de linea escrito como barra-n literal
    dejo a scp buscando un archivo llamado n y tumbo deploy-gcp."""
    for i, linea in enumerate(WORKFLOW.splitlines(), 1):
        assert " \\n " not in linea, f"deploy.yml:{i} tiene una barra-n literal"


def test_pr_check_announced_with_its_limits_in_both_languages():
    html = build.build_equipos_page()
    assert "npx ai-sdlc-prompts-mcp@latest init --pr-check" in html
    assert "npx ai-sdlc-prompts-mcp@latest init --lang en --pr-check" in html
    assert "no corre los comandos" in html and "does not run the commands" in html
    for rel in ("index.html", "en/index.html"):
        portada = (ROOT / rel).read_text(encoding="utf-8")
        assert portada.count("<code>--pr-check</code>") == 1, rel


def test_servicio_con_precio_antes_del_resto_y_en_precios():
    """El servicio es lo que puede dar el primer cobro: va arriba, con precio,
    alcance y pago, y precios.html dice la misma cifra."""
    html = build.build_equipos_page()
    assert html.index("$18,000 MXN + IVA") < html.index("El problema")
    for texto in ("MXN $18,000 + VAT", "hasta 10 desarrolladores", "50 % al empezar y 50 % al entregar",
                  "primeros 10 pull requests", "Sin juntas"):
        assert texto in html, texto
    precios = build.build_precios_page()
    assert "$18,000 MXN + IVA" in precios and "MXN $18,000 + VAT" in precios


def test_precio_de_lanzamiento_junto_a_cada_precio():
    """Quien vea los $18,000 debe ver tambien que es precio de lanzamiento."""
    equipos, precios = build.build_equipos_page(), build.build_precios_page()
    for html in (equipos, precios):
        for precio, nota in (("$18,000 MXN + IVA", build.SERVICIO_EQUIPO_LANZAMIENTO_ES),
                             ("MXN $18,000 + VAT", build.SERVICIO_EQUIPO_LANZAMIENTO_EN)):
            partes = html.split(precio)[1:]
            assert partes and all(nota in p[:220] for p in partes), precio
    assert "Después sube" in equipos and "38,000" not in equipos + precios


def test_reporte_de_ejemplo_con_sus_limites():
    """Cifras de un repo propio: la pagina debe decir que no es un cliente."""
    html = build.build_equipos_page()
    assert html.index("Pedir el servicio por WhatsApp") < html.index("Así se ve el resultado") < html.index("El problema")
    for texto in ("No es un cliente", "It is not a client", "Son pocos casos", "It is a small sample",
                  "antes 0 de 7, después 3 de 3", "before 0 of 7, after 3 of 3"):
        assert texto in html, texto


def test_equipos_mide_solo_en_el_backend_propio():
    """Visita y clic usan eventos que el backend ya acepta; sin Google."""
    html = build.build_equipos_page()
    eventos = (ROOT / "backend" / "src" / "eventos.ts").read_text(encoding="utf-8")
    assert "gtag('event','landing_view',{source:'equipos'})" in html
    assert html.count("source:'equipos_servicio'") == 2 and "utm_plan:'enterprise'" in html
    for evento in ("landing_view", "whatsapp_click"):
        assert '"' + evento + '"' in eventos
    assert "googletagmanager" not in html
