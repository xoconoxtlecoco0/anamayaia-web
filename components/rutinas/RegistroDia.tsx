"use client";

import { useState } from "react";
import type { FilaRutina } from "./tipos";

export interface Registro {
  duracion: number;
  series: { id_ejercicio: string; veces: number; repeticiones: number | null; carga_kg: number | null }[];
}

// Registro de un día ya hecho: duración y, si se quiere, repeticiones y carga por ejercicio (RF-EJE-04).
export function RegistroDia({ filas, duracion, onGuardar, onCancelar }: {
  filas: FilaRutina[];
  duracion: number;
  onGuardar: (r: Registro) => void;
  onCancelar: () => void;
}) {
  const [minutos, setMinutos] = useState(String(duracion));
  const [valores, setValores] = useState(() => filas.map(() => ({ reps: "", carga: "" })));
  const [error, setError] = useState("");

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const m = Number(minutos);
    if (!Number.isInteger(m) || m < 1 || m > 480) return setError("La duración debe estar entre 1 y 480 minutos.");
    const series = filas.map((f, i) => ({
      id_ejercicio: f.id_ejercicio,
      veces: f.series_objetivo ?? 1,
      repeticiones: valores[i].reps === "" ? null : Math.round(Number(valores[i].reps)),
      carga_kg: valores[i].carga === "" ? null : Number(valores[i].carga),
    }));
    const fuera = (n: number | null) => n !== null && !(n >= 0 && n <= 1000);
    if (series.some((s) => fuera(s.repeticiones) || fuera(s.carga_kg))) return setError("Las repeticiones y la carga deben estar entre 0 y 1000.");
    onGuardar({ duracion: m, series });
  }

  return (
    <form className="registro-dia" onSubmit={enviar}>
      <label htmlFor="rd-min">Minutos que duró</label>
      <input id="rd-min" type="number" min={1} max={480} value={minutos} onChange={(e) => setMinutos(e.target.value)} />
      <p className="ayuda">Repeticiones y peso son opcionales.</p>
      {filas.map((f, i) => (
        <div key={i} className="registro-fila">
          <span>{f.nombre}</span>
          <input type="number" min={0} placeholder="Reps" aria-label={`Repeticiones de ${f.nombre}`} value={valores[i].reps}
            onChange={(e) => setValores(valores.map((v, j) => (j === i ? { ...v, reps: e.target.value } : v)))} />
          <input type="number" min={0} step="0.5" placeholder="kg" aria-label={`Carga en kg de ${f.nombre}`} value={valores[i].carga}
            onChange={(e) => setValores(valores.map((v, j) => (j === i ? { ...v, carga: e.target.value } : v)))} />
        </div>
      ))}
      {error && <p role="alert" className="ayuda" style={{ color: "var(--peligro)" }}>{error}</p>}
      <button type="submit">Guardar entrenamiento</button>
      <button type="button" className="secundario" onClick={onCancelar}>Cancelar</button>
    </form>
  );
}
