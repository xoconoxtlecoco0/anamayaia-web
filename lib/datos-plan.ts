import { supabase } from "@/lib/supabase";

// Datos de la propia persona que se usan para armar la rutina y el plan de alimentación.
export interface DatosPersona {
  estaturaCm: number | null;
  pesoKg: number | null;
  dias: number | null;
  minutos: number | null;
  experiencia: "principiante" | "intermedia" | "avanzada" | null;
  lugarEquipo: string;
  adaptaciones: string;
}

export async function cargarDatosPersona(): Promise<DatosPersona> {
  const cliente = supabase();
  const [{ data: ev }, { data: medidas }] = await Promise.all([
    cliente.from("evaluaciones_iniciales").select("respuestas").order("fecha", { ascending: false }).limit(1).maybeSingle(),
    cliente.from("medidas_corporales").select("estatura_cm, peso_kg").order("fecha", { ascending: false }).order("creado_en", { ascending: false }).limit(20),
  ]);
  const r = (ev?.respuestas ?? {}) as Record<string, string | number>;
  // La estatura y el peso pueden haberse registrado en momentos distintos.
  const estatura = (medidas ?? []).find((m) => m.estatura_cm !== null)?.estatura_cm;
  const peso = (medidas ?? []).find((m) => m.peso_kg !== null)?.peso_kg;
  return {
    estaturaCm: estatura != null ? Number(estatura) : null,
    pesoKg: peso != null ? Number(peso) : null,
    dias: r.dias ? Number(r.dias) : null,
    minutos: r.minutos ? Number(r.minutos) : null,
    experiencia: (r.experiencia as DatosPersona["experiencia"]) ?? null,
    lugarEquipo: String(r.lugar_equipo ?? ""),
    adaptaciones: String(r.adaptaciones ?? ""),
  };
}

export const diaDeHoy = () => ((new Date().getDay() + 6) % 7) + 1; // 1 = lunes

// Quita de la dirección lo que traía el botón del chat (?crear=1…), para que al recargar se vea lo guardado.
export function limpiarDireccion() {
  if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
}
