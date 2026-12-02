// Generador de la rutina semanal (RF-EJE-01). Es orientativo y NO es una prescripción:
// siempre se muestra una vista previa y solo se guarda si la persona confirma (RN-03).

import type { Experiencia } from "./constantes";
import { etiquetaObjetivo, type ObjetivoPlan } from "./planes";

export interface EjercicioCatalogo {
  id_ejercicio: string;
  nombre: string;
  grupo: string | null;
  equipo: string | null;
  nivel: string | null;
}

export interface EntradaBorrador {
  objetivo: ObjetivoPlan;
  experiencia: Experiencia;
  dias: number;
  minutos: number;
  lugar_equipo: string;
  adaptaciones: string;
  cuidarImpacto?: boolean; // por edad o medidas se evitan saltos y trote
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
  duracion_min: number;
  detalles: DetalleBorrador[];
  supuestos: string[];
}

const DIAS_POR_FRECUENCIA: Record<number, number[]> = {
  1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 7],
};

type TipoDia = "completo" | "superior" | "inferior" | "cardio";

const NOMBRE_DIA: Record<TipoDia, string> = {
  completo: "Cuerpo completo", superior: "Tren superior", inferior: "Piernas y abdomen", cardio: "Cardio y abdomen",
};

// Grupos que se trabajan en cada tipo de día, en orden de prioridad (se recortan según el tiempo).
const GRUPOS_DIA: Record<TipoDia, string[]> = {
  completo: ["piernas", "pecho", "espalda", "hombros", "core", "brazos"],
  superior: ["pecho", "espalda", "hombros", "brazos", "pecho", "espalda", "core"],
  inferior: ["piernas", "piernas", "core", "piernas", "core", "piernas", "core"],
  cardio: ["cardio", "core", "cardio", "core", "piernas", "cardio", "core"],
};

// En los días de cuerpo completo siempre hay piernas y los demás grupos se turnan, para que en
// sesiones cortas ninguno se quede fuera de la semana.
function gruposDelDia(tipo: TipoDia, vuelta: number, lugares: number): string[] {
  if (tipo !== "completo") return GRUPOS_DIA[tipo].slice(0, lugares);
  const [fijo, ...resto] = GRUPOS_DIA.completo;
  const inicio = (vuelta * Math.max(lugares - 1, 1)) % resto.length;
  return [fijo, ...resto.slice(inicio), ...resto.slice(0, inicio)].slice(0, lugares);
}

function repartoSemanal(objetivo: ObjetivoPlan, dias: number): TipoDia[] {
  let ciclo: TipoDia[];
  if (objetivo === "musculo" || objetivo === "subir_peso") {
    ciclo = dias <= 3 ? ["completo"] : ["superior", "inferior"];
  } else if (objetivo === "bajar_grasa") {
    ciclo = ["completo", "cardio"];
  } else {
    ciclo = ["completo", "cardio", "completo"];
  }
  return Array.from({ length: dias }, (_, i) => ciclo[i % ciclo.length]);
}

export function equiposDisponibles(texto: string): Set<string> {
  const t = texto.toLowerCase();
  const equipos = new Set<string>(["sin equipo"]);
  const gimnasio = /gimnasio|gym/.test(t);
  if (gimnasio || /mancuern|pesas/.test(t)) equipos.add("mancuernas");
  if (gimnasio || /banda|liga/.test(t)) equipos.add("banda elástica");
  if (gimnasio || /bici/.test(t)) equipos.add("bicicleta");
  return equipos;
}

const CON_IMPACTO = /salto|trote|escalador/i;
const ISOMETRICO = /plancha/i;
// Ejercicios complementarios: solo se usan después de los principales de su grupo.
const COMPLEMENTARIO = /talones|abdominales cortos|elevaciones en y/i;

export function construirBorrador(entrada: EntradaBorrador, catalogo: EjercicioCatalogo[]): Borrador {
  const equipos = equiposDisponibles(entrada.lugar_equipo);
  const bajoImpacto = !!entrada.cuidarImpacto || /bajo impacto|rodilla|sin saltos/i.test(entrada.adaptaciones);
  const principiante = entrada.experiencia === "principiante";

  // Se filtran por equipo, nivel e impacto; quien empieza solo recibe ejercicios de nivel principiante.
  const elegibles = catalogo.filter((e) => {
    if (!equipos.has((e.equipo ?? "sin equipo").toLowerCase())) return false;
    if (principiante && e.nivel !== "principiante") return false;
    if (bajoImpacto && CON_IMPACTO.test(e.nombre)) return false;
    return true;
  });

  // Dentro de cada grupo van primero los que aprovechan el equipo disponible.
  const porGrupo = new Map<string, EjercicioCatalogo[]>();
  for (const e of [...elegibles].sort((a, b) => {
    const pa = (a.equipo ?? "sin equipo") === "sin equipo" ? 1 : 0;
    const pb = (b.equipo ?? "sin equipo") === "sin equipo" ? 1 : 0;
    const ca = COMPLEMENTARIO.test(a.nombre) ? 1 : 0;
    const cb = COMPLEMENTARIO.test(b.nombre) ? 1 : 0;
    // La sentadilla va primero en piernas por ser el movimiento más completo.
    const sa = /^sentadilla/i.test(a.nombre) ? 0 : 1;
    const sb = /^sentadilla/i.test(b.nombre) ? 0 : 1;
    return ca - cb || pa - pb || sa - sb || a.nombre.localeCompare(b.nombre, "es");
  })) {
    const g = e.grupo ?? "otro";
    porGrupo.set(g, [...(porGrupo.get(g) ?? []), e]);
  }

  const frecuencia = Math.min(Math.max(entrada.dias, 1), 7);
  const dias = DIAS_POR_FRECUENCIA[frecuencia];
  const reparto = repartoSemanal(entrada.objetivo, frecuencia);
  const cuantos = entrada.minutos <= 20 ? 3 : entrada.minutos <= 30 ? 4 : entrada.minutos <= 45 ? 5 : entrada.minutos <= 60 ? 6 : 7;
  const deFuerza = entrada.objetivo === "musculo" || entrada.objetivo === "subir_peso";
  const series = principiante ? (deFuerza ? 3 : 2) : deFuerza ? 4 : 3;
  const repeticiones = deFuerza ? "8 a 12 repeticiones" : entrada.objetivo === "bajar_grasa" ? "12 a 15 repeticiones" : "10 a 12 repeticiones";
  const minutosCardio = Math.min(30, Math.max(5, Math.round(entrada.minutos * (entrada.objetivo === "bajar_grasa" ? 0.3 : 0.2))));

  const usos = new Map<string, number>(); // rota los ejercicios de cada grupo a lo largo de la semana
  const detalles: DetalleBorrador[] = [];

  dias.forEach((dia, i) => {
    const tipo = reparto[i];
    const grupos = gruposDelDia(tipo, reparto.slice(0, i).filter((x) => x === tipo).length, cuantos - 1);
    // El último lugar cierra la sesión: cardio si se busca bajar grasa; si no, estiramientos.
    grupos.push(entrada.objetivo === "bajar_grasa" && tipo !== "cardio" ? "cardio" : "movilidad");
    const elegidos = new Set<string>();
    for (const grupo of grupos) {
      const opciones = porGrupo.get(grupo) ?? [];
      if (opciones.length === 0) continue;
      const inicio = usos.get(grupo) ?? 0;
      const e = opciones.map((_, k) => opciones[(inicio + k) % opciones.length]).find((x) => !elegidos.has(x.id_ejercicio));
      if (!e) continue;
      usos.set(grupo, inicio + 1);
      elegidos.add(e.id_ejercicio);
      const esCardio = grupo === "cardio";
      const esMovilidad = grupo === "movilidad";
      detalles.push({
        id_ejercicio: e.id_ejercicio,
        nombre: e.nombre,
        dia_semana: dia,
        orden: elegidos.size,
        series_objetivo: esCardio || esMovilidad ? 1 : series,
        repeticiones_objetivo: esCardio ? `${minutosCardio} min a tu ritmo` : esMovilidad ? "5 min" : ISOMETRICO.test(e.nombre) ? "20 a 40 segundos" : repeticiones,
      });
    }
  });

  const supuestos = [
    `${frecuencia} día(s) por semana (${dias.map((_, i) => NOMBRE_DIA[reparto[i]].toLowerCase()).filter((v, i, a) => a.indexOf(v) === i).join(", ")}), de unos ${entrada.minutos} minutos.`,
    `Equipo considerado: ${[...equipos].join(", ")}.`,
    `Nivel: ${entrada.experiencia}.`,
    "Descansa de 60 a 90 segundos entre series y empieza con una carga que te permita cuidar la postura.",
  ];
  if (bajoImpacto) supuestos.push("Se evitan saltos y trote para cuidar tus articulaciones.");
  if (entrada.adaptaciones.trim()) {
    supuestos.push(`Adaptaciones que indicaste: «${entrada.adaptaciones.trim()}». Ajusta o cambia los ejercicios a tu comodidad.`);
  }

  return {
    titulo: `Rutina para ${etiquetaObjetivo(entrada.objetivo).toLowerCase()}`,
    descripcion:
      "Rutina orientativa para revisar y editar. No es una prescripción médica ni un plan clínico. " +
      "Detén la actividad ante dolor o malestar y consulta a un profesional de la salud si lo necesitas.",
    duracion_min: entrada.minutos,
    detalles,
    supuestos,
  };
}
