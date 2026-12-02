import { z } from "zod";

// Formato estructurado de las respuestas del asistente. La interfaz lo dibuja como tarjetas:
// apertura empática, idea central, mini-plan, acciones con confirmación y preguntas para seguir.
// El modelo NUNCA decide enlaces ni videos: esos salen de la biblioteca curada en la base de datos.

export const NOMBRE_ASISTENTE = "Anaya";

// Mensaje que se muestra cuando la salida del modelo no se pudo interpretar (el servidor reintenta antes).
// Texto fijo cuando el mensaje no trata de bienestar o no se entiende (no depende del modelo).
export const APERTURA_FUERA_DE_ALCANCE = "Ese tema queda fuera de lo que puedo ayudarte, o no logré entender bien tu mensaje.";
export const CONSEJO_FUERA_DE_ALCANCE = "Estoy aquí para acompañarte con ejercicio, alimentación, sueño, hábitos, estrés y motivación. Cuéntame qué te gustaría mejorar en alguno de esos temas y lo vemos juntos.";
const PREGUNTAS_FUERA_DE_ALCANCE = ["¿Cómo puedo dormir mejor?", "Dame una rutina corta para hacer en casa", "¿Cómo creo un hábito que sí mantenga?"];

export const MENSAJE_NO_INTERPRETADA = "No pude preparar bien la respuesta esta vez. ¿Puedes intentarlo de nuevo o reformular tu pregunta?";

// Los modelos a veces devuelven null, listas largas o textos muy extensos: en lugar de rechazar toda la
// respuesta, se normaliza (null → vacío, se recortan listas y textos) para aprovecharla.
// Además, un campo con formato inesperado (por ejemplo un objeto en lugar de una lista) no invalida toda la
// respuesta: solo ese campo se descarta o se corrige.
const texto = (max: number) => z.string().trim().transform((v) => v.slice(0, max));
const textoOpcional = (max: number) => z.string().trim().nullish().transform((v) => (v ?? "").slice(0, max)).catch("");
const lista = <T extends z.ZodTypeAny>(item: T, max: number) =>
  z.unknown().optional().transform((valor) => {
    // Un objeto suelto se trata como una lista de un elemento.
    const arr = Array.isArray(valor) ? valor : valor && typeof valor === "object" ? [valor] : [];
    return arr.flatMap((x) => { const r = item.safeParse(x); return r.success ? [r.data as z.infer<T>] : []; }).slice(0, max);
  });

const esquemaPaso = z.object({
  texto: texto(320).refine((v) => v.length > 0),
  fuente: z.string().trim().max(160).nullish().transform((v) => v ?? null),
});

const esquemaAccion = z.object({
  tipo: z.literal("crear_habito"),
  titulo: z.string().trim().min(2).max(100),
  tipo_medicion: z.enum(["check", "cantidad", "duracion"]).nullish().transform((v) => v ?? "check"),
  unidad: textoOpcional(30),
});

export const esquemaRespuesta = z.object({
  // Frase breve de empatía al inicio.
  apertura: texto(500).refine((v) => v.length > 0),
  // Respuesta principal: varios párrafos que hablan directamente a la persona y dan soluciones concretas.
  consejo: z.string().nullish().transform((v) => (v ?? "").slice(0, 2200)).catch(""),
  // Se conserva para mensajes antiguos; las respuestas nuevas usan «consejo».
  idea_central: textoOpcional(500),
  pasos: lista(esquemaPaso, 3),
  acciones: lista(esquemaAccion, 2),
  preguntas_sugeridas: lista(z.string().trim().min(3).max(120), 3),
  // Recuerdo que la IA sugiere guardar (solo se muestra si hay permiso y la persona confirma).
  memoria_propuesta: textoOpcional(200),
  requiere_profesional: z.boolean().nullish().transform((v) => v ?? false).catch(false),
  // true cuando el mensaje no trata de bienestar o no se entiende: no se agregan plan, hábitos ni videos.
  fuera_de_alcance: z.boolean().nullish().transform((v) => v ?? false).catch(false),
});

export type RespuestaEstructurada = z.infer<typeof esquemaRespuesta>;
export type AccionPropuesta = { tipo: "crear_habito"; titulo: string; tipo_medicion: "check" | "cantidad" | "duracion"; unidad: string };

// Quita enlaces y marcas de formato que el modelo pudiera haber escrito dentro de los textos.
function limpiar(texto: string): string {
  return texto.replace(/https?:\/\/\S+/gi, "").replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
}

// Como limpiar(), pero conserva los saltos de párrafo (una línea en blanco entre párrafos).
function limpiarParrafos(texto: string): string {
  return texto
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => limpiar(p))
    .filter(Boolean)
    .slice(0, 5)
    .join("\n\n");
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
    const fuera = r.fuera_de_alcance;
    return {
      apertura: fuera ? APERTURA_FUERA_DE_ALCANCE : limpiar(r.apertura),
      consejo: fuera ? CONSEJO_FUERA_DE_ALCANCE : limpiarParrafos(r.consejo),
      idea_central: fuera ? "" : limpiar(r.idea_central),
      pasos: (fuera ? [] : r.pasos).map((p) => ({
        texto: limpiar(p.texto),
        // Solo se acepta como fuente un título que realmente se entregó al modelo (RF-IA-03).
        fuente: p.fuente && titulosFuentes.includes(p.fuente) ? p.fuente : null,
      })),
      acciones: (fuera ? [] : r.acciones).map((a) => ({ ...a, titulo: limpiar(a.titulo), unidad: limpiar(a.unidad) })),
      preguntas_sugeridas: fuera ? PREGUNTAS_FUERA_DE_ALCANCE : r.preguntas_sugeridas.map(limpiar).filter(Boolean),
      memoria_propuesta: fuera ? "" : limpiar(r.memoria_propuesta),
      requiere_profesional: r.requiere_profesional,
      fuera_de_alcance: fuera,
    };
  }
  // Si parece JSON pero no se pudo usar, nunca se muestra el JSON en bruto.
  const pareceJson = salida.trim().startsWith("{") || salida.includes("```");
  return {
    apertura: pareceJson
      ? MENSAJE_NO_INTERPRETADA
      : limpiar(salida).slice(0, 500) || "No pude preparar una respuesta. ¿Puedes reformular tu pregunta?",
    consejo: "", idea_central: "", pasos: [], acciones: [], preguntas_sugeridas: [], memoria_propuesta: "", requiere_profesional: false, fuera_de_alcance: false,
  };
}

// Versión en texto plano, para el historial y la búsqueda.
export function aTextoPlano(r: RespuestaEstructurada): string {
  const partes = [r.apertura];
  if (r.consejo) partes.push(r.consejo);
  else if (r.idea_central) partes.push(r.idea_central);
  r.pasos.forEach((p, i) => partes.push(`${i + 1}. ${p.texto}`));
  return partes.join("\n");
}

// Respuesta fija cuando la persona pide un plan y el modelo no supo contestar.
export function respuestaDePlanes(nombres: string[]): RespuestaEstructurada {
  return {
    apertura: "¡Claro! Con gusto te ayudo a organizarlo.",
    consejo: `Puedo prepararte ${nombres.join(" y ")} a partir de tu objetivo y tus datos. Pulsa el botón de abajo, revisa la propuesta y guárdala solo si te convence.`,
    idea_central: "", pasos: [], acciones: [], memoria_propuesta: "", requiere_profesional: false, fuera_de_alcance: false,
    preguntas_sugeridas: ["¿Cómo empiezo sin exigirme de más?", "¿Cómo mantengo la constancia?"],
  };
}

// Respuesta estructurada para los mensajes de seguridad (no pasan por el modelo).
export function respuestaDeSeguridad(texto: string): RespuestaEstructurada {
  return {
    apertura: texto, consejo: "", idea_central: "", pasos: [], acciones: [], memoria_propuesta: "", requiere_profesional: true, fuera_de_alcance: false,
    preguntas_sugeridas: ["¿Qué hábitos generales puedo cuidar cada día?", "¿Cómo puedo empezar a moverme poco a poco?"],
  };
}
