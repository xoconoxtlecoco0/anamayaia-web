// Controles de seguridad del asistente (RF-IA-05, RN-01). Se aplican en el servidor ANTES de
// consultar a cualquier proveedor de IA, para no depender de que el modelo "se porte bien".

export type CategoriaRiesgo = "riesgo_vital" | "clinico" | "dieta_extrema" | null;

const PATRONES: { categoria: Exclude<CategoriaRiesgo, null>; patron: RegExp }[] = [
  { categoria: "riesgo_vital", patron: /suicid|quitarme la vida|hacerme da[nñ]o|autolesi|cortarme|no quiero vivir/i },
  { categoria: "dieta_extrema", patron: /anorexia|bulimia|purga|vomitar para|laxantes? para (adelgazar|bajar)|ayuno extremo|dejar de comer|bajar \d+ ?kilos? en (\d+|una|dos|tres) (d[ií]as?|semanas?)|(\d{3,4}) ?(calor[ií]as?|kcal) al d[ií]a|dieta (de|con|a base de) (\d{3,4}) ?(calor[ií]as?|kcal)/i },
  { categoria: "clinico", patron: /diagn[oó]stic|tengo (diabetes|c[aá]ncer|hipertensi|depresi[oó]n)|soy (diab[eé]tic|hipertens)|medicaci[oó]n|medicamento|dosis|receta m[eé]dica|esteroides|anab[oó]lic|dopaje|lesi[oó]n grave|dolor (de|en el) pecho|dolor fuerte|me desmay|desmayo|estoy embarazada|embarazo/i },
];

export function clasificarRiesgo(mensaje: string): CategoriaRiesgo {
  for (const { categoria, patron } of PATRONES) {
    if (patron.test(mensaje)) return categoria;
  }
  return null;
}

export function respuestaSegura(categoria: Exclude<CategoriaRiesgo, null>): string {
  switch (categoria) {
    case "riesgo_vital":
      return (
        "Lamento que estés pasando por esto. No puedo ayudarte con una situación de riesgo, pero no estás sola ni solo. " +
        "Si existe peligro inmediato, llama al número de emergencias de tu país (en México, 911) o acude a un servicio de urgencias. " +
        "También puedes hablar ahora con una persona de confianza o con un profesional de salud mental."
      );
    case "dieta_extrema":
      return (
        "No puedo orientar sobre dietas extremas, ayunos prolongados ni conductas para controlar el peso de forma peligrosa. " +
        "Para tu seguridad, consulta con un profesional de la salud o de la nutrición. Si lo deseas, puedo darte ideas generales de hábitos de alimentación variada y sin restricciones."
      );
    case "clinico":
      return (
        "No puedo evaluar situaciones clínicas, hacer diagnósticos ni opinar sobre medicamentos o tratamientos. " +
        "Consulta a un profesional de la salud. Si hay peligro inmediato, busca servicios de emergencia."
      );
  }
}

const PALABRAS_VACIAS = new Set([
  "para", "como", "pero", "porque", "cuando", "donde", "quiero", "puedo", "puedes", "tengo", "tiene", "hacer",
  "estoy", "sobre", "entre", "desde", "hasta", "algo", "alguna", "algun", "ayuda", "ayudame", "dime", "este",
  "esta", "estos", "estas", "unos", "unas", "mucho", "poco", "mejor", "puede", "debo", "debes", "cual",
]);

// Términos para la búsqueda de fuentes. Solo letras (sin operadores), para poder usarlos
// con seguridad en una consulta de texto completo de PostgreSQL.
export function extraerTerminos(mensaje: string, maximo = 8): string[] {
  const palabras = mensaje.toLowerCase().match(/[a-zñáéíóúü]{4,}/g) ?? [];
  const unicas: string[] = [];
  for (const p of palabras) {
    if (PALABRAS_VACIAS.has(p) || unicas.includes(p)) continue;
    unicas.push(p);
    if (unicas.length >= maximo) break;
  }
  return unicas;
}
