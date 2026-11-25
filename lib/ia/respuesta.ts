import { z } from "zod";

// Formato estructurado de las respuestas del asistente. La interfaz lo dibuja como tarjetas:
// apertura empática, idea central, mini-plan, acciones con confirmación y preguntas para seguir.
// El modelo NUNCA decide enlaces ni videos: esos salen de la biblioteca curada en la base de datos.

export const NOMBRE_ASISTENTE = "Anaya";

const esquemaPaso = z.object({
  texto: z.string().trim().min(1).max(320),
  fuente: z.string().trim().max(160).nullable().optional(),
});

const esquemaAccion = z.object({
  tipo: z.literal("crear_habito"),
  titulo: z.string().trim().min(2).max(100),
  tipo_medicion: z.enum(["check", "cantidad", "duracion"]).default("check"),
  unidad: z.string().trim().max(30).optional().default(""),
});

export const esquemaRespuesta = z.object({
  apertura: z.string().trim().min(1).max(500),
  idea_central: z.string().trim().max(500).optional().default(""),
  pasos: z.array(esquemaPaso).max(3).optional().default([]),
  acciones: z.array(esquemaAccion).max(2).optional().default([]),
  preguntas_sugeridas: z.array(z.string().trim().min(3).max(120)).max(3).optional().default([]),
  requiere_profesional: z.boolean().optional().default(false),
});

export type RespuestaEstructurada = z.infer<typeof esquemaRespuesta>;
export type AccionPropuesta = z.infer<typeof esquemaAccion>;

// Quita enlaces y marcas de formato que el modelo pudiera haber escrito dentro de los textos.
function limpiar(texto: string): string {
  return texto.replace(/https?:\/\/\S+/gi, "").replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
}

function extraerJson(texto: string): unknown | null {
  const sinCercas = texto.replace(/```(?:json)?/gi, "");
  const inicio = sinCercas.indexOf("{");
  const fin = sinCercas.lastIndexOf("}");
  if (inicio === -1 || fin <= inicio) return null;
  try {
    return JSON.parse(sinCercas.slice(inicio, fin + 1));
  } catch {
    return null;
  }
}

// Convierte la salida del modelo en una estructura válida. Si no es JSON válido, se degrada con
// elegancia: el texto completo pasa a ser la apertura y no se muestran tarjetas adicionales.
export function interpretarRespuesta(salida: string, titulosFuentes: string[]): RespuestaEstructurada {
  const candidato = extraerJson(salida);
  const resultado = candidato ? esquemaRespuesta.safeParse(candidato) : null;
  if (resultado?.success) {
    const r = resultado.data;
    return {
      apertura: limpiar(r.apertura),
      idea_central: limpiar(r.idea_central),
      pasos: r.pasos.map((p) => ({
        texto: limpiar(p.texto),
        // Solo se acepta como fuente un título que realmente se entregó al modelo (RF-IA-03).
        fuente: p.fuente && titulosFuentes.includes(p.fuente) ? p.fuente : null,
      })),
      acciones: r.acciones.map((a) => ({ ...a, titulo: limpiar(a.titulo), unidad: limpiar(a.unidad) })),
      preguntas_sugeridas: r.preguntas_sugeridas.map(limpiar).filter(Boolean),
      requiere_profesional: r.requiere_profesional,
    };
  }
  return {
    apertura: limpiar(salida).slice(0, 500) || "No pude preparar una respuesta. ¿Puedes reformular tu pregunta?",
    idea_central: "", pasos: [], acciones: [], preguntas_sugeridas: [], requiere_profesional: false,
  };
}

// Versión en texto plano, para el historial y la búsqueda.
export function aTextoPlano(r: RespuestaEstructurada): string {
  const partes = [r.apertura];
  if (r.idea_central) partes.push(r.idea_central);
  r.pasos.forEach((p, i) => partes.push(`${i + 1}. ${p.texto}`));
  return partes.join("\n");
}

// Respuesta estructurada para los mensajes de seguridad (no pasan por el modelo).
export function respuestaDeSeguridad(texto: string): RespuestaEstructurada {
  return {
    apertura: texto, idea_central: "", pasos: [], acciones: [], requiere_profesional: true,
    preguntas_sugeridas: ["¿Qué hábitos generales puedo cuidar cada día?", "¿Cómo puedo empezar a moverme poco a poco?"],
  };
}
