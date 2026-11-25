"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { esInvitado } from "@/lib/dominio/invitado";
import { formatoCorto } from "@/lib/dominio/fechas";
import { leerEstatura, leerPeso, SEXOS } from "@/lib/dominio/medidas";

interface Medida { id_medida: string; fecha: string; estatura_cm: number | null; peso_kg: number | null }

// Medidas opcionales para que Anaya adapte ejercicios y comidas a la persona.
export default function Medidas() {
  const { usuario, perfil, recargarPerfil } = useSesion();
  const [sexo, setSexo] = useState("");
  const [estatura, setEstatura] = useState("");
  const [peso, setPeso] = useState("");
  const [historial, setHistorial] = useState<Medida[]>([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const invitado = esInvitado(usuario.email);

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase().from("medidas_corporales").select("id_medida, fecha, estatura_cm, peso_kg")
      .order("fecha", { ascending: false }).order("creado_en", { ascending: false }).limit(10);
    if (err) { setError("No pudimos cargar tus medidas. Si acabas de actualizar la aplicación, falta aplicar la migración 0006."); return; }
    const filas = (data ?? []) as Medida[];
    setHistorial(filas);
    setEstatura((actual) => actual || String(filas.find((m) => m.estatura_cm !== null)?.estatura_cm ?? ""));
  }, []);

  useEffect(() => { setSexo(perfil?.sexo ?? ""); }, [perfil]);
  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo("");
    const nuevaEstatura = estatura.trim() ? leerEstatura(estatura) : null;
    const nuevoPeso = peso.trim() ? leerPeso(peso) : null;
    if (nuevaEstatura && !nuevaEstatura.ok) return setError(nuevaEstatura.error);
    if (nuevoPeso && !nuevoPeso.ok) return setError(nuevoPeso.error);
    setGuardando(true);
    try {
      const cliente = supabase();
      if (sexo !== (perfil?.sexo ?? "")) {
        const { error: err } = await cliente.from("perfiles_usuario").update({ sexo: sexo || null }).eq("id_usuario", usuario.id);
        if (err) throw err;
      }
      if (nuevaEstatura?.ok || nuevoPeso?.ok) {
        const { error: err } = await cliente.from("medidas_corporales").insert({
          id_usuario: usuario.id,
          estatura_cm: nuevaEstatura?.ok ? nuevaEstatura.cm : null,
          peso_kg: nuevoPeso?.ok ? nuevoPeso.kg : null,
        });
        if (err) throw err;
      }
      setPeso("");
      await recargarPerfil();
      await cargar();
      setInfo("Listo, guardamos tus medidas. Anaya las tomará en cuenta si tienes activada la personalización.");
    } catch (ex) {
      setError(mensajeError(ex));
    } finally {
      setGuardando(false);
    }
  }

  async function borrar(id: string) {
    setError(""); setInfo("");
    const { error: err } = await supabase().from("medidas_corporales").delete().eq("id_medida", id);
    if (err) return setError(mensajeError(err));
    await cargar();
  }

  if (invitado) {
    return (
      <>
        <h1>Mis medidas</h1>
        <section className="tarjeta">
          <p>La cuenta de invitado es compartida y pública, así que aquí no se guardan medidas. Crea tu propia cuenta para registrar tu sexo, estatura y peso, y que Anaya adapte sus recomendaciones a ti.</p>
        </section>
      </>
    );
  }

  return (
    <>
      <h1>Mis medidas</h1>
      <p className="suave">Son opcionales. Sirven para que Anaya adapte el ejercicio y las ideas de comida (por ejemplo, la intensidad o la progresión). Solo tú las ves y puedes borrarlas cuando quieras.</p>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <form className="tarjeta" onSubmit={guardar}>
        <h2>Tus datos</h2>
        <label htmlFor="sexo">Sexo</label>
        <select id="sexo" value={sexo} onChange={(e) => setSexo(e.target.value)}>
          <option value="">Sin indicar</option>
          {SEXOS.map((s) => <option key={s.valor} value={s.valor}>{s.etiqueta}</option>)}
        </select>
        <label htmlFor="estatura">Estatura (cm)</label>
        <input id="estatura" inputMode="decimal" placeholder="Ej. 165" value={estatura} onChange={(e) => setEstatura(e.target.value)} />
        <label htmlFor="peso">Peso actual (kg)</label>
        <input id="peso" inputMode="decimal" placeholder="Ej. 62.5" value={peso} onChange={(e) => setPeso(e.target.value)} />
        <p className="ayuda">Cada vez que guardes un peso nuevo se agrega a tu historial. No calculamos calorías ni juzgamos tu cuerpo: son solo datos para adaptar los consejos.</p>
        <button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar medidas"}</button>
      </form>

      <section className="tarjeta" aria-labelledby="t-hist">
        <h2 id="t-hist">Tu historial</h2>
        {historial.length === 0 ? (
          <p className="suave">Aún no registras medidas.</p>
        ) : (
          <ul className="lista-medidas">
            {historial.map((m) => (
              <li key={m.id_medida}>
                <span>
                  {formatoCorto(m.fecha)}:{" "}
                  {[m.peso_kg !== null ? `${m.peso_kg} kg` : null, m.estatura_cm !== null ? `${m.estatura_cm} cm` : null].filter(Boolean).join(" · ")}
                </span>{" "}
                <button type="button" className="secundario" onClick={() => borrar(m.id_medida)} aria-label={`Borrar el registro del ${formatoCorto(m.fecha)}`}>Borrar</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
