"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { DIAS_SEMANA } from "@/lib/dominio/constantes";
import { construirBorrador, type Borrador, type EjercicioCatalogo } from "@/lib/dominio/borrador-rutina";
import { esquemaRutina, primerError } from "@/lib/dominio/validacion";

interface DetalleRutina {
  id_detalle: string;
  dia_semana: number;
  orden: number;
  series_objetivo: number | null;
  repeticiones_objetivo: string | null;
  catalogo_ejercicios: { nombre: string } | null;
}
interface Rutina {
  id_rutina: string;
  titulo: string;
  descripcion: string;
  rutina_detalles: DetalleRutina[];
}

export default function Rutinas() {
  const { usuario } = useSesion();
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase()
      .from("rutinas")
      .select("id_rutina, titulo, descripcion, rutina_detalles(id_detalle, dia_semana, orden, series_objetivo, repeticiones_objetivo, catalogo_ejercicios(nombre))")
      .order("creada_en", { ascending: false });
    if (err) return setError(mensajeError(err, "No se pudieron cargar tus rutinas."));
    setRutinas((data as unknown as Rutina[]) ?? []);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  async function guardarManual(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo("");
    const v = esquemaRutina.safeParse({ titulo, descripcion });
    if (!v.success) return setError(primerError(v) ?? "Revisa los datos.");
    const { error: err } = await supabase().from("rutinas").insert({ id_usuario: usuario.id, ...v.data });
    if (err) return setError(mensajeError(err, "No se pudo guardar la rutina."));
    setTitulo(""); setDescripcion(""); setInfo("Rutina guardada.");
    cargar();
  }

  // Prepara un borrador con la última evaluación. NO se guarda hasta que la persona lo confirme (RN-03).
  async function prepararBorrador() {
    setError(""); setInfo("");
    const cliente = supabase();
    const [{ data: ev }, { data: cat }] = await Promise.all([
      cliente.from("evaluaciones_iniciales").select("respuestas").order("fecha", { ascending: false }).limit(1).maybeSingle(),
      cliente.from("catalogo_ejercicios").select("id_ejercicio, nombre, grupo, equipo, nivel"),
    ]);
    const r = ev?.respuestas as Record<string, string | number> | undefined;
    if (!r) return setError("Primero completa tu evaluación inicial para preparar un borrador.");
    const b = construirBorrador(
      {
        objetivo: r.objetivo as "fuerza", experiencia: r.experiencia as "principiante",
        dias: Number(r.dias), minutos: Number(r.minutos),
        lugar_equipo: String(r.lugar_equipo ?? ""), adaptaciones: String(r.adaptaciones ?? ""),
      },
      (cat as EjercicioCatalogo[]) ?? [],
    );
    if (b.detalles.length === 0) return setError("No encontramos ejercicios compatibles con tu equipo. Puedes crear la rutina manualmente.");
    setBorrador(b);
    setInfo("Borrador preparado. Revísalo: todavía no se ha guardado.");
  }

  async function confirmarBorrador() {
    if (!borrador) return;
    setError(""); setInfo("");
    const v = esquemaRutina.safeParse({ titulo: borrador.titulo, descripcion: borrador.descripcion });
    if (!v.success) return setError(primerError(v) ?? "Revisa el nombre de la rutina.");
    const cliente = supabase();
    const { data, error: err } = await cliente.from("rutinas").insert({ id_usuario: usuario.id, ...v.data }).select("id_rutina").single();
    if (err || !data) return setError(mensajeError(err, "No se pudo guardar la rutina."));
    const filas = borrador.detalles.map((d) => ({
      id_rutina: data.id_rutina, id_ejercicio: d.id_ejercicio, dia_semana: d.dia_semana, orden: d.orden,
      series_objetivo: d.series_objetivo, repeticiones_objetivo: d.repeticiones_objetivo,
    }));
    const { error: errDet } = await cliente.from("rutina_detalles").insert(filas);
    if (errDet) {
      // Si fallan los detalles se elimina la rutina para no dejar datos a medias (RNF-14).
      await cliente.from("rutinas").delete().eq("id_rutina", data.id_rutina);
      return setError(mensajeError(errDet, "No se pudo guardar el detalle de la rutina."));
    }
    setBorrador(null); setInfo("Rutina guardada."); cargar();
  }

  async function eliminar(id: string) {
    if (!window.confirm("¿Eliminar esta rutina? No se puede deshacer.")) return;
    const { error: err } = await supabase().from("rutinas").delete().eq("id_rutina", id);
    if (err) return setError(mensajeError(err, "No se pudo eliminar la rutina."));
    cargar();
  }

  const porDia = (detalles: DetalleRutina[]) =>
    [...new Set(detalles.map((d) => d.dia_semana))].sort().map((dia) => ({
      dia, items: detalles.filter((d) => d.dia_semana === dia).sort((a, b) => a.orden - b.orden),
    }));

  return (
    <>
      <h1>Rutinas</h1>
      <p className="suave">Organiza tus sesiones. Los borradores son orientativos y solo se guardan si los confirmas.</p>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <div className="tarjeta">
        <h2>Borrador a partir de tu evaluación</h2>
        <button onClick={prepararBorrador}>Preparar borrador</button>
        {borrador && (
          <div>
            <label htmlFor="titulo-borrador">Nombre de la rutina</label>
            <input id="titulo-borrador" value={borrador.titulo} onChange={(e) => setBorrador({ ...borrador, titulo: e.target.value })} />
            <h3>Supuestos</h3>
            <ul>{borrador.supuestos.map((s) => <li key={s}>{s}</li>)}</ul>
            {porDia(borrador.detalles.map((d, i) => ({
              id_detalle: String(i), dia_semana: d.dia_semana, orden: d.orden, series_objetivo: d.series_objetivo,
              repeticiones_objetivo: d.repeticiones_objetivo, catalogo_ejercicios: { nombre: d.nombre },
            }))).map(({ dia, items }) => (
              <div key={dia}>
                <h3>{DIAS_SEMANA[dia - 1]}</h3>
                <ul className="lista">
                  {items.map((d) => (
                    <li key={d.id_detalle}><span>{d.catalogo_ejercicios?.nombre}</span><span className="suave">{d.series_objetivo} serie(s) · {d.repeticiones_objetivo}</span></li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="suave">{borrador.descripcion}</p>
            <button onClick={confirmarBorrador}>Guardar rutina</button>
            <button className="secundario" onClick={() => { setBorrador(null); setInfo("Borrador descartado."); }}>Descartar</button>
          </div>
        )}
      </div>

      <div className="tarjeta">
        <h2>Crear una rutina manualmente</h2>
        <form onSubmit={guardarManual}>
          <label htmlFor="titulo">Nombre de la rutina</label>
          <input id="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          <label htmlFor="descripcion">Descripción (opcional)</label>
          <textarea id="descripcion" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          <button type="submit">Guardar rutina</button>
        </form>
      </div>

      <h2>Mis rutinas</h2>
      {rutinas.length === 0 && <p className="suave">Todavía no tienes rutinas guardadas.</p>}
      {rutinas.map((r) => (
        <article key={r.id_rutina} className="tarjeta">
          <h3>{r.titulo}</h3>
          {r.descripcion && <p className="suave">{r.descripcion}</p>}
          {porDia(r.rutina_detalles).map(({ dia, items }) => (
            <div key={dia}>
              <strong>{DIAS_SEMANA[dia - 1]}</strong>
              <ul className="lista">
                {items.map((d) => (
                  <li key={d.id_detalle}><span>{d.catalogo_ejercicios?.nombre}</span><span className="suave">{d.series_objetivo} serie(s) · {d.repeticiones_objetivo}</span></li>
                ))}
              </ul>
            </div>
          ))}
          <button className="peligro" onClick={() => eliminar(r.id_rutina)}>Eliminar rutina</button>
        </article>
      ))}
    </>
  );
}
