-- Comprobaciones tras restaurar un respaldo. Si algo falta, el script termina con error.
do $$
declare
  n integer;
  tablas_esperadas text[] := array[
    'perfiles_usuario','evaluaciones_iniciales','preferencias_usuario','catalogo_ejercicios','rutinas','rutina_detalles',
    'sesiones_ejercicio','series_ejecutadas','planes_alimentarios','comidas_planeadas','registros_alimentacion','habitos',
    'registros_habitos','recordatorios','consentimientos','conversaciones','mensajes','fuentes_conocimiento','citas_mensajes',
    'memorias_ia','propuestas_ia','solicitudes_privacidad','auditoria_eventos','limite_tasa','recursos_multimedia','medidas_corporales'];
  t text;
begin
  foreach t in array tablas_esperadas loop
    if to_regclass('public.' || t) is null then
      raise exception 'Falta la tabla public.%', t;
    end if;
  end loop;
  raise notice 'Las % tablas de la aplicación existen', array_length(tablas_esperadas, 1);

  select count(*) into n from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if n > 0 then raise exception 'Hay % tabla(s) sin seguridad por fila (RLS) tras restaurar', n; end if;
  raise notice 'Todas las tablas conservan la seguridad por fila (RLS)';

  select count(*) into n from pg_policies where schemaname = 'public';
  if n < 20 then raise exception 'Se restauraron muy pocas políticas RLS: %', n; end if;
  raise notice '% políticas RLS restauradas', n;

  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname in ('consumir_cupo','buscar_fuentes','buscar_recursos','eliminar_mi_cuenta');
  if n < 4 then raise exception 'Faltan funciones de la aplicación (se encontraron %)', n; end if;
  raise notice 'Funciones de la aplicación restauradas';

  select count(*) into n from public.catalogo_ejercicios;   if n < 14 then raise exception 'Catálogo de ejercicios incompleto: %', n; end if;
  select count(*) into n from public.fuentes_conocimiento;  if n < 30 then raise exception 'Fuentes incompletas: %', n; end if;
  select count(*) into n from public.recursos_multimedia;   if n < 20 then raise exception 'Videos incompletos: %', n; end if;
  select count(*) into n from public.perfiles_usuario;      if n < 1  then raise exception 'No se restauraron perfiles'; end if;
  select count(*) into n from auth.users;                   if n < 1  then raise exception 'No se restauraron cuentas'; end if;
  raise notice 'Contenido y cuentas restaurados (perfiles: %)', n;
end $$;

select 'perfiles' as tabla, count(*) from public.perfiles_usuario
union all select 'cuentas', count(*) from auth.users
union all select 'rutinas', count(*) from public.rutinas
union all select 'habitos', count(*) from public.habitos
union all select 'sesiones', count(*) from public.sesiones_ejercicio
union all select 'conversaciones', count(*) from public.conversaciones;
