"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { VERSION_TEXTO_CONSENTIMIENTO } from "@/lib/dominio/constantes";
import { esInvitado } from "@/lib/dominio/invitado";
import { GestionMemoria } from "@/components/privacidad/GestionMemoria";

interface Evento { id_consentimiento: string; finalidad: string; estado: string; fecha_evento: string }

// Tablas incluidas en la exportación, con sus tablas hijas cuando existen.
const TABLAS_EXPORTACION = [
  "perfiles_usuario", "medidas_corporales", "evaluaciones_iniciales", "preferencias_usuario",
  "rutinas(*, rutina_detalles(*))", "sesiones_ejercicio(*, series_ejecutadas(*))",
  "planes_alimentarios(*, comidas_planeadas(*))", "registros_alimentacion",
  "habitos(*, registros_habitos(*))", "recordatorios", "consentimientos",
  "conversaciones(*, mensajes(*))", "memorias_ia", "solicitudes_privacidad", "auditoria_eventos",
];

// Centro de privacidad: consentimiento, exportación y eliminación (RF-PRV-01, RF-PRV-02, RF-CTA-06, RF-CTA-07).
export default function Privacidad() {
  const router = useRouter();
  const { usuario, perfil } = useSesion();
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [confirmacion, setConfirmacion] = useState("");

  const cargar = useCallback(async () => {
    const { data } = await supabase().from("consentimientos").select("id_consentimiento, finalidad, estado, fecha_evento")
      .order("fecha_evento", { ascending: false }).limit(30);
    setEventos((data as Evento[]) ?? []);
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const iaActiva = eventos.find((e) => e.finalidad === "procesamiento_ia")?.estado === "otorgado";
  const personalizacionActiva = eventos.find((e) => e.finalidad === "personalizacion_ia")?.estado === "otorgado";
  const memoriaActiva = eventos.find((e) => e.finalidad === "memoria_ia")?.estado === "otorgado";

  async function cambiarConsentimiento(otorgar: boolean, finalidad: "procesamiento_ia" | "personalizacion_ia" | "memoria_ia" = "procesamiento_ia") {
    setError(""); setInfo("");
    const { error: err } = await supabase().from("consentimientos").insert({
      id_usuario: usuario.id, finalidad, version_texto: VERSION_TEXTO_CONSENTIMIENTO,
      estado: otorgar ? "otorgado" : "revocado",
    });
    if (err) return setError(mensajeError(err, "No se pudo actualizar tu preferencia."));
    setInfo(finalidad === "personalizacion_ia"
      ? (otorgar ? "Personalización activada." : "Personalización desactivada: el asistente ya no usará tu resumen.")
      : finalidad === "memoria_ia"
        ? (otorgar ? "Memoria activada." : "Memoria desactivada: Anaya ya no usa ni propone recuerdos.")
        : (otorgar ? "Asistente de IA activado." : "Consentimiento retirado: el asistente ya no procesará tus consultas."));
    cargar();
  }

  async function exportar() {
    setError(""); setInfo("");
    try {
      const cliente = supabase();
      const salida: Record<string, unknown> = { exportado_en: new Date().toISOString(), correo: usuario.email };
      for (const consulta of TABLAS_EXPORTACION) {
        const nombre = consulta.split("(")[0];
        const { data, error: err } = await cliente.from(nombre).select(consulta.includes("(") ? consulta.slice(consulta.indexOf("(") + 1, -1) : "*");
        if (err) throw err;
        salida[nombre] = data;
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(salida, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = "anamayaia-mis-datos.json"; a.click();
      URL.revokeObjectURL(url);
      if (perfil) {
        await cliente.from("solicitudes_privacidad").insert({
          id_usuario: usuario.id, tipo: "exportacion", estado: "completada", resuelta_en: new Date().toISOString(),
        });
      }
      setInfo("Copia de tus datos descargada.");
    } catch (ex) {
      setError(mensajeError(ex, "No se pudo generar la copia de tus datos."));
    }
  }

  async function eliminarCuenta() {
    setError(""); setInfo("");
    if (confirmacion.trim().toUpperCase() !== "ELIMINAR") return setError("Escribe ELIMINAR para confirmar.");
    const { error: err } = await supabase().rpc("eliminar_mi_cuenta");
    if (err) return setError(mensajeError(err, "No se pudo eliminar la cuenta."));
    await supabase().auth.signOut();
    router.replace("/ingresar");
  }

  return (
    <>
      <h1>Privacidad</h1>
      <p className="suave">Tú tienes el control de tus datos. Lee el <Link href="/aviso-de-privacidad" target="_blank">aviso de privacidad</Link>.</p>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <section className="tarjeta" aria-labelledby="t-ia">
        <h2 id="t-ia">Asistente de IA</h2>
        <p>
          El uso del asistente es opcional y está desactivado por defecto. Al activarlo, el texto de tus preguntas se envía al proveedor de IA
          configurado. No se envían tu correo ni tus registros personales.
        </p>
        <p>Estado actual: <strong>{iaActiva ? "activado" : "desactivado"}</strong></p>
        {iaActiva
          ? <button className="secundario" onClick={() => cambiarConsentimiento(false)} disabled={!perfil}>Retirar consentimiento</button>
          : <button onClick={() => cambiarConsentimiento(true)} disabled={!perfil}>Permitir el uso del asistente</button>}
        {!perfil && <p className="ayuda">Completa primero tu evaluación inicial.</p>}
        {eventos.length > 0 && (
          <>
            <h3>Historial de cambios</h3>
            <ul className="lista">
              {eventos.map((e) => (
                <li key={e.id_consentimiento}><span>{e.finalidad === "personalizacion_ia" ? "Personalización" : e.finalidad === "memoria_ia" ? "Memoria" : "Asistente de IA"}: {e.estado === "otorgado" ? "otorgado" : "retirado"}</span><span className="suave">{new Date(e.fecha_evento).toLocaleString("es-MX")}</span></li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="t-pers">
        <h2 id="t-pers">Personalizar al asistente</h2>
        <p>
          Es un permiso aparte y también opcional. Si lo activas, el asistente recibe un resumen mínimo de tu objetivo, tu tiempo disponible,
          tus hábitos de la última semana, la cantidad de entrenamientos recientes y, si las registraste, tus medidas (sexo, estatura y peso), para dar consejos más útiles. Nunca recibe tu correo
          ni el texto libre de tus adaptaciones.
        </p>
        <p>Estado actual: <strong>{personalizacionActiva ? "activada" : "desactivada"}</strong></p>
        {personalizacionActiva
          ? <button className="secundario" onClick={() => cambiarConsentimiento(false, "personalizacion_ia")} disabled={!perfil || !iaActiva}>Desactivar personalización</button>
          : <button onClick={() => cambiarConsentimiento(true, "personalizacion_ia")} disabled={!perfil || !iaActiva}>Activar personalización</button>}
        {!iaActiva && <p className="ayuda">Primero permite el uso del asistente.</p>}
      </section>

      <section className="tarjeta" aria-labelledby="t-mem">
        <h2 id="t-mem">Memoria de Anaya</h2>
        <p>
          Es un tercer permiso, también opcional. Si lo activas, Anaya podrá proponerte recordar preferencias duraderas (por ejemplo, «prefiere
          ejercicios de bajo impacto») para no preguntarlas siempre. <strong>Nada se guarda sin que tú lo apruebes</strong>, no se guardan datos
          médicos, de contacto ni financieros, y puedes tener hasta 20 recuerdos que puedes ver, editar o borrar cuando quieras.
        </p>
        <p>Estado actual: <strong>{memoriaActiva ? "activada" : "desactivada"}</strong></p>
        {memoriaActiva
          ? <button className="secundario" onClick={() => cambiarConsentimiento(false, "memoria_ia")} disabled={!perfil}>Desactivar memoria</button>
          : <button onClick={() => cambiarConsentimiento(true, "memoria_ia")} disabled={!perfil || !iaActiva}>Activar memoria</button>}
        {!iaActiva && <p className="ayuda">Primero permite el uso del asistente.</p>}
        {perfil && <GestionMemoria activa={memoriaActiva} />}
      </section>

      <section className="tarjeta" aria-labelledby="t-exp">
        <h2 id="t-exp">Exportar mis datos</h2>
        <p>Descarga un archivo con tu perfil, evaluaciones, rutinas, entrenamientos, alimentación, hábitos, conversaciones y consentimientos.</p>
        <button onClick={exportar}>Descargar copia de mis datos</button>
      </section>

      {esInvitado(usuario.email) ? (
        <section className="tarjeta" aria-labelledby="t-del">
          <h2 id="t-del">Cuenta de demostración</h2>
          <p className="suave">La cuenta de invitado es compartida y no se puede eliminar. Crea tu propia cuenta para gestionar tus datos.</p>
        </section>
      ) : (
      <section className="tarjeta" aria-labelledby="t-del">
          <h2 id="t-del">Eliminar mi cuenta</h2>
          <p>Se borrarán tu cuenta y todos tus registros de forma definitiva. Solo se conserva un registro de auditoría mínimo, sin datos personales. No se puede deshacer.</p>
          <label htmlFor="confirmar">Escribe ELIMINAR para confirmar</label>
          <input id="confirmar" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} autoComplete="off" />
          <button className="peligro" onClick={eliminarCuenta}>Eliminar mi cuenta y mis datos</button>
        </section>
      )}
    </>
  );
}
