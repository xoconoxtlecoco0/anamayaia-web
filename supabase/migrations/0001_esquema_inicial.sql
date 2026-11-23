-- AnamayaIA · Esquema inicial (Fase 5)
-- Basado en F4-07 (Modelo ER, 3FN y diccionario de datos): 23 tablas de dominio.
-- Ejecutar SOLO en un proyecto Supabase nuevo y dedicado a AnamayaIA (plan Free).
-- Todas las tablas tienen RLS: cada persona solo accede a sus propios datos.
--
-- Columnas añadidas respecto a F4-07 (necesarias para la interfaz, no cambian la 3FN):
--   rutinas.descripcion, sesiones_ejercicio.titulo y duracion_min, registros_alimentacion.notas,
--   habitos.unidad, mensajes.fundamentado, fuentes_conocimiento.contenido y busqueda.

create extension if not exists pgcrypto;
create extension if not exists vector;       -- pgvector: reservado para RAG con embeddings

create schema if not exists privado;          -- funciones auxiliares, no expuestas por la API

-- ============================================================================
-- 1. Identidad y perfil
-- ============================================================================
create table public.perfiles_usuario (
  id_usuario uuid primary key references auth.users(id) on delete cascade,
  alias text check (alias is null or length(btrim(alias)) between 1 and 40),
  -- RF-CTA-08: los rangos de menores no existen en la lista; no se pueden registrar.
  grupo_edad text not null check (grupo_edad in ('18-24', '25-39', '40-59', '60+')),
  objetivo_prioritario text check (objetivo_prioritario in ('condicion', 'fuerza', 'habitos', 'bienestar')),
  creado_en timestamptz not null default now()
);

create table public.evaluaciones_iniciales (
  id_evaluacion uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  respuestas jsonb not null check (jsonb_typeof(respuestas) = 'object'),
  completa boolean not null default false,
  fecha timestamptz not null default now()
);

create table public.preferencias_usuario (
  id_usuario uuid primary key references public.perfiles_usuario(id_usuario) on delete cascade,
  disponibilidad text check (length(disponibilidad) <= 500),
  equipamiento text check (length(equipamiento) <= 500),
  preferencias text check (length(preferencias) <= 500)
);

-- ============================================================================
-- 2. Ejercicio
-- ============================================================================
create table public.catalogo_ejercicios (
  id_ejercicio uuid primary key default gen_random_uuid(),
  nombre text not null unique check (length(btrim(nombre)) between 2 and 120),
  grupo text,
  equipo text,
  nivel text check (nivel in ('principiante', 'intermedia', 'avanzada'))
);

create table public.rutinas (
  id_rutina uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  titulo text not null check (length(btrim(titulo)) between 2 and 120),
  descripcion text not null default '' check (length(descripcion) <= 2000),
  estado text not null default 'activa' check (estado in ('borrador', 'activa', 'archivada')),
  version integer not null default 1 check (version >= 1),
  creada_en timestamptz not null default now()
);

create table public.rutina_detalles (
  id_detalle uuid primary key default gen_random_uuid(),
  id_rutina uuid not null references public.rutinas(id_rutina) on delete cascade,
  id_ejercicio uuid not null references public.catalogo_ejercicios(id_ejercicio),
  dia_semana smallint not null check (dia_semana between 1 and 7),
  orden smallint not null check (orden >= 1),
  series_objetivo smallint check (series_objetivo between 1 and 20),
  repeticiones_objetivo text check (length(repeticiones_objetivo) <= 40)
);

create table public.sesiones_ejercicio (
  id_sesion uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  id_rutina uuid references public.rutinas(id_rutina) on delete set null,
  titulo text not null default 'Sesión de ejercicio' check (length(btrim(titulo)) between 2 and 120),
  inicio timestamptz default now(),
  duracion_min integer check (duracion_min between 1 and 480),
  estado text not null default 'completada' check (estado in ('planificada', 'en_curso', 'completada', 'cancelada')),
  observaciones text not null default '' check (length(observaciones) <= 2000)
);

create table public.series_ejecutadas (
  id_serie uuid primary key default gen_random_uuid(),
  id_sesion uuid not null references public.sesiones_ejercicio(id_sesion) on delete cascade,
  id_ejercicio uuid not null references public.catalogo_ejercicios(id_ejercicio),
  numero smallint not null check (numero > 0),
  repeticiones smallint check (repeticiones between 0 and 1000),
  carga_kg numeric(7, 2) check (carga_kg between 0 and 1000),
  duracion_seg integer check (duracion_seg between 0 and 86400)
);

-- ============================================================================
-- 3. Alimentación (el plan es distinto del consumo real: RN-07)
-- ============================================================================
create table public.planes_alimentarios (
  id_plan uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  titulo text not null check (length(btrim(titulo)) between 2 and 120),
  vigente_desde date,
  estado text not null default 'borrador' check (estado in ('borrador', 'activo', 'archivado'))
);

create table public.comidas_planeadas (
  id_comida_plan uuid primary key default gen_random_uuid(),
  id_plan uuid not null references public.planes_alimentarios(id_plan) on delete cascade,
  dia_semana smallint not null check (dia_semana between 1 and 7),
  tiempo_comida text not null check (tiempo_comida in ('desayuno', 'comida', 'cena', 'otro')),
  descripcion text not null check (length(btrim(descripcion)) between 2 and 500),
  orden smallint not null default 1 check (orden >= 1)
);

create table public.registros_alimentacion (
  id_registro uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  fecha_consumo timestamptz not null default now(),
  descripcion text not null check (length(btrim(descripcion)) between 2 and 500),
  notas text not null default '' check (length(notas) <= 1000),
  fuente text not null default 'manual' check (fuente in ('manual', 'IA_confirmada')),
  estimacion_adulto jsonb
);

-- ============================================================================
-- 4. Hábitos (un día sin registro NO es incumplimiento: RN-06)
-- ============================================================================
create table public.habitos (
  id_habito uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  nombre text not null check (length(btrim(nombre)) between 2 and 100),
  tipo_medicion text not null default 'check' check (tipo_medicion in ('check', 'cantidad', 'duracion')),
  unidad text not null default '' check (length(unidad) <= 30),
  meta numeric(9, 2) check (meta is null or meta >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.registros_habitos (
  id_registro uuid primary key default gen_random_uuid(),
  id_habito uuid not null references public.habitos(id_habito) on delete cascade,
  fecha date not null default current_date,
  estado text not null default 'realizado' check (estado in ('realizado', 'no_realizado', 'no_registrado')),
  valor numeric(9, 2) check (valor is null or (valor >= 0 and valor <= 100000)),
  notas text not null default '' check (length(notas) <= 500),
  creado_en timestamptz not null default now()
);

create table public.recordatorios (
  id_recordatorio uuid primary key default gen_random_uuid(),
  id_habito uuid references public.habitos(id_habito) on delete cascade,
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  hora_local time not null,
  zona_horaria text not null check (length(zona_horaria) between 3 and 60),
  activo boolean not null default true
);

-- ============================================================================
-- 5. Privacidad (los consentimientos son eventos versionados)
-- ============================================================================
create table public.consentimientos (
  id_consentimiento uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  finalidad text not null check (finalidad in ('procesamiento_ia', 'memoria_ia')),
  version_texto text not null check (length(version_texto) between 1 and 40),
  estado text not null check (estado in ('otorgado', 'revocado')),
  fecha_evento timestamptz not null default now()
);

create table public.solicitudes_privacidad (
  id_solicitud uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  tipo text not null check (tipo in ('acceso', 'exportacion', 'eliminacion')),
  estado text not null default 'recibida' check (estado in ('recibida', 'en_proceso', 'completada')),
  solicitada_en timestamptz not null default now(),
  resuelta_en timestamptz
);

-- Bitácora mínima. Sin clave foránea a propósito: debe sobrevivir a la eliminación de la cuenta.
create table public.auditoria_eventos (
  id_evento uuid primary key default gen_random_uuid(),
  actor_id uuid,
  accion text not null check (length(accion) between 1 and 80),
  recurso text check (length(recurso) <= 120),
  resultado text not null check (length(resultado) <= 40),
  fecha timestamptz not null default now()
);

-- ============================================================================
-- 6. Asistente de IA
-- ============================================================================
create table public.conversaciones (
  id_conversacion uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  titulo text check (length(titulo) <= 120),
  creada_en timestamptz not null default now(),
  eliminada_en timestamptz
);

create table public.mensajes (
  id_mensaje uuid primary key default gen_random_uuid(),
  id_conversacion uuid not null references public.conversaciones(id_conversacion) on delete cascade,
  emisor text not null check (emisor in ('usuario', 'asistente')),
  contenido text not null check (length(contenido) between 1 and 6000),
  fundamentado boolean not null default false,   -- true solo si hubo fuente recuperada (RF-IA-04)
  creado_en timestamptz not null default now()
);

create table public.fuentes_conocimiento (
  id_fuente uuid primary key default gen_random_uuid(),
  titulo text not null,
  origen text not null,
  version text not null,
  fecha_revision date,
  autorizada boolean not null default false,
  contenido text not null,
  busqueda tsvector generated always as (to_tsvector('spanish', coalesce(titulo, '') || ' ' || coalesce(contenido, ''))) stored
);
create index idx_fuentes_busqueda on public.fuentes_conocimiento using gin (busqueda);

create table public.citas_mensajes (
  id_cita uuid primary key default gen_random_uuid(),
  id_mensaje uuid not null references public.mensajes(id_mensaje) on delete cascade,
  id_fuente uuid not null references public.fuentes_conocimiento(id_fuente),
  fragmento_ref text
);

create table public.memorias_ia (
  id_memoria uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  contenido text not null check (length(btrim(contenido)) between 2 and 1000),
  consentimiento_id uuid not null references public.consentimientos(id_consentimiento),
  creada_en timestamptz not null default now(),
  eliminada_en timestamptz
);

create table public.propuestas_ia (
  id_propuesta uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  tipo_cambio text not null,
  resumen_cambio jsonb not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada', 'expirada')),
  confirmada_en timestamptz
);

-- Control de tasa por persona (RNF-08: abuso y costos). Solo se usa mediante consumir_cupo().
create table public.limite_tasa (
  id_usuario uuid not null references auth.users(id) on delete cascade,
  clave text not null,
  ventana timestamptz not null,
  conteo integer not null default 0,
  primary key (id_usuario, clave, ventana)
);

-- ============================================================================
-- 7. Índices
-- ============================================================================
create index idx_evaluaciones_usuario on public.evaluaciones_iniciales (id_usuario, fecha desc);
create index idx_rutinas_usuario on public.rutinas (id_usuario, creada_en desc);
create index idx_detalles_rutina on public.rutina_detalles (id_rutina, dia_semana, orden);
create index idx_sesiones_usuario on public.sesiones_ejercicio (id_usuario, inicio desc);
create index idx_series_sesion on public.series_ejecutadas (id_sesion, numero);
create index idx_alimentacion_usuario on public.registros_alimentacion (id_usuario, fecha_consumo desc);
create index idx_habitos_usuario on public.habitos (id_usuario, creado_en desc);
create index idx_registros_habito on public.registros_habitos (id_habito, fecha desc);
create index idx_consent_usuario on public.consentimientos (id_usuario, finalidad, fecha_evento desc);
create index idx_conversaciones_usuario on public.conversaciones (id_usuario, creada_en desc);
create index idx_mensajes_conversacion on public.mensajes (id_conversacion, creado_en);

-- ============================================================================
-- 8. Funciones auxiliares
-- ============================================================================
create or replace function privado.tiene_perfil(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles_usuario where id_usuario = uid)
$$;
revoke all on function privado.tiene_perfil(uuid) from public, anon;
grant usage on schema privado to authenticated;
grant execute on function privado.tiene_perfil(uuid) to authenticated;

-- Auditoría de consentimientos y solicitudes de privacidad (RF-PRV-02, RF-PRV-04).
create or replace function privado.auditar_evento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'consentimientos' then
    insert into public.auditoria_eventos (actor_id, accion, recurso, resultado)
    values (new.id_usuario, 'consentimiento_' || new.estado, new.finalidad, 'ok');
  elsif tg_table_name = 'solicitudes_privacidad' then
    insert into public.auditoria_eventos (actor_id, accion, recurso, resultado)
    values (new.id_usuario, 'solicitud_' || new.tipo, 'privacidad', 'recibida');
  end if;
  return new;
end;
$$;
revoke all on function privado.auditar_evento() from public, anon, authenticated;

create trigger trg_auditar_consentimientos after insert on public.consentimientos
  for each row execute function privado.auditar_evento();
create trigger trg_auditar_solicitudes after insert on public.solicitudes_privacidad
  for each row execute function privado.auditar_evento();

-- Cupo por ventana de tiempo. Devuelve true si todavía se puede realizar la acción.
create or replace function public.consumir_cupo(p_clave text, p_maximo integer, p_ventana_seg integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_ventana timestamptz;
  v_conteo integer;
begin
  if auth.uid() is null then return false; end if;
  if p_maximo not between 1 and 5000 or p_ventana_seg not between 10 and 172800 or length(p_clave) > 40 then
    raise exception 'Parámetros de cupo inválidos';
  end if;
  v_ventana := to_timestamp(floor(extract(epoch from now()) / p_ventana_seg) * p_ventana_seg);
  insert into public.limite_tasa (id_usuario, clave, ventana, conteo)
  values (auth.uid(), p_clave, v_ventana, 1)
  on conflict (id_usuario, clave, ventana) do update set conteo = public.limite_tasa.conteo + 1
  returning conteo into v_conteo;
  delete from public.limite_tasa where id_usuario = auth.uid() and ventana < now() - interval '3 days';
  return v_conteo <= p_maximo;
end;
$$;
revoke all on function public.consumir_cupo(text, integer, integer) from public, anon;
grant execute on function public.consumir_cupo(text, integer, integer) to authenticated;

-- Búsqueda de fuentes autorizadas para el RAG. Los términos llegan ya saneados (solo letras).
create or replace function public.buscar_fuentes(p_terminos text[], p_max integer default 3)
returns table (id_fuente uuid, titulo text, version text, contenido text, relevancia real)
language sql stable security invoker set search_path = '' as $$
  select f.id_fuente, f.titulo, f.version, f.contenido,
         ts_rank(f.busqueda, to_tsquery('spanish', array_to_string(p_terminos, ' | '))) as relevancia
  from public.fuentes_conocimiento f
  where f.autorizada
    and cardinality(p_terminos) > 0
    and f.busqueda @@ to_tsquery('spanish', array_to_string(p_terminos, ' | '))
  order by relevancia desc
  limit least(greatest(p_max, 1), 5)
$$;
revoke all on function public.buscar_fuentes(text[], integer) from public, anon;
grant execute on function public.buscar_fuentes(text[], integer) to authenticated;

-- Eliminación real de la cuenta y de todos sus datos (RF-CTA-07). Se borra auth.users y el
-- resto desaparece por las claves foráneas con "on delete cascade".
create or replace function public.eliminar_mi_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  insert into public.auditoria_eventos (actor_id, accion, recurso, resultado)
  values (auth.uid(), 'eliminacion_cuenta', 'cuenta', 'ejecutada');
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;

-- ============================================================================
-- 9. Seguridad a nivel de fila (RLS)
-- ============================================================================
alter table public.perfiles_usuario enable row level security;
alter table public.evaluaciones_iniciales enable row level security;
alter table public.preferencias_usuario enable row level security;
alter table public.catalogo_ejercicios enable row level security;
alter table public.rutinas enable row level security;
alter table public.rutina_detalles enable row level security;
alter table public.sesiones_ejercicio enable row level security;
alter table public.series_ejecutadas enable row level security;
alter table public.planes_alimentarios enable row level security;
alter table public.comidas_planeadas enable row level security;
alter table public.registros_alimentacion enable row level security;
alter table public.habitos enable row level security;
alter table public.registros_habitos enable row level security;
alter table public.recordatorios enable row level security;
alter table public.consentimientos enable row level security;
alter table public.solicitudes_privacidad enable row level security;
alter table public.auditoria_eventos enable row level security;
alter table public.conversaciones enable row level security;
alter table public.mensajes enable row level security;
alter table public.fuentes_conocimiento enable row level security;
alter table public.citas_mensajes enable row level security;
alter table public.memorias_ia enable row level security;
alter table public.propuestas_ia enable row level security;
alter table public.limite_tasa enable row level security;   -- sin políticas: solo la función

-- Perfil
create policy perfil_ver on public.perfiles_usuario for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy perfil_crear on public.perfiles_usuario for insert to authenticated
  with check (id_usuario = (select auth.uid()));
create policy perfil_editar on public.perfiles_usuario for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));

-- Evaluaciones y preferencias
create policy evaluacion_ver on public.evaluaciones_iniciales for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy evaluacion_crear on public.evaluaciones_iniciales for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy preferencias_ver on public.preferencias_usuario for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy preferencias_crear on public.preferencias_usuario for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy preferencias_editar on public.preferencias_usuario for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));

-- Catálogo de ejercicios: lectura para personas autenticadas, sin escritura desde la API
create policy catalogo_ver on public.catalogo_ejercicios for select to authenticated using (true);

-- Rutinas y sus detalles
create policy rutinas_ver on public.rutinas for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy rutinas_crear on public.rutinas for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy rutinas_editar on public.rutinas for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));
create policy rutinas_borrar on public.rutinas for delete to authenticated
  using (id_usuario = (select auth.uid()));

create policy detalles_todo on public.rutina_detalles for all to authenticated
  using (exists (select 1 from public.rutinas r where r.id_rutina = rutina_detalles.id_rutina and r.id_usuario = (select auth.uid())))
  with check (exists (select 1 from public.rutinas r where r.id_rutina = rutina_detalles.id_rutina and r.id_usuario = (select auth.uid())));

-- Sesiones de ejercicio y series
create policy sesiones_ver on public.sesiones_ejercicio for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy sesiones_crear on public.sesiones_ejercicio for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy sesiones_editar on public.sesiones_ejercicio for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));
create policy sesiones_borrar on public.sesiones_ejercicio for delete to authenticated
  using (id_usuario = (select auth.uid()));

create policy series_todo on public.series_ejecutadas for all to authenticated
  using (exists (select 1 from public.sesiones_ejercicio s where s.id_sesion = series_ejecutadas.id_sesion and s.id_usuario = (select auth.uid())))
  with check (exists (select 1 from public.sesiones_ejercicio s where s.id_sesion = series_ejecutadas.id_sesion and s.id_usuario = (select auth.uid())));

-- Alimentación
create policy planes_ver on public.planes_alimentarios for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy planes_crear on public.planes_alimentarios for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy planes_editar on public.planes_alimentarios for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));
create policy planes_borrar on public.planes_alimentarios for delete to authenticated
  using (id_usuario = (select auth.uid()));

create policy comidas_plan_todo on public.comidas_planeadas for all to authenticated
  using (exists (select 1 from public.planes_alimentarios p where p.id_plan = comidas_planeadas.id_plan and p.id_usuario = (select auth.uid())))
  with check (exists (select 1 from public.planes_alimentarios p where p.id_plan = comidas_planeadas.id_plan and p.id_usuario = (select auth.uid())));

create policy alimentacion_ver on public.registros_alimentacion for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy alimentacion_crear on public.registros_alimentacion for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy alimentacion_editar on public.registros_alimentacion for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));
create policy alimentacion_borrar on public.registros_alimentacion for delete to authenticated
  using (id_usuario = (select auth.uid()));

-- Hábitos, registros y recordatorios
create policy habitos_ver on public.habitos for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy habitos_crear on public.habitos for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy habitos_editar on public.habitos for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));
create policy habitos_borrar on public.habitos for delete to authenticated
  using (id_usuario = (select auth.uid()));

create policy registros_habitos_todo on public.registros_habitos for all to authenticated
  using (exists (select 1 from public.habitos h where h.id_habito = registros_habitos.id_habito and h.id_usuario = (select auth.uid())))
  with check (exists (select 1 from public.habitos h where h.id_habito = registros_habitos.id_habito and h.id_usuario = (select auth.uid())));

create policy recordatorios_todo on public.recordatorios for all to authenticated
  using (id_usuario = (select auth.uid()))
  with check (id_usuario = (select auth.uid()));

-- Consentimientos (solo se agregan eventos; no se editan ni se borran), solicitudes y auditoría
create policy consent_ver on public.consentimientos for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy consent_crear on public.consentimientos for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));

create policy solicitudes_ver on public.solicitudes_privacidad for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy solicitudes_crear on public.solicitudes_privacidad for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));

create policy auditoria_ver on public.auditoria_eventos for select to authenticated
  using (actor_id = (select auth.uid()));

-- Asistente de IA
create policy conversaciones_ver on public.conversaciones for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy conversaciones_crear on public.conversaciones for insert to authenticated
  with check (id_usuario = (select auth.uid()) and privado.tiene_perfil((select auth.uid())));
create policy conversaciones_editar on public.conversaciones for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));
create policy conversaciones_borrar on public.conversaciones for delete to authenticated
  using (id_usuario = (select auth.uid()));

create policy mensajes_todo on public.mensajes for all to authenticated
  using (exists (select 1 from public.conversaciones c where c.id_conversacion = mensajes.id_conversacion and c.id_usuario = (select auth.uid())))
  with check (exists (select 1 from public.conversaciones c where c.id_conversacion = mensajes.id_conversacion and c.id_usuario = (select auth.uid())));

create policy fuentes_ver on public.fuentes_conocimiento for select to authenticated
  using (autorizada);

create policy citas_todo on public.citas_mensajes for all to authenticated
  using (exists (select 1 from public.mensajes m join public.conversaciones c on c.id_conversacion = m.id_conversacion
                 where m.id_mensaje = citas_mensajes.id_mensaje and c.id_usuario = (select auth.uid())))
  with check (exists (select 1 from public.mensajes m join public.conversaciones c on c.id_conversacion = m.id_conversacion
                      where m.id_mensaje = citas_mensajes.id_mensaje and c.id_usuario = (select auth.uid())));

create policy memorias_todo on public.memorias_ia for all to authenticated
  using (id_usuario = (select auth.uid()))
  with check (id_usuario = (select auth.uid()));

create policy propuestas_ver on public.propuestas_ia for select to authenticated
  using (id_usuario = (select auth.uid()));
create policy propuestas_crear on public.propuestas_ia for insert to authenticated
  with check (id_usuario = (select auth.uid()));
create policy propuestas_editar on public.propuestas_ia for update to authenticated
  using (id_usuario = (select auth.uid())) with check (id_usuario = (select auth.uid()));

-- ============================================================================
-- 10. Privilegios: la API anónima no ve nada; las personas autenticadas solo lo permitido
-- ============================================================================
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

grant select, insert, update on public.perfiles_usuario to authenticated;
grant select, insert on public.evaluaciones_iniciales to authenticated;
grant select, insert, update on public.preferencias_usuario to authenticated;
grant select on public.catalogo_ejercicios to authenticated;
grant select, insert, update, delete on public.rutinas, public.rutina_detalles,
  public.sesiones_ejercicio, public.series_ejecutadas, public.planes_alimentarios,
  public.comidas_planeadas, public.registros_alimentacion, public.habitos,
  public.registros_habitos, public.recordatorios, public.conversaciones,
  public.mensajes, public.citas_mensajes, public.memorias_ia to authenticated;
grant select, insert, update on public.propuestas_ia to authenticated;
grant select, insert on public.consentimientos, public.solicitudes_privacidad to authenticated;
grant select on public.auditoria_eventos, public.fuentes_conocimiento to authenticated;
