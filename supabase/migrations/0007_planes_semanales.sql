-- Rutina semanal y plan de alimentación.
-- Añade objetivo y duración a las rutinas, amplía el catálogo de ejercicios y permite planes de
-- alimentación de 3, 4 o 5 comidas al día (con colaciones). Las tablas ya tienen RLS desde 0001.
-- Es idempotente: se puede ejecutar más de una vez y no borra datos.

alter table public.rutinas add column if not exists objetivo text;
alter table public.rutinas add column if not exists duracion_min smallint;

alter table public.planes_alimentarios add column if not exists objetivo text;
alter table public.planes_alimentarios add column if not exists comidas_por_dia smallint;
alter table public.planes_alimentarios add column if not exists indicaciones jsonb;
alter table public.planes_alimentarios add column if not exists creado_en timestamptz not null default now();

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'rutinas_objetivo_valido') then
    alter table public.rutinas add constraint rutinas_objetivo_valido
      check (objetivo is null or objetivo in ('bajar_grasa', 'musculo', 'subir_peso', 'mantener'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'rutinas_duracion_valida') then
    alter table public.rutinas add constraint rutinas_duracion_valida
      check (duracion_min is null or duracion_min between 5 and 240);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'planes_objetivo_valido') then
    alter table public.planes_alimentarios add constraint planes_objetivo_valido
      check (objetivo is null or objetivo in ('bajar_grasa', 'musculo', 'subir_peso', 'mantener'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'planes_comidas_validas') then
    alter table public.planes_alimentarios add constraint planes_comidas_validas
      check (comidas_por_dia is null or comidas_por_dia between 3 and 5);
  end if;
end $$;

alter table public.comidas_planeadas drop constraint if exists comidas_planeadas_tiempo_comida_check;
alter table public.comidas_planeadas add constraint comidas_planeadas_tiempo_comida_check
  check (tiempo_comida in ('desayuno', 'colacion_manana', 'comida', 'colacion_tarde', 'cena', 'otro'));

insert into public.catalogo_ejercicios (nombre, grupo, equipo, nivel) values
  ('Sentadilla con mancuernas', 'piernas', 'mancuernas', 'principiante'),
  ('Sentadilla con banda elástica', 'piernas', 'banda elástica', 'principiante'),
  ('Subida a un escalón', 'piernas', 'sin equipo', 'principiante'),
  ('Elevación de talones', 'piernas', 'sin equipo', 'principiante'),
  ('Flexiones en la pared', 'pecho', 'sin equipo', 'principiante'),
  ('Press de pecho en el piso con mancuernas', 'pecho', 'mancuernas', 'principiante'),
  ('Remo con mancuerna a una mano', 'espalda', 'mancuernas', 'principiante'),
  ('Jalón con banda elástica', 'espalda', 'banda elástica', 'principiante'),
  ('Superman en el piso', 'espalda', 'sin equipo', 'principiante'),
  ('Elevaciones laterales con mancuernas', 'hombros', 'mancuernas', 'principiante'),
  ('Press de hombros con banda elástica', 'hombros', 'banda elástica', 'principiante'),
  ('Elevaciones en Y boca abajo', 'hombros', 'sin equipo', 'principiante'),
  ('Curl de bíceps con mancuernas', 'brazos', 'mancuernas', 'principiante'),
  ('Curl de bíceps con banda elástica', 'brazos', 'banda elástica', 'principiante'),
  ('Extensión de tríceps con mancuerna', 'brazos', 'mancuernas', 'principiante'),
  ('Fondos de tríceps en silla', 'brazos', 'sin equipo', 'intermedia'),
  ('Bicho muerto', 'core', 'sin equipo', 'principiante'),
  ('Perro y pájaro', 'core', 'sin equipo', 'principiante'),
  ('Abdominales cortos', 'core', 'sin equipo', 'principiante'),
  ('Plancha lateral', 'core', 'sin equipo', 'intermedia'),
  ('Marcha en el lugar', 'cardio', 'sin equipo', 'principiante'),
  ('Baile', 'cardio', 'sin equipo', 'principiante'),
  ('Escaladores', 'cardio', 'sin equipo', 'intermedia'),
  ('Movilidad de cadera y hombros', 'movilidad', 'sin equipo', 'principiante')
on conflict (nombre) do nothing;
