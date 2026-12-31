# i18n_strings.py
# Diccionario de strings de UI para internacionalización ES/EN
# Fase 1: UI de aplicación principal

UI_STRINGS = {
    'es': {
        # Header
        'app_title': 'AI-SDLC Pro — Biblioteca de Prompts',
        'projects_title': 'Proyectos',
        'projects_tooltip': 'Gestionar proyectos',
        
        # Search bar
        'search_placeholder': 'Buscar por nombre o contenido del prompt...',
        'prompts_count': 'prompts',
        'vars_active': 'Vars activas',
        'multi_select': 'Multi-select',
        'variables': 'Variables',
        
        # Welcome banner
        'welcome_title': 'Bienvenido a AI-SDLC Pro',
        'welcome_pill_1': 'Ciclo SDLC completo: del análisis al incident response',
        'welcome_pill_2': 'Variables de contexto que adaptan cada prompt a tu proyecto',
        'welcome_pill_3': 'Gobernanza multi-agente: Copilot, Claude, Cursor, Windsurf',
        'welcome_dismiss': 'Entendido',
        
        # Project selector
        'project_label': 'Proyecto',
        'change_project_tooltip': 'Cambiar proyecto activo',
        
        # Sidebar
        'sidebar_nav': 'Nav',
        'sidebar_collapse_tooltip': 'Colapsar / expandir menú',
        'section_framework': 'Framework',
        'section_analysis': 'Análisis',
        'section_design': 'Diseño',
        'section_implementation': 'Implementación',
        'section_testing': 'Pruebas',
        'section_deployment': 'Despliegue',
        'section_operations': 'Operaciones',
        
        # Framework banner
        'framework_badge': 'Obligatorio',
        'framework_title': 'PASO 1 — Copia este bloque antes de usar cualquier prompt',
        'framework_desc': 'Este bloque define el rol del agente, el contexto multi-agente y las reglas obligatorias de ingeniería. Sin él, el agente responde de forma genérica. Cópialo y pégalo siempre primero en tu conversación con el agente IA.',
        'framework_copy': 'Copiar framework completo',
        'framework_expand_tooltip': 'Click para expandir/colapsar',
        
        # Card actions
        'card_select_tooltip': 'Seleccionar prompt',
        'card_expand_tooltip': 'Ver / ocultar prompt',
        'card_copy': 'Copiar',
        'card_info_tooltip': 'Cuándo usar · Fórmula de uso estándar',
        
        # Empty state
        'empty_results': 'Sin resultados.',
        'empty_suggestion': 'Intenta con otro término de búsqueda.',
        
        # Variable panel
        'var_panel_title': 'Variables de contexto',
        'var_add_tooltip': 'Añadir nueva variable',
        'var_add_title': 'Nueva variable',
        'var_key_label': 'Clave',
        'var_value_label': 'Valor',
        'var_add_button': 'Añadir',
        'var_cancel': 'Cancelar',
        'var_global': 'Globales',
        'var_per_prompt': 'Por prompt',
        'var_close_tooltip': 'Cerrar panel',
        'var_show_tooltip': 'Panel de variables',
        
        # Info modal
        'info_close_tooltip': 'Cerrar',
        'info_when_use': 'Cuándo usar',
        'info_formula': 'Fórmula de uso',
        
        # Projects modal
        'proj_modal_title': 'Proyectos',
        'proj_new': 'Nuevo proyecto',
        'proj_import': 'Importar',
        'proj_export': 'Exportar seleccionados',
        'proj_export_all': 'Exportar todo',
        'proj_empty': 'Sin prompts seleccionados.',
        'proj_close_tooltip': 'Cerrar',
        'proj_delete_tooltip': 'Eliminar proyecto',
        
        # Language selector
        'language_selector_tooltip': 'Cambiar idioma / Change language',
        'language_es': 'Español',
        'language_en': 'English',
        'language_current': 'Idioma actual',
    },
    'en': {
        # Header
        'app_title': 'AI-SDLC Pro — Prompt Library',
        'projects_title': 'Projects',
        'projects_tooltip': 'Manage projects',
        
        # Search bar
        'search_placeholder': 'Search by prompt name or content...',
        'prompts_count': 'prompts',
        'vars_active': 'Vars active',
        'multi_select': 'Multi-select',
        'variables': 'Variables',
        
        # Welcome banner
        'welcome_title': 'Welcome to AI-SDLC Pro',
        'welcome_pill_1': 'Complete SDLC cycle: from analysis to incident response',
        'welcome_pill_2': 'Context variables that adapt each prompt to your project',
        'welcome_pill_3': 'Multi-agent governance: Copilot, Claude, Cursor, Windsurf',
        'welcome_dismiss': 'Got it',
        
        # Project selector
        'project_label': 'Project',
        'change_project_tooltip': 'Change active project',
        
        # Sidebar
        'sidebar_nav': 'Nav',
        'sidebar_collapse_tooltip': 'Collapse / expand menu',
        'section_framework': 'Framework',
        'section_analysis': 'Analysis',
        'section_design': 'Design',
        'section_implementation': 'Implementation',
        'section_testing': 'Testing',
        'section_deployment': 'Deployment',
        'section_operations': 'Operations',
        
        # Framework banner
        'framework_badge': 'Required',
        'framework_title': 'STEP 1 — Copy this block before using any prompt',
        'framework_desc': 'This block defines the agent role, multi-agent context, and mandatory engineering rules. Without it, the agent responds generically. Copy and paste it always first in your conversation with the AI agent.',
        'framework_copy': 'Copy complete framework',
        'framework_expand_tooltip': 'Click to expand/collapse',
        
        # Card actions
        'card_select_tooltip': 'Select prompt',
        'card_expand_tooltip': 'Show / hide prompt',
        'card_copy': 'Copy',
        'card_info_tooltip': 'When to use · Standard usage formula',
        
        # Empty state
        'empty_results': 'No results.',
        'empty_suggestion': 'Try another search term.',
        
        # Variable panel
        'var_panel_title': 'Context variables',
        'var_add_tooltip': 'Add new variable',
        'var_add_title': 'New variable',
        'var_key_label': 'Key',
        'var_value_label': 'Value',
        'var_add_button': 'Add',
        'var_cancel': 'Cancel',
        'var_global': 'Global',
        'var_per_prompt': 'Per prompt',
        'var_close_tooltip': 'Close panel',
        'var_show_tooltip': 'Variables panel',
        
        # Info modal
        'info_close_tooltip': 'Close',
        'info_when_use': 'When to use',
        'info_formula': 'Usage formula',
        
        # Projects modal
        'proj_modal_title': 'Projects',
        'proj_new': 'New project',
        'proj_import': 'Import',
        'proj_export': 'Export selected',
        'proj_export_all': 'Export all',
        'proj_empty': 'No prompts selected.',
        'proj_close_tooltip': 'Close',
        'proj_delete_tooltip': 'Delete project',
        
        # Language selector
        'language_selector_tooltip': 'Cambiar idioma / Change language',
        'language_es': 'Español',
        'language_en': 'English',
        'language_current': 'Current language',
    }
}

# Sección labels para sidebar (mapeo dinámico)
SECTION_LABELS_I18N = {
    'es': {
        '00': 'Framework',
        '01': 'Comprensión',
        '02': 'Análisis',
        '03': 'Análisis Técnico',
        '04': 'Diseño',
        '05': 'Planificación',
        '06': 'Implementación',
        '07': 'Pruebas',
        '08': 'Revisión',
        '09': 'Integración',
        '10': 'Documentación',
        '11': 'Operaciones',
        '12': 'Orquestador',
        '13': 'Seguridad',
        '14': 'Monorepo',
        '15': 'Negocio & QA Funcional',
        '16': 'Soporte y Mesa de Ayuda',
        '17': 'Back Office de Ingeniería',
    },
    'en': {
        '00': 'Framework',
        '01': 'Comprehension',
        '02': 'Analysis',
        '03': 'Technical Analysis',
        '04': 'Design',
        '05': 'Planning',
        '06': 'Implementation',
        '07': 'Testing',
        '08': 'Review',
        '09': 'Integration',
        '10': 'Documentation',
        '11': 'Operations',
        '12': 'Orchestrator',
        '13': 'Security',
        '14': 'Monorepo',
        '15': 'Business & Functional QA',
        '16': 'Support & Help Desk',
        '17': 'Engineering Back Office',
    }
}

# Idiomas soportados
SUPPORTED_LANGUAGES = ['es', 'en']
DEFAULT_LANGUAGE = 'es'

# Strings de Landing Page
LANDING_STRINGS = {
    'es': {
        'page_title': '{n} prompts gratis para programar con IA | AI-SDLC',
        'meta_description': '{n} prompts en español para Claude, Copilot y Cursor, gratis y sin registro: análisis, diseño, pruebas, seguridad y despliegue de software.',
        'hero_title': 'Deja de improvisar con IA.<br><em>Dirige cada fase del SDLC.</em>',
        'hero_subtitle': '{n} prompts estructurados para guiar a Copilot, Claude, Cursor y Windsurf en análisis, diseño, implementación, pruebas, CI/CD y documentación — en español, listos para producción.',
        'hero_badge': 'Framework profesional · {n} prompts',
        'cta_primary': 'Explorar prompts gratis →',
        'cta_secondary': 'Ver precios y Plan Pro →',
        'cta_nav': 'Explorar prompts →',
        'trial_note': 'Copiar los prompts es gratis y sin registro. Con tu cuenta de GitHub, 1 semana de Pro sin tarjeta (renovable una vez): proyectos ilimitados y tus resultados de IA guardados; después, {precio} solo si lo quieres.',
        'cta_trial': 'Probar Pro con GitHub →',
        'pain_title': '¿Por qué tus agentes IA producen resultados inconsistentes?',
        'pain_subtitle': 'No es el modelo — es la falta de un prompt de dirección preciso',
        'pain_1_title': 'Respuestas genéricas',
        'pain_1_desc': 'El agente no sabe tu stack ni las reglas de tu proyecto — da código genérico que necesitas reescribir.',
        'pain_2_title': 'Repetir contexto en cada sesión',
        'pain_2_desc': 'Explicas el proyecto desde cero cada vez. Pierdes tiempo y el agente pierde calidad de respuesta.',
        'pain_3_title': 'Sin estructura SDLC',
        'pain_3_desc': 'El agente salta directo a código sin análisis ni diseño. Resultado: deuda técnica desde el primer commit.',
        'pain_4_title': 'Multi-agente sin gobernanza',
        'pain_4_desc': 'Copilot, Claude y Cursor reciben instrucciones contradictorias y producen artefactos incompatibles.',
        'proof_title': 'El framework en números',
        'proof_stat_1_label': 'Prompts listos para usar',
        'proof_stat_2_label': 'Fases del ciclo SDLC',
        'proof_stat_3_label': 'Agentes IA cubiertos',
        'proof_stat_4_label': 'Costo para empezar',
        'mcp_title': 'Úsalo desde tu agente: servidor MCP',
        'mcp_subtitle': 'Los {n} prompts dentro de Claude Code, Claude Desktop o Cursor, sin copiar y pegar. Agrega esto a la configuración de servidores MCP de tu cliente:',
        'mcp_init': '¿Quieres que tu agente siga el marco sin pedírselo cada vez? En la raíz de tu repositorio, corre <code>npx ai-sdlc-prompts-mcp init</code>: detecta tu stack (.NET, Node, React o Angular) y escribe las reglas en <code>AGENTS.md</code>, <code>CLAUDE.md</code>, Copilot y Cursor. Antes de cambiar un archivo que ya existe, te muestra la diferencia.',
        'mcp_pr': '¿Trabajan en equipo? Agrega <code>--pr-check</code> y una GitHub Action comentará en cada PR si trae pruebas, issue enlazado, riesgos, nivel de autonomía y validación. Son reglas fijas, sin modelo de IA. <a href="/equipos.html">Ver un ejemplo</a> o <a href="/equipos.html">pedir que lo instalemos en 2 semanas</a>.',
        'mcp_contract': 'Cada prompt llega con su contrato de operación: techo de autonomía, herramientas permitidas, criterios de detención y evidencia mínima. Por MCP importa más que en el navegador, porque ahí el agente ejecuta en vez de solo redactar.',
        'mcp_link': 'Ver el paquete en npm',
        'mcp_repo_link': 'Código fuente en GitHub',
        'final_title': 'Empieza a dirigir tus agentes IA hoy',
        'final_subtitle': 'Acceso gratuito. Sin registro. Sin tarjeta de crédito.',
        'footer_copyright': 'AI-SDLC Pro © 2026 Lion Systems',
        'footer_terms': 'Términos',
        'footer_privacy': 'Privacidad',
        'footer_refunds': 'Reembolsos',
        'footer_pricing': 'Precios',
        'footer_whatsapp': 'Dudas por WhatsApp',
        'cross_label': 'Aviso de Lion Systems',
        'cross_text': '¿Construyes un sistema y necesitas un equipo senior?',
        'cross_link': 'Lion Systems →',
        'cross_close': 'Cerrar aviso',
    },
    'en': {
        'page_title': '{n} prompts for AI coding agents, with security | AI-SDLC',
        'meta_description': '{n} prompts in Spanish and English for Claude, Copilot and Cursor: threat modeling, dependency audits, incident response and every SDLC phase. Free to try.',
        'hero_title': 'Stop improvising with AI.<br><em>Direct every phase of the SDLC.</em>',
        'hero_subtitle': '{n} structured prompts to guide Copilot, Claude, Cursor, and Windsurf in analysis, design, implementation, testing, CI/CD, and documentation — ready for production.',
        'hero_badge': 'Professional Framework · {n} prompts',
        'cta_primary': 'Explore prompts for free →',
        'cta_secondary': 'View pricing and Pro plan →',
        'cta_nav': 'Explore prompts →',
        'trial_note': 'Copying the prompts is free, no sign-up. With your GitHub account, 1 week of Pro with no card (renewable once): unlimited projects and your AI outputs saved; after that, {precio} only if you want it.',
        'cta_trial': 'Try Pro with GitHub →',
        'pain_title': 'Why do your AI agents produce inconsistent results?',
        'pain_subtitle': "It's not the model — it's the lack of a precise direction prompt",
        'pain_1_title': 'Generic responses',
        'pain_1_desc': "The agent doesn't know your stack or project rules — it gives generic code you need to rewrite.",
        'pain_2_title': 'Repeat context every session',
        'pain_2_desc': 'You explain the project from scratch every time. You waste time and the agent loses response quality.',
        'pain_3_title': 'No SDLC structure',
        'pain_3_desc': 'The agent jumps straight to code without analysis or design. Result: technical debt from the first commit.',
        'pain_4_title': 'Multi-agent without governance',
        'pain_4_desc': 'Copilot, Claude, and Cursor receive contradictory instructions and produce incompatible artifacts.',
        'proof_title': 'The framework in numbers',
        'proof_stat_1_label': 'Prompts ready to use',
        'proof_stat_2_label': 'SDLC cycle phases',
        'proof_stat_3_label': 'AI agents covered',
        'proof_stat_4_label': 'Cost to start',
        'mcp_title': 'Use it from your agent: MCP server',
        'mcp_subtitle': 'All {n} prompts inside Claude Code, Claude Desktop or Cursor, with no copy and paste. Add this to your client\'s MCP server configuration:',
        'mcp_init': 'Want your agent to follow the framework without asking every time? At the root of your repository, run <code>npx ai-sdlc-prompts-mcp init --lang en</code>: it detects your stack (.NET, Node, React or Angular) and writes the rules to <code>AGENTS.md</code>, <code>CLAUDE.md</code>, Copilot and Cursor. Before it changes a file that already exists, it shows you the diff.',
        'mcp_pr': 'Working as a team? Add <code>--pr-check</code> and a GitHub Action will comment on every PR saying whether it has tests, a linked issue, risks, an autonomy level and validation. Fixed rules, no AI model. <a href="/equipos.html">See an example</a> or <a href="/equipos.html">have us set it up in 2 weeks</a>.',
        'mcp_contract': 'Every prompt ships with its operating contract: autonomy ceiling, allowed tools, stop criteria and minimum evidence. Over MCP this matters more than in the browser, because there the agent executes instead of just drafting.',
        'mcp_link': 'View the package on npm',
        'mcp_repo_link': 'Source code on GitHub',
        'final_title': 'Start directing your AI agents today',
        'final_subtitle': 'Free access. No registration. No credit card required.',
        'footer_copyright': 'AI-SDLC Pro © 2026 Lion Systems',
        'footer_terms': 'Terms',
        'footer_privacy': 'Privacy',
        'footer_refunds': 'Refunds',
        'footer_pricing': 'Pricing',
        'footer_whatsapp': 'Questions on WhatsApp',
        'cross_label': 'Notice from Lion Systems',
        'cross_text': 'Building a system and need a senior team?',
        'cross_link': 'Lion Systems →',
        'cross_close': 'Dismiss notice',
    }
}

def get_landing_string(key: str, lang: str = 'es') -> str:
    """
    Obtiene un string de la landing page traducido.
    
    Args:
        key: Clave del string en LANDING_STRINGS
        lang: Código de idioma ('es' o 'en')
    
    Returns:
        String traducido, o clave si no se encuentra
    """
    if lang not in SUPPORTED_LANGUAGES:
        lang = DEFAULT_LANGUAGE
    
    return LANDING_STRINGS.get(lang, LANDING_STRINGS[DEFAULT_LANGUAGE]).get(key, key)

def get_string(key: str, lang: str = 'es') -> str:
    """
    Obtiene un string de UI traducido.
    
    Args:
        key: Clave del string en UI_STRINGS
        lang: Código de idioma ('es' o 'en')
    
    Returns:
        String traducido, o clave si no se encuentra
    """
    if lang not in SUPPORTED_LANGUAGES:
        lang = DEFAULT_LANGUAGE
    
    return UI_STRINGS.get(lang, UI_STRINGS[DEFAULT_LANGUAGE]).get(key, key)

def get_section_label(section_key: str, lang: str = 'es') -> str:
    """
    Obtiene el label traducido de una sección.
    
    Args:
        section_key: Código de sección (ej: '01', '02')
        lang: Código de idioma
    
    Returns:
        Label traducido de la sección
    """
    if lang not in SUPPORTED_LANGUAGES:
        lang = DEFAULT_LANGUAGE
    
    return SECTION_LABELS_I18N.get(lang, SECTION_LABELS_I18N[DEFAULT_LANGUAGE]).get(section_key, section_key)

def detect_language() -> str:
    """
    Detecta el idioma preferido basado en navigator.language.
    Solo se usa en runtime (JavaScript), aquí como referencia.
    
    Returns:
        Código de idioma ('es' o 'en')
    """
    # Esta función es documentación del algoritmo;
    # la implementación real está en JavaScript en build.py
    return DEFAULT_LANGUAGE
