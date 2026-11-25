-- AnamayaIA · Corpus ampliado de fuentes internas (borrador 0.2)
-- Son textos generales de bienestar redactados por el equipo. NO tienen validación clínica ni
-- profesional: deben ser revisados y, si procede, sustituidos por material autorizado antes de
-- cualquier uso público (RF-IA-03, HU-18). Ninguno prescribe tratamientos ni dietas.
-- Es idempotente: no duplica fuentes que ya existan con el mismo título.

insert into public.fuentes_conocimiento (titulo, origen, version, fecha_revision, autorizada, contenido)
select v.titulo, 'Equipo AnamayaIA (borrador interno, pendiente de revisión profesional)', 'borrador-0.2', null, true, v.contenido
from (values
  ('Cuánta actividad física suele recomendarse',
   'Las guías generales para personas adultas suelen sugerir acumular a lo largo de la semana un tiempo de actividad física de intensidad moderada, junto con algunos días de ejercicios de fuerza. No hace falta empezar por esa meta: se puede comenzar con pocos minutos al día y avanzar poco a poco. Las personas con enfermedades, lesiones o dudas deben consultar a un profesional antes de iniciar.'),
  ('Caminata para empezar',
   'Caminar es una forma accesible de moverse. Se puede comenzar con 10 minutos a un paso cómodo, con calzado adecuado, y añadir unos minutos cada semana si la persona se siente bien. Elegir un horario fijo y un recorrido agradable ayuda a mantener la constancia.'),
  ('Calentamiento y enfriamiento',
   'Antes de hacer ejercicio conviene dedicar unos cinco minutos a movimientos suaves, como marcha en el lugar, círculos de hombros y de cadera. Al terminar, bajar el ritmo poco a poco y estirar con suavidad, sin rebotes ni dolor. Estas rutinas preparan al cuerpo y ayudan a terminar la sesión de forma tranquila.'),
  ('Progresión gradual',
   'Para avanzar con seguridad se aumenta una sola variable cada vez: un poco más de tiempo, de repeticiones o de dificultad. Aumentar varias cosas de golpe suele producir cansancio excesivo y abandono. Escuchar las señales del cuerpo y respetar los días de descanso forma parte del progreso.'),
  ('Señales para detener la actividad',
   'Se debe detener el ejercicio ante dolor intenso o que no cede, mareo, falta de aire inusual, náuseas o sensación de opresión en el pecho, y consultar a un profesional de la salud. Si los síntomas son graves o repentinos, se debe llamar a los servicios de emergencia. La aplicación no puede evaluar síntomas.'),
  ('Rutina básica con el peso del cuerpo',
   'Una rutina sencilla para principiantes puede incluir sentadilla, puente de glúteos, flexiones apoyando las rodillas y plancha, dos o tres días a la semana no consecutivos, con pocas series y repeticiones a un ritmo cómodo. Es más importante cuidar la técnica y la constancia que la velocidad o la cantidad. Es un ejemplo orientativo, no una prescripción.'),
  ('Movilidad y estiramientos',
   'Los estiramientos suaves se mantienen entre 15 y 30 segundos, respirando con calma y sin llegar al dolor. Dedicar unos minutos diarios a mover cuello, hombros, espalda y caderas puede aliviar la rigidez de pasar mucho tiempo sentado. Si aparece dolor persistente, conviene consultar a un profesional.'),
  ('Pausas activas durante el trabajo',
   'Cuando se pasa mucho tiempo sentado ayuda levantarse cada cierto tiempo, caminar un poco y estirar cuello, hombros y piernas durante uno o dos minutos. Programar un recordatorio facilita el hábito. Alternar posturas y ajustar la altura de la pantalla y de la silla también contribuye a la comodidad.'),
  ('Ejercicio en casa con poco espacio',
   'Con poco espacio se pueden hacer circuitos de ejercicios con el peso del cuerpo, subir y bajar escaleras o usar una silla estable como apoyo. Una banda elástica o botellas con agua pueden servir como material sencillo. Lo importante es elegir ejercicios conocidos y cómodos.'),
  ('Actividad física a partir de los 60 años',
   'En personas de 60 años o más suelen ser útiles el movimiento suave frecuente, los ejercicios de equilibrio y de fuerza ligera, y evitar riesgos de caídas, por ejemplo practicando cerca de un apoyo firme. Conviene empezar poco a poco y consultar a un profesional si hay enfermedades, medicación o dudas antes de iniciar.'),
  ('Constancia después de una recaída',
   'Perder una sesión o varios días no significa haber fallado. Una estrategia útil es tener una versión mínima del hábito, de unos cinco minutos, para los días difíciles, y retomar sin culpa. Evitar el todo o nada ayuda a mantener la continuidad a largo plazo.'),
  ('Apilar hábitos',
   'Una forma sencilla de crear un hábito es asociarlo a otro que ya existe: después de cepillarme los dientes, hago estiramientos por dos minutos. Se empieza con una acción pequeña y concreta, en el mismo momento del día, y se celebra cada vez que se cumple.'),
  ('Metas pequeñas y medibles',
   'Las metas se cumplen mejor cuando son concretas y medibles, por ejemplo caminar 15 minutos tres veces por semana, en lugar de querer ponerse en forma. Revisarlas cada semana y ajustarlas a la realidad evita la frustración. Se compara el progreso con el propio pasado, no con otras personas.'),
  ('Dormir mejor: hábitos generales',
   'Mantener horarios regulares para acostarse y levantarse, reducir pantallas y luz intensa antes de dormir, evitar cafeína en la tarde y cuidar que el dormitorio sea oscuro y tranquilo son hábitos generales que favorecen el descanso. Si los problemas de sueño son persistentes, se recomienda consultar a un profesional de la salud.'),
  ('Pausas de respiración y estrés cotidiano',
   'Respirar lento unos minutos, hacer una pausa, caminar o hablar con alguien de confianza pueden ayudar en momentos de tensión cotidiana. Estas ideas no sustituyen la atención psicológica: si el malestar es intenso o persistente, se recomienda buscar apoyo profesional.'),
  ('Planificar las comidas de la semana',
   'Hacer una lista de compras, definir de antemano algunas comidas sencillas y preparar porciones adicionales cuando se cocina facilita comer con variedad sin improvisar. Se puede planear con flexibilidad y cambiar el menú según el tiempo, el presupuesto y los gustos.'),
  ('Comer con atención',
   'Comer sin pantallas, con calma y masticando despacio permite notar el hambre y la saciedad y disfrutar los alimentos. No se trata de prohibir alimentos ni de sentir culpa, sino de observar cómo se siente la persona al comer.'),
  ('Comidas fuera de casa y reuniones',
   'En reuniones y comidas fuera de casa se puede disfrutar sin reglas estrictas. Algunas ideas generales son elegir platillos con verduras o legumbres cuando hay opción, compartir porciones y no compensar con restricciones al día siguiente.'),
  ('Colaciones y antojos',
   'Tener a la mano opciones sencillas como fruta, yogur natural, nueces o verduras con limón puede ayudar entre comidas. Los antojos son normales; no hace falta eliminarlos ni prohibir alimentos, sino buscar equilibrio y variedad a lo largo de la semana.'),
  ('Alimentarse bien con poco presupuesto',
   'Las legumbres, los cereales integrales, las verduras y frutas de temporada y los productos del mercado local suelen ser opciones accesibles y variadas. Cocinar en casa, preparar porciones para varios días y aprovechar sobras ayudan a cuidar el gasto.'),
  ('Leer etiquetas de forma sencilla',
   'Revisar la lista de ingredientes y el tamaño de la porción ayuda a conocer lo que se consume. Es un apoyo informativo: no es necesario contar todo ni obsesionarse con los números, y las dudas sobre alergias o condiciones de salud deben consultarse con un profesional.'),
  ('Hidratación y ejercicio',
   'Conviene beber agua antes, durante y después de la actividad, ajustando según el clima, la duración y la sed. Las necesidades varían entre personas, por lo que no se fija una cantidad única. Llevar una botella a la vista facilita el hábito.'),
  ('Cuándo consultar a un profesional',
   'Es recomendable consultar a un profesional de la salud antes de iniciar o cambiar la actividad física o la alimentación si hay embarazo, enfermedades crónicas, lesiones, uso de medicamentos, antecedentes de trastornos alimentarios o cualquier duda sobre la propia salud. AnamayaIA ofrece orientación general y no puede evaluar casos individuales.'),
  ('Cómo funcionan los registros en AnamayaIA',
   'En AnamayaIA un día sin registro de un hábito se muestra aparte de un día marcado como no realizado, y no cuenta como incumplimiento. Las metas son opcionales. Los borradores de rutina se pueden editar y solo se guardan cuando la persona los confirma.'),
  ('Qué datos usa el asistente de AnamayaIA',
   'El asistente solo recibe el texto de la pregunta y los últimos mensajes de la conversación actual. No recibe el correo ni los registros personales de la persona. Su uso es opcional y el consentimiento puede retirarse en cualquier momento desde el Centro de privacidad.')
) as v(titulo, contenido)
where not exists (select 1 from public.fuentes_conocimiento f where f.titulo = v.titulo);
