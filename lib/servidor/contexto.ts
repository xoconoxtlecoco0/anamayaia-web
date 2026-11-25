import type { SupabaseClient } from "@supabase/supabase-js";
import { fechaLocal } from "@/lib/dominio/fechas";
import { formatearContexto, type DatosContexto, type HabitoResumen } from "@/lib/dominio/contexto-personal";

// Reúne el resumen personal con las consultas de la propia persona (respetan sus políticas RLS).
export async function cargarContexto(db: SupabaseClient, idUsuario: string): Promise<{ texto: string; usado: string[] } | null> {
  try {
    const hoy = fechaLocal(0);
    const desde = fechaLocal(-6);
    const [perfil, evaluacion, habitos, registros, sesiones, medidas] = await Promise.all([
      db.from("perfiles_usuario").select("objetivo_prioritario, sexo").eq("id_usuario", idUsuario).maybeSingle(),
      db.from("evaluaciones_iniciales").select("respuestas").eq("id_usuario", idUsuario).order("fecha", { ascending: false }).limit(1).maybeSingle(),
      db.from("habitos").select("id_habito, nombre").eq("id_usuario", idUsuario).eq("activo", true).limit(8),
      db.from("registros_habitos").select("id_habito, fecha, estado").gte("fecha", desde).lte("fecha", hoy).limit(500),
      db.from("sesiones_ejercicio").select("*", { count: "exact", head: true }).eq("id_usuario", idUsuario)
        .gte("inicio", new Date(Date.now() - 7 * 86400000).toISOString()),
      // Las medidas más recientes (la estatura y el peso pueden haberse registrado en momentos distintos).
      db.from("medidas_corporales").select("estatura_cm, peso_kg").eq("id_usuario", idUsuario)
        .order("fecha", { ascending: false }).order("creado_en", { ascending: false }).limit(20),
    ]);
    const filas = medidas.error ? [] : (medidas.data ?? []);
    const estatura = filas.find((m) => m.estatura_cm !== null)?.estatura_cm;
    const peso = filas.find((m) => m.peso_kg !== null)?.peso_kg;
    const r = (evaluacion.data?.respuestas ?? {}) as Record<string, string | number>;
    const resumenes: HabitoResumen[] = (habitos.data ?? []).map((h) => {
      const propios = (registros.data ?? []).filter((x) => x.id_habito === h.id_habito && x.estado !== "no_registrado");
      return {
        nombre: String(h.nombre),
        diasConRegistro: new Set(propios.map((x) => x.fecha)).size,
        diasRealizados: new Set(propios.filter((x) => x.estado === "realizado").map((x) => x.fecha)).size,
      };
    });
    const datos: DatosContexto = {
      objetivo: perfil.data?.objetivo_prioritario ?? null,
      experiencia: r.experiencia ? String(r.experiencia) : null,
      dias: r.dias ? Number(r.dias) : null,
      minutos: r.minutos ? Number(r.minutos) : null,
      habitos: resumenes,
      sesionesUltimos7: sesiones.count ?? 0,
      sexo: perfil.error ? null : (perfil.data as { sexo?: string | null } | null)?.sexo ?? null,
      estaturaCm: estatura != null ? Number(estatura) : null,
      pesoKg: peso != null ? Number(peso) : null,
    };
    return formatearContexto(datos);
  } catch {
    return null; // Si algo falla, el asistente responde sin personalizar.
  }
}
