"use client";

import { resumenFuentes } from "@/lib/dominio/fuentes";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { Icono, Logo } from "@/components/Iconos";
import { RespuestaAnaya, type Cita, type DatosRespuesta } from "@/components/asistente/RespuestaAnaya";
import { NOMBRE_ASISTENTE, type AccionPropuesta, type RespuestaEstructurada } from "@/lib/ia/respuesta";
import type { RecursoVideo } from "@/lib/dominio/recursos";
import type { PlanSugerido } from "@/lib/dominio/planes";
import { MAX_RECUERDOS, validarMemoria } from "@/lib/dominio/memoria";

interface Mensaje {
  id: string;
  emisor: "usuario" | "asistente";
  texto: string;
  datos?: DatosRespuesta; // presente cuando la respuesta tiene formato estructurado
  fundamentado: boolean;
  citas: Cita[];
}
interface Conversacion { id_conversacion: string; titulo: string | null }

const PREGUNTAS_INICIALES = [
  "Quiero dormir mejor, ¿por dónde empiezo?",
  "Hazme una rutina para ganar masa muscular",
  "Quiero un plan de alimentación para bajar grasa",
  "¿Cómo creo un hábito que sí mantenga?",
];

// Asistente de IA con fuentes (RF-IA-01, RF-IA-03, RF-IA-04, RF-IA-09, RF-IA-12).
export default function Asistente() {
  const { usuario } = useSesion();
  const [consentimiento, setConsentimiento] = useState<boolean | null>(null);
  const [memoriaActiva, setMemoriaActiva] = useState(false);
  const [temporal, setTemporal] = useState(false);
  const [conversaciones, setConversaciones] = useState<Conversacion[]>([]);
  const [activa, setActiva] = useState<string | null>(null);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [pregunta, setPregunta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const finChat = useRef<HTMLDivElement>(null);

  const cargarConversaciones = useCallback(async () => {
    const cliente = supabase();
    const { data: cs } = await cliente.from("consentimientos").select("finalidad, estado")
      .in("finalidad", ["procesamiento_ia", "memoria_ia"]).order("fecha_evento", { ascending: false }).limit(20);
    const vigente = (f: string) => (cs ?? []).find((c) => c.finalidad === f)?.estado === "otorgado";
    setConsentimiento(vigente("procesamiento_ia"));
    setMemoriaActiva(vigente("memoria_ia"));
    const { data } = await cliente.from("conversaciones").select("id_conversacion, titulo").order("creada_en", { ascending: false }).limit(30);
    setConversaciones((data as Conversacion[]) ?? []);
  }, []);

  useEffect(() => { cargarConversaciones(); }, [cargarConversaciones]);

  // Permite abrir el asistente con una pregunta ya escrita (por ejemplo desde las sugerencias de Inicio).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("pregunta");
    if (q) setPregunta(q.slice(0, 1500));
  }, []);

  useEffect(() => { finChat.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [mensajes, enviando]);

  async function abrir(id: string) {
    setActiva(id); setError(""); setInfo("");
    const { data, error: err } = await supabase().from("mensajes")
      .select("id_mensaje, emisor, contenido, fundamentado, estructura, citas_mensajes(fuentes_conocimiento(titulo, version))")
      .eq("id_conversacion", id).order("creado_en");
    if (err) return setError("No se pudo cargar la conversación.");
    type Fila = {
      id_mensaje: string; emisor: "usuario" | "asistente"; contenido: string; fundamentado: boolean;
      estructura: (RespuestaEstructurada & { recursos?: RecursoVideo[]; contexto_usado?: string[]; planes?: PlanSugerido[] }) | null;
      citas_mensajes: { fuentes_conocimiento: Cita | null }[];
    };
    setMensajes(((data ?? []) as unknown as Fila[]).map((m) => {
      const citas = m.citas_mensajes.map((c) => c.fuentes_conocimiento).filter((c): c is Cita => !!c);
      return {
        id: m.id_mensaje, emisor: m.emisor, texto: m.contenido, fundamentado: m.fundamentado, citas,
        datos: m.estructura
          ? { estructura: m.estructura, recursos: m.estructura.recursos ?? [], contexto_usado: m.estructura.contexto_usado ?? [], citas, fundamentada: m.fundamentado, planes: m.estructura.planes ?? [] }
          : undefined,
      };
    }));
  }

  async function enviar(texto: string) {
    const limpio = texto.trim();
    if (!limpio || enviando) return;
    setError(""); setInfo(""); setEnviando(true);
    setMensajes((prev) => [...prev, { id: `u-${Date.now()}`, emisor: "usuario", texto: limpio, fundamentado: false, citas: [] }]);
    setPregunta("");
    try {
      const { data } = await supabase().auth.getSession();
      if (!data.session) throw new Error("Tu sesión venció. Vuelve a ingresar.");
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify(temporal
          ? {
              mensaje: limpio, temporal: true,
              historial: mensajes.slice(-6).map((m) => ({ emisor: m.emisor, contenido: m.texto.slice(0, 1500) })),
            }
          : { mensaje: limpio, id_conversacion: activa }),
      });
      const cuerpo = await res.json();
      // Si falla el proveedor no se muestra ninguna respuesta ficticia (RF-IA-12).
      if (!res.ok) throw new Error(cuerpo.error ?? "No se pudo consultar a la guía.");
      const citas: Cita[] = cuerpo.citas ?? [];
      setMensajes((prev) => [...prev, {
        id: `a-${Date.now()}`, emisor: "asistente", texto: cuerpo.respuesta, fundamentado: cuerpo.fundamentada, citas,
        datos: { estructura: cuerpo.estructura, recursos: cuerpo.recursos ?? [], contexto_usado: cuerpo.contexto_usado ?? [], citas, fundamentada: cuerpo.fundamentada, planes: cuerpo.planes ?? [] },
      }]);
      if (!temporal) {
        if (!activa) setActiva(cuerpo.id_conversacion);
        cargarConversaciones();
      }
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "Error del asistente.");
      setPregunta(limpio);
      setMensajes((prev) => prev.slice(0, -1));
    } finally {
      setEnviando(false);
    }
  }

  // Las acciones propuestas por la IA solo se ejecutan si la persona las confirma (RN-03).
  async function crearHabito(a: AccionPropuesta) {
    setError(""); setInfo("");
    const resumen = { titulo: a.titulo, tipo_medicion: a.tipo_medicion };
    if (!window.confirm(`¿Crear el hábito «${a.titulo}» en tu espacio?`)) {
      await supabase().from("propuestas_ia").insert({ id_usuario: usuario.id, tipo_cambio: "crear_habito", resumen_cambio: resumen, estado: "rechazada" });
      return;
    }
    const { error: err } = await supabase().from("habitos").insert({
      id_usuario: usuario.id, nombre: a.titulo, tipo_medicion: a.tipo_medicion, unidad: a.unidad ?? "", meta: null,
    });
    if (err) return setError("No se pudo crear el hábito. Inténtalo desde la sección Hábitos.");
    // Queda constancia de la acción que la persona aceptó (RF-PRV-04, RN-03).
    await supabase().from("propuestas_ia").insert({
      id_usuario: usuario.id, tipo_cambio: "crear_habito", resumen_cambio: resumen, estado: "aceptada", confirmada_en: new Date().toISOString(),
    });
    setInfo(`Hábito «${a.titulo}» creado. Puedes verlo en Hábitos.`);
  }

  // Guarda un recuerdo solo después de que la persona lo confirma y si cumple las reglas de seguridad.
  async function guardarMemoria(texto: string): Promise<string | null> {
    const v = validarMemoria(texto);
    if (!v.ok) return v.motivo;
    const cliente = supabase();
    const { count } = await cliente.from("memorias_ia").select("*", { count: "exact", head: true }).is("eliminada_en", null);
    if ((count ?? 0) >= MAX_RECUERDOS) return `Ya tienes ${MAX_RECUERDOS} recuerdos. Borra alguno en Privacidad para guardar otro.`;
    const { data: cons } = await cliente.from("consentimientos").select("id_consentimiento, estado")
      .eq("finalidad", "memoria_ia").order("fecha_evento", { ascending: false }).limit(1).maybeSingle();
    if (!cons || cons.estado !== "otorgado") return "Activa la memoria en Privacidad para guardar recuerdos.";
    const { error: err } = await cliente.from("memorias_ia").insert({ id_usuario: usuario.id, contenido: v.texto, consentimiento_id: cons.id_consentimiento });
    return err ? "No se pudo guardar el recuerdo." : null;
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
      <h1>{NOMBRE_ASISTENTE}, tu guía de bienestar</h1>
      <p className="suave">Preguntas y orientación general sobre ejercicio, alimentación y hábitos, con límites claros.</p>
      <div className="alerta aviso">No diagnostica ni sustituye a profesionales de la salud. Las fuentes internas están en borrador y aún no tienen revisión profesional.</div>
      <p className="ayuda">Privacidad: al preguntar solo se envía el texto de tu pregunta y los últimos mensajes de esta conversación. Si activas la personalización en Privacidad, también un resumen de tus hábitos y objetivos (nunca tu correo).</p>

      {consentimiento === false && (
        <Alerta tipo="aviso">
          El asistente es opcional y está desactivado. Actívalo en el <Link href="/privacidad">Centro de privacidad</Link> para usarlo.
        </Alerta>
      )}
      <Alerta tipo="info">{info}</Alerta>

      <section className="tarjeta" aria-label="Conversaciones guardadas">
        <h2>Conversaciones</h2>
        <button className="secundario" onClick={() => { setActiva(null); setMensajes([]); setInfo(""); }}>Nueva conversación</button>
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
          {mensajes.length === 0 && (
            <div className="bienvenida-chat">
              <Logo tam={44} />
              <h2>Hola, soy {NOMBRE_ASISTENTE}</h2>
              <p className="suave">Cuéntame qué quieres mejorar y armamos juntas un primer paso pequeño. Puedes empezar con alguna de estas ideas:</p>
              <div className="chips">
                {PREGUNTAS_INICIALES.map((q) => (
                  <button key={q} type="button" className="chip" disabled={consentimiento === false || enviando} onClick={() => enviar(q)}>{q}</button>
                ))}
              </div>
            </div>
          )}
          {mensajes.map((m) =>
            m.emisor === "usuario" ? (
              <div key={m.id} className="burbuja usuario">{m.texto}</div>
            ) : m.datos ? (
              <RespuestaAnaya key={m.id} datos={m.datos} onPregunta={enviar} onCrearHabito={crearHabito} onGuardarMemoria={memoriaActiva && !temporal ? guardarMemoria : undefined} />
            ) : (
              <div key={m.id} className="burbuja asistente">
                <div>{m.texto}</div>
                <p className="ayuda">{m.fundamentado ? `Basada en: ${resumenFuentes(m.citas).titulos.join(", ")}. ${resumenFuentes(m.citas).nota}` : "Sin fuente revisada: es orientación general."}</p>
              </div>
            ),
          )}
          {enviando && (
            <div className="burbuja asistente escribiendo" role="status">
              <Icono nombre="destello" tam={18} /> {NOMBRE_ASISTENTE} está pensando… la primera respuesta puede tardar un poco.
            </div>
          )}
          <div ref={finChat} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); enviar(pregunta); }}>
          <label htmlFor="pregunta">Tu pregunta</label>
          <textarea id="pregunta" value={pregunta} maxLength={1500} disabled={consentimiento === false}
            onChange={(e) => setPregunta(e.target.value)} placeholder="Ej.: ¿Cómo puedo mantener la constancia con mis hábitos?" />
          <div className="fila-check">
            <input id="temporal" type="checkbox" checked={temporal} onChange={(e) => { setTemporal(e.target.checked); setActiva(null); setMensajes([]); }} />
            <label htmlFor="temporal" style={{ fontWeight: 400, margin: 0 }}>
              Conversación temporal: no se guarda y Anaya no propone recuerdos.
            </label>
          </div>
          <Alerta tipo="error">{error}</Alerta>
          <button type="submit" disabled={enviando || !pregunta.trim() || consentimiento === false}>
            {enviando ? "Consultando…" : "Preguntar"}
          </button>
        </form>
      </section>
    </>
  );
}
