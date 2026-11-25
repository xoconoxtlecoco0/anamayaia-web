"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Alerta } from "@/components/Alerta";
import { MAX_RECUERDOS, validarMemoria } from "@/lib/dominio/memoria";

interface Recuerdo { id_memoria: string; contenido: string; creada_en: string }

// Consultar, editar y borrar los recuerdos de Anaya (RF-IA-08). El borrado es definitivo.
export function GestionMemoria({ activa }: { activa: boolean }) {
  const [recuerdos, setRecuerdos] = useState<Recuerdo[]>([]);
  const [editando, setEditando] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase().from("memorias_ia").select("id_memoria, contenido, creada_en")
      .is("eliminada_en", null).order("creada_en", { ascending: false });
    if (err) return setError("No se pudieron cargar tus recuerdos.");
    setRecuerdos((data as Recuerdo[]) ?? []);
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  async function guardarEdicion(id: string) {
    setError(""); setInfo("");
    const v = validarMemoria(texto);
    if (!v.ok) return setError(v.motivo);
    const { error: err } = await supabase().from("memorias_ia").update({ contenido: v.texto }).eq("id_memoria", id);
    if (err) return setError("No se pudo guardar el cambio.");
    setEditando(null); setInfo("Recuerdo actualizado."); cargar();
  }

  async function borrar(id: string) {
    if (!window.confirm("¿Borrar este recuerdo? Anaya dejará de usarlo.")) return;
    const { error: err } = await supabase().from("memorias_ia").delete().eq("id_memoria", id);
    if (err) return setError("No se pudo borrar el recuerdo.");
    setInfo("Recuerdo borrado."); cargar();
  }

  async function borrarTodos() {
    if (!window.confirm("¿Borrar TODOS los recuerdos de Anaya? No se puede deshacer.")) return;
    const { error: err } = await supabase().from("memorias_ia").delete().in("id_memoria", recuerdos.map((r) => r.id_memoria));
    if (err) return setError("No se pudieron borrar los recuerdos.");
    setInfo("Todos los recuerdos fueron borrados."); cargar();
  }

  return (
    <div>
      <h3>Mis recuerdos ({recuerdos.length} de {MAX_RECUERDOS})</h3>
      {!activa && recuerdos.length > 0 && (
        <p className="ayuda">La memoria está desactivada: Anaya no usa estos recuerdos mientras tanto. Puedes borrarlos cuando quieras.</p>
      )}
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>
      {recuerdos.length === 0 && <p className="suave">Todavía no hay recuerdos. Anaya te propondrá alguno cuando tengas la memoria activada, y solo se guarda si tú lo apruebas.</p>}
      <ul className="lista">
        {recuerdos.map((r) => (
          <li key={r.id_memoria}>
            {editando === r.id_memoria ? (
              <div className="recuerdo">
                <label htmlFor={`m-${r.id_memoria}`} className="solo-lectores">Editar recuerdo</label>
                <input id={`m-${r.id_memoria}`} value={texto} maxLength={200} onChange={(e) => setTexto(e.target.value)} />
                <div>
                  <button onClick={() => guardarEdicion(r.id_memoria)}>Guardar</button>
                  <button className="secundario" onClick={() => setEditando(null)}>Cancelar</button>
                </div>
              </div>
            ) : (
              <>
                <span>
                  {r.contenido}
                  <br /><span className="suave">{new Date(r.creada_en).toLocaleDateString("es-MX", { dateStyle: "medium" })}</span>
                </span>
                <span>
                  <button className="secundario" onClick={() => { setEditando(r.id_memoria); setTexto(r.contenido); setError(""); }}>Editar</button>
                  <button className="peligro" onClick={() => borrar(r.id_memoria)}>Borrar</button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      {recuerdos.length > 1 && <button className="peligro" onClick={borrarTodos}>Borrar todos los recuerdos</button>}
    </div>
  );
}
