"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { esquemaSerie, esquemaSesion, primerError } from "@/lib/dominio/validacion";

interface Serie { id_serie: string; numero: number; repeticiones: number | null; carga_kg: number | null; catalogo_ejercicios: { nombre: string } | null }
interface Sesion { id_sesion: string; titulo: string; inicio: string | null; duracion_min: number | null; observaciones: string; series_ejecutadas: Serie[] }
interface Ejercicio { id_ejercicio: string; nombre: string }
interface SerieBorrador { id_ejercicio: string; nombre: string; repeticiones: number | null; carga_kg: number | null }

// Registro de entrenamientos con series, repeticiones y carga opcional (RF-EJE-04, RF-EJE-08).
export default function Entrenamientos() {
  const { usuario } = useSesion();
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [catalogo, setCatalogo] = useState<Ejercicio[]>([]);
  const [titulo, setTitulo] = useState("");
  const [duracion, setDuracion] = useState("30");
  const [observaciones, setObservaciones] = useState("");
  const [series, setSeries] = useState<SerieBorrador[]>([]);
  const [ejercicio, setEjercicio] = useState("");
  const [reps, setReps] = useState("");
  const [carga, setCarga] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const cliente = supabase();
    const [{ data: s, error: e1 }, { data: c }] = await Promise.all([
      cliente.from("sesiones_ejercicio")
        .select("id_sesion, titulo, inicio, duracion_min, observaciones, series_ejecutadas(id_serie, numero, repeticiones, carga_kg, catalogo_ejercicios(nombre))")
        .order("inicio", { ascending: false }).limit(30),
      cliente.from("catalogo_ejercicios").select("id_ejercicio, nombre").order("nombre"),
    ]);
    if (e1) return setError(mensajeError(e1, "No se pudo cargar tu historial."));
    setSesiones((s as unknown as Sesion[]) ?? []);
    setCatalogo((c as Ejercicio[]) ?? []);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  function agregarSerie() {
    setError("");
    const v = esquemaSerie.safeParse({
      id_ejercicio: ejercicio,
      repeticiones: reps === "" ? null : Number(reps),
      carga_kg: carga === "" ? null : Number(carga),
    });
    if (!v.success) return setError(primerError(v) ?? "Revisa la serie.");
    const nombre = catalogo.find((c) => c.id_ejercicio === ejercicio)?.nombre ?? "";
    setSeries([...series, { ...v.data, nombre }]);
    setReps(""); setCarga("");
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo("");
    const v = esquemaSesion.safeParse({ titulo, duracion_min: Number(duracion), observaciones });
    if (!v.success) return setError(primerError(v) ?? "Revisa los datos.");
    const cliente = supabase();
    const { data, error: err } = await cliente.from("sesiones_ejercicio")
      .insert({ id_usuario: usuario.id, estado: "completada", ...v.data }).select("id_sesion").single();
    if (err || !data) return setError(mensajeError(err, "No se pudo guardar el entrenamiento."));
    if (series.length > 0) {
      // Número de serie consecutivo por ejercicio.
      const contador: Record<string, number> = {};
      const filas = series.map((s) => {
        contador[s.id_ejercicio] = (contador[s.id_ejercicio] ?? 0) + 1;
        return { id_sesion: data.id_sesion, id_ejercicio: s.id_ejercicio, numero: contador[s.id_ejercicio], repeticiones: s.repeticiones, carga_kg: s.carga_kg };
      });
      const { error: errSeries } = await cliente.from("series_ejecutadas").insert(filas);
      if (errSeries) {
        await cliente.from("sesiones_ejercicio").delete().eq("id_sesion", data.id_sesion);
        return setError(mensajeError(errSeries, "No se pudieron guardar las series."));
      }
    }
    setTitulo(""); setObservaciones(""); setSeries([]); setInfo("Entrenamiento registrado."); cargar();
  }

  async function eliminar(id: string) {
    if (!window.confirm("¿Eliminar este entrenamiento?")) return;
    const { error: err } = await supabase().from("sesiones_ejercicio").delete().eq("id_sesion", id);
    if (err) return setError(mensajeError(err, "No se pudo eliminar."));
    cargar();
  }

  return (
    <>
      <h1>Entrenamientos</h1>
      <p className="suave">Registra lo que hiciste. Reconocer cada esfuerzo también es progreso.</p>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <form className="tarjeta" onSubmit={guardar}>
        <h2>Nuevo registro</h2>
        <label htmlFor="titulo">Actividad</label>
        <input id="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Caminata en el parque" />
        <label htmlFor="duracion">Duración (minutos)</label>
        <input id="duracion" type="number" min={1} max={480} value={duracion} onChange={(e) => setDuracion(e.target.value)} />
        <label htmlFor="obs">Observaciones (opcional)</label>
        <textarea id="obs" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />

        <fieldset style={{ border: "1px solid var(--borde)", borderRadius: 8, marginTop: 12 }}>
          <legend>Series (opcional)</legend>
          <label htmlFor="ejercicio">Ejercicio</label>
          <select id="ejercicio" value={ejercicio} onChange={(e) => setEjercicio(e.target.value)}>
            <option value="">Elige un ejercicio</option>
            {catalogo.map((c) => <option key={c.id_ejercicio} value={c.id_ejercicio}>{c.nombre}</option>)}
          </select>
          <div className="rejilla">
            <div><label htmlFor="reps">Repeticiones</label><input id="reps" type="number" min={0} value={reps} onChange={(e) => setReps(e.target.value)} /></div>
            <div><label htmlFor="carga">Carga en kg (opcional)</label><input id="carga" type="number" min={0} step="0.5" value={carga} onChange={(e) => setCarga(e.target.value)} /></div>
          </div>
          <button type="button" className="secundario" onClick={agregarSerie}>Agregar serie</button>
          {series.length > 0 && (
            <ul className="lista" aria-label="Series agregadas">
              {series.map((s, i) => (
                <li key={i}>
                  <span>{s.nombre}: {s.repeticiones ?? "—"} rep.{s.carga_kg !== null ? ` · ${s.carga_kg} kg` : ""}</span>
                  <button type="button" className="peligro" onClick={() => setSeries(series.filter((_, j) => j !== i))}>Quitar</button>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
        <button type="submit">Registrar entrenamiento</button>
      </form>

      <h2>Historial</h2>
      {sesiones.length === 0 && <p className="suave">Aún no hay entrenamientos registrados.</p>}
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
              {s.series_ejecutadas.sort((a, b) => a.numero - b.numero).map((x) => (
                <li key={x.id_serie}>
                  <span>{x.catalogo_ejercicios?.nombre} · serie {x.numero}</span>
                  <span className="suave">{x.repeticiones ?? "—"} rep.{x.carga_kg !== null ? ` · ${x.carga_kg} kg` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          <button className="peligro" onClick={() => eliminar(s.id_sesion)}>Eliminar</button>
        </article>
      ))}
    </>
  );
}
