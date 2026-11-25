"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Alerta } from "@/components/Alerta";

interface Cita { titulo: string; version: string }
interface Mensaje { id: string; emisor: "usuario" | "asistente"; contenido: string; fundamentado: boolean; citas: Cita[] }
interface Conversacion { id_conversacion: string; titulo: string | null }

// Asistente de IA con fuentes (RF-IA-01, RF-IA-03, RF-IA-04, RF-IA-09, RF-IA-12).
export default function Asistente() {
  const [consentimiento, setConsentimiento] = useState<boolean | null>(null);
  const [conversaciones, setConversaciones] = useState<Conversacion[]>([]);
  const [activa, setActiva] = useState<string | null>(null);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [pregunta, setPregunta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const cargarConversaciones = useCallback(async () => {
    const cliente = supabase();
    const { data: c } = await cliente.from("consentimientos").select("estado").eq("finalidad", "procesamiento_ia")
      .order("fecha_evento", { ascending: false }).limit(1).maybeSingle();
    setConsentimiento(c?.estado === "otorgado");
    const { data } = await cliente.from("conversaciones").select("id_conversacion, titulo").order("creada_en", { ascending: false }).limit(30);
    setConversaciones((data as Conversacion[]) ?? []);
  }, []);

  useEffect(() => { cargarConversaciones(); }, [cargarConversaciones]);

  async function abrir(id: string) {
    setActiva(id); setError("");
    const { data, error: err } = await supabase().from("mensajes")
      .select("id_mensaje, emisor, contenido, fundamentado, citas_mensajes(fuentes_conocimiento(titulo, version))")
      .eq("id_conversacion", id).order("creado_en");
    if (err) return setError("No se pudo cargar la conversación.");
    type Fila = { id_mensaje: string; emisor: "usuario" | "asistente"; contenido: string; fundamentado: boolean; citas_mensajes: { fuentes_conocimiento: Cita | null }[] };
    setMensajes(((data ?? []) as unknown as Fila[]).map((m) => ({
      id: m.id_mensaje, emisor: m.emisor, contenido: m.contenido, fundamentado: m.fundamentado,
      citas: m.citas_mensajes.map((c) => c.fuentes_conocimiento).filter((c): c is Cita => !!c),
    })));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const texto = pregunta.trim();
    if (!texto || enviando) return;
    setError(""); setEnviando(true);
    try {
      const { data } = await supabase().auth.getSession();
      if (!data.session) throw new Error("Tu sesión venció. Vuelve a ingresar.");
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ mensaje: texto, id_conversacion: activa }),
      });
      const cuerpo = await res.json();
      // Si falla el proveedor no se muestra ninguna respuesta ficticia (RF-IA-12).
      if (!res.ok) throw new Error(cuerpo.error ?? "No se pudo consultar al asistente.");
      setPregunta("");
      await cargarConversaciones();
      await abrir(cuerpo.id_conversacion);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "Error del asistente.");
    } finally {
      setEnviando(false);
    }
  }

  async function eliminar(id: string) {
    if (!window.confirm("¿Eliminar esta conversación? Esta acción no se puede deshacer.")) return;
    const { error: err } = await supabase().from("conversaciones").delete().eq("id_conversacion", id);
    if (err) return setError("No se pudo eliminar la conversación.");
    if (activa === id) { setActiva(null); setMensajes([]); }
    cargarConversaciones();
  }

  return (
    <>
      <h1>Asistente</h1>
      <p className="suave">Preguntas y orientación general sobre ejercicio, alimentación y hábitos, con límites claros.</p>
      <div className="alerta aviso">No diagnostica ni sustituye a profesionales de la salud. Las fuentes internas están en borrador y aún no tienen revisión clínica.</div>
      <p className="ayuda">Privacidad: al preguntar solo se envía el texto de tu pregunta y los últimos mensajes de esta conversación. No se envían tu correo ni tus registros.</p>

      {consentimiento === false && (
        <Alerta tipo="aviso">
          El asistente es opcional y está desactivado. Actívalo en el <Link href="/privacidad">Centro de privacidad</Link> para usarlo.
        </Alerta>
      )}

      <div className="rejilla" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
        <section className="tarjeta" aria-label="Conversaciones guardadas">
          <h2>Conversaciones</h2>
          <button className="secundario" onClick={() => { setActiva(null); setMensajes([]); }}>Nueva conversación</button>
          {conversaciones.length === 0 && <p className="suave">Aún no tienes conversaciones.</p>}
          <ul className="lista">
            {conversaciones.map((c) => (
              <li key={c.id_conversacion}>
                <button className="secundario" onClick={() => abrir(c.id_conversacion)} aria-current={activa === c.id_conversacion ? "true" : undefined}>
                  {c.titulo || "Conversación"}
                </button>
                <button className="peligro" onClick={() => eliminar(c.id_conversacion)} aria-label={`Eliminar la conversación ${c.titulo ?? ""}`}>Eliminar</button>
              </li>
            ))}
          </ul>
        </section>

        <section className="tarjeta" aria-label="Chat">
          <div className="chat" aria-live="polite">
            {mensajes.length === 0 && <p className="suave">Escribe tu primera pregunta.</p>}
            {mensajes.map((m) => (
              <div key={m.id} className={`burbuja ${m.emisor}`}>
                <div>{m.contenido}</div>
                {m.emisor === "asistente" && (
                  <p className="ayuda">
                    {m.fundamentado
                      ? `Basada en: ${m.citas.map((c) => `${c.titulo} (v. ${c.version})`).join(", ")}`
                      : "Sin fuente revisada: es orientación general, no respaldada por un documento."}
                  </p>
                )}
              </div>
            ))}
            {enviando && <p role="status" className="suave">Consultando al asistente…</p>}
          </div>

          <form onSubmit={enviar}>
            <label htmlFor="pregunta">Tu pregunta</label>
            <textarea id="pregunta" value={pregunta} maxLength={1500} disabled={consentimiento === false}
              onChange={(e) => setPregunta(e.target.value)} placeholder="Ej.: ¿Cómo puedo mantener la constancia con mis hábitos?" />
            <Alerta tipo="error">{error}</Alerta>
            <button type="submit" disabled={enviando || !pregunta.trim() || consentimiento === false}>{enviando ? "Consultando…" : "Preguntar"}</button>
          </form>
        </section>
      </div>
    </>
  );
}
