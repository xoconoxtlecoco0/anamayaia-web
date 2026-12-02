"use client";

import { useState } from "react";
import Link from "next/link";
import { Icono, Logo } from "@/components/Iconos";
import { VideoRecurso } from "@/components/asistente/VideoRecurso";
import { NOMBRE_ASISTENTE, type AccionPropuesta, type RespuestaEstructurada } from "@/lib/ia/respuesta";
import type { RecursoVideo } from "@/lib/dominio/recursos";
import { resumenFuentes } from "@/lib/dominio/fuentes";
import { etiquetaObjetivo, type PlanSugerido } from "@/lib/dominio/planes";

export interface Cita { titulo: string; version: string }

export interface DatosRespuesta {
  estructura: RespuestaEstructurada;
  recursos: RecursoVideo[];
  contexto_usado: string[];
  citas: Cita[];
  fundamentada: boolean;
  planes?: PlanSugerido[];
}

// Respuesta de la guía: tarjetas claras en lugar de un muro de texto.
export function RespuestaAnaya({
  datos, onPregunta, onCrearHabito, onGuardarMemoria,
}: {
  datos: DatosRespuesta;
  onPregunta: (pregunta: string) => void;
  onCrearHabito: (accion: AccionPropuesta) => void;
  // Devuelve un mensaje de error o null si se guardó. Solo se ofrece cuando hay permiso de memoria.
  onGuardarMemoria?: (texto: string) => Promise<string | null>;
}) {
  const { estructura: e } = datos;
  const [hechos, setHechos] = useState<Record<number, boolean>>({});
  const [estadoMemoria, setEstadoMemoria] = useState<"pendiente" | "guardada" | "descartada">("pendiente");
  const [errorMemoria, setErrorMemoria] = useState("");

  return (
    <article className="anaya" aria-label={`Respuesta de ${NOMBRE_ASISTENTE}`}>
      <header className="anaya-cabecera">
        <Logo tam={28} />
        <div>
          <strong>{NOMBRE_ASISTENTE}</strong>
          <span className="suave"> · tu guía de bienestar</span>
        </div>
      </header>

      <p className="anaya-apertura">{e.apertura}</p>

      {e.consejo ? (
        <div className="consejo">
          {e.consejo.split("\n\n").map((parrafo, i) => <p key={i}>{parrafo}</p>)}
        </div>
      ) : (
        e.idea_central && (
          <div className="idea">
            <Icono nombre="destello" tam={20} />
            <p>{e.idea_central}</p>
          </div>
        )
      )}

      {e.pasos.length > 0 && (
        <section aria-label="Plan para hoy">
          <h3>Te propongo este plan para hoy</h3>
          <p className="ayuda" style={{ marginTop: -4 }}>Marca cada paso cuando lo cumplas.</p>
          <ul className="plan">
            {e.pasos.map((p, i) => (
              <li key={i}>
                <label className="paso-plan">
                  <input type="checkbox" checked={!!hechos[i]} onChange={() => setHechos({ ...hechos, [i]: !hechos[i] })} />
                  <span style={hechos[i] ? { textDecoration: "line-through", opacity: 0.7 } : undefined}>{p.texto}</span>
                </label>
                <span className={`etiqueta ${p.fuente ? "" : "general"}`}>{p.fuente ? `Fuente: ${p.fuente}` : "Idea general"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {datos.planes && datos.planes.length > 0 && (
        <div className="acciones">
          <p style={{ margin: "0 0 6px" }}>Puedo armarlo con tus datos. Lo revisas antes de guardarlo:</p>
          {datos.planes.map((p) => (
            <Link key={p.tipo} className="boton" href={`${p.tipo === "rutina" ? "/rutinas" : "/alimentacion"}?crear=1${p.objetivo ? `&objetivo=${p.objetivo}` : ""}`}>
              <Icono nombre={p.tipo === "rutina" ? "entrenamientos" : "alimentacion"} tam={18} />
              {p.tipo === "rutina" ? "Crear mi rutina" : "Crear mi plan de alimentación"}
              {p.objetivo ? ` (${etiquetaObjetivo(p.objetivo).toLowerCase()})` : ""}
            </Link>
          ))}
        </div>
      )}

      {e.acciones.length > 0 && (
        <div className="acciones">
          <p style={{ margin: "0 0 6px" }}>Si te sirve, puedes convertirlo en un hábito para llevar tu registro:</p>
          {e.acciones.map((a, i) => (
            <button key={i} type="button" onClick={() => onCrearHabito(a)}>
              <Icono nombre="habitos" tam={18} /> Crear hábito: {a.titulo}
            </button>
          ))}
          <p className="ayuda">Solo se crea si lo confirmas.</p>
        </div>
      )}

      {e.memoria_propuesta && onGuardarMemoria && estadoMemoria !== "descartada" && (
        <div className="memoria-propuesta" role="group" aria-label="Propuesta de recuerdo">
          {estadoMemoria === "guardada" ? (
            <p style={{ margin: 0 }}>Listo, lo recordaré: «{e.memoria_propuesta}». Puedes verlo o borrarlo en Privacidad.</p>
          ) : (
            <>
              <p style={{ margin: "0 0 6px" }}><strong>¿Quieres que lo recuerde?</strong> «{e.memoria_propuesta}»</p>
              <button type="button" onClick={async () => {
                const err = await onGuardarMemoria(e.memoria_propuesta);
                if (err) setErrorMemoria(err); else setEstadoMemoria("guardada");
              }}>Sí, recordarlo</button>
              <button type="button" className="secundario" onClick={() => setEstadoMemoria("descartada")}>No, gracias</button>
              {errorMemoria && <p role="alert" className="ayuda" style={{ color: "var(--peligro)" }}>{errorMemoria}</p>}
            </>
          )}
        </div>
      )}

      {datos.recursos.length > 0 && (
        <section aria-label="Videos recomendados">
          <h3>Te recomiendo estos videos para verlo en acción</h3>
          <div className="rejilla">
            {datos.recursos.map((r) => <VideoRecurso key={r.id_recurso} recurso={r} />)}
          </div>
        </section>
      )}

      {e.requiere_profesional && (
        <div className="alerta aviso" role="note">
          Si esto continúa o te preocupa, lo más prudente es consultar a un profesional de la salud. Yo solo puedo darte orientación general.
        </div>
      )}

      {e.preguntas_sugeridas.length > 0 && (
        <div>
          <p className="ayuda" style={{ marginBottom: 6 }}>¿Quieres seguir?</p>
          <div className="chips">
            {e.preguntas_sugeridas.map((q) => (
              <button key={q} type="button" className="chip" onClick={() => onPregunta(q)}>{q}</button>
            ))}
          </div>
        </div>
      )}

      <footer className="anaya-pie">
        {datos.fundamentada && datos.citas.length > 0 && (() => {
          const { titulos, nota } = resumenFuentes(datos.citas);
          return <span>Fuentes consultadas: {titulos.join(", ")}. {nota} </span>;
        })()}
        {datos.contexto_usado.length > 0 && <span>Personalizada con: {datos.contexto_usado.join(", ")}. </span>}
        <span>Orientación general: no sustituye a un profesional de la salud.</span>
      </footer>
    </article>
  );
}
