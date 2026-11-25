// Contexto personal para la personalización del asistente (RF-IA-02). Solo se usa si la persona dio
// el consentimiento aparte «personalizacion_ia». Es un resumen mínimo: nunca incluye el correo, el
// texto libre de las adaptaciones ni identificadores.

export interface HabitoResumen {
  nombre: string;
  diasConRegistro: number;
  diasRealizados: number;
}

export interface DatosContexto {
  objetivo?: string | null;
  experiencia?: string | null;
  dias?: number | null;
  minutos?: number | null;
  habitos: HabitoResumen[];
  sesionesUltimos7: number;
  sexo?: string | null;
  estaturaCm?: number | null;
  pesoKg?: number | null;
}

const OBJETIVOS: Record<string, string> = {
  condicion: "mejorar su condición física", fuerza: "ganar fuerza", habitos: "crear hábitos", bienestar: "bienestar general",
};

// Los nombres de hábitos los escribe la persona: se limpian para que no puedan colar instrucciones.
function limpiarNombre(nombre: string): string {
  return nombre.replace(/[\r\n\t<>{}[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function formatearContexto(d: DatosContexto): { texto: string; usado: string[] } {
  const partes: string[] = [];
  const usado: string[] = [];
  if (d.objetivo) {
    partes.push(`Objetivo: ${OBJETIVOS[d.objetivo] ?? "bienestar general"}.`);
    usado.push("tu objetivo");
  }
  if (d.experiencia) {
    partes.push(`Experiencia con el ejercicio: ${d.experiencia}.`);
    usado.push("tu experiencia");
  }
  const sexo = d.sexo === "mujer" || d.sexo === "hombre" ? d.sexo : null;
  const medidas: string[] = [];
  if (sexo) medidas.push(`sexo: ${sexo}`);
  if (d.estaturaCm) medidas.push(`estatura: ${d.estaturaCm} cm`);
  if (d.pesoKg) medidas.push(`peso: ${d.pesoKg} kg`);
  if (medidas.length > 0) {
    partes.push(`Medidas que la persona registró (${medidas.join(", ")}).`);
    usado.push("tus medidas");
  }
  if (d.dias && d.minutos) {
    partes.push(`Disponibilidad: ${d.dias} día(s) por semana, ${d.minutos} minutos por sesión.`);
    usado.push("tu tiempo disponible");
  }
  if (d.habitos.length > 0) {
    const lista = d.habitos
      .slice(0, 5)
      .map((h) => `${limpiarNombre(h.nombre)} (${h.diasRealizados} de 7 días realizado, ${h.diasConRegistro} con registro)`)
      .join("; ");
    partes.push(`Hábitos activos: ${lista}. Un día sin registro no es un incumplimiento.`);
    usado.push("tus hábitos y su registro semanal");
  }
  partes.push(`Entrenamientos registrados en los últimos 7 días: ${d.sesionesUltimos7}.`);
  if (d.sesionesUltimos7 > 0 || d.habitos.length > 0) usado.push("tu actividad reciente");
  return { texto: partes.join(" "), usado: [...new Set(usado)] };
}
