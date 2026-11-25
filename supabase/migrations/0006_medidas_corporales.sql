-- Medidas corporales opcionales (sexo, estatura y peso) para adaptar las recomendaciones.
-- Son datos de salud: se piden como opcionales, solo los ve la propia persona (RLS) y el asistente
-- únicamente los usa si la persona dio el consentimiento «personalizacion_ia».
-- Es idempotente: se puede ejecutar más de una vez.

alter table public.perfiles_usuario
  add column if not exists sexo text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'perfiles_sexo_valido') then
    alter table public.perfiles_usuario
      add constraint perfiles_sexo_valido check (sexo is null or sexo in ('mujer', 'hombre', 'prefiero_no_decir'));
  end if;
end $$;

create table if not exists public.medidas_corporales (
  id_medida uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references public.perfiles_usuario(id_usuario) on delete cascade,
  fecha date not null default current_date,
  estatura_cm numeric(4,1) check (estatura_cm is null or estatura_cm between 120 and 230),
  peso_kg numeric(4,1) check (peso_kg is null or peso_kg between 30 and 300),
  creado_en timestamptz not null default now(),
  check (estatura_cm is not null or peso_kg is not null)
);
create index if not exists medidas_usuario_fecha on public.medidas_corporales (id_usuario, fecha desc, creado_en desc);

alter table public.medidas_corporales enable row level security;

drop policy if exists medidas_ver on public.medidas_corporales;
create policy medidas_ver on public.medidas_corporales for select to authenticated
  using (id_usuario = (select auth.uid()));
drop policy if exists medidas_crear on public.medidas_corporales;
create policy medidas_crear on public.medidas_corporales for insert to authenticated
  with check (id_usuario = (select auth.uid()));
drop policy if exists medidas_borrar on public.medidas_corporales;
create policy medidas_borrar on public.medidas_corporales for delete to authenticated
  using (id_usuario = (select auth.uid()));
