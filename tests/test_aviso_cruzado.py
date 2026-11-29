"""Aviso cruzado de la portada (aprobado por David León el 2026-11-29).

Franja fina y descartable arriba del pie, en las dos portadas, que lleva al
público técnico a la célula senior de Lion Systems con su propia campaña.
"""
import html
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import build

RAIZ = Path(__file__).resolve().parent.parent


def _aviso(lang):
    ls = build.i18n_strings.LANDING_STRINGS[lang]
    return build.cross_notice_html(ls)


def test_enlace_lleva_la_campana_cross_celula():
    url = urlparse(html.unescape(build.CROSS_CELULA_URL))
    assert url.netloc == "www.lionsystems.com.mx" and url.path == "/contactus"
    q = parse_qs(url.query)
    assert q["utm_source"] == ["ai-sdlc"]
    assert q["utm_medium"] == ["aviso-cruzado"]
    assert q["utm_campaign"] == ["cross-celula"]


def test_aviso_en_las_dos_portadas_y_antes_del_pie():
    for nombre in ("index.html", "en/index.html"):
        pagina = (RAIZ / nombre).read_text(encoding="utf-8")
        assert pagina.count('data-testid="aviso-cruzado"') == 1, nombre
        assert pagina.index('id="cross-notice"') < pagina.index('<footer class="landing-footer">')


def test_es_descartable_sin_cookies_y_tolera_storage_bloqueado():
    for lang in ("es", "en"):
        bloque = _aviso(lang)
        assert "localStorage.setItem" in bloque and "localStorage.getItem" in bloque
        assert "document.cookie" not in bloque
        # Todo acceso a localStorage va protegido.
        assert bloque.count("try{") == 2
        assert re.search(r'<button type="button"[^>]*aria-label="[^"]+"', bloque)


def test_textos_sin_lenguaje_de_amenaza():
    for lang in ("es", "en"):
        texto = _aviso(lang).lower()
        for palabra in ("incumple", "multa", "garantizado", "guarantee"):
            assert palabra not in texto
