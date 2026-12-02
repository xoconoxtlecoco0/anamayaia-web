// Sugerencias para hoy en Inicio (seguimiento sin IA). Reglas simples y amables: celebran lo logrado,
// recuerdan lo pendiente y ofrecen ayuda sin presionar. Un día sin registro nunca es un fallo (RN-06).

import { ultimosDias } from "./fechas";

export interface Sugerencia {
  id: string;
  tono: "celebracion" | "recordatorio" | "ayuda";
  texto: string;
  etiqueta: string;
  ruta: string;
}

export interface EntradaSugerencias {
  hoy: string;
  tienePerfil: boolean;
  habitos: { id_habito: string; nombre: string }[];
  registros: { id_habito: string; fecha: string; estado: string }[];
  sesionesUltimos7: number;
}

export function generarSugerencias(e: EntradaSugerencias): Sugerencia[] {
  if (!e.tienePerfil) return [];
  const resultado: Sugerencia[] = [];
  const dias = ultimosDias(7, e.hoy);
  const ultimos3 = dias.slice(-3);

  if (e.habitos.length === 0) {
    resultado.push({ id: "crear-habito", tono: "ayuda", texto: "Un hábito pequeño es un gran comienzo. ¿Creamos el primero?", etiqueta: "Crear un hábito", ruta: "/habitos" });
  }

  for (const h of e.habitos.slice(0, 5)) {
    const propios = e.registros.filter((r) => r.id_habito === h.id_habito && r.estado !== "no_registrado");
    const realizados = new Set(propios.filter((r) => r.estado === "realizado").map((r) => r.fecha));
    const hoyRegistrado = propios.some((r) => r.fecha === e.hoy);
    const sinRegistroReciente = !propios.some((r) => ultimos3.includes(r.fecha));

    if (realizados.size >= 4) {
      resultado.push({ id: `celebra-${h.id_habito}`, tono: "celebracion", texto: `¡Vas muy bien con «${h.nombre}»! ${realizados.size} de los últimos 7 días.`, etiqueta: "Ver mi semana", ruta: "/habitos" });
    } else if (sinRegistroReciente) {
      const pregunta = `Me cuesta mantener el hábito «${h.nombre}». ¿Cómo puedo hacerlo más fácil?`;
      resultado.push({ id: `ayuda-${h.id_habito}`, tono: "ayuda", texto: `No hay registros recientes de «${h.nombre}». Sin presión: ¿lo hacemos más fácil?`, etiqueta: "Pedir ideas a Anaya", ruta: `/asistente?pregunta=${encodeURIComponent(pregunta)}` });
    } else if (!hoyRegistrado) {
      resultado.push({ id: `hoy-${h.id_habito}`, tono: "recordatorio", texto: `Hoy todavía no registras «${h.nombre}».`, etiqueta: "Registrar", ruta: "/habitos" });
    }
  }

  if (e.sesionesUltimos7 === 0) {
    resultado.push({ id: "sin-entrenamientos", tono: "ayuda", texto: "Esta semana no has registrado entrenamientos. Una caminata corta también cuenta.", etiqueta: "Registrar actividad", ruta: "/rutinas?vista=historial" });
  }

  const orden = { celebracion: 0, recordatorio: 1, ayuda: 2 } as const;
  return resultado.sort((a, b) => orden[a.tono] - orden[b.tono]).slice(0, 4);
}
