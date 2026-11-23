// Resumen semanal de hábitos. Regla de negocio RN-06 y RF-HAB-03:
// un día SIN registro es distinto de un día marcado como "no realizado".

import { ultimosDias } from "./fechas";

export interface RegistroHabito {
  fecha: string;
  estado: "realizado" | "no_realizado" | "no_registrado";
  valor: number | null;
}

export type EstadoDia = "realizado" | "no_realizado" | "sin_registro";

export interface DiaResumen {
  fecha: string;
  estado: EstadoDia;
  total: number;
}

export interface ResumenSemanal {
  dias: DiaResumen[];
  maximo: number;
}

export function resumenSemanal(registros: RegistroHabito[], hoy: string, dias = 7): ResumenSemanal {
  const resultado = ultimosDias(dias, hoy).map((fecha): DiaResumen => {
    const delDia = registros.filter((r) => r.fecha === fecha && r.estado !== "no_registrado");
    if (delDia.length === 0) return { fecha, estado: "sin_registro", total: 0 };
    const realizados = delDia.filter((r) => r.estado === "realizado");
    if (realizados.length === 0) return { fecha, estado: "no_realizado", total: 0 };
    // Si no hay valor numérico (hábito de tipo "check") cada registro cuenta como 1.
    const total = realizados.reduce((suma, r) => suma + (r.valor ?? 1), 0);
    return { fecha, estado: "realizado", total };
  });
  return { dias: resultado, maximo: Math.max(1, ...resultado.map((d) => d.total)) };
}

// Alto relativo (en porcentaje) de la barra de un día, con un mínimo visible si hay actividad.
export function alturaBarra(dia: DiaResumen, maximo: number): number {
  if (dia.estado !== "realizado") return dia.estado === "no_realizado" ? 6 : 4;
  return Math.max(8, Math.round((dia.total / maximo) * 100));
}
