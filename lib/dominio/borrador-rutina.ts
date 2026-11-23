// Generador de borradores de rutina (RF-EJE-01). Es orientativo y NO es una prescripción:
// siempre se muestra una vista previa y solo se guarda si la persona confirma (RN-03).

import type { Experiencia, Objetivo } from "./constantes";

export interface EjercicioCatalogo {
  id_ejercicio: string;
  nombre: string;
  grupo: string | null;
  equipo: string | null;
  nivel: string | null;
}

export interface EntradaBorrador {
  objetivo: Objetivo;
  experiencia: Experiencia;
  dias: number;
  minutos: number;
  lugar_equipo: string;
  adaptaciones: string;
}

export interface DetalleBorrador {
  id_ejercicio: string;
  nombre: string;
  dia_semana: number;
  orden: number;
  series_objetivo: number;
  repeticiones_objetivo: string;
}

export interface Borrador {
  titulo: string;
  descripcion: string;
  detalles: DetalleBorrador[];
  supuestos: string[];
}

const DIAS_POR_FRECUENCIA: Record<number, number[]> = {
  1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 7],
};

const GRUPOS_POR_OBJETIVO: Record<Objetivo, string[]> = {
  fuerza: ["piernas", "pecho", "espalda", "hombros", "core"],
  condicion: ["cardio", "piernas", "core", "movilidad"],
  habitos: ["cardio", "movilidad", "core"],
  bienestar: ["cardio", "movilidad", "piernas", "core"],
};

function equiposDisponibles(texto: string): Set<string> {
  const t = texto.toLowerCase();
  const equipos = new Set<string>(["sin equipo"]);
  if (/mancuern|pesas/.test(t)) equipos.add("mancuernas");
  if (/banda|liga/.test(t)) equipos.add("banda elástica");
  if (/bici/.test(t)) equipos.add("bicicleta");
  return equipos;
}

export function construirBorrador(entrada: EntradaBorrador, catalogo: EjercicioCatalogo[]): Borrador {
  const equipos = equiposDisponibles(entrada.lugar_equipo);
  const gruposPreferidos = GRUPOS_POR_OBJETIVO[entrada.objetivo];

  // Se filtran por equipo y nivel; las personas principiantes solo reciben ejercicios de nivel principiante.
  const elegibles = catalogo.filter((e) => {
    if (!equipos.has((e.equipo ?? "sin equipo").toLowerCase())) return false;
    if (entrada.experiencia === "principiante" && e.nivel === "intermedia") return false;
    return true;
  });
  const ordenados = [...elegibles].sort((a, b) => {
    const pa = gruposPreferidos.indexOf(a.grupo ?? "");
    const pb = gruposPreferidos.indexOf(b.grupo ?? "");
    return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb) || a.nombre.localeCompare(b.nombre, "es");
  });

  const dias = DIAS_POR_FRECUENCIA[Math.min(Math.max(entrada.dias, 1), 7)];
  const porSesion = entrada.minutos <= 20 ? 3 : entrada.minutos <= 45 ? 4 : 5;
  const series = entrada.experiencia === "principiante" ? 2 : 3;
  const detalles: DetalleBorrador[] = [];

  if (ordenados.length > 0) {
    dias.forEach((dia, indiceDia) => {
      for (let orden = 1; orden <= Math.min(porSesion, ordenados.length); orden++) {
        const e = ordenados[(indiceDia * 2 + orden - 1) % ordenados.length];
        const esCardio = e.grupo === "cardio" || e.grupo === "movilidad";
        detalles.push({
          id_ejercicio: e.id_ejercicio,
          nombre: e.nombre,
          dia_semana: dia,
          orden,
          series_objetivo: esCardio ? 1 : series,
          repeticiones_objetivo: esCardio ? "5 a 15 min a tu ritmo" : "8 a 12 a tu ritmo",
        });
      }
    });
  }

  const objetivoTexto: Record<Objetivo, string> = {
    condicion: "condición física", fuerza: "fuerza", habitos: "constancia", bienestar: "bienestar general",
  };
  const supuestos = [
    `${entrada.dias} día(s) por semana, hasta ${entrada.minutos} minutos por sesión.`,
    `Equipo considerado: ${[...equipos].join(", ")}.`,
    `Nivel: ${entrada.experiencia}.`,
  ];
  if (entrada.adaptaciones.trim()) {
    supuestos.push(`Adaptaciones que indicaste: «${entrada.adaptaciones.trim()}». Ajusta o cambia los ejercicios a tu comodidad.`);
  }

  return {
    titulo: `Borrador semanal de ${objetivoTexto[entrada.objetivo]}`,
    descripcion:
      "Borrador orientativo para revisar y editar. No es una prescripción médica ni un plan clínico. " +
      "Detén la actividad ante dolor o malestar y consulta a un profesional de la salud si lo necesitas.",
    detalles,
    supuestos,
  };
}
