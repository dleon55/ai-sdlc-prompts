"""Salida de Supabase (issue #241): el sitio usa solo el backend propio.

Login con GitHub, sesión, prueba, proyectos, estadísticas y el webhook de
Paddle viven en backend/, publicado por nginx en /api/ del mismo dominio.
"""
import ipaddress
import re
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
NGINX = (RAIZ / "nginx_prompts.conf").read_text(encoding="utf-8")
BUILD = (RAIZ / "build.py").read_text(encoding="utf-8")


def test_nginx_publica_el_backend_por_loopback_con_limite():
    m = re.search(r"location /api/ \{(.*?)\n    \}", NGINX, re.S)
    assert m, "falta location /api/ en nginx_prompts.conf"
    cuerpo = m.group(1)
    assert "proxy_pass http://127.0.0.1:8787;" in cuerpo
    assert "limit_req zone=ai_sdlc_api" in cuerpo
    assert "limit_req_status 429;" in cuerpo
    assert "client_max_body_size 1m;" in cuerpo
    assert re.search(r"^limit_req_zone \$binary_remote_addr zone=ai_sdlc_api:", NGINX, re.M)


def test_el_ping_del_mcp_no_deja_la_ip_en_el_log_de_nginx():
    """El README de ai-sdlc-prompts-mcp promete que del conteo anónimo no se
    guarda la IP: la única copia posible es el access_log de nginx."""
    m = re.search(r"location = /api/mcp/ping \{(.*?)\n    \}", NGINX, re.S)
    assert m, "falta location = /api/mcp/ping en nginx_prompts.conf"
    cuerpo = m.group(1)
    assert "access_log off;" in cuerpo
    # error_log hereda del server: sin esto, "limiting requests" y los errores
    # de upstream dejan "client: <IP>" en prompts.error.log.
    assert re.search(r"^\s*error_log /dev/null;", cuerpo, re.M)
    assert "proxy_pass http://127.0.0.1:8787;" in cuerpo
    # Zona propia y estricta, no la general de /api/ (10r/s).
    assert re.search(r"limit_req zone=ai_sdlc_mcp_ping burst=\d nodelay;", cuerpo)
    zona = re.search(r"^limit_req_zone \$binary_remote_addr zone=ai_sdlc_mcp_ping:\S+ rate=(\d+)r/m;", NGINX, re.M)
    assert zona and int(zona.group(1)) <= 1
    assert "X-Forwarded-For" not in cuerpo, "el backend no necesita la IP para contar"


def test_el_sitio_no_usa_ningun_sdk_ni_rpc_de_supabase():
    assert "supabase" not in BUILD.lower()
    assert ".rpc(" not in BUILD
    assert not re.search(r"\.from\(['\"](projects|project_prompt_state)['\"]\)", BUILD)


def test_el_sitio_llama_a_las_rutas_del_backend():
    for ruta in (
        "/api/auth/session", "/api/auth/logout", "/api/auth/login?volver=",
        "/api/trial/status", "/api/trial/feedback",
        "/api/projects", "/api/project-prompt-state", "/api/prompt-stats/track",
        "/api/founding/spots-left",
    ):
        assert ruta in BUILD, ruta


def test_backend_api_usa_la_cookie_del_mismo_origen_y_nunca_lanza():
    m = re.search(r"function backendApi\(method, path, body\) \{(.*?)\n\}\n", BUILD, re.S)
    assert m, "falta backendApi en build.py"
    cuerpo = m.group(1)
    assert "credentials: 'same-origin'" in cuerpo
    assert "Authorization" not in cuerpo, "la sesión viaja en la cookie httpOnly, no en un header"
    assert cuerpo.count("resolve(null)") >= 4 and "catch" in cuerpo


def test_el_checkout_manda_el_usuario_de_la_sesion_propia():
    # Con sesion el checkout lleva el usuario; sin sesion, el token de reclamo
    # del pago con correo (docs/pago-con-correo.md).
    assert "var datos=_pxUser?{user_id:_pxUser.id}:{claim_token:pxClaimToken(true)};" in BUILD
    assert "customData:datos," in BUILD
    assert "_pxUser=(res&&res.user)?res.user:null;" in BUILD


# Filas de tablas de historial de versiones ("| 1.1 | 2026-08-02 | ... |"):
# registran lo que se hizo entonces y no se reescriben.
_FILA_DE_HISTORIAL = re.compile(r"^\|\s*\d+(\.\d+)+\s*\|\s*\d{4}-\d{2}-\d{2}\s*\|")


def test_no_queda_rastro_de_supabase_en_el_repositorio_salvo_la_historia():
    salida = subprocess.run(
        ["git", "grep", "-in", "supabase", "--", ".",
         ":!CHANGELOG.md", ":!docs/PLAN_MIGRACION_SUPABASE_A_LOCAL.md", ":!tests/test_backend_propio.py",
         ":!tests/test_build.py", ":!tests/test_nginx_security_headers.py", ":!tests/test_cobro_transversal.py",
         ":!tests/e2e/test_browser_e2e.py"],
        cwd=RAIZ, capture_output=True, text=True,
    )
    restos = []
    for linea in salida.stdout.splitlines():
        partes = linea.split(":", 2)
        if len(partes) == 3 and _FILA_DE_HISTORIAL.match(partes[2].strip()):
            continue
        restos.append(linea)
    assert restos == [], "todavía se menciona Supabase:\n" + "\n".join(restos)


def test_la_portada_tiene_boton_de_inicio_de_sesion_visible():
    """El botón de cuenta de la app vive en /app; la portada tenía solo
    "Explorar prompts" y un visitante nuevo no encontraba cómo entrar."""
    index = (RAIZ / "index.html").read_text(encoding="utf-8")
    assert re.search(r'<nav class="landing-nav">.*id="landing-auth-btn".*</nav>', index, re.S)
    assert "signInWithGitHub('/app')" in BUILD, "desde la portada se entra directo a la app"
    assert "function renderLandingAuth()" in BUILD
    assert re.search(r"function renderAuthUI\(\) \{\n  renderLandingAuth\(\);", BUILD)


def test_errores_del_navegador_sin_ip_en_logs():
    """El aviso de privacidad dice que los errores se guardan sin la IP: nginx
    no debe registrarla ni pasarla al backend."""
    m = re.search(r"location = /api/errores \{(.*?)\n    \}", NGINX, re.S)
    assert m, "falta location = /api/errores en nginx_prompts.conf"
    cuerpo = m.group(1)
    assert "access_log off;" in cuerpo
    assert "error_log /dev/null;" in cuerpo
    assert "X-Forwarded-For" not in cuerpo and "X-Real-IP" not in cuerpo
    assert "limit_req zone=ai_sdlc_errores " in cuerpo
    assert "zone=ai_sdlc_errores:" in NGINX


def test_nginx_usa_la_ip_real_detras_de_cloudflare():
    """El dominio pasa por Cloudflare: sin real_ip, los límites por IP cuentan
    la IP del borde y visitantes distintos comparten el mismo cupo."""
    servidor = NGINX[NGINX.index("\nserver {"):NGINX.index("location / {")]
    assert re.findall(r"^\s*real_ip_header (\S+);", servidor, re.M) == ["CF-Connecting-IP"]
    rangos = [ipaddress.ip_network(r) for r in re.findall(r"^\s*set_real_ip_from (\S+);", servidor, re.M)]
    assert {r.version for r in rangos} == {4, 6}
    # Un rango amplio dejaría que cualquiera falsificara su IP con la cabecera.
    for r in rangos:
        assert r.prefixlen >= (12 if r.version == 4 else 29), r
        assert not r.is_private, r


def test_el_aviso_de_privacidad_declara_la_ip_de_los_registros():
    html = (RAIZ / "privacidad.html").read_text(encoding="utf-8")
    for texto in ("Registros del servidor:", "Server logs:", "Cloudflare"):
        assert texto in html, texto
    # logrotate no rota un prompts.error.log vacío (notifempty): los 9 días
    # solo se cumplen en el registro de visitas.
    assert "El registro de visitas se borra alrededor de 9 días después." in html
    assert "solicitudes rechazadas por exceso puede durar más" in html
