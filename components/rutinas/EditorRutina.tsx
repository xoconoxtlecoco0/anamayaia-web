"use client";

import { useState } from "react";
import { Alerta } from "@/components/Alerta";
import { DIAS_SEMANA } from "@/lib/dominio/constantes";
import { esquemaRutina, primerError } from "@/lib/dominio/validacion";
import type { Ejercicio, FilaRutina, RutinaEditable } from "./tipos";

interface Fila { id_ejercicio: string; series: string; repeticiones: string }

const filaVacia = (): Fila => ({ id_ejercicio: "", series: "3", repeticiones: "10 repeticiones" });

// Editor de la rutina semanal: se eligen los días y, en cada uno, los ejercicios con series y repeticiones.
export function EditorRutina({ inicial, catalogo, guardando, onGuardar, onCancelar }: {
  inicial: RutinaEditable;
  catalogo: Ejercicio[];
  guardando: boolean;
  onGuardar: (rutina: RutinaEditable) => void;
  onCancelar: () => void;
}) {
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [duracion, setDuracion] = useState(String(inicial.duracion_min ?? 30));
  const [dias, setDias] = useState<Record<number, Fila[]>>(() => {
    const r: Record<number, Fila[]> = {};
    for (const d of [...inicial.detalles].sort((a, b) => a.orden - b.orden)) {
      (r[d.dia_semana] ??= []).push({ id_ejercicio: d.id_ejercicio, series: String(d.series_objetivo ?? ""), repeticiones: d.repeticiones_objetivo ?? "" });
    }
    return r;
  });
  const [error, setError] = useState("");

  const grupos = [...new Set(catalogo.map((e) => e.grupo ?? "otros"))].sort();

  function alternarDia(dia: number) {
    setDias((prev) => {
      const copia = { ...prev };
      if (copia[dia]) delete copia[dia];
      else copia[dia] = [filaVacia()];
      return copia;
    });
  }
  const cambiar = (dia: number, i: number, parte: Partial<Fila>) =>
    setDias((prev) => ({ ...prev, [dia]: prev[dia].map((f, j) => (j === i ? { ...f, ...parte } : f)) }));

  // Al elegir cardio o movilidad se proponen minutos en lugar de series y repeticiones.
  function elegirEjercicio(dia: number, i: number, id: string) {
    const grupo = catalogo.find((c) => c.id_ejercicio === id)?.grupo;
    const porTiempo = grupo === "cardio" || grupo === "movilidad";
    cambiar(dia, i, porTiempo
      ? { id_ejercicio: id, series: "1", repeticiones: grupo === "cardio" ? "10 min" : "5 min" }
      : { id_ejercicio: id });
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const v = esquemaRutina.safeParse({ titulo, descripcion: inicial.descripcion });
    if (!v.success) return setError(primerError(v) ?? "Revisa el nombre.");
    const minutos = Number(duracion);
    if (!Number.isInteger(minutos) || minutos < 5 || minutos > 240) return setError("La duración debe estar entre 5 y 240 minutos.");
    const detalles: FilaRutina[] = [];
    for (const [dia, filas] of Object.entries(dias)) {
      let orden = 0;
      for (const f of filas) {
        if (!f.id_ejercicio) continue;
        const series = f.series.trim() === "" ? null : Number(f.series);
        if (series !== null && (!Number.isInteger(series) || series < 1 || series > 20)) return setError("Las series deben ser un número del 1 al 20.");
        detalles.push({
          id_ejercicio: f.id_ejercicio,
          nombre: catalogo.find((c) => c.id_ejercicio === f.id_ejercicio)?.nombre ?? "",
          dia_semana: Number(dia),
          orden: ++orden,
          series_objetivo: series,
          repeticiones_objetivo: f.repeticiones.trim().slice(0, 40) || null,
        });
      }
    }
    if (detalles.length === 0) return setError("Elige al menos un día y agrega un ejercicio.");
    onGuardar({ ...inicial, ...v.data, duracion_min: minutos, detalles });
  }

  return (
    <form className="tarjeta" onSubmit={enviar}>
      <h2>{inicial.id_rutina ? "Editar rutina" : "Nueva rutina"}</h2>
      <div className="rejilla">
        <div>
          <label htmlFor="ed-titulo">Nombre</label>
          <input id="ed-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Mi semana de fuerza" />
        </div>
        <div>
          <label htmlFor="ed-duracion">Minutos por sesión</label>
          <input id="ed-duracion" type="number" min={5} max={240} value={duracion} onChange={(e) => setDuracion(e.target.value)} />
        </div>
      </div>

      <p style={{ margin: "1rem 0 0.3rem", fontWeight: 600 }}>¿Qué días vas a entrenar?</p>
      <div className="chips">
        {DIAS_SEMANA.map((nombre, i) => (
          <button key={nombre} type="button" className="chip" aria-pressed={!!dias[i + 1]} onClick={() => alternarDia(i + 1)}>{nombre}</button>
        ))}
      </div>

      {DIAS_SEMANA.map((nombre, i) => {
        const dia = i + 1;
        if (!dias[dia]) return null;
        return (
          <fieldset key={dia} className="editor-dia">
            <legend>{nombre}</legend>
            {dias[dia].map((f, j) => (
              <div key={j} className="editor-fila">
                <div>
                  <label htmlFor={`ej-${dia}-${j}`}>Ejercicio</label>
                  <select id={`ej-${dia}-${j}`} value={f.id_ejercicio} onChange={(e) => elegirEjercicio(dia, j, e.target.value)}>
                    <option value="">Elige un ejercicio</option>
                    {grupos.map((g) => (
                      <optgroup key={g} label={g.charAt(0).toUpperCase() + g.slice(1)}>
                        {catalogo.filter((c) => (c.grupo ?? "otros") === g).map((c) => (
                          <option key={c.id_ejercicio} value={c.id_ejercicio}>{c.nombre}{c.equipo && c.equipo !== "sin equipo" ? ` (${c.equipo})` : ""}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`se-${dia}-${j}`}>Series</label>
                  <input id={`se-${dia}-${j}`} type="number" min={1} max={20} value={f.series} onChange={(e) => cambiar(dia, j, { series: e.target.value })} />
                </div>
                <div>
                  <label htmlFor={`re-${dia}-${j}`}>Repeticiones o tiempo</label>
                  <input id={`re-${dia}-${j}`} maxLength={40} value={f.repeticiones} onChange={(e) => cambiar(dia, j, { repeticiones: e.target.value })} />
                </div>
                <button type="button" className="peligro" aria-label={`Quitar ejercicio ${j + 1} del ${nombre.toLowerCase()}`}
                  onClick={() => setDias((prev) => ({ ...prev, [dia]: prev[dia].filter((_, k) => k !== j) }))}>Quitar</button>
              </div>
            ))}
            <button type="button" className="secundario" onClick={() => setDias((prev) => ({ ...prev, [dia]: [...prev[dia], filaVacia()] }))}>+ Agregar ejercicio</button>
          </fieldset>
        );
      })}

      <Alerta tipo="error">{error}</Alerta>
      <button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar rutina"}</button>
      <button type="button" className="secundario" onClick={onCancelar}>Cancelar</button>
    </form>
  );
}
