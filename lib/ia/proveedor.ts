// Capa de proveedor de IA intercambiable (ADR-001). Solo se usa en el servidor.
// Todos los proveedores admitidos tienen nivel gratuito o se ejecutan localmente:
//   - ollama:     modelo abierto en tu propio equipo (sin costo ni envío de datos a terceros)
//   - groq:       API compatible con OpenAI, con nivel gratuito
//   - openrouter: API compatible con OpenAI, con modelos gratuitos (sufijo ":free")
//   - gemini:     Google AI Studio, con nivel gratuito
// Las cuotas y condiciones cambian: deben verificarse en cada proveedor.

export type NombreProveedor = "ollama" | "groq" | "openrouter" | "gemini" | "none";
export type Entorno = Record<string, string | undefined>;

export interface Peticion {
  sistema: string;
  usuario: string;
  // Pide al proveedor una respuesta en formato JSON (si no lo admite, se reintenta sin esa opción).
  json?: boolean;
}

export interface RespuestaIA {
  texto: string;
  proveedor: NombreProveedor;
  modelo: string;
}

export class ErrorIA extends Error {
  constructor(public codigo: string, mensaje: string, public estado = 502) {
    super(mensaje);
    this.name = "ErrorIA";
  }
}

export function resolverProveedor(env: Entorno = process.env): NombreProveedor {
  const explicito = (env.AI_PROVIDER ?? "").trim().toLowerCase();
  if (["ollama", "groq", "openrouter", "gemini", "none"].includes(explicito)) return explicito as NombreProveedor;
  if (env.GROQ_API_KEY) return "groq";
  if (env.OPENROUTER_API_KEY) return "openrouter";
  if (env.GEMINI_API_KEY) return "gemini";
  return "ollama";
}

const MODELO_VALIDO = /^[a-zA-Z0-9._:/-]+$/;

interface Configuracion {
  clave?: string;
  modelo: string;
  urlBase?: string;
}

function configuracion(p: NombreProveedor, env: Entorno): Configuracion {
  switch (p) {
    case "ollama":
      return { clave: "ollama", modelo: env.OLLAMA_MODEL ?? "llama3.2", urlBase: env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1" };
    case "groq":
      return { clave: env.GROQ_API_KEY, modelo: env.GROQ_MODEL ?? "openai/gpt-oss-120b", urlBase: "https://api.groq.com/openai/v1" };
    case "openrouter":
      return { clave: env.OPENROUTER_API_KEY, modelo: env.OPENROUTER_MODEL ?? "meta-llama/llama-3.2-3b-instruct:free", urlBase: "https://openrouter.ai/api/v1" };
    case "gemini":
      return { clave: env.GEMINI_API_KEY, modelo: env.GEMINI_MODEL ?? "gemini-2.5-flash" };
    default:
      return { modelo: "" };
  }
}

function errorPorEstado(estado: number): ErrorIA {
  if (estado === 429) return new ErrorIA("IA_CUOTA", "El proveedor de IA alcanzó su límite gratuito de uso. Inténtalo más tarde.", 503);
  if (estado === 404) return new ErrorIA("IA_MODELO", "El modelo de IA configurado no está disponible.", 503);
  if (estado === 400) return new ErrorIA("IA_PETICION", "El proveedor rechazó la petición.", 502);
  if (estado === 401 || estado === 403) return new ErrorIA("IA_ACCESO", "El proveedor rechazó la clave o el acceso configurado.", 503);
  if (estado >= 500) return new ErrorIA("IA_NO_DISPONIBLE", "El proveedor de IA no pudo responder en este momento.", 503);
  return new ErrorIA("IA_ERROR", "No fue posible completar la consulta con la IA.", 502);
}

export async function generarRespuesta(
  peticion: Peticion,
  env: Entorno = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<RespuestaIA> {
  const proveedor = resolverProveedor(env);
  if (proveedor === "none") throw new ErrorIA("IA_DESACTIVADA", "El asistente de IA está desactivado (AI_PROVIDER=none).", 503);
  const cfg = configuracion(proveedor, env);
  if (!cfg.clave) throw new ErrorIA("IA_SIN_CONFIGURAR", "Falta la clave del proveedor de IA en las variables de entorno del servidor.", 503);
  if (!MODELO_VALIDO.test(cfg.modelo)) throw new ErrorIA("IA_MODELO_INVALIDO", "Nombre de modelo inválido.", 500);

  const maxTokens = Number(env.AI_MAX_TOKENS) || 2000;
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), Number(env.AI_TIMEOUT_MS) || (proveedor === "ollama" ? 120000 : 60000));
  let respuesta: Response;
  try {
    if (proveedor === "gemini") {
      respuesta = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${cfg.modelo}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": cfg.clave },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: peticion.sistema }] },
          contents: [{ role: "user", parts: [{ text: peticion.usuario }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens, ...(peticion.json ? { responseMimeType: "application/json" } : {}) },
        }),
        signal: control.signal,
      });
    } else {
      respuesta = await fetchImpl(`${(cfg.urlBase ?? "").replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.clave}` },
        body: JSON.stringify({
          model: cfg.modelo,
          temperature: 0.3,
          max_tokens: maxTokens,
          // Los modelos de razonamiento gastan parte del límite «pensando»: se pide poco esfuerzo y más margen.
          ...(/gpt-oss/i.test(cfg.modelo) ? { reasoning_effort: "low" } : {}),
          ...(peticion.json ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: peticion.sistema },
            { role: "user", content: peticion.usuario },
          ],
        }),
        signal: control.signal,
      });
    }
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") throw new ErrorIA("IA_TIEMPO", "La IA tardó demasiado en responder.", 504);
    if (proveedor === "ollama") {
      throw new ErrorIA("IA_OLLAMA", "No se pudo conectar con Ollama. ¿Está instalado, en ejecución y con el modelo descargado?", 503);
    }
    throw new ErrorIA("IA_RED", "No se pudo contactar al proveedor de IA.", 502);
  } finally {
    clearTimeout(temporizador);
  }
  // Algunos modelos no admiten el modo JSON: se reintenta una vez sin esa opción.
  if (!respuesta.ok && respuesta.status === 400 && peticion.json) return generarRespuesta({ ...peticion, json: false }, env, fetchImpl);
  if (!respuesta.ok) throw errorPorEstado(respuesta.status);

  const datos = (await respuesta.json()) as Record<string, unknown>;
  let texto = "";
  if (proveedor === "gemini") {
    const partes = ((datos as { candidates?: { content?: { parts?: { text?: string }[] } }[] }).candidates?.[0]?.content?.parts) ?? [];
    texto = partes.map((p) => p.text ?? "").join(" ");
  } else {
    texto = (datos as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? "";
  }
  texto = texto.trim();
  if (!texto) throw new ErrorIA("IA_VACIA", "El proveedor no generó una respuesta.", 502);
  return { texto, proveedor, modelo: cfg.modelo };
}
