-- Radiografía de la base: se ejecuta en la original (al respaldar) y en la restaurada (al ensayar) y deben coincidir.
select 'cuentas = ' || count(*) from auth.users
union all select 'perfiles = ' || count(*) from public.perfiles_usuario
union all select 'rutinas = ' || count(*) from public.rutinas
union all select 'habitos = ' || count(*) from public.habitos
union all select 'sesiones = ' || count(*) from public.sesiones_ejercicio
union all select 'conversaciones = ' || count(*) from public.conversaciones
union all select 'mensajes = ' || count(*) from public.mensajes
union all select 'consentimientos = ' || count(*) from public.consentimientos
union all select 'medidas = ' || count(*) from public.medidas_corporales
union all select 'tablas = ' || count(*) from pg_tables where schemaname = 'public'
union all select 'politicas = ' || count(*) from pg_policies where schemaname = 'public'
union all select 'funciones = ' || count(*) from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname in ('public', 'privado')
    and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
union all select 'disparadores = ' || count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace s on s.oid = c.relnamespace
  where s.nspname = 'public' and not t.tgisinternal;
