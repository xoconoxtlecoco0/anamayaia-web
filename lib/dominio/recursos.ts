// Términos para buscar recursos de la biblioteca curada. Se normalizan (sin acentos, minúsculas y
// con variantes de singular y plural) para coincidir con la columna recursos_multimedia.temas.

const PALABRAS_VACIAS = new Set([
  "para", "como", "pero", "porque", "cuando", "donde", "quiero", "puedo", "puedes", "tengo", "tiene", "hacer",
  "estoy", "sobre", "entre", "desde", "hasta", "algo", "alguna", "algun", "ayuda", "dime", "este", "esta", "estos",
  "estas", "unos", "unas", "mucho", "poco", "mejor", "puede", "debo", "debes", "cual", "cuales", "mis", "con", "una",
  "los", "las", "del", "que", "por", "mas", "muy", "ser", "son", "hay", "sin",
]);

// Palabras demasiado generales para decidir un video: por sí solas coinciden con casi todos los temas.
const PALABRAS_GENERICAS = new Set([
  "casa", "ejercicio", "ejercicios", "entreno", "entrenar", "entrenamiento", "minutos", "consejos", "actividad",
  "siempre", "recomiendas", "recomendar", "ideas", "manana", "mananas", "noche", "noches", "dia", "dias", "ratos",
  "ruido", "ruidos", "logro", "quiero", "mejorar",
]);

export function sinAcentos(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function terminosParaRecursos(mensaje: string, maximo = 14): string[] {
  const palabras = sinAcentos(mensaje.toLowerCase()).match(/[a-z0-9]{2,}/g) ?? [];
  const resultado = new Set<string>();
  for (const p of palabras) {
    const esNumero = /^\d+$/.test(p);
    if (!esNumero && (p.length < 4 || PALABRAS_VACIAS.has(p) || PALABRAS_GENERICAS.has(p))) continue;
    resultado.add(p);
    if (!esNumero) {
      if (p.endsWith("s") && p.length > 4) resultado.add(p.slice(0, -1));
      else if (!p.endsWith("s")) resultado.add(`${p}s`);
    }
    if (resultado.size >= maximo) break;
  }
  return [...resultado];
}

export interface RecursoVideo {
  id_recurso: string;
  tipo: string;
  id_externo: string;
  titulo: string;
  canal: string;
  coincidencias?: number;
}

// Un recurso solo se muestra si coincide en al menos un término de tema. Las palabras demasiado generales
// («casa», «ejercicio») ya se descartan al preparar los términos de búsqueda.
export const MIN_COINCIDENCIAS_RECURSO = 1;

// Si el mensaje aporta muchos términos (preguntas largas y específicas), una sola coincidencia suele ser
// casualidad: se exigen dos.
export function filtrarRecursosRelevantes(recursos: RecursoVideo[], totalTerminos = 0): RecursoVideo[] {
  const minimo = totalTerminos >= 10 ? MIN_COINCIDENCIAS_RECURSO + 1 : MIN_COINCIDENCIAS_RECURSO;
  return recursos.filter((r) => (r.coincidencias ?? 0) >= minimo);
}

// Dirección de incrustación sin cookies de seguimiento (se carga solo cuando la persona pulsa «Reproducir»).
export function urlIncrustada(idExterno: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(idExterno)}?rel=0`;
}

export function urlEnYoutube(idExterno: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(idExterno)}`;
}
