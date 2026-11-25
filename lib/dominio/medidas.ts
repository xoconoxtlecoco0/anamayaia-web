// Medidas corporales opcionales para adaptar las recomendaciones (ejercicio y alimentación general).
// Nunca se usan para calcular calorías ni para juzgar el cuerpo de la persona.

export const SEXOS = [
  { valor: "mujer", etiqueta: "Mujer" },
  { valor: "hombre", etiqueta: "Hombre" },
  { valor: "prefiero_no_decir", etiqueta: "Prefiero no decirlo" },
] as const;

export type Sexo = (typeof SEXOS)[number]["valor"];

export const LIMITES = { estaturaCm: { min: 120, max: 230 }, pesoKg: { min: 30, max: 300 } } as const;

// Acepta «1.65», «1,65» (metros) o «165» (centímetros) y devuelve centímetros con un decimal.
export function leerEstatura(texto: string): { ok: true; cm: number } | { ok: false; error: string } {
  const limpio = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpio)) return { ok: false, error: "Escribe tu estatura con números, por ejemplo 165 (cm) o 1.65 (m)." };
  let valor = Number(limpio);
  if (valor < 3) valor *= 100; // metros
  const cm = Math.round(valor * 10) / 10;
  if (cm < LIMITES.estaturaCm.min || cm > LIMITES.estaturaCm.max) {
    return { ok: false, error: `La estatura debe estar entre ${LIMITES.estaturaCm.min} y ${LIMITES.estaturaCm.max} cm.` };
  }
  return { ok: true, cm };
}

export function leerPeso(texto: string): { ok: true; kg: number } | { ok: false; error: string } {
  const limpio = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpio)) return { ok: false, error: "Escribe tu peso en kilogramos con números, por ejemplo 62.5." };
  const kg = Math.round(Number(limpio) * 10) / 10;
  if (kg < LIMITES.pesoKg.min || kg > LIMITES.pesoKg.max) {
    return { ok: false, error: `El peso debe estar entre ${LIMITES.pesoKg.min} y ${LIMITES.pesoKg.max} kg.` };
  }
  return { ok: true, kg };
}

export function etiquetaSexo(valor?: string | null): string | null {
  return SEXOS.find((s) => s.valor === valor)?.etiqueta ?? null;
}
