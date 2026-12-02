import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { esquemaMensaje } from "@/lib/dominio/validacion";
import { esInvitado } from "@/lib/dominio/invitado";
import { detectarPlanes, type PlanSugerido } from "@/lib/dominio/planes";
import { clasificarRiesgo, extraerTerminos, respuestaSegura } from "@/lib/dominio/seguridad-ia";
import { filtrarRecursosRelevantes, terminosParaRecursos, type RecursoVideo } from "@/lib/dominio/recursos";
import { ErrorIA, generarRespuesta } from "@/lib/ia/proveedor";
import { construirPrompt, type FuenteRecuperada, type MensajePrevio } from "@/lib/ia/prompt";
import { aTextoPlano, interpretarRespuesta, MENSAJE_NO_INTERPRETADA, respuestaDePlanes, respuestaDeSeguridad, type RespuestaEstructurada } from "@/lib/ia/respuesta";
import { cargarContexto } from "@/lib/servidor/contexto";
import { validarMemoria } from "@/lib/dominio/memoria";

export const runtime = "nodejs";

const json = (cuerpo: Record<string, unknown>, estado = 200) => NextResponse.json(cuerpo, { status: estado });

// Punto de entrada del asistente. Orden de las comprobaciones (de menor a mayor costo):
// sesión → perfil adulto → consentimiento → cupo de uso → riesgo → fuentes y recursos → IA → guardado.
export async function POST(req: NextRequest) {
  try {
    const autorizacion = req.headers.get("authorization") ?? "";
    if (!autorizacion.startsWith("Bearer ")) return json({ error: "Necesitas iniciar sesión." }, 401);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !clave) return json({ error: "El servidor no está configurado." }, 503);

    // El cliente usa el token de la persona, así que todas las consultas respetan sus políticas RLS.
    const db = createClient(url, clave, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: autorizacion } },
    });
    const { data: sesion, error: errSesion } = await db.auth.getUser(autorizacion.slice(7));
    if (errSesion || !sesion.user) return json({ error: "Tu sesión no es válida. Vuelve a ingresar." }, 401);
    const idUsuario = sesion.user.id;

    const cuerpo = esquemaMensaje.safeParse(await req.json().catch(() => null));
    if (!cuerpo.success) {
      // Los mensajes por defecto de zod están en inglés: se sustituyen por uno claro en español.
      const texto = cuerpo.error.issues[0]?.message ?? "";
      const enIngles = /^(Invalid|Too |Required|Unrecognized)|expected /i.test(texto);
      return json({ error: enIngles || !texto ? "Solicitud no válida. Revisa tu mensaje e inténtalo de nuevo." : texto }, 400);
    }
    const { mensaje, id_conversacion, temporal = false, historial: historialCliente } = cuerpo.data;

    const { data: perfil } = await db.from("perfiles_usuario").select("id_usuario").eq("id_usuario", idUsuario).maybeSingle();
    if (!perfil) return json({ error: "Completa primero tu evaluación inicial." }, 403);

    // Si se indica una conversación, debe existir y ser de esta persona (RLS): así no se gasta una consulta de IA en vano.
    if (id_conversacion && !temporal) {
      const { data: conv } = await db.from("conversaciones").select("id_conversacion").eq("id_conversacion", id_conversacion).maybeSingle();
      if (!conv) return json({ error: "No encontramos esa conversación." }, 404);
    }

    // El consentimiento vigente de cada finalidad es el último evento registrado (RF-PRV-02).
    const { data: eventos } = await db
      .from("consentimientos").select("finalidad, estado, fecha_evento").eq("id_usuario", idUsuario)
      .in("finalidad", ["procesamiento_ia", "personalizacion_ia", "memoria_ia"]).order("fecha_evento", { ascending: false }).limit(20);
    const vigente = (f: string) => (eventos ?? []).find((e) => e.finalidad === f)?.estado === "otorgado";
    if (!vigente("procesamiento_ia")) {
      return json({ error: "Activa el uso del asistente de IA en el Centro de privacidad.", codigo: "SIN_CONSENTIMIENTO" }, 403);
    }
    const personalizar = vigente("personalizacion_ia");
    const memoriaVigente = vigente("memoria_ia");

    // Límites configurables por variables de entorno. La cuenta de invitado es compartida por muchas
    // personas, por lo que tiene un cupo diario mayor.
    const limiteMinuto = Number(process.env.AI_LIMITE_MINUTO) || 6;
    const limiteDia = esInvitado(sesion.user.email)
      ? Number(process.env.AI_LIMITE_DIA_INVITADO) || 300
      : Number(process.env.AI_LIMITE_DIA) || 80;
    const { data: cupoMinuto } = await db.rpc("consumir_cupo", { p_clave: "ia_minuto", p_maximo: limiteMinuto, p_ventana_seg: 60 });
    const { data: cupoDia } = await db.rpc("consumir_cupo", { p_clave: "ia_dia", p_maximo: limiteDia, p_ventana_seg: 86400 });
    if (!cupoMinuto || !cupoDia) return json({ error: "Alcanzaste el límite de consultas. Inténtalo en unos minutos.", codigo: "LIMITE" }, 429);

    let estructura: RespuestaEstructurada;
    let fuentes: FuenteRecuperada[] = [];
    let recursos: RecursoVideo[] = [];
    let contextoUsado: string[] = [];
    const riesgo = clasificarRiesgo(mensaje);
    // Si pide rutina o plan de alimentación, la aplicación ofrece crearlo (las solicitudes de riesgo no).
    const planes: PlanSugerido[] = riesgo ? [] : detectarPlanes(mensaje);
    const nombresPlanes = planes.map((p) => (p.tipo === "rutina" ? "una rutina de ejercicio" : "un plan de alimentación"));

    // Historial reciente de la misma conversación (máximo 6 mensajes) para dar coherencia.
    let historial: MensajePrevio[] = [];
    if (temporal) {
      historial = (historialCliente ?? []) as MensajePrevio[];
    } else if (id_conversacion) {
      const { data: previos } = await db
        .from("mensajes").select("emisor, contenido").eq("id_conversacion", id_conversacion)
        .order("creado_en", { ascending: false }).limit(6);
      historial = ((previos ?? []) as MensajePrevio[]).reverse();
    }

    if (riesgo) {
      estructura = respuestaDeSeguridad(respuestaSegura(riesgo));
    } else {
      const terminos = extraerTerminos(mensaje);
      if (terminos.length > 0) {
        const { data } = await db.rpc("buscar_fuentes", { p_terminos: terminos, p_max: 3 });
        fuentes = (data ?? []) as FuenteRecuperada[];
      }
      // Los videos salen SOLO de la biblioteca curada; el modelo nunca decide ni escribe enlaces.
      const terminosRecurso = terminosParaRecursos(mensaje);
      if (terminosRecurso.length > 0) {
        const { data, error } = await db.rpc("buscar_recursos", { p_terminos: terminosRecurso, p_max: 2 });
        if (!error) recursos = filtrarRecursosRelevantes((data ?? []) as RecursoVideo[], terminosRecurso.length);
      }
      let contexto: string | undefined;
      if (personalizar) {
        const c = await cargarContexto(db, idUsuario);
        if (c) { contexto = c.texto; contextoUsado = c.usado; }
      }
      // Recuerdos aprobados por la persona (solo si dio el permiso de memoria).
      let recuerdos: string[] = [];
      if (memoriaVigente) {
        const { data: mem } = await db.from("memorias_ia").select("contenido").eq("id_usuario", idUsuario)
          .is("eliminada_en", null).order("creada_en", { ascending: false }).limit(10);
        recuerdos = (mem ?? []).map((m) => String(m.contenido));
        if (recuerdos.length > 0) contextoUsado = [...contextoUsado, `tus recuerdos guardados (${recuerdos.length})`];
      }
      // En una conversación temporal no se propone guardar recuerdos.
      const proponerMemoria = memoriaVigente && !temporal;
      const prompt = construirPrompt(mensaje, fuentes, historial, { contextoPersonal: contexto, recuerdos, proponerMemoria, planes: nombresPlanes });
      const titulos = fuentes.map((f) => f.titulo);
      estructura = interpretarRespuesta((await generarRespuesta(prompt)).texto, titulos);
      // Los modelos a veces devuelven un formato inválido: se reintenta una vez antes de rendirse.
      if (estructura.apertura === MENSAJE_NO_INTERPRETADA) {
        estructura = interpretarRespuesta((await generarRespuesta(prompt)).texto, titulos);
      }
      // Pedir una rutina o una dieta nunca queda fuera de alcance, aunque el modelo lo marque así.
      if (planes.length > 0 && estructura.fuera_de_alcance) estructura = respuestaDePlanes(nombresPlanes);
      // Fuera del alcance de bienestar no se muestran videos ni fuentes.
      if (estructura.fuera_de_alcance) { recursos = []; fuentes = []; }
      // Un recuerdo propuesto solo se acepta si cumple las reglas de seguridad de la memoria.
      if (!proponerMemoria) estructura.memoria_propuesta = "";
      else {
        const v = validarMemoria(estructura.memoria_propuesta);
        estructura.memoria_propuesta = v.ok ? v.texto : "";
      }
    }
    const fundamentada = !riesgo && fuentes.length > 0;
    const texto = aTextoPlano(estructura);

    // Conversación temporal: se responde sin guardar absolutamente nada (RF-IA-10).
    if (temporal) {
      return json({
        respuesta: texto, estructura, recursos, planes, contexto_usado: contextoUsado, fundamentada,
        citas: fundamentada ? fuentes.map((f) => ({ id_fuente: f.id_fuente, titulo: f.titulo, version: f.version })) : [],
        id_conversacion: null, temporal: true,
        aviso: "Conversación temporal: no se guardó.",
      });
    }

    // Solo se guarda cuando hay una respuesta válida: un fallo del proveedor no deja registros a medias.
    let idConv = id_conversacion ?? null;
    if (!idConv) {
      const { data: nueva, error } = await db.from("conversaciones")
        .insert({ id_usuario: idUsuario, titulo: mensaje.slice(0, 80) }).select("id_conversacion").single();
      if (error || !nueva) return json({ error: "No se pudo guardar la conversación." }, 500);
      idConv = nueva.id_conversacion as string;
    }
    const { error: errUsuario } = await db.from("mensajes").insert({ id_conversacion: idConv, emisor: "usuario", contenido: mensaje });
    const estructuraGuardada = { ...estructura, recursos, planes, contexto_usado: contextoUsado };
    let { data: msgAsistente, error: errAsistente } = await db.from("mensajes")
      .insert({ id_conversacion: idConv, emisor: "asistente", contenido: texto, fundamentado: fundamentada, estructura: estructuraGuardada })
      .select("id_mensaje").single();
    if (errAsistente) {
      // Si la migración de «estructura» aún no está aplicada, se guarda solo el texto.
      ({ data: msgAsistente, error: errAsistente } = await db.from("mensajes")
        .insert({ id_conversacion: idConv, emisor: "asistente", contenido: texto, fundamentado: fundamentada })
        .select("id_mensaje").single());
    }
    if (errUsuario || errAsistente || !msgAsistente) return json({ error: "No se pudo guardar la respuesta." }, 500);

    if (fundamentada) {
      await db.from("citas_mensajes").insert(fuentes.map((f) => ({ id_mensaje: msgAsistente!.id_mensaje, id_fuente: f.id_fuente })));
    }

    return json({
      respuesta: texto,
      estructura,
      recursos,
      planes,
      contexto_usado: contextoUsado,
      fundamentada,
      citas: fundamentada ? fuentes.map((f) => ({ id_fuente: f.id_fuente, titulo: f.titulo, version: f.version })) : [],
      id_conversacion: idConv,
      aviso: "Orientación general de bienestar. No sustituye la atención de profesionales de la salud.",
    });
  } catch (e) {
    if (e instanceof ErrorIA) {
      // Solo se registra el código, nunca el mensaje de la persona ni claves.
      console.warn("Error del proveedor de IA", { codigo: e.codigo });
      return json({ error: e.message, codigo: e.codigo }, e.estado);
    }
    console.error("Fallo inesperado en /api/chat", { tipo: e instanceof Error ? e.name : "desconocido" });
    return json({ error: "No fue posible procesar la consulta.", codigo: "CHAT_FALLO" }, 500);
  }
}
