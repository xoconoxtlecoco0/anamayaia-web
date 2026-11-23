// Interpretación de las respuestas abiertas sobre disponibilidad (RF-EVA-03, RF-EVA-05).
// Es un análisis determinista (sin IA): extrae días por semana y minutos por sesión,
// y pide aclaración cuando no puede estar seguro, en lugar de inventar valores.

export interface Disponibilidad {
  dias: number | null;
  minutos: number | null;
  aclaraciones: string[];
}

const NUMEROS: Record<string, number> = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7,
};

const NOMBRES_DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

function normalizar(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function extraerDias(t: string): number | null {
  // 1) "3 días", "tres veces por semana"
  const m = t.match(/\b(\d|un|una|uno|dos|tres|cuatro|cinco|seis|siete)\s*(dias?|veces)\b/);
  if (m) {
    const n = /^\d$/.test(m[1]) ? Number(m[1]) : NUMEROS[m[1]];
    if (n >= 1 && n <= 7) return n;
  }
  // 2) Lista de días: "lunes, miércoles y viernes"
  const nombrados = NOMBRES_DIAS.filter((d) => new RegExp(`\\b${d}s?\\b`).test(t));
  if (nombrados.length > 0) return nombrados.length;
  if (/\btodos los dias\b|\bdiario\b|\ba diario\b/.test(t)) return 7;
  return null;
}

function extraerMinutos(t: string): number | null {
  if (/\bmedia hora\b/.test(t)) return 30;
  const horasYMedia = t.match(/\b(\d|una|un|dos|tres)\s*horas?\s*y\s*media\b/);
  if (horasYMedia) {
    const h = /^\d$/.test(horasYMedia[1]) ? Number(horasYMedia[1]) : NUMEROS[horasYMedia[1]];
    return h * 60 + 30;
  }
  const horas = t.match(/\b(\d+(?:[.,]5)?|una|un|dos|tres)\s*(?:horas?|hrs?|h)\b/);
  if (horas) {
    const valor = /^\d/.test(horas[1]) ? Number(horas[1].replace(",", ".")) : NUMEROS[horas[1]];
    return Math.round(valor * 60);
  }
  const min = t.match(/\b(\d{1,3})\s*(?:minutos?|mins?|min)\b/);
  if (min) return Number(min[1]);
  return null;
}

// Interpreta las respuestas a las preguntas 4 y 5 (se pueden pasar juntas).
export function interpretarDisponibilidad(...respuestas: string[]): Disponibilidad {
  const t = normalizar(respuestas.filter(Boolean).join(". "));
  let dias = extraerDias(t);
  let minutos = extraerMinutos(t);
  const aclaraciones: string[] = [];

  if (dias !== null && (dias < 1 || dias > 7)) dias = null;
  if (minutos !== null && (minutos < 5 || minutos > 240)) {
    aclaraciones.push("La duración por sesión debe estar entre 5 y 240 minutos. ¿Puedes precisarla?");
    minutos = null;
  }
  if (dias === null) aclaraciones.push("No pudimos saber cuántos días por semana tienes. ¿Puedes indicarlo?");
  if (minutos === null && !aclaraciones.some((a) => a.includes("duración"))) {
    aclaraciones.push("No pudimos saber cuántos minutos tienes por sesión. ¿Puedes indicarlo?");
  }
  return { dias, minutos, aclaraciones };
}
