"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { esquemaSesion, primerError } from "@/lib/dominio/validacion";

interface Serie { id_serie: string; numero: number; repeticiones: number | null; carga_kg: number | null; catalogo_ejercicios: { nombre: string } | null }
interface Sesion { id_sesion: string; titulo: string; inicio: string | null; duracion_min: number | null; observaciones: string; series_ejecutadas: Serie[] }

// Junta las series de cada ejercicio en un solo renglón.
function resumirSeries(series: Serie[]) {
  const mapa = new Map<string, Serie[]>();
  for (const s of [...series].sort((a, b) => a.numero - b.numero)) {
    const nombre = s.catalogo_ejercicios?.nombre ?? "Ejercicio";
    mapa.set(nombre, [...(mapa.get(nombre) ?? []), s]);
  }
  return [...mapa].map(([nombre, lista]) => {
    const { repeticiones, carga_kg } = lista[0];
    return {
      nombre,
      detalle: [
        `${lista.length} ${lista.length === 1 ? "serie" : "series"}`,
        repeticiones !== null ? `${repeticiones} rep.` : null,
        carga_kg !== null ? `${carga_kg} kg` : null,
      ].filter(Boolean).join(" · "),
    };
  });
}

// Entrenamientos hechos y registro de actividades fuera de la rutina (RF-EJE-04, RF-EJE-08).
export function Historial() {
  const { usuario } = useSesion();
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [titulo, setTitulo] = useState("");
  const [duracion, setDuracion] = useState("30");
  const [observaciones, setObservaciones] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase().from("sesiones_ejercicio")
      .select("id_sesion, titulo, inicio, duracion_min, observaciones, series_ejecutadas(id_serie, numero, repeticiones, carga_kg, catalogo_ejercicios(nombre))")
      .order("inicio", { ascending: false }).limit(30);
    if (err) return setError(mensajeError(err, "No se pudo cargar tu historial."));
    setSesiones((data as unknown as Sesion[]) ?? []);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo("");
    const v = esquemaSesion.safeParse({ titulo, duracion_min: Number(duracion), observaciones });
    if (!v.success) return setError(primerError(v) ?? "Revisa los datos.");
    const { error: err } = await supabase().from("sesiones_ejercicio").insert({ id_usuario: usuario.id, estado: "completada", ...v.data });
    if (err) return setError(mensajeError(err, "No se pudo guardar el entrenamiento."));
    setTitulo(""); setObservaciones(""); setInfo("Actividad registrada."); cargar();
  }

  async function eliminar(id: string) {
    if (!window.confirm("¿Eliminar este entrenamiento?")) return;
    const { error: err } = await supabase().from("sesiones_ejercicio").delete().eq("id_sesion", id);
    if (err) return setError(mensajeError(err, "No se pudo eliminar."));
    cargar();
  }

  return (
    <>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <details className="tarjeta">
        <summary>Registrar otra actividad (caminata, deporte, baile…)</summary>
        <form onSubmit={guardar}>
          <label htmlFor="act">Actividad</label>
          <input id="act" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Caminata en el parque" />
          <label htmlFor="act-min">Duración (minutos)</label>
          <input id="act-min" type="number" min={1} max={480} value={duracion} onChange={(e) => setDuracion(e.target.value)} />
          <label htmlFor="act-obs">Observaciones (opcional)</label>
          <textarea id="act-obs" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
          <button type="submit">Registrar actividad</button>
        </form>
      </details>

      {sesiones.length === 0 && <p className="vacio">Aún no hay entrenamientos registrados.</p>}
      {sesiones.map((s) => (
        <article key={s.id_sesion} className="tarjeta">
          <h3>{s.titulo}</h3>
          <p className="suave">
            {s.inicio ? new Date(s.inicio).toLocaleDateString("es-MX", { dateStyle: "long" }) : "Sin fecha"}
            {s.duracion_min ? ` · ${s.duracion_min} min` : ""}
          </p>
          {s.observaciones && <p>{s.observaciones}</p>}
          {s.series_ejecutadas.length > 0 && (
            <ul className="lista">
              {resumirSeries(s.series_ejecutadas).map((x) => (
                <li key={x.nombre}><span>{x.nombre}</span><span className="suave">{x.detalle}</span></li>
              ))}
            </ul>
          )}
          <button className="peligro" onClick={() => eliminar(s.id_sesion)}>Eliminar</button>
        </article>
      ))}
    </>
  );
}
