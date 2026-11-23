-- AnamayaIA · Datos semilla
-- 1) Catálogo de ejercicios generales, sin carga ni prescripción.
-- 2) Fuentes internas en BORRADOR para el RAG. NO están validadas clínicamente: deben
--    sustituirse por material revisado y autorizado antes de cualquier uso público (RF-IA-03).

insert into public.catalogo_ejercicios (nombre, grupo, equipo, nivel) values
  ('Caminata', 'cardio', 'sin equipo', 'principiante'),
  ('Sentadilla con peso corporal', 'piernas', 'sin equipo', 'principiante'),
  ('Puente de glúteos', 'piernas', 'sin equipo', 'principiante'),
  ('Flexiones apoyando las rodillas', 'pecho', 'sin equipo', 'principiante'),
  ('Plancha sobre antebrazos', 'core', 'sin equipo', 'principiante'),
  ('Zancadas alternas', 'piernas', 'sin equipo', 'intermedia'),
  ('Flexiones de brazos', 'pecho', 'sin equipo', 'intermedia'),
  ('Remo con banda elástica', 'espalda', 'banda elástica', 'principiante'),
  ('Press de hombros con mancuernas', 'hombros', 'mancuernas', 'intermedia'),
  ('Peso muerto rumano con mancuernas', 'piernas', 'mancuernas', 'intermedia'),
  ('Trote suave', 'cardio', 'sin equipo', 'intermedia'),
  ('Estiramientos generales', 'movilidad', 'sin equipo', 'principiante'),
  ('Bicicleta', 'cardio', 'bicicleta', 'principiante'),
  ('Saltos de tijera', 'cardio', 'sin equipo', 'intermedia')
on conflict (nombre) do nothing;

insert into public.fuentes_conocimiento (titulo, origen, version, fecha_revision, autorizada, contenido) values
  ('Constancia en los hábitos', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'La constancia mejora cuando el hábito es pequeño, concreto y se asocia a una rutina que ya existe, por ejemplo beber agua después de levantarse. Conviene empezar con metas fáciles y subirlas poco a poco. Un día sin registro no significa que el hábito se haya incumplido: puede simplemente no haberse anotado.'),
  ('Actividad física general', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'Para empezar a moverse se puede proponer actividad gradual según la experiencia, el tiempo disponible y el equipo con el que se cuenta. Caminar, estirar y ejercicios con el peso del cuerpo son opciones accesibles. Si aparece dolor o malestar durante la actividad, se debe detener y consultar a un profesional de la salud.'),
  ('Descanso y recuperación', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'Los días de descanso forman parte de una rutina sostenible. Alternar días de actividad con días de descanso o de movimiento suave ayuda a mantener la motivación. Dormir con regularidad y evitar aumentar de golpe la actividad son hábitos generales recomendables.'),
  ('Alimentación general', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'La orientación alimentaria general se limita a ideas informativas: incluir variedad de alimentos, frutas, verduras, cereales integrales y legumbres según gustos, presupuesto y disponibilidad. No se ofrecen dietas restrictivas, conteo obligatorio de calorías ni indicaciones médicas. Las alergias o intolerancias deben consultarse con un profesional.'),
  ('Hidratación', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'Mantener un vaso de agua a la vista y beber a lo largo del día ayuda a crear el hábito de hidratarse. Las necesidades varían entre personas y según el clima o la actividad, por lo que no se fija una cantidad obligatoria.'),
  ('Organizar la semana de ejercicio', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'Una forma sencilla de organizar la semana es reservar los días y la duración disponibles, elegir actividades conocidas y dejar margen para imprevistos. Si se pierde una sesión, se puede reprogramar sin culpa. Es útil registrar lo realizado para ver el progreso sin compararse con otras personas.'),
  ('Motivación y metas realistas', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'Las metas realistas se plantean en pasos pequeños y medibles. Celebrar avances pequeños, evitar el todo o nada y volver a empezar después de una pausa favorecen la continuidad. El objetivo es el bienestar general, no la perfección.'),
  ('Límites de esta aplicación', 'Equipo AnamayaIA (borrador interno)', 'borrador-0.1', null, true,
   'AnamayaIA ofrece orientación de bienestar general para personas adultas. No diagnostica, no trata enfermedades, no prescribe medicamentos ni dietas clínicas y no sustituye a profesionales de la salud. Ante síntomas, lesiones, trastornos alimentarios o situaciones de riesgo, se debe acudir a atención profesional o a servicios de emergencia.');
