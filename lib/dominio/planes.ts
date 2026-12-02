// Reglas comunes de la rutina semanal y del plan de alimentación.

export const OBJETIVOS_PLAN = [
  { valor: "bajar_grasa", etiqueta: "Bajar grasa" },
  { valor: "musculo", etiqueta: "Ganar masa muscular" },
  { valor: "subir_peso", etiqueta: "Subir de peso" },
  { valor: "mantener", etiqueta: "Mantenerme y sentirme bien" },
] as const;

export type ObjetivoPlan = (typeof OBJETIVOS_PLAN)[number]["valor"];

export function etiquetaObjetivo(valor?: string | null): string {
  return OBJETIVOS_PLAN.find((o) => o.valor === valor)?.etiqueta ?? "Bienestar general";
}

export function leerObjetivo(valor?: string | null): ObjetivoPlan | null {
  return OBJETIVOS_PLAN.find((o) => o.valor === valor)?.valor ?? null;
}

// Objetivo inicial a partir de la evaluación, cuando la persona no pidió uno concreto.
export function objetivoDesdeEvaluacion(objetivo?: string | null): ObjetivoPlan {
  return objetivo === "fuerza" ? "musculo" : "mantener";
}

// Índice de masa corporal. Solo se usa por dentro como control de seguridad: nunca se muestra.
export function indiceMasa(estaturaCm?: number | null, pesoKg?: number | null): number | null {
  if (!estaturaCm || !pesoKg) return null;
  return pesoKg / (estaturaCm / 100) ** 2;
}

export interface PlanSugerido {
  tipo: "rutina" | "alimentacion";
  objetivo: ObjetivoPlan | null;
}

const PIDE_ALIMENTACION = /\b(dietas?|plan(es)? (de|para) (alimentaci[oó]n|comidas?|comer)|plan (alimenticio|nutricional)|men[uú]s?|qu[eé] (debo|puedo|deber[ií]a|tengo que) comer)\b/i;
const PIDE_RUTINA = /\b(rutinas?|entrenamientos?|plan(es)? de (ejercicios?|entrenamiento))\b/i;
// «Rutina de sueño» o «rutina antes de dormir» no son rutinas de ejercicio.
const RUTINA_DE_OTRA_COSA = /\brutinas? (de|para|antes de) (sue[nñ]o|dormir|descans\w*|noche|estudi\w*|piel)\b/i;

export function detectarObjetivo(mensaje: string): ObjetivoPlan | null {
  if (/(bajar|perder|reducir|quemar)\w*( de| el| mi)? (peso|grasa|kilos)|adelgaz|definir|porcentaje de grasa|% de grasa/i.test(mensaje)) return "bajar_grasa";
  if (/m[uú]sculo|masa muscular|hipertrofia|volumen|ganar fuerza|tonificar/i.test(mensaje)) return "musculo";
  if (/(subir|ganar|aumentar)\w*( de| el| mi)? (peso|kilos)|engordar/i.test(mensaje)) return "subir_peso";
  if (/mantener(me)? (mi )?peso|mantenerme/i.test(mensaje)) return "mantener";
  return null;
}

// Detecta si la persona pide una rutina o un plan de alimentación, para ofrecerle el botón de crearlo.
export function detectarPlanes(mensaje: string): PlanSugerido[] {
  const objetivo = detectarObjetivo(mensaje);
  const planes: PlanSugerido[] = [];
  if (PIDE_RUTINA.test(mensaje) && !RUTINA_DE_OTRA_COSA.test(mensaje)) planes.push({ tipo: "rutina", objetivo });
  if (PIDE_ALIMENTACION.test(mensaje)) planes.push({ tipo: "alimentacion", objetivo });
  return planes;
}
