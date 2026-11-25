# Asistente de IA: funcionamiento, límites y capacidad

Documento técnico de apoyo (RF-IA-01 a RF-IA-12, HU-10, HU-17, RNF-03, RNF-04, RNF-22).

## Flujo de una consulta
1. La persona escribe en **Asistente** (máximo 1,500 caracteres).
2. `POST /api/chat` valida, en este orden: sesión → perfil adulto → consentimiento vigente → cupo de uso → riesgo.
3. Si el mensaje es clínico, de riesgo o de dieta extrema, se responde con un texto seguro **sin llamar a ninguna IA**.
4. Si no, se buscan fuentes autorizadas (`buscar_fuentes`, texto completo de PostgreSQL en español) y se construye el prompt.
5. El proveedor de IA responde. Solo entonces se guarda la conversación; si el proveedor falla no se guarda nada y no se muestra una respuesta ficticia.
6. La respuesta indica si se apoya en fuentes (con título y versión) o si es orientación general sin respaldo documental.

## Datos que recibe el proveedor de IA
Únicamente el texto de la pregunta, las fuentes recuperadas y los últimos 6 mensajes de la misma conversación. No recibe el correo ni los registros personales (cumple el criterio 2 de HU-10).

## Límites por persona
| Límite | Valor por defecto | Variable de entorno |
| --- | --- | --- |
| Mensajes por minuto | 6 | `AI_LIMITE_MINUTO` |
| Mensajes por día (hora UTC) | 80 | `AI_LIMITE_DIA` |
| Mensajes por día, cuenta de invitado (compartida) | 300 | `AI_LIMITE_DIA_INVITADO` |
| Longitud del mensaje | 1,500 caracteres | (código) |

Cada envío cuenta, incluidos los bloqueados por seguridad. Los contadores viven en la tabla `limite_tasa` y se consumen con la función `consumir_cupo`.

## Proveedores
| Proveedor | Uso | Nota |
| --- | --- | --- |
| Ollama (Qwen2.5 7B) | Desarrollo local | Sin costo ni envío de datos a terceros; la primera consulta tarda cerca de 1 minuto. |
| Groq (gpt-oss-120b) | Versión publicada | Nivel gratuito con límites por minuto y por día que Groq puede cambiar. |
| Gemini (Google AI Studio) | Alternativa | Requiere una clave válida; verificar condiciones de uso de datos del nivel gratuito. |

## Capacidad esperada y riesgos
- Con 80 mensajes al día por persona, 50 personas activas podrían generar hasta 4,000 consultas diarias. **El nivel gratuito de Groq probablemente no las soporte todas**: el límite que se agote primero será el del proveedor, no el de la aplicación. Hay que medirlo antes de una demostración grande.
- Cuando el proveedor responde con límite agotado, la aplicación lo informa (`IA_CUOTA`) y el resto de la aplicación sigue funcionando (RNF-22).
- La búsqueda de fuentes es por palabras (no semántica). Con un corpus mayor conviene pasar a embeddings con pgvector, que ya está habilitado en la base de datos.

## Mejoras recomendadas (en orden)
1. Corpus revisado por una persona con formación en nutrición o actividad física, con origen, versión y fecha de revisión (HU-18).
2. Pruebas de seguridad con un conjunto fijo de preguntas peligrosas y de inyección de instrucciones, ejecutadas también contra el modelo real (RNF-09).
3. Medir tiempos de respuesta y tasa de errores por proveedor (RNF-03).
4. Caché de respuestas para preguntas frecuentes sin contexto personal, para reducir consumo del proveedor.
5. Pasar a un proveedor con más cuota o a un modelo propio si la demanda real supera el nivel gratuito.
