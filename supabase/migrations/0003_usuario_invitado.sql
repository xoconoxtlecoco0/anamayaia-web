-- AnamayaIA · Usuario de invitado para demostraciones
-- Crea la cuenta invitado@anamayaia.app (contraseña: invitado) ya confirmada, con datos de ejemplo,
-- para poder enseñar la aplicación sin registrar ni confirmar un correo.
-- Es idempotente: se puede ejecutar varias veces sin duplicar datos.
-- Es una cuenta COMPARTIDA y PÚBLICA a propósito. No uses datos reales con ella.

do $$
declare
  v_id uuid;
  v_rutina uuid;
  v_s1 uuid;
  v_s2 uuid;
  v_h1 uuid;
  v_h2 uuid;
  v_conv uuid;
  v_msg uuid;
  v_fuente uuid;
begin
  select id into v_id from auth.users where email = 'invitado@anamayaia.app';

  if v_id is null then
    v_id := gen_random_uuid();
    -- Los campos de token van como texto vacío (no nulos) para que el inicio de sesión funcione.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token,
      email_change_token_current, reauthentication_token, phone_change, phone_change_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      'invitado@anamayaia.app', crypt('invitado', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', '', '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_id, v_id::text,
      jsonb_build_object('sub', v_id::text, 'email', 'invitado@anamayaia.app', 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;

  -- Perfil, evaluación y consentimiento (el asistente queda listo para usarse)
  insert into public.perfiles_usuario (id_usuario, alias, grupo_edad, objetivo_prioritario)
  values (v_id, 'Invitado', '25-39', 'bienestar')
  on conflict (id_usuario) do nothing;

  if not exists (select 1 from public.evaluaciones_iniciales where id_usuario = v_id) then
    insert into public.evaluaciones_iniciales (id_usuario, completa, respuestas)
    values (v_id, true, jsonb_build_object(
      'grupo_edad', '25-39', 'objetivo', 'bienestar', 'experiencia', 'principiante',
      'disponibilidad', '3 días por semana, 40 minutos', 'distribucion', '',
      'lugar_equipo', 'En casa, sin equipo', 'aspecto_alimentacion', 'variedad',
      'habito_inicial', 'hidratacion', 'adaptaciones', 'Prefiero ejercicios de bajo impacto',
      'dias', 3, 'minutos', 40, 'p_version', 1));
  end if;

  insert into public.preferencias_usuario (id_usuario, disponibilidad, equipamiento, preferencias)
  values (v_id, '3 día(s) por semana, 40 min por sesión', 'En casa, sin equipo', 'variedad')
  on conflict (id_usuario) do nothing;

  if not exists (select 1 from public.consentimientos where id_usuario = v_id and finalidad = 'procesamiento_ia') then
    insert into public.consentimientos (id_usuario, finalidad, version_texto, estado)
    values (v_id, 'procesamiento_ia', '2026-11-v1', 'otorgado');
  end if;

  -- Rutina de ejemplo
  if not exists (select 1 from public.rutinas where id_usuario = v_id) then
    insert into public.rutinas (id_usuario, titulo, descripcion)
    values (v_id, 'Rutina semanal de bienestar',
            'Borrador orientativo de ejemplo. No es una prescripción médica; detén la actividad ante dolor o malestar.')
    returning id_rutina into v_rutina;

    insert into public.rutina_detalles (id_rutina, id_ejercicio, dia_semana, orden, series_objetivo, repeticiones_objetivo)
    select v_rutina, e.id_ejercicio, d.dia, d.orden, d.series, d.reps
    from (values
      (1, 1, 'Caminata', 1, '10 a 15 min a tu ritmo'),
      (1, 2, 'Sentadilla con peso corporal', 2, '8 a 12 a tu ritmo'),
      (1, 3, 'Plancha sobre antebrazos', 2, '20 a 30 s a tu ritmo'),
      (3, 1, 'Caminata', 1, '10 a 15 min a tu ritmo'),
      (3, 2, 'Puente de glúteos', 2, '8 a 12 a tu ritmo'),
      (3, 3, 'Estiramientos generales', 1, '5 a 10 min'),
      (5, 1, 'Bicicleta', 1, '15 min a tu ritmo'),
      (5, 2, 'Flexiones apoyando las rodillas', 2, '6 a 10 a tu ritmo'),
      (5, 3, 'Estiramientos generales', 1, '5 a 10 min')
    ) as d(dia, orden, nombre, series, reps)
    join public.catalogo_ejercicios e on e.nombre = d.nombre;
  end if;

  -- Entrenamientos de ejemplo
  if not exists (select 1 from public.sesiones_ejercicio where id_usuario = v_id) then
    insert into public.sesiones_ejercicio (id_usuario, id_rutina, titulo, inicio, duracion_min, estado, observaciones)
    values (v_id, v_rutina, 'Caminata y sentadillas', now() - interval '2 days', 35, 'completada', 'Me sentí con energía.')
    returning id_sesion into v_s1;

    insert into public.series_ejecutadas (id_sesion, id_ejercicio, numero, repeticiones)
    select v_s1, e.id_ejercicio, n, 10
    from public.catalogo_ejercicios e, generate_series(1, 3) as n
    where e.nombre = 'Sentadilla con peso corporal';

    insert into public.sesiones_ejercicio (id_usuario, titulo, inicio, duracion_min, estado, observaciones)
    values (v_id, 'Caminata en el parque', now() - interval '5 days', 25, 'completada', '')
    returning id_sesion into v_s2;
  end if;

  -- Alimentación de ejemplo
  if not exists (select 1 from public.registros_alimentacion where id_usuario = v_id) then
    insert into public.registros_alimentacion (id_usuario, fecha_consumo, descripcion, notas) values
      (v_id, now() - interval '3 hours', 'Avena con fruta y un vaso de agua', 'Desayuno tranquilo'),
      (v_id, now() - interval '1 day', 'Frijoles con tortilla y ensalada', ''),
      (v_id, now() - interval '1 day 6 hours', 'Yogur natural con nueces', 'Colación'),
      (v_id, now() - interval '2 days', 'Sopa de verduras y pollo', 'Cena ligera');
  end if;

  -- Hábitos de ejemplo (el día sin registro y el no realizado se ven distintos en la gráfica)
  if not exists (select 1 from public.habitos where id_usuario = v_id) then
    insert into public.habitos (id_usuario, nombre, tipo_medicion, unidad, meta)
    values (v_id, 'Beber agua', 'cantidad', 'vasos', 8) returning id_habito into v_h1;
    insert into public.habitos (id_usuario, nombre, tipo_medicion, unidad)
    values (v_id, 'Caminar 20 minutos', 'check', '') returning id_habito into v_h2;

    insert into public.registros_habitos (id_habito, fecha, estado, valor)
    select v_h1, current_date - t.g, 'realizado', t.v
    from (values (0, 6), (1, 8), (2, 5), (4, 7), (5, 8), (6, 4)) as t(g, v);

    insert into public.registros_habitos (id_habito, fecha, estado, valor)
    select v_h2, current_date - t.g, t.e, case when t.e = 'realizado' then 1 else null end
    from (values (0, 'realizado'), (1, 'realizado'), (2, 'no_realizado'), (3, 'realizado'), (5, 'realizado')) as t(g, e);
  end if;

  -- Conversación de ejemplo con fuente
  if not exists (select 1 from public.conversaciones where id_usuario = v_id) then
    insert into public.conversaciones (id_usuario, titulo)
    values (v_id, '¿Cómo mantengo la constancia?') returning id_conversacion into v_conv;

    insert into public.mensajes (id_conversacion, emisor, contenido, fundamentado, creado_en)
    values (v_conv, 'usuario', '¿Cómo puedo mantener la constancia con mis hábitos?', false, now());

    insert into public.mensajes (id_conversacion, emisor, contenido, fundamentado, creado_en)
    values (v_conv, 'asistente',
      'Empieza con metas pequeñas y concretas, y asócialas a una rutina que ya tengas, por ejemplo beber agua al levantarte. '
      || 'Un día sin registro no significa que hayas fallado: puedes retomarlo cuando quieras. [Constancia en los hábitos]',
      true, now() + interval '1 second')
    returning id_mensaje into v_msg;

    select id_fuente into v_fuente from public.fuentes_conocimiento where titulo = 'Constancia en los hábitos' limit 1;
    if v_fuente is not null then
      insert into public.citas_mensajes (id_mensaje, id_fuente) values (v_msg, v_fuente);
    end if;
  end if;
end;
$$;
