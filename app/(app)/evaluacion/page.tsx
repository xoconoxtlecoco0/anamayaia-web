"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { ASPECTOS_ALIMENTACION, EXPERIENCIAS, HABITOS_INICIALES, OBJETIVOS, RANGOS_EDAD } from "@/lib/dominio/constantes";
import { interpretarDisponibilidad } from "@/lib/dominio/disponibilidad";
import { esquemaEvaluacion, primerError } from "@/lib/dominio/validacion";
import { recomendarModulo } from "@/lib/dominio/recomendacion";

// Evaluación inicial de nueve preguntas (RF-EVA-01 a RF-EVA-07).
export default function Evaluacion() {
  const { usuario, perfil, recargarPerfil } = useSesion();
  const [grupoEdad, setGrupoEdad] = useState("18-24");
  const [objetivo, setObjetivo] = useState("bienestar");
  const [experiencia, setExperiencia] = useState("principiante");
  const [disponibilidad, setDisponibilidad] = useState("");
  const [distribucion, setDistribucion] = useState("");
  const [lugarEquipo, setLugarEquipo] = useState("");
  const [aspecto, setAspecto] = useState("");
  const [habito, setHabito] = useState("");
  const [adaptaciones, setAdaptaciones] = useState("");
  const [diasManual, setDiasManual] = useState("");
  const [minutosManual, setMinutosManual] = useState("");
  const [error, setError] = useState("");
  const [guardada, setGuardada] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Precarga la última evaluación si ya existe.
  useEffect(() => {
    if (!perfil) return;
    setGrupoEdad(perfil.grupo_edad);
    (async () => {
      const { data } = await supabase().from("evaluaciones_iniciales").select("respuestas").order("fecha", { ascending: false }).limit(1).maybeSingle();
      const r = data?.respuestas as Record<string, string | number> | undefined;
      if (!r) return;
      setObjetivo(String(r.objetivo ?? "bienestar"));
      setExperiencia(String(r.experiencia ?? "principiante"));
      setDisponibilidad(String(r.disponibilidad ?? ""));
      setDistribucion(String(r.distribucion ?? ""));
      setLugarEquipo(String(r.lugar_equipo ?? ""));
      setAspecto(String(r.aspecto_alimentacion ?? ""));
      setHabito(String(r.habito_inicial ?? ""));
      setAdaptaciones(String(r.adaptaciones ?? ""));
    })();
  }, [perfil]);

  const rangoElegido = RANGOS_EDAD.find((r) => r.valor === grupoEdad);
  const bloqueadoPorEdad = rangoElegido ? !rangoElegido.permitido : false;

  // La pregunta 5 solo se muestra si la 4 no incluyó ya la duración (RF-EVA-04).
  const soloPregunta4 = useMemo(() => interpretarDisponibilidad(disponibilidad), [disponibilidad]);
  const mostrarPregunta5 = soloPregunta4.minutos === null;
  const interpretado = useMemo(() => interpretarDisponibilidad(disponibilidad, distribucion), [disponibilidad, distribucion]);
  const dias = diasManual !== "" ? Number(diasManual) : interpretado.dias;
  const minutos = minutosManual !== "" ? Number(minutosManual) : interpretado.minutos;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setGuardada(false);
    if (bloqueadoPorEdad) return setError("Por ahora AnamayaIA no está disponible para menores de 18 años.");
    const datos = {
      grupo_edad: grupoEdad, objetivo, experiencia, disponibilidad, distribucion, lugar_equipo: lugarEquipo,
      aspecto_alimentacion: aspecto, habito_inicial: habito, adaptaciones, dias: dias ?? 0, minutos: minutos ?? 0,
    };
    const validacion = esquemaEvaluacion.safeParse(datos);
    if (!validacion.success) {
      if (dias === null || minutos === null) return setError(interpretado.aclaraciones[0] ?? "Indica cuántos días y minutos tienes.");
      return setError(primerError(validacion) ?? "Revisa tus respuestas.");
    }
    const v = validacion.data;
    setGuardando(true);
    try {
      const cliente = supabase();
      // El perfil debe existir antes que cualquier otro dato (las políticas RLS lo exigen).
      const { error: e1 } = await cliente.from("perfiles_usuario").upsert(
        { id_usuario: usuario.id, grupo_edad: v.grupo_edad, objetivo_prioritario: v.objetivo },
        { onConflict: "id_usuario" },
      );
      if (e1) throw e1;
      const { error: e2 } = await cliente.from("evaluaciones_iniciales").insert({
        id_usuario: usuario.id,
        completa: true,
        respuestas: { ...v, p_version: 1 },
      });
      if (e2) throw e2;
      const { error: e3 } = await cliente.from("preferencias_usuario").upsert(
        {
          id_usuario: usuario.id,
          disponibilidad: `${v.dias} día(s) por semana, ${v.minutos} min por sesión`,
          equipamiento: v.lugar_equipo,
          preferencias: v.aspecto_alimentacion || null,
        },
        { onConflict: "id_usuario" },
      );
      if (e3) throw e3;
      await recargarPerfil();
      setGuardada(true);
    } catch (ex) {
      setError(mensajeError(ex, "No se pudo guardar la evaluación."));
    } finally {
      setGuardando(false);
    }
  }

  const recomendacion = guardada
    ? recomendarModulo(objetivo as "condicion", habito, aspecto)
    : null;

  return (
    <>
      <h1>Evaluación inicial</h1>
      <p className="suave">Nueve preguntas para personalizar tu experiencia. No pedimos diagnósticos. Las preguntas 7, 8 y 9 son opcionales.</p>

      <form onSubmit={guardar}>
        <div className="tarjeta">
          <label htmlFor="p1">1. ¿En qué rango de edad te encuentras?</label>
          <select id="p1" value={grupoEdad} onChange={(e) => setGrupoEdad(e.target.value)}>
            {RANGOS_EDAD.map((r) => <option key={r.valor} value={r.valor}>{r.etiqueta}</option>)}
          </select>
          {bloqueadoPorEdad && (
            <Alerta tipo="aviso">AnamayaIA está disponible solo para personas de 18 años o más. Cuando existan las protecciones necesarias para menores, lo anunciaremos.</Alerta>
          )}

          <label htmlFor="p2">2. ¿Cuál es tu principal objetivo de bienestar?</label>
          <select id="p2" value={objetivo} onChange={(e) => setObjetivo(e.target.value)}>
            {OBJETIVOS.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </select>

          <label htmlFor="p3">3. ¿Cuál es tu experiencia haciendo ejercicio?</label>
          <select id="p3" value={experiencia} onChange={(e) => setExperiencia(e.target.value)}>
            {EXPERIENCIAS.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </select>
        </div>

        <div className="tarjeta">
          <label htmlFor="p4">4. ¿Qué días y cuánto tiempo tienes disponible para hacer ejercicio durante la semana?</label>
          <input id="p4" value={disponibilidad} onChange={(e) => setDisponibilidad(e.target.value)} placeholder="Ej.: lunes, miércoles y viernes, 45 minutos" aria-describedby="ayuda4" />
          <p id="ayuda4" className="ayuda">Escríbelo con tus palabras; abajo te mostramos cómo lo entendimos.</p>

          {mostrarPregunta5 && (
            <>
              <label htmlFor="p5">5. ¿Cuánto tiempo te gustaría dedicar a tus entrenamientos y cómo prefieres distribuirlo?</label>
              <input id="p5" value={distribucion} onChange={(e) => setDistribucion(e.target.value)} placeholder="Ej.: 30 minutos por sesión" />
            </>
          )}

          <div role="group" aria-labelledby="titulo-interpretado" className="alerta info">
            <strong id="titulo-interpretado">Esto es lo que entendimos (puedes corregirlo):</strong>
            <div className="rejilla">
              <div>
                <label htmlFor="dias">Días por semana</label>
                <input id="dias" type="number" min={1} max={7} value={diasManual !== "" ? diasManual : interpretado.dias ?? ""} onChange={(e) => setDiasManual(e.target.value)} />
              </div>
              <div>
                <label htmlFor="minutos">Minutos por sesión</label>
                <input id="minutos" type="number" min={5} max={240} value={minutosManual !== "" ? minutosManual : interpretado.minutos ?? ""} onChange={(e) => setMinutosManual(e.target.value)} />
              </div>
            </div>
            {disponibilidad.trim() !== "" && interpretado.aclaraciones.map((a) => <p key={a} className="ayuda">{a}</p>)}
          </div>

          <label htmlFor="p6">6. ¿Dónde planeas hacer ejercicio y con qué instalaciones o equipo cuentas?</label>
          <input id="p6" value={lugarEquipo} onChange={(e) => setLugarEquipo(e.target.value)} placeholder="Ej.: en casa, con mancuernas y una banda elástica" />
        </div>

        <div className="tarjeta">
          <label htmlFor="p7">7. ¿Qué aspecto de tu alimentación te gustaría mejorar? (opcional)</label>
          <select id="p7" value={aspecto} onChange={(e) => setAspecto(e.target.value)}>
            <option value="">Prefiero responder después</option>
            {ASPECTOS_ALIMENTACION.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </select>

          <label htmlFor="p8">8. ¿Qué hábito cotidiano te gustaría mejorar primero? (opcional)</label>
          <select id="p8" value={habito} onChange={(e) => setHabito(e.target.value)}>
            <option value="">Prefiero responder después</option>
            {HABITOS_INICIALES.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </select>

          <label htmlFor="p9">9. ¿Hay alguna adaptación que te gustaría considerar para hacer ejercicio de forma más cómoda o accesible? (opcional)</label>
          <textarea id="p9" value={adaptaciones} onChange={(e) => setAdaptaciones(e.target.value)} aria-describedby="ayuda9" />
          <p id="ayuda9" className="ayuda">No escribas diagnósticos ni datos médicos; basta con tus preferencias (por ejemplo, «bajo impacto»).</p>
        </div>

        <Alerta tipo="error">{error}</Alerta>
        {guardada && recomendacion && (
          <Alerta tipo="info">
            Evaluación guardada. Te sugerimos empezar por <strong>{recomendacion.modulo}</strong>: <Link href={recomendacion.ruta}>ir ahora</Link>. Puedes usar cualquier módulo.
          </Alerta>
        )}
        <button type="submit" disabled={guardando || bloqueadoPorEdad}>{guardando ? "Guardando…" : "Guardar evaluación"}</button>
      </form>
    </>
  );
}
