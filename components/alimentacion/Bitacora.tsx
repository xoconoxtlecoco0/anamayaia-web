"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { esquemaComida, primerError } from "@/lib/dominio/validacion";

interface Registro { id_registro: string; descripcion: string; notas: string; fecha_consumo: string }

// Bitácora de lo que realmente se comió (RF-ALI-02, RF-ALI-09). El plan es distinto del consumo (RN-07).
export function Bitacora() {
  const { usuario } = useSesion();
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [descripcion, setDescripcion] = useState("");
  const [notas, setNotas] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase().from("registros_alimentacion")
      .select("id_registro, descripcion, notas, fecha_consumo").order("fecha_consumo", { ascending: false }).limit(50);
    if (err) return setError(mensajeError(err, "No se pudo cargar tu bitácora."));
    setRegistros((data as Registro[]) ?? []);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo("");
    const v = esquemaComida.safeParse({ descripcion, notas });
    if (!v.success) return setError(primerError(v) ?? "Revisa los datos.");
    const { error: err } = await supabase().from("registros_alimentacion").insert({ id_usuario: usuario.id, fuente: "manual", ...v.data });
    if (err) return setError(mensajeError(err, "No se pudo guardar el registro."));
    setDescripcion(""); setNotas(""); setInfo("Registro guardado."); cargar();
  }

  async function eliminar(id: string) {
    if (!window.confirm("¿Eliminar este registro?")) return;
    const { error: err } = await supabase().from("registros_alimentacion").delete().eq("id_registro", id);
    if (err) return setError(mensajeError(err, "No se pudo eliminar."));
    cargar();
  }

  return (
    <>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <form className="tarjeta" onSubmit={guardar}>
        <h2>¿Qué comiste?</h2>
        <label htmlFor="desc">Comida</label>
        <input id="desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej.: Frijoles con tortilla y ensalada" />
        <label htmlFor="notas">Observaciones (opcional)</label>
        <textarea id="notas" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Cómo te sentiste, con quién comiste…" />
        <button type="submit">Guardar registro</button>
      </form>

      <h2>Historial</h2>
      {registros.length === 0 && <p className="suave">Todavía no hay registros.</p>}
      <ul className="lista">
        {registros.map((r) => (
          <li key={r.id_registro}>
            <span>
              <strong>{r.descripcion}</strong>
              {r.notas && <><br /><span className="suave">{r.notas}</span></>}
              <br /><span className="suave">{new Date(r.fecha_consumo).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</span>
            </span>
            <button className="peligro" onClick={() => eliminar(r.id_registro)}>Eliminar</button>
          </li>
        ))}
      </ul>
    </>
  );
}
