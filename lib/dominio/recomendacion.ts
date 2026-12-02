// Recomendación del módulo inicial (RF-EVA-07). Solo sugiere; no bloquea ningún otro módulo.

import type { Objetivo } from "./constantes";

export interface Recomendacion {
  ruta: string;
  modulo: string;
  motivo: string;
}

export function recomendarModulo(objetivo: Objetivo, habitoInicial?: string, aspectoAlimentacion?: string): Recomendacion {
  if (objetivo === "habitos" || (habitoInicial && habitoInicial !== "")) {
    return { ruta: "/habitos", modulo: "Hábitos", motivo: "Indicaste que quieres empezar por un hábito." };
  }
  if (objetivo === "fuerza" || objetivo === "condicion") {
    return { ruta: "/rutinas", modulo: "Entrenamiento", motivo: "Tu objetivo principal está relacionado con el ejercicio." };
  }
  if (aspectoAlimentacion && aspectoAlimentacion !== "") {
    return { ruta: "/alimentacion", modulo: "Alimentación", motivo: "Indicaste un aspecto de alimentación que quieres mejorar." };
  }
  return { ruta: "/habitos", modulo: "Hábitos", motivo: "Para el bienestar general, un hábito sencillo es un buen punto de partida." };
}
