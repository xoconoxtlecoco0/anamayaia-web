"use client";

import { useState } from "react";
import { DIAS_SEMANA } from "@/lib/dominio/constantes";
import { etiquetaTiempo } from "@/lib/dominio/plan-alimentacion";

export interface ComidaVista { id_comida_plan?: string; dia_semana: number; tiempo_comida: string; descripcion: string; orden: number }

// Plan de la semana: se elige un día y se ven sus comidas en orden.
export function VistaPlan({ comidas, hoy, onGuardarTexto, onOtraIdea }: {
  comidas: ComidaVista[];
  hoy: number;
  onGuardarTexto: (comida: ComidaVista, texto: string) => void;
  onOtraIdea?: (comida: ComidaVista) => void;
}) {
  const [dia, setDia] = useState(hoy);
  const [editando, setEditando] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const delDia = comidas.filter((c) => c.dia_semana === dia).sort((a, b) => a.orden - b.orden);

  return (
    <>
      <div className="chips" role="group" aria-label="Día de la semana">
        {DIAS_SEMANA.map((nombre, i) => (
          <button key={nombre} type="button" className="chip" aria-pressed={dia === i + 1} onClick={() => { setDia(i + 1); setEditando(null); }}>
            {nombre}{hoy === i + 1 ? " (hoy)" : ""}
          </button>
        ))}
      </div>

      <ol className="comidas-dia" aria-label={`Comidas del ${DIAS_SEMANA[dia - 1].toLowerCase()}`}>
        {delDia.length === 0 && <li><span className="suave">No hay comidas para este día.</span></li>}
        {delDia.map((c) => (
          <li key={c.orden}>
            <h3>{etiquetaTiempo(c.tiempo_comida)}</h3>
            {editando === c.orden ? (
              <form onSubmit={(e) => {
                e.preventDefault();
                const limpio = texto.trim();
                if (limpio.length >= 2) { onGuardarTexto(c, limpio.slice(0, 500)); setEditando(null); }
              }}>
                <textarea aria-label={`Editar ${etiquetaTiempo(c.tiempo_comida)}`} value={texto} maxLength={500} onChange={(e) => setTexto(e.target.value)} />
                <button type="submit">Guardar</button>
                <button type="button" className="secundario" onClick={() => setEditando(null)}>Cancelar</button>
              </form>
            ) : (
              <>
                <p>{c.descripcion}</p>
                <button type="button" className="enlace" onClick={() => { setEditando(c.orden); setTexto(c.descripcion); }}>Editar</button>
                {onOtraIdea && <button type="button" className="enlace" onClick={() => onOtraIdea(c)}>Otra idea</button>}
              </>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
