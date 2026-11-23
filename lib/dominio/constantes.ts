// Constantes del dominio, alineadas con la ERS (cuestionario inicial) y el modelo de datos F4-07.

// Rango 13–17 se muestra en el cuestionario, pero no permite crear cuenta (RF-CTA-08).
export const RANGOS_EDAD = [
  { valor: "13-17", etiqueta: "13 a 17 años", permitido: false },
  { valor: "18-24", etiqueta: "18 a 24 años", permitido: true },
  { valor: "25-39", etiqueta: "25 a 39 años", permitido: true },
  { valor: "40-59", etiqueta: "40 a 59 años", permitido: true },
  { valor: "60+", etiqueta: "60 años o más", permitido: true },
] as const;

export const OBJETIVOS = [
  { valor: "condicion", etiqueta: "Mejorar mi condición física" },
  { valor: "fuerza", etiqueta: "Ganar fuerza" },
  { valor: "habitos", etiqueta: "Crear hábitos" },
  { valor: "bienestar", etiqueta: "Bienestar general" },
] as const;

export const EXPERIENCIAS = [
  { valor: "principiante", etiqueta: "Principiante" },
  { valor: "intermedia", etiqueta: "Intermedia" },
  { valor: "avanzada", etiqueta: "Avanzada" },
] as const;

export const ASPECTOS_ALIMENTACION = [
  { valor: "variedad", etiqueta: "Comer con más variedad" },
  { valor: "horarios", etiqueta: "Ordenar mis horarios de comida" },
  { valor: "hidratacion", etiqueta: "Hidratarme mejor" },
  { valor: "planificar", etiqueta: "Planificar mis comidas" },
  { valor: "otro", etiqueta: "Otro aspecto" },
] as const;

export const HABITOS_INICIALES = [
  { valor: "hidratacion", etiqueta: "Hidratación" },
  { valor: "sueno", etiqueta: "Descanso y sueño" },
  { valor: "movimiento", etiqueta: "Movimiento diario" },
  { valor: "pausas", etiqueta: "Pausas activas" },
  { valor: "otro", etiqueta: "Otro hábito" },
] as const;

export const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;

export type Objetivo = (typeof OBJETIVOS)[number]["valor"];
export type Experiencia = (typeof EXPERIENCIAS)[number]["valor"];
export type GrupoEdad = "18-24" | "25-39" | "40-59" | "60+";

// Versión del texto de consentimiento vigente (se guarda en cada evento de consentimiento).
export const VERSION_TEXTO_CONSENTIMIENTO = "2026-11-v1";
