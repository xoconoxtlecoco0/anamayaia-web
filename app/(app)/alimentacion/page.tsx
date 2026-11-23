"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { esquemaComida, primerError } from "@/lib/dominio/validacion";

interface Registro { id_registro: string; descripcion: string; notas: string; fecha_consumo: string }

// Bitácora alimentaria descriptiva (RF-ALI-01, RF-ALI-02, RF-ALI-09).
// No se calculan calorías ni se prescriben dietas: es un registro consciente y sin juicios.
export default function Alimentacion() {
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
      <h1>Alimentación</h1>
      <p className="suave">Un registro consciente de lo que comes, sin conteo de calorías, sin juicios y sin dietas.</p>
      <div className="alerta aviso">
        Orientación general: incluye variedad de alimentos según tus gustos, presupuesto y disponibilidad. Ante alergias, enfermedades o dudas sobre tu alimentación, consulta a un profesional de la salud o la nutrición.
      </div>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <form className="tarjeta" onSubmit={guardar}>
        <h2>Nuevo registro</h2>
        <label htmlFor="desc">¿Qué comiste?</label>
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
