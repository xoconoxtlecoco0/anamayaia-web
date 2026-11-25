-- AnamayaIA · Recursos multimedia, personalización y respuestas estructuradas del asistente
-- 1) Biblioteca curada de videos (el asistente solo puede mostrar recursos de esta lista; nunca inventa enlaces).
-- 2) Nuevo consentimiento separado: «personalizacion_ia».
-- 3) Respuesta estructurada del asistente guardada en mensajes.estructura.
-- 4) Consentimiento de personalización para la cuenta de invitado.
-- Los videos fueron verificados con el servicio oEmbed de YouTube (existen y permiten incrustarse),
-- pero su contenido NO ha sido revisado por un profesional: estado_revision = 'pendiente'.
-- Es idempotente: se puede ejecutar varias veces.

-- ---------------------------------------------------------------------------
-- 1. Biblioteca de recursos
-- ---------------------------------------------------------------------------
create table if not exists public.recursos_multimedia (
  id_recurso uuid primary key default gen_random_uuid(),
  tipo text not null default 'video' check (tipo in ('video', 'imagen', 'articulo')),
  proveedor text not null default 'youtube' check (proveedor in ('youtube', 'otro')),
  id_externo text not null check (id_externo ~ '^[A-Za-z0-9_-]{6,20}$'),
  titulo text not null check (length(btrim(titulo)) between 3 and 160),
  canal text not null check (length(canal) between 2 and 120),
  temas text[] not null,                         -- palabras clave sin acentos y en minúsculas
  idioma text not null default 'es',
  estado_revision text not null default 'pendiente' check (estado_revision in ('pendiente', 'aprobado', 'rechazado')),
  revisado_por text,
  fecha_revision date,
  creado_en timestamptz not null default now(),
  unique (proveedor, id_externo)
);
create index if not exists idx_recursos_temas on public.recursos_multimedia using gin (temas);

alter table public.recursos_multimedia enable row level security;
drop policy if exists recursos_ver on public.recursos_multimedia;
create policy recursos_ver on public.recursos_multimedia for select to authenticated
  using (estado_revision <> 'rechazado');
revoke all on public.recursos_multimedia from anon, authenticated;
grant select on public.recursos_multimedia to authenticated;

-- Búsqueda por coincidencia de temas. Los términos llegan ya sin acentos y solo con letras.
create or replace function public.buscar_recursos(p_terminos text[], p_max integer default 2)
returns table (id_recurso uuid, tipo text, id_externo text, titulo text, canal text, coincidencias integer)
language sql stable security invoker set search_path = '' as $$
  select r.id_recurso, r.tipo, r.id_externo, r.titulo, r.canal,
         cardinality(array(select unnest(r.temas) intersect select unnest(p_terminos)))::integer as coincidencias
  from public.recursos_multimedia r
  where r.estado_revision <> 'rechazado'
    and cardinality(p_terminos) > 0
    and r.temas && p_terminos
  order by coincidencias desc, r.titulo
  limit least(greatest(p_max, 1), 4)
$$;
revoke all on function public.buscar_recursos(text[], integer) from public, anon;
grant execute on function public.buscar_recursos(text[], integer) to authenticated;

insert into public.recursos_multimedia (id_externo, titulo, canal, temas)
select v.id_externo, v.titulo, v.canal, v.temas
from (values
  ('3NYbyLVA3hg', 'Higiene del sueño en 8 pautas', 'Salud Integral y Emocional', array['sueno','sue','dormir','descanso','descansar','higiene','despierto','despertar','noche','insomnio','duermo']),
  ('6Q3h816ESd0', 'Hábitos y rutinas saludables: higiene del sueño', 'Grupo sanitario Ribera', array['sueno','dormir','descanso','descansar','habitos','habito','rutina','rutinas','higiene']),
  ('R1Wfw19anFk', 'El arte de dormir: claves para un sueño de calidad', 'Instituto Departamental de Salud de Nariño', array['sueno','dormir','descanso','descansar','calidad','noche']),
  ('NSCCzd-CoUs', '5 ejercicios de respiración para aliviar el estrés', 'Psicólogo Hugo Vásquez', array['respiracion','respirar','estres','estresado','relajacion','relajar','relajarme','calma','tension']),
  ('ScY6eActGU8', '3 ejercicios de respiración para reducir el estrés', 'Tu Dosis Psicológica', array['respiracion','respirar','estres','estresado','relajacion','relajar','relajarme','calma','tension']),
  ('CIrjWrhLl5k', 'Técnica de respiración 4-7-8 para relajarse', 'Pausa Para Meditar', array['respiracion','respirar','relajacion','relajar','relajarme','dormir','sueno','calma','estres']),
  ('gwDZRjdBnRo', 'Pausa activa de movilidad y estiramientos', 'Unizar Saludable', array['pausa','pausas','activa','activas','estiramiento','estiramientos','estirar','oficina','sentado','trabajo','movilidad','escritorio']),
  ('KIoQrffN3f8', '10 estiramientos para la oficina', 'Fisioterapia Querétaro', array['estiramiento','estiramientos','estirar','oficina','sentado','sedentario','sedentarismo','trabajo','pausa','pausas','espalda','cuello']),
  ('NUsdN_6FYpY', 'Estiramientos durante el home office', 'UDLAP', array['estiramiento','estiramientos','estirar','oficina','home','casa','trabajo','sentado','pausa','pausas']),
  ('ZkHyyEknr78', 'Pausa activa para el cuello', 'Activa Corporativa', array['cuello','pausa','pausas','activa','estiramiento','estiramientos','oficina','computadora','tension']),
  ('XY_lY0NRpGQ', 'Calentamiento de 10 minutos para evitar lesiones', 'gymvirtual', array['calentamiento','calentar','antes','ejercicio','entrenar','entrenamiento','lesiones','preparar']),
  ('kolMQ_Zq1sU', 'Calentamiento completo de 5 minutos', 'Gotofit – Rutinas de Ejercicios en Casa', array['calentamiento','calentar','antes','ejercicio','entrenar','entrenamiento','casa','minutos']),
  ('8I17t1Sl9C4', 'Rutina para principiantes de 20 minutos en casa', 'Chuy Almada', array['rutina','rutinas','principiante','principiantes','empezar','comenzar','casa','ejercicio','ejercicios','entrenar','minutos']),
  ('q12mV3CN0JU', 'Ejercicios para principiantes en casa (24 min, sin equipo)', 'Chuy Almada', array['rutina','rutinas','principiante','principiantes','empezar','comenzar','casa','ejercicio','ejercicios','equipo','facil']),
  ('l8iRf5WXEBw', 'Ponte fuerte en casa sin material: rutina para principiantes', 'Nachogst', array['fuerza','fuerte','casa','principiante','principiantes','ejercicio','ejercicios','rutina','material']),
  ('EZPlx5ZFN3k', 'Caminar: recomendaciones básicas', 'Fundación Española del Corazón', array['caminar','caminata','caminatas','camino','pasos','empezar','cardio','corazon','actividad']),
  ('RrphLKih470', 'Cómo caminar correctamente', 'Revista Salud Coomeva', array['caminar','caminata','caminatas','postura','pasos','tecnica']),
  ('dpS0MkxUAXM', 'Consejos para comenzar a hacer deporte', 'DW Español', array['empezar','comenzar','deporte','ejercicio','ejercicios','motivacion','actividad','consejos']),
  ('UKKY4wd-RpI', 'Hábitos saludables para una mejor salud', 'Mid-Atlantic Permanente Medicine', array['habito','habitos','saludable','saludables','constancia','rutina']),
  ('WpzKKZl1x2k', 'Cómo crear un hábito fácilmente: mini hábitos', 'Hazla-Fácil', array['habito','habitos','constancia','pequeno','pequenos','mini','empezar','crear']),
  ('G6xgDk3k8BY', 'Cómo ser constante y crear nuevos hábitos y rutinas', 'Felicidad y Productividad «Happyctivity»', array['constancia','constante','habito','habitos','rutina','rutinas','motivacion','disciplina']),
  ('OFpmHfnQcIU', 'Cómo construir un plato saludable y equilibrado', 'Escuela de Salud Villanueva de la Cañada', array['alimentacion','plato','comida','comidas','comer','equilibrada','equilibrado','saludable','variedad','menu']),
  ('KSc-rFRRSRo', 'El plato del bien comer', 'Dirección de Educación Qro', array['alimentacion','plato','comida','comidas','comer','variedad','menu','nutrirte']),
  ('nCWqTEmNOkA', 'Ejercicios para mejorar el equilibrio para mayores', 'Fisioterapia Querétaro', array['mayores','mayor','equilibrio','caidas','adultos','abuelos','60','vejez']),
  ('oE3ks1gqg0o', '10 ejercicios de equilibrio para personas mayores', 'Clínica Rozalén', array['mayores','mayor','equilibrio','caidas','adultos','abuelos','60','silla']),
  ('xUoL5ShGYto', 'Ejercicios de equilibrio para mayores', 'FisioSenior', array['mayores','mayor','equilibrio','caidas','adultos','abuelos','60','silla']),
  ('O_XD_3dtkXw', 'Rutina de ejercicios de movilidad para personas mayores', 'Origenkinesis Fisioterapia y ejercicio', array['mayores','mayor','movilidad','adultos','abuelos','60','articulaciones','rigidez'])
) as v(id_externo, titulo, canal, temas)
where not exists (select 1 from public.recursos_multimedia r where r.proveedor = 'youtube' and r.id_externo = v.id_externo);

-- ---------------------------------------------------------------------------
-- 2. Consentimiento de personalización (separado del consentimiento de uso de IA)
-- ---------------------------------------------------------------------------
alter table public.consentimientos drop constraint if exists consentimientos_finalidad_check;
alter table public.consentimientos
  add constraint consentimientos_finalidad_check
  check (finalidad in ('procesamiento_ia', 'memoria_ia', 'personalizacion_ia'));

-- ---------------------------------------------------------------------------
-- 3. Respuesta estructurada del asistente
-- ---------------------------------------------------------------------------
alter table public.mensajes add column if not exists estructura jsonb;

-- ---------------------------------------------------------------------------
-- 4. La cuenta de invitado ya viene con la personalización activada
-- ---------------------------------------------------------------------------
insert into public.consentimientos (id_usuario, finalidad, version_texto, estado)
select u.id, 'personalizacion_ia', '2026-11-v1', 'otorgado'
from auth.users u
where u.email = 'invitado@anamayaia.app'
  and exists (select 1 from public.perfiles_usuario p where p.id_usuario = u.id)
  and not exists (select 1 from public.consentimientos c where c.id_usuario = u.id and c.finalidad = 'personalizacion_ia');
