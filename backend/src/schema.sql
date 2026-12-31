-- AI-SDLC Pro -- esquema de la base propia del backend.
--
-- SIN Row Level Security ni funciones `security definer`, a proposito: la
-- base solo la toca el backend, con su propia conexion. La autorizacion
-- vive en el codigo de cada ruta (backend/src/routes/*.ts): cada consulta
-- filtra o fuerza user_id = el de la sesion (ver los comentarios
-- "RLS equivalente" en cada ruta). gen_random_uuid() es nativo desde Postgres 13, no
-- requiere ninguna extension.

-- ───────────────────────── users ─────────────────────────
-- Unico proveedor de identidad: GitHub OAuth -- ver backend/src/auth/github.ts.
create table if not exists users (
  id          uuid primary key default gen_random_uuid(),
  github_id   text not null unique,
  github_login text not null,
  email       text,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── projects ─────────────────────────
create table if not exists projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  name        text not null,
  is_default  boolean not null default false,
  vars        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create index if not exists projects_user_id_idx on projects(user_id);

-- ───────────────────────── project_prompt_state ─────────────────────────
create table if not exists project_prompt_state (
  project_id       uuid not null references projects(id) on delete cascade,
  prompt_id        text not null,
  used_at          timestamptz,
  custom_additions text,
  ai_output        text,
  updated_at       timestamptz not null default now(),
  primary key (project_id, prompt_id)
);

-- ───────────────────────── user_trial ─────────────────────────
create table if not exists user_trial (
  user_id          uuid primary key references users(id) on delete cascade,
  trial_started_at timestamptz not null default now(),
  trial_expires_at timestamptz not null default (now() + interval '1 week'),
  renewed_count    int not null default 0
);

-- Trigger: crea la fila de prueba al registrarse (equivalente a
-- on_auth_user_created_trial, pero disparado aqui por la propia insercion
-- en `users`, no por auth.users).
create or replace function create_user_trial()
returns trigger
language plpgsql
as $$
begin
  insert into user_trial (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_user_created_trial on users;
create trigger on_user_created_trial
  after insert on users
  for each row execute function create_user_trial();

-- Renovacion de cortesia (13-nov-2026): quien ya agoto TRIAL_MAX_RENEWALS
-- puede renovar UNA vez mas mientras no pase TRIAL_GRACE_UNTIL. Aqui queda
-- cuando la uso, para no darla dos veces. Null = no la ha usado.
-- Va DESPUES del trigger sobre `users` a proposito: asi el esquema bloquea
-- users y luego user_trial, el mismo orden que un alta de usuario (insert
-- en users -> trigger -> insert en user_trial). En el orden inverso, aplicar
-- el esquema con altas en curso podia terminar en deadlock.
alter table user_trial add column if not exists courtesy_renewal_at timestamptz;

-- ───────────────────────── feedback ─────────────────────────
create table if not exists feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  rating      int not null check (rating >= 1 and rating <= 5),
  comments    text,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── subscriptions ─────────────────────────
create table if not exists subscriptions (
  user_id                uuid primary key references users(id) on delete cascade,
  paddle_subscription_id text not null,
  paddle_customer_id     text not null,
  status                 text not null,
  current_period_end     timestamptz,
  last_event_occurred_at timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index if not exists subscriptions_paddle_subscription_id_idx
  on subscriptions (paddle_subscription_id);

-- ───────────────────────── paddle_webhook_events ─────────────────────────
create table if not exists paddle_webhook_events (
  event_id     text primary key,
  event_type   text not null,
  occurred_at  timestamptz,
  received_at  timestamptz not null default now(),
  processed_at timestamptz
);

-- ───────────────────────── pending_subscriptions ─────────────────────────
-- Pago con correo, sin sesion (docs/pago-con-correo.md). El navegador que
-- abre el checkout genera un token al azar y lo manda en custom_data; aqui
-- solo se guarda su sha256. La suscripcion espera en esta tabla hasta que
-- alguien con sesion de GitHub presente el token (POST /api/checkout/claim)
-- y entonces pasa a `subscriptions` con su user_id. Sin datos personales:
-- ni correo ni nombre, solo los identificadores de Paddle.
create table if not exists pending_subscriptions (
  paddle_subscription_id text primary key,
  paddle_customer_id     text not null,
  claim_hash             text not null,
  status                 text not null,
  current_period_end     timestamptz,
  last_event_occurred_at timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index if not exists pending_subscriptions_claim_hash_idx
  on pending_subscriptions (claim_hash);

-- ───────────────────────── prompt_copy_stats ─────────────────────────
create table if not exists prompt_copy_stats (
  prompt_id  text primary key,
  copy_count int not null default 0,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── embudo_eventos_dia ─────────────────────────
-- Eventos propios del embudo (POST /api/eventos, ver src/eventos.ts):
-- contador por dia de Mexico. Sin IP, usuario ni user-agent, a proposito.
create table if not exists embudo_eventos_dia (
  dia     date not null,
  evento  text not null,
  plan    text not null default '',
  fuente  text not null default '',
  n       int  not null default 0,
  primary key (dia, evento, plan, fuente)
);

-- ───────────────────────── errores_cliente ─────────────────────────
-- Errores de JavaScript del navegador (POST /api/errores, ver
-- src/errores.ts): contador por dia de Mexico. Sin IP, usuario, cookie ni
-- user-agent completo; el mensaje llega limpio y recortado. Se borran a
-- los 90 dias.
create table if not exists errores_cliente (
  dia        date not null,
  pagina     text not null,
  mensaje    text not null,
  archivo    text not null default '',
  linea      int  not null default 0,
  navegador  text not null default '',
  n          int  not null default 0,
  primary key (dia, pagina, mensaje, archivo, linea, navegador)
);

-- ───────────────────────── uso del servidor MCP ─────────────────────────
-- POST /api/mcp/ping (ver src/usoMcp.ts). Sin IP, usuario ni user-agent.
-- mcp_instalaciones guarda sha256 del id aleatorio de cada instalacion,
-- nunca el id: sirve para contar instalaciones distintas y cuantas vuelven.
create table if not exists mcp_uso_dia (
  dia      date not null,
  version  text not null,
  so       text not null,
  n        int  not null default 0,
  primary key (dia, version, so)
);

create table if not exists mcp_instalaciones (
  id_hash     text primary key,
  primer_dia  date not null,
  ultimo_dia  date not null,
  dias        int  not null default 1,
  version     text not null,
  so          text not null
);

-- ───────────────────────── apply_paddle_subscription_event ─────────────────────────
-- La unica via de invocacion es el propio backend
-- (backend/src/routes/webhooks/paddle.ts), con su propia conexion de base
-- de datos, nunca expuesta al cliente.
create or replace function apply_paddle_subscription_event(
  p_event_id text,
  p_event_type text,
  p_occurred_at timestamptz,
  p_user_id uuid,
  p_subscription_id text,
  p_customer_id text,
  p_status text,
  p_current_period_end timestamptz
)
returns boolean
language plpgsql
as $$
declare
  already_processed timestamptz;
  affected integer;
begin
  insert into paddle_webhook_events (event_id, event_type, occurred_at)
  values (p_event_id, p_event_type, p_occurred_at)
  on conflict (event_id) do nothing;

  select processed_at into already_processed
  from paddle_webhook_events
  where event_id = p_event_id
  for update;

  if already_processed is not null then
    return false;
  end if;

  if p_event_type like 'subscription.%' then
    if p_subscription_id is null then
      raise exception 'subscription event is missing subscription id';
    end if;

    if p_user_id is not null then
      insert into subscriptions (
        user_id, paddle_subscription_id, paddle_customer_id, status,
        current_period_end, last_event_occurred_at, updated_at
      ) values (
        p_user_id, p_subscription_id, p_customer_id, p_status,
        p_current_period_end, p_occurred_at, now()
      )
      on conflict (user_id) do update set
        paddle_subscription_id = excluded.paddle_subscription_id,
        paddle_customer_id = excluded.paddle_customer_id,
        status = excluded.status,
        current_period_end = excluded.current_period_end,
        last_event_occurred_at = excluded.last_event_occurred_at,
        updated_at = excluded.updated_at
      where subscriptions.last_event_occurred_at is null
        or subscriptions.last_event_occurred_at <= excluded.last_event_occurred_at;
    else
      update subscriptions set
        status = p_status,
        current_period_end = p_current_period_end,
        last_event_occurred_at = p_occurred_at,
        updated_at = now()
      where paddle_subscription_id = p_subscription_id
        and (
          last_event_occurred_at is null
          or last_event_occurred_at <= p_occurred_at
        );

      get diagnostics affected = row_count;

      -- 0 filas actualizadas significa dos cosas MUY distintas, y hay que
      -- separarlas o el modo de fallo es el peor posible:
      --
      --   (a) la suscripcion ya existe pero su ultimo evento es mas
      --       reciente -> descarte intencional por orden. Todo bien.
      --   (b) no existe ninguna fila con ese paddle_subscription_id ->
      --       este evento no trae user_id y no hay como ligarlo a nadie.
      --
      -- En el caso (b) NO se puede marcar el evento como procesado: si se
      -- marcara, la funcion devolveria 200, Paddle dejaria de reintentar,
      -- el cliente se quedaria sin el acceso que pago, y ni siquiera un
      -- replay manual lo arreglaria (el evento ya contaria como hecho).
      -- Ademas el tablero se veria sano, sin ninguna señal del problema.
      --
      -- Paddle no garantiza el orden de entrega, asi que un
      -- subscription.updated puede llegar antes que el created que si
      -- trae el user_id. Fallar aqui hace que el endpoint responda 500 y
      -- Paddle reintente hasta que ese created llegue. Si nunca llega, el
      -- evento queda visible en la cola de fallidos de Paddle en vez de
      -- desaparecer en silencio.
      if affected = 0 and not exists (
        select 1 from subscriptions
        where paddle_subscription_id = p_subscription_id
      ) then
        raise exception
          'no local subscription for % and event % carries no user_id; '
          'failing so Paddle retries until the creating event arrives',
          p_subscription_id, p_event_id;
      end if;
    end if;
  end if;

  update paddle_webhook_events
  set processed_at = now()
  where event_id = p_event_id;

  return true;
end;
$$;

-- ───────────────────────── apply_paddle_claim_event ─────────────────────────
-- Eventos subscription.* SIN user_id pero CON token de reclamo (pago con
-- correo). Misma idempotencia por event_id y mismo orden por occurred_at que
-- apply_paddle_subscription_event:
--   * si la suscripcion ya se reclamo (esta en `subscriptions`), se actualiza ahi;
--   * si no, se crea o actualiza en `pending_subscriptions`.
-- El claim_hash se fija al crear la fila y nunca se cambia: un evento
-- posterior no puede mover la suscripcion a otro token.
create or replace function apply_paddle_claim_event(
  p_event_id text,
  p_event_type text,
  p_occurred_at timestamptz,
  p_claim_hash text,
  p_subscription_id text,
  p_customer_id text,
  p_status text,
  p_current_period_end timestamptz
)
returns boolean
language plpgsql
as $$
declare
  already_processed timestamptz;
begin
  if p_subscription_id is null or p_claim_hash is null or p_customer_id is null then
    raise exception 'claim event % is missing subscription, customer or claim', p_event_id;
  end if;

  insert into paddle_webhook_events (event_id, event_type, occurred_at)
  values (p_event_id, p_event_type, p_occurred_at)
  on conflict (event_id) do nothing;

  select processed_at into already_processed
  from paddle_webhook_events
  where event_id = p_event_id
  for update;

  if already_processed is not null then
    return false;
  end if;

  if exists (select 1 from subscriptions where paddle_subscription_id = p_subscription_id) then
    update subscriptions set
      status = p_status,
      current_period_end = p_current_period_end,
      last_event_occurred_at = p_occurred_at,
      updated_at = now()
    where paddle_subscription_id = p_subscription_id
      and (last_event_occurred_at is null or last_event_occurred_at <= p_occurred_at);
  else
    insert into pending_subscriptions (
      paddle_subscription_id, paddle_customer_id, claim_hash, status,
      current_period_end, last_event_occurred_at, updated_at
    ) values (
      p_subscription_id, p_customer_id, p_claim_hash, p_status,
      p_current_period_end, p_occurred_at, now()
    )
    on conflict (paddle_subscription_id) do update set
      status = excluded.status,
      current_period_end = excluded.current_period_end,
      last_event_occurred_at = excluded.last_event_occurred_at,
      updated_at = excluded.updated_at
    where pending_subscriptions.last_event_occurred_at is null
      or pending_subscriptions.last_event_occurred_at <= excluded.last_event_occurred_at;
  end if;

  update paddle_webhook_events set processed_at = now() where event_id = p_event_id;
  return true;
end;
$$;

-- ───────────────────────── claim_pending_subscription ─────────────────────────
-- Liga una suscripcion pagada con correo a la cuenta con sesion. Devuelve:
--   'linked'     -> se movio a `subscriptions` con este user_id
--   'not_found'  -> no hay suscripcion con ese token (aun no llega el webhook,
--                   o el token ya se uso)
--   'conflict'   -> la cuenta ya tiene OTRA suscripcion activa; no se pisa
--                   (seria un doble cobro: lo resuelve soporte)
create or replace function claim_pending_subscription(p_user_id uuid, p_claim_hash text)
returns text
language plpgsql
as $$
declare
  pendiente pending_subscriptions%rowtype;
  actual subscriptions%rowtype;
begin
  select * into pendiente from pending_subscriptions
  where claim_hash = p_claim_hash
  order by created_at
  limit 1
  for update;

  if not found then
    return 'not_found';
  end if;

  select * into actual from subscriptions where user_id = p_user_id for update;
  if found and actual.status = 'active'
     and actual.paddle_subscription_id <> pendiente.paddle_subscription_id then
    return 'conflict';
  end if;

  insert into subscriptions (
    user_id, paddle_subscription_id, paddle_customer_id, status,
    current_period_end, last_event_occurred_at, updated_at
  ) values (
    p_user_id, pendiente.paddle_subscription_id, pendiente.paddle_customer_id, pendiente.status,
    pendiente.current_period_end, pendiente.last_event_occurred_at, now()
  )
  on conflict (user_id) do update set
    paddle_subscription_id = excluded.paddle_subscription_id,
    paddle_customer_id = excluded.paddle_customer_id,
    status = excluded.status,
    current_period_end = excluded.current_period_end,
    last_event_occurred_at = excluded.last_event_occurred_at,
    updated_at = excluded.updated_at;

  delete from pending_subscriptions where paddle_subscription_id = pendiente.paddle_subscription_id;
  return 'linked';
end;
$$;
