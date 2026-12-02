# AnamayaIA

Aplicación web de bienestar general para personas adultas: **ejercicio, alimentación y hábitos**, con un asistente de IA que no diagnostica ni sustituye a profesionales de la salud.
Proyecto académico del TecNM San Juan del Río (Ingeniería en Sistemas Computacionales), construido con **tecnologías gratuitas o de código abierto**.

> Estado: prototipo en desarrollo, publicado para demostración y aún no verificado con usuarios reales. Las fuentes del asistente son borradores internos sin revisión clínica.

## Tecnologías (todas gratuitas)

| Capa | Tecnología |
| --- | --- |
| Aplicación web | Next.js + React + TypeScript (PWA instalable) |
| Autenticación y base de datos | Supabase (plan Free): Auth, PostgreSQL con RLS y pgvector |
| IA | Capa de proveedor intercambiable: Ollama (local), Groq, OpenRouter o Google AI Studio (niveles gratuitos) |
| Validación | Zod |
| Pruebas | Vitest |
| Integración continua | GitHub Actions |
| Despliegue previsto | Vercel (plan Hobby, uso no comercial) |

Las decisiones y sus límites están en el ADR-001 y el Catálogo Tecnológico Gratuito (carpeta de documentación del proyecto en Drive). Los planes gratuitos cambian: verifica sus cuotas antes de depender de ellos.

## Puesta en marcha local

Requisitos: Node.js 20.9 o superior (se recomienda 22) y una cuenta gratuita de Supabase.

1. **Instalar dependencias**
   ```bash
   npm install
   ```
2. **Crear un proyecto Supabase nuevo y dedicado** (plan Free) en <https://supabase.com>. En *SQL Editor* ejecuta, en orden:
   - `supabase/migrations/0001_esquema_inicial.sql`
   - `supabase/migrations/0002_datos_semilla.sql`
   - y las siguientes en orden numérico, hasta `0007_planes_semanales.sql`

   En *Authentication → URL Configuration* agrega `http://localhost:3000` como URL permitida (y la URL de despliegue cuando exista).
3. **Variables de entorno**: copia `.env.example` a `.env.local` y escribe la URL y la clave **anon/publishable** (*Project Settings → API*). Nunca uses la clave `service_role`.
4. **IA gratuita** (elige una en `.env.local`):
   - **Ollama (local, sin cuenta):** instala [Ollama](https://ollama.com), ejecuta `ollama pull qwen2.5:7b` y deja `AI_PROVIDER=ollama`.
   - **Groq / OpenRouter / Gemini:** crea una clave gratuita y pon `AI_PROVIDER` y su clave (ver `.env.example`).
5. **Ejecutar**
   ```bash
   npm run dev
   ```
   Abre <http://localhost:3000>, crea una cuenta, completa la evaluación y activa el asistente en *Privacidad*.

## Despliegue

Publicada en Vercel (plan Hobby, gratuito, solo uso no comercial): <https://anamayaia-web.vercel.app>
Variables en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `AI_PROVIDER`.
Ollama solo funciona en tu equipo: en Vercel el asistente permanece desactivado (`AI_PROVIDER=none`) hasta configurar un proveedor en la nube con nivel gratuito (por ejemplo `AI_PROVIDER=groq` y `GROQ_API_KEY`).
En Supabase (*Authentication → URL Configuration*) deben estar permitidas la URL local y la de Vercel.

Para volver a publicar: `npx vercel deploy --prod`.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm test` | Pruebas unitarias |
| `npm run typecheck` | Verificación de tipos |

## Estructura

```
app/                 Pantallas (Next.js App Router)
  (publico)/         Ingreso, registro, recuperación y aviso de privacidad
  (app)/             Inicio, evaluación, medidas, asistente, entrenamiento, alimentación, hábitos, privacidad
  api/chat/          API del asistente de IA (servidor)
lib/dominio/         Lógica de negocio pura y probada (validación, hábitos, borrador de rutina, seguridad de IA)
lib/ia/              Proveedor de IA intercambiable y construcción del prompt
supabase/migrations/ Esquema SQL (23 tablas con RLS) y datos semilla
tests/               Pruebas unitarias
docs/                Alcance y trazabilidad
```

## Seguridad y privacidad

- Todas las tablas tienen RLS: cada persona solo ve sus datos. La clave de servicio nunca se usa.
- Las cuentas de menores no pueden crearse (el rango 13–17 no existe en la base de datos).
- El asistente exige consentimiento versionado, aplica un cupo de uso por persona y bloquea solicitudes clínicas o de riesgo **antes** de llamar a la IA.
- La IA nunca escribe datos por su cuenta; los borradores se confirman antes de guardarse.
- La eliminación de cuenta borra todos los datos; solo queda una bitácora mínima sin datos personales.

## Pendientes conocidos

Consulta `docs/alcance-y-trazabilidad.md` para ver qué requisitos de la ERS están hechos y cuáles faltan. Los principales: acceso con Google, revisión profesional de los platillos, recordatorios, lectura sin conexión y auditoría de accesibilidad.
Antes de cualquier uso público también faltan: fuentes de conocimiento revisadas y autorizadas, pruebas de aislamiento con dos cuentas contra una base real y revisión legal del aviso de privacidad.

## Convenciones

- Commits, comentarios y mensajes de la interfaz en español.
- Formato de commits: `tipo(ámbito): descripción` (por ejemplo `feat(habitos): …`, `fix(ia): …`, `docs: …`).
