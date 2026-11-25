import { z } from "zod";

// Esquemas de validación compartidos entre el formulario y el servidor.
// Los límites reflejan las restricciones CHECK de la base de datos (supabase/migrations).

const texto = (min: number, max: number, mensaje: string) =>
  z.string().trim().min(min, mensaje).max(max, `Máximo ${max} caracteres.`);

const opcional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`).optional().default("");

export const esquemaEvaluacion = z.object({
  grupo_edad: z.enum(["18-24", "25-39", "40-59", "60+"], { message: "Elige un rango de edad habilitado." }),
  objetivo: z.enum(["condicion", "fuerza", "habitos", "bienestar"], { message: "Elige un objetivo." }),
  experiencia: z.enum(["principiante", "intermedia", "avanzada"], { message: "Elige tu experiencia." }),
  disponibilidad: texto(3, 500, "Cuéntanos qué días y cuánto tiempo tienes."),
  distribucion: opcional(500),
  lugar_equipo: texto(2, 500, "Indica dónde entrenas y con qué equipo."),
  aspecto_alimentacion: opcional(40),
  habito_inicial: opcional(40),
  adaptaciones: opcional(500),
  dias: z.number().int().min(1).max(7),
  minutos: z.number().int().min(5).max(240),
});
export type DatosEvaluacion = z.infer<typeof esquemaEvaluacion>;

export const esquemaRutina = z.object({
  titulo: texto(2, 120, "El nombre debe tener entre 2 y 120 caracteres."),
  descripcion: opcional(2000),
});

export const esquemaSesion = z.object({
  titulo: texto(2, 120, "Escribe el nombre de la actividad."),
  duracion_min: z.number().int().min(1, "Mínimo 1 minuto.").max(480, "Máximo 480 minutos."),
  observaciones: opcional(2000),
});

export const esquemaSerie = z.object({
  id_ejercicio: z.string().uuid("Elige un ejercicio."),
  repeticiones: z.number().int().min(0).max(1000).nullable(),
  carga_kg: z.number().min(0).max(1000).nullable(),
});

export const esquemaComida = z.object({
  descripcion: texto(2, 500, "Describe la comida (mínimo 2 caracteres)."),
  notas: opcional(1000),
});

export const esquemaHabito = z.object({
  nombre: texto(2, 100, "El nombre debe tener entre 2 y 100 caracteres."),
  tipo_medicion: z.enum(["check", "cantidad", "duracion"]),
  unidad: opcional(30),
  meta: z.number().min(0).max(100000).nullable(),
});

export const esquemaMensaje = z.object({
  mensaje: z.string().trim().min(1, "Escribe tu pregunta.").max(1500, "Máximo 1500 caracteres."),
  id_conversacion: z.string().uuid().nullable().optional(),
  // Conversación temporal: no se guarda nada en el servidor. El historial reciente lo aporta el cliente.
  temporal: z.boolean().optional(),
  historial: z.array(z.object({ emisor: z.enum(["usuario", "asistente"]), contenido: z.string().max(1500) })).max(6).optional(),
});

// Devuelve el primer mensaje de error legible o null si los datos son válidos.
export function primerError(resultado: { success: boolean; error?: z.ZodError }): string | null {
  if (resultado.success || !resultado.error) return null;
  return resultado.error.issues[0]?.message ?? "Datos inválidos.";
}
