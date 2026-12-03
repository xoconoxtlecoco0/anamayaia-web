"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { Pestanas } from "@/components/Pestanas";
import { Bitacora } from "@/components/alimentacion/Bitacora";
import { VistaPlan, type ComidaVista } from "@/components/alimentacion/VistaPlan";
import { cargarDatosPersona, diaDeHoy, limpiarDireccion, type DatosPersona } from "@/lib/datos-plan";
import { fechaLocal } from "@/lib/dominio/fechas";
import { etiquetaObjetivo, leerObjetivo, objetivoDesdeEvaluacion, OBJETIVOS_PLAN, type ObjetivoPlan } from "@/lib/dominio/planes";
import {
  comidasRecomendadas, construirPlanAlimentacion, otroPlatillo, RESTRICCIONES,
  type PlanAlimentacion, type Restriccion, type TiempoComida,
} from "@/lib/dominio/plan-alimentacion";

interface PlanGuardado {
  id_plan: string;
  titulo: string;
  objetivo: string | null;
  comidas_por_dia: number | null;
  indicaciones: string[] | null;
  comidas_planeadas: ComidaVista[];
}

type Vista = "plan" | "registro";

// Alimentación: un plan semanal orientativo (RF-ALI-01) y la bitácora de lo que se comió (RF-ALI-02).
export default function Alimentacion() {
  const { usuario, perfil } = useSesion();
  const [vista, setVista] = useState<Vista>("plan");
  const [plan, setPlan] = useState<PlanGuardado | null>(null);
  const [cargado, setCargado] = useState(false);
  const [creando, setCreando] = useState(false);
  const [borrador, setBorrador] = useState<PlanAlimentacion | null>(null);
  const [persona, setPersona] = useState<DatosPersona | null>(null);
  const [objetivo, setObjetivo] = useState<ObjetivoPlan>("mantener");
  const [numero, setNumero] = useState("");
  const [evitar, setEvitar] = useState<Restriccion[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const { data, error: err } = await supabase().from("planes_alimentarios")
      .select("id_plan, titulo, objetivo, comidas_por_dia, indicaciones, comidas_planeadas(id_comida_plan, dia_semana, tiempo_comida, descripcion, orden)")
      .eq("estado", "activo").order("creado_en", { ascending: false }).limit(1).maybeSingle();
    setCargado(true);
    if (err) return setError(mensajeError(err, "No se pudo cargar tu plan. Si acabas de actualizar la aplicación, falta aplicar la migración 0007."));
    setPlan((data as unknown as PlanGuardado) ?? null);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => { cargarDatosPersona().then(setPersona); }, []);

  // La dirección puede traer lo que se pidió en el chat (crear y objetivo).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("crear")) setCreando(true);
    setObjetivo(leerObjetivo(q.get("objetivo")) ?? objetivoDesdeEvaluacion(perfil?.objetivo_prioritario));
  }, [perfil]);

  const datos = {
    objetivo, sexo: perfil?.sexo, grupoEdad: perfil?.grupo_edad, estaturaCm: persona?.estaturaCm, pesoKg: persona?.pesoKg,
    diasEjercicio: persona?.dias, evitar, comidasPorDia: numero ? Number(numero) : null,
  };
  const recomendadas = comidasRecomendadas(datos).numero;

  function limpiarMensajes() { setError(""); setInfo(""); }

  function generar(e: React.FormEvent) {
    e.preventDefault();
    limpiarMensajes();
    const r = construirPlanAlimentacion(datos);
    if (!r.ok) return setError(r.motivo);
    setBorrador(r.plan);
  }

  // Solo hay un plan activo: el anterior se archiva al guardar el nuevo.
  async function guardar() {
    if (!borrador) return;
    limpiarMensajes(); setGuardando(true);
    const cliente = supabase();
    try {
      const { data, error: e1 } = await cliente.from("planes_alimentarios").insert({
        id_usuario: usuario.id, titulo: borrador.titulo, objetivo: borrador.objetivo, comidas_por_dia: borrador.comidasPorDia,
        indicaciones: borrador.indicaciones, vigente_desde: fechaLocal(0), estado: "activo",
      }).select("id_plan").single();
      if (e1 || !data) throw e1;
      const { error: e2 } = await cliente.from("comidas_planeadas").insert(borrador.comidas.map((c) => ({ id_plan: data.id_plan, ...c })));
      if (e2) {
        await cliente.from("planes_alimentarios").delete().eq("id_plan", data.id_plan);
        throw e2;
      }
      await cliente.from("planes_alimentarios").update({ estado: "archivado" }).eq("estado", "activo").neq("id_plan", data.id_plan);
      limpiarDireccion();
      setBorrador(null); setCreando(false); setInfo("Plan guardado.");
      await cargar();
    } catch (ex) {
      setError(mensajeError(ex, "No se pudo guardar el plan."));
    } finally {
      setGuardando(false);
    }
  }

  async function editarComida(c: ComidaVista, texto: string) {
    limpiarMensajes();
    const { error: err } = await supabase().from("comidas_planeadas").update({ descripcion: texto }).eq("id_comida_plan", c.id_comida_plan);
    if (err) return setError(mensajeError(err, "No se pudo guardar el cambio."));
    cargar();
  }

  const cambiarBorrador = (c: ComidaVista, texto: string) =>
    setBorrador((b) => b && ({
      ...b,
      comidas: b.comidas.map((x) => (x.dia_semana === c.dia_semana && x.orden === c.orden ? { ...x, descripcion: texto } : x)),
    }));

  async function eliminar() {
    if (!plan || !window.confirm("¿Eliminar este plan de alimentación? No se puede deshacer.")) return;
    limpiarMensajes();
    const { error: err } = await supabase().from("planes_alimentarios").delete().eq("id_plan", plan.id_plan);
    if (err) return setError(mensajeError(err, "No se pudo eliminar el plan."));
    setPlan(null); cargar();
  }

  return (
    <>
      <h1>Alimentación</h1>
      <p className="suave">Tu plan de comidas de la semana y el registro de lo que comes. Sin contar calorías y sin juicios.</p>
      <Pestanas etiqueta="Vista de alimentación" activa={vista} onCambiar={(v) => { setVista(v); limpiarMensajes(); }}
        opciones={[{ valor: "plan", etiqueta: "Mi plan" }, { valor: "registro", etiqueta: "Registro de comidas" }]} />

      {vista === "registro" ? <Bitacora /> : (
        <>
          <Alerta tipo="error">{error}</Alerta>
          <Alerta tipo="info">{info}</Alerta>

          {!creando && cargado && !plan && (
            <>
              <p className="vacio">Todavía no tienes un plan. Lo armamos con tu objetivo y tus datos, o puedes pedírselo a <Link href="/asistente">Anaya</Link>.</p>
              <button onClick={() => { limpiarMensajes(); setCreando(true); }}>Crear mi plan de alimentación</button>
            </>
          )}

          {creando && !borrador && (
            <form className="tarjeta" onSubmit={generar}>
              <h2>Crear mi plan de alimentación</h2>
              <p className="ayuda">
                {persona?.estaturaCm && persona?.pesoKg
                  ? "Usamos tus medidas, tu edad y los días que haces ejercicio."
                  : <>Para ajustarlo mejor, agrega tu estatura y peso en <Link href="/medidas">Mis medidas</Link>.</>}
              </p>
              <label htmlFor="p-objetivo">¿Qué quieres lograr?</label>
              <select id="p-objetivo" value={objetivo} onChange={(e) => setObjetivo(e.target.value as ObjetivoPlan)}>
                {OBJETIVOS_PLAN.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
              </select>
              <label htmlFor="p-numero">Comidas al día</label>
              <select id="p-numero" value={numero} onChange={(e) => setNumero(e.target.value)}>
                <option value="">Recomendado para ti ({recomendadas})</option>
                <option value="3">3: desayuno, comida y cena</option>
                <option value="4">4: con colación en la tarde</option>
                <option value="5">5: con dos colaciones</option>
              </select>
              <fieldset className="opciones-evitar">
                <legend>¿Algo que no comas o te haga daño?</legend>
                {RESTRICCIONES.map((r) => (
                  <label key={r.valor} className="fila-check">
                    <input type="checkbox" checked={evitar.includes(r.valor)}
                      onChange={(e) => setEvitar(e.target.checked ? [...evitar, r.valor] : evitar.filter((x) => x !== r.valor))} />
                    {r.etiqueta}
                  </label>
                ))}
              </fieldset>
              <button type="submit">Generar mi plan</button>
              <button type="button" className="secundario" onClick={() => { limpiarDireccion(); setCreando(false); limpiarMensajes(); }}>Cancelar</button>
            </form>
          )}

          {creando && borrador && (
            <section className="tarjeta" aria-label="Vista previa del plan">
              <h2>{borrador.titulo}</h2>
              <div className="alerta aviso">Vista previa: todavía no se ha guardado. Puedes cambiar cualquier comida.</div>
              <VistaPlan comidas={borrador.comidas} hoy={diaDeHoy()} onGuardarTexto={cambiarBorrador}
                onOtraIdea={(c) => cambiarBorrador(c, otroPlatillo(c.tiempo_comida as TiempoComida, c.descripcion, evitar))} />
              <ul className="indicaciones">{borrador.indicaciones.map((i) => <li key={i}>{i}</li>)}</ul>
              <button disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar plan"}</button>
              <button className="secundario" onClick={() => setBorrador(null)}>Cambiar datos</button>
              <button className="peligro" onClick={() => { limpiarDireccion(); setBorrador(null); setCreando(false); }}>Descartar</button>
            </section>
          )}

          {!creando && plan && (
            <section aria-label="Mi plan de alimentación">
              <div className="encabezado-plan">
                <div>
                  <h2>{plan.titulo}</h2>
                  <p className="suave">{etiquetaObjetivo(plan.objetivo)}{plan.comidas_por_dia ? ` · ${plan.comidas_por_dia} comidas al día` : ""}</p>
                </div>
                <div>
                  <button className="secundario" onClick={() => { limpiarMensajes(); setCreando(true); }}>Crear otro</button>
                  <button className="peligro" onClick={eliminar}>Eliminar</button>
                </div>
              </div>
              <VistaPlan comidas={plan.comidas_planeadas} hoy={diaDeHoy()} onGuardarTexto={editarComida} />
              {plan.indicaciones && plan.indicaciones.length > 0 && (
                <div className="tarjeta">
                  <h3>Cómo seguir tu plan</h3>
                  <ul className="indicaciones">{plan.indicaciones.map((i) => <li key={i}>{i}</li>)}</ul>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
