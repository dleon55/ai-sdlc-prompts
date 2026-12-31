"""Ayuda por WhatsApp junto a los precios y en el pie (ventas de Lion Systems).

El numero sale de una sola constante de build.py y cada enlace abre el chat
diciendo de que producto viene la persona, en el idioma de la pagina.
"""
import re
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import pytest

import build

ROOT = Path(__file__).resolve().parent.parent
LEGALES = ("terminos.html", "privacidad.html", "reembolsos.html")
PAGINAS = ("index.html", "en/index.html", "precios.html", "equipos.html") + LEGALES

PLAN_ES = "Hola, tengo una duda sobre el plan Pro de AI-SDLC"
PLAN_EN = "Hi, I have a question about the AI-SDLC Pro plan"
EQUIPO_ES = "Hola, tengo una duda sobre AI-SDLC Pro para mi equipo"
EQUIPO_EN = "Hi, I have a question about AI-SDLC Pro for my team"
SERVICIO_ES = "Hola, me interesa que instalen AI-SDLC en mi equipo (servicio de 2 semanas)"
SERVICIO_EN = "Hi, I am interested in having AI-SDLC set up for my team (2-week service)"
GENERAL_ES = "Hola, tengo una duda sobre AI-SDLC Pro, la biblioteca de prompts"
GENERAL_EN = "Hi, I have a question about AI-SDLC Pro, the prompt library"

ESPERADOS = {
    "index.html": [GENERAL_ES],
    "en/index.html": [GENERAL_EN],
    "precios.html": [PLAN_ES, PLAN_EN, GENERAL_ES, GENERAL_EN],
    "equipos.html": [SERVICIO_ES, SERVICIO_EN, EQUIPO_ES, EQUIPO_EN, EQUIPO_ES, EQUIPO_EN],
    **{p: [GENERAL_ES, GENERAL_EN] for p in LEGALES},
}


def _leer(pagina):
    return (ROOT / pagina).read_text(encoding="utf-8")


def _enlaces(html):
    return re.findall(r'<a [^>]*href="https://wa\.me/[^>]*>[^<]+</a>', html)


def _href(enlace):
    return re.search(r'href="([^"]+)"', enlace).group(1)


@pytest.mark.parametrize("pagina", PAGINAS)
def test_cada_pagina_abre_el_chat_con_su_mensaje(pagina):
    enlaces = _enlaces(_leer(pagina))
    mensajes = []
    for a in enlaces:
        url = urlsplit(_href(a))
        assert url.path == "/525665096190", a
        assert 'target="_blank" rel="noopener"' in a and "wa-link" in a, a
        mensajes += parse_qs(url.query)["text"]
    assert mensajes == ESPERADOS[pagina]


def test_el_numero_se_define_una_sola_vez():
    fuentes = [ROOT / "build.py", ROOT / "i18n_strings.py"]
    texto = "".join(f.read_text(encoding="utf-8") for f in fuentes)
    assert texto.count("525665096190") == 1
    assert "+" + build.WHATSAPP_VENTAS_NUMERO == build.WHATSAPP_VENTAS_VISIBLE.replace(" ", "")
    for pagina in PAGINAS:
        assert "4906" + "6391" not in _leer(pagina).replace(" ", "")


def test_en_precios_la_ayuda_va_despues_del_pago_y_en_la_misma_tarjeta():
    precios = build.build_precios_page()
    boton = precios.index('id="px-subscribe-btn"')
    ayuda = precios.index('class="px-help fw-lang-es"')
    assert boton < ayuda < precios.index("¿Necesitas implementación empresarial?")
    assert "min-height:44px" in precios


def test_los_clics_se_cuentan_donde_hay_medicion():
    """El backend descarta los eventos fuera de su lista cerrada."""
    eventos = (ROOT / "backend" / "src" / "eventos.ts").read_text(encoding="utf-8")
    assert '"whatsapp_click"' in eventos
    fuentes = {"index.html": {"landing_footer"}, "en/index.html": {"landing_footer"},
               "precios.html": {"pricing", "pricing_footer"}}
    for pagina, esperadas in fuentes.items():
        enlaces = _enlaces(_leer(pagina))
        assert all("whatsapp_click" in a for a in enlaces)
        assert {re.search(r"source:'([a-z_]+)'", a).group(1) for a in enlaces} == esperadas


def test_los_textos_no_prometen_llamadas_ni_tiempos():
    for pagina in PAGINAS:
        html = _leer(pagina).lower()
        for frase in ("llámanos", "llámenos", "call us"):
            assert frase not in html, (pagina, frase)
