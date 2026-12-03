"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { Pestanas } from "@/components/Pestanas";
import { EditorRutina } from "@/components/rutinas/EditorRutina";
import { Historial } from "@/components/rutinas/Historial";
import { RegistroDia, type Registro } from "@/components/rutinas/RegistroDia";
import { SemanaRutina } from "@/components/rutinas/SemanaRutina";
import type { Ejercicio, RutinaEditable } from "@/components/rutinas/tipos";
import { cargarDatosPersona, diaDeHoy, limpiarDireccion, type DatosPersona } from "@/lib/datos-plan";
import { construirBorrador, type Borrador } from "@/lib/dominio/borrador-rutina";
import { DIAS_SEMANA } from "@/lib/dominio/constantes";
import { indiceMasa, leerObjetivo, objetivoDesdeEvaluacion, OBJETIVOS_PLAN, type ObjetivoPlan } from "@/lib/dominio/planes";

interface FilaBd {
  id_rutina: string;
  titulo: string;
  descripcion: string;
  objetivo: string | null;
  duracion_min: number | null;
  rutina_detalles: {
    id_ejercicio: string; dia_semana: number; orden: number; series_objetivo: number | null; repeticiones_objetivo: string | null;
    catalogo_ejercicios: { nombre: string } | null;
  }[];
}

const aEditable = (r: FilaBd): RutinaEditable => ({
  id_rutina: r.id_rutina, titulo: r.titulo, descripcion: r.descripcion, objetivo: r.objetivo, duracion_min: r.duracion_min,
  detalles: r.rutina_detalles.map(({ catalogo_ejercicios, ...d }) => ({ ...d, nombre: catalogo_ejercicios?.nombre ?? "Ejercicio" })),
});

const NUEVA: RutinaEditable = { titulo: "", descripcion: "", objetivo: null, duracion_min: 30, detalles: [] };

type Vista = "semana" | "historial";
type Panel = "ninguno" | "generar" | "editar";

// Entrenamiento: la rutina de la semana y lo que ya se hizo, en un solo lugar (RF-EJE-01, 04 y 08).
export default function Entrenamiento() {
  const { usuario, perfil } = useSesion();
  const [vista, setVista] = useState<Vista>("semana");
  const [panel, setPanel] = useState<Panel>("ninguno");
  const [rutinas, setRutinas] = useState<RutinaEditable[]>([]);
  const [cargado, setCargado] = useState(false);
  const [elegida, setElegida] = useState<string | null>(null);
  const [catalogo, setCatalogo] = useState<Ejercicio[]>([]);
  const [persona, setPersona] = useState<DatosPersona | null>(null);
  const [edicion, setEdicion] = useState<RutinaEditable>(NUEVA);
  const [borrador, setBorrador] = useState<(Borrador & { objetivo: ObjetivoPlan }) | null>(null);
  const [objetivo, setObjetivo] = useState<ObjetivoPlan>("mantener");
  const [dias, setDias] = useState("3");
  const [minutos, setMinutos] = useState("40");
  const [equipo, setEquipo] = useState("");
  const [registrando, setRegistrando] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cargar = useCallback(async () => {
    const cliente = supabase();
    const [{ data, error: err }, { data: cat }] = await Promise.all([
      cliente.from("rutinas")
        .select("id_rutina, titulo, descripcion, objetivo, duracion_min, rutina_detalles(id_ejercicio, dia_semana, orden, series_objetivo, repeticiones_objetivo, catalogo_ejercicios(nombre))")
        .order("creada_en", { ascending: false }),
      cliente.from("catalogo_ejercicios").select("id_ejercicio, nombre, grupo, equipo, nivel").order("nombre"),
    ]);
    setCargado(true);
    setCatalogo((cat as Ejercicio[]) ?? []);
    if (err) return setError(mensajeError(err, "No se pudieron cargar tus rutinas. Si acabas de actualizar la aplicación, falta aplicar la migración 0007."));
    setRutinas(((data ?? []) as unknown as FilaBd[]).map(aEditable));
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // La dirección puede traer lo que se pidió en el chat (crear y objetivo).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("vista") === "historial") setVista("historial");
    if (q.get("crear")) setPanel("generar");
    setObjetivo(leerObjetivo(q.get("objetivo")) ?? objetivoDesdeEvaluacion(perfil?.objetivo_prioritario));
  }, [perfil]);

  // Datos de la evaluación para rellenar el formulario.
  useEffect(() => {
    cargarDatosPersona().then((d) => {
      setPersona(d);
      if (d.dias) setDias(String(d.dias));
      if (d.minutos) setMinutos(String(d.minutos));
      setEquipo(d.lugarEquipo);
    });
  }, []);

  const activa = rutinas.find((r) => r.id_rutina === elegida) ?? rutinas[0] ?? null;

  function limpiarMensajes() { setError(""); setInfo(""); }

  function generar(e: React.FormEvent) {
    e.preventDefault();
    limpiarMensajes();
    const d = Number(dias);
    const m = Number(minutos);
    if (!Number.isInteger(d) || d < 1 || d > 7) return setError("Elige de 1 a 7 días por semana.");
    if (!Number.isInteger(m) || m < 10 || m > 120) return setError("Elige de 10 a 120 minutos por sesión.");
    const imc = indiceMasa(persona?.estaturaCm, persona?.pesoKg);
    const b = construirBorrador(
      {
        objetivo, experiencia: persona?.experiencia ?? "principiante", dias: d, minutos: m, lugar_equipo: equipo,
        adaptaciones: persona?.adaptaciones ?? "", cuidarImpacto: perfil?.grupo_edad === "60+" || (imc !== null && imc >= 30),
      },
      catalogo,
    );
    if (b.detalles.length === 0) return setError("No encontramos ejercicios compatibles. Puedes armar la rutina a mano.");
    setBorrador({ ...b, objetivo });
  }

  // Guarda una rutina nueva o los cambios de una existente.
  async function guardar(r: RutinaEditable) {
    limpiarMensajes(); setGuardando(true);
    const cliente = supabase();
    const campos = { titulo: r.titulo, descripcion: r.descripcion, objetivo: r.objetivo, duracion_min: r.duracion_min };
    const filas = (id: string, detalles: RutinaEditable["detalles"]) => detalles.map((d) => ({
      id_rutina: id, id_ejercicio: d.id_ejercicio, dia_semana: d.dia_semana, orden: d.orden,
      series_objetivo: d.series_objetivo, repeticiones_objetivo: d.repeticiones_objetivo,
    }));
    try {
      let id = r.id_rutina;
      if (id) {
        const anterior = rutinas.find((x) => x.id_rutina === id);
        const { error: e1 } = await cliente.from("rutinas").update(campos).eq("id_rutina", id);
        if (e1) throw e1;
        const { error: e2 } = await cliente.from("rutina_detalles").delete().eq("id_rutina", id);
        if (e2) throw e2;
        const { error: e3 } = await cliente.from("rutina_detalles").insert(filas(id, r.detalles));
        if (e3) {
          // Se recupera lo que había para no dejar la rutina vacía (RNF-14).
          if (anterior) await cliente.from("rutina_detalles").insert(filas(id, anterior.detalles));
          throw e3;
        }
      } else {
        const { data, error: e1 } = await cliente.from("rutinas").insert({ id_usuario: usuario.id, ...campos }).select("id_rutina").single();
        if (e1 || !data) throw e1;
        id = data.id_rutina as string;
        const { error: e2 } = await cliente.from("rutina_detalles").insert(filas(id, r.detalles));
        if (e2) {
          await cliente.from("rutinas").delete().eq("id_rutina", id);
          throw e2;
        }
      }
      limpiarDireccion();
      setElegida(id); setBorrador(null); setPanel("ninguno"); setInfo("Rutina guardada.");
      await cargar();
    } catch (ex) {
      setError(mensajeError(ex, "No se pudo guardar la rutina."));
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(id: string) {
    if (!window.confirm("¿Eliminar esta rutina? No se puede deshacer.")) return;
    limpiarMensajes();
    const { error: err } = await supabase().from("rutinas").delete().eq("id_rutina", id);
    if (err) return setError(mensajeError(err, "No se pudo eliminar la rutina."));
    setElegida(null); cargar();
  }

  async function registrar(dia: number, registro: Registro) {
    if (!activa?.id_rutina) return;
    limpiarMensajes();
    const cliente = supabase();
    const { data, error: err } = await cliente.from("sesiones_ejercicio").insert({
      id_usuario: usuario.id, id_rutina: activa.id_rutina, estado: "completada", duracion_min: registro.duracion,
      titulo: `${activa.titulo.slice(0, 100)} · ${DIAS_SEMANA[dia - 1]}`,
    }).select("id_sesion").single();
    if (err || !data) return setError(mensajeError(err, "No se pudo guardar el entrenamiento."));
    const contador: Record<string, number> = {};
    const series = registro.series.flatMap((s) => Array.from({ length: s.veces }, () => {
      contador[s.id_ejercicio] = (contador[s.id_ejercicio] ?? 0) + 1;
      return { id_sesion: data.id_sesion, id_ejercicio: s.id_ejercicio, numero: contador[s.id_ejercicio], repeticiones: s.repeticiones, carga_kg: s.carga_kg };
    }));
    const { error: errSeries } = await cliente.from("series_ejecutadas").insert(series);
    if (errSeries) {
      await cliente.from("sesiones_ejercicio").delete().eq("id_sesion", data.id_sesion);
      return setError(mensajeError(errSeries, "No se pudieron guardar las series."));
    }
    setRegistrando(null); setInfo("¡Bien hecho! Quedó guardado en tu historial.");
  }

  return (
    <>
      <h1>Entrenamiento</h1>
      <p className="suave">Tu rutina de la semana y lo que ya hiciste, en un solo lugar.</p>
      <Pestanas etiqueta="Vista de entrenamiento" activa={vista} onCambiar={(v) => { setVista(v); limpiarMensajes(); }}
        opciones={[{ valor: "semana", etiqueta: "Mi semana" }, { valor: "historial", etiqueta: "Historial" }]} />

      {vista === "historial" ? <Historial /> : (
        <>
          <Alerta tipo="error">{error}</Alerta>
          <Alerta tipo="info">{info}</Alerta>

          {panel === "ninguno" && (
            <div className="barra-acciones">
              <button onClick={() => { limpiarMensajes(); setBorrador(null); setPanel("generar"); }}>Crear rutina por mí</button>
              <button className="secundario" onClick={() => { limpiarMensajes(); setEdicion(NUEVA); setPanel("editar"); }}>Armar la mía</button>
            </div>
          )}

          {panel === "editar" && (
            <EditorRutina key={edicion.id_rutina ?? edicion.titulo} inicial={edicion} catalogo={catalogo} guardando={guardando}
              onGuardar={guardar} onCancelar={() => { limpiarMensajes(); setPanel("ninguno"); }} />
          )}

          {panel === "generar" && !borrador && (
            <form className="tarjeta" onSubmit={generar}>
              <h2>Crear mi rutina</h2>
              <p className="ayuda">Usamos tu evaluación y tus medidas. Puedes cambiar lo que quieras antes de generarla.</p>
              <label htmlFor="g-objetivo">¿Qué quieres lograr?</label>
              <select id="g-objetivo" value={objetivo} onChange={(e) => setObjetivo(e.target.value as ObjetivoPlan)}>
                {OBJETIVOS_PLAN.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
              </select>
              <div className="rejilla">
                <div><label htmlFor="g-dias">Días por semana</label><input id="g-dias" type="number" min={1} max={7} value={dias} onChange={(e) => setDias(e.target.value)} /></div>
                <div><label htmlFor="g-min">Minutos por sesión</label><input id="g-min" type="number" min={10} max={120} value={minutos} onChange={(e) => setMinutos(e.target.value)} /></div>
              </div>
              <label htmlFor="g-equipo">¿Dónde entrenas y con qué equipo?</label>
              <input id="g-equipo" value={equipo} onChange={(e) => setEquipo(e.target.value)} placeholder="Ej.: en casa con mancuernas, o en gimnasio" />
              <button type="submit" disabled={catalogo.length === 0}>Generar rutina</button>
              <button type="button" className="secundario" onClick={() => { limpiarDireccion(); setPanel("ninguno"); }}>Cancelar</button>
            </form>
          )}

          {panel === "generar" && borrador && (
            <section className="tarjeta" aria-label="Vista previa de la rutina">
              <h2>{borrador.titulo}</h2>
              <div className="alerta aviso">Vista previa: todavía no se ha guardado.</div>
              <SemanaRutina detalles={borrador.detalles} duracion={borrador.duracion_min} hoy={diaDeHoy()} />
              <ul className="suave">{borrador.supuestos.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="ayuda">{borrador.descripcion}</p>
              <button disabled={guardando} onClick={() => guardar(borrador)}>{guardando ? "Guardando…" : "Guardar rutina"}</button>
              <button className="secundario" onClick={() => { setEdicion(borrador); setBorrador(null); setPanel("editar"); }}>Ajustar ejercicios</button>
              <button className="secundario" onClick={() => setBorrador(null)}>Cambiar datos</button>
              <button className="peligro" onClick={() => { limpiarDireccion(); setBorrador(null); setPanel("ninguno"); }}>Descartar</button>
            </section>
          )}

          {panel === "ninguno" && cargado && !activa && (
            <p className="vacio">Todavía no tienes una rutina. Puedes pedir que la armemos por ti, crear la tuya o preguntarle a <Link href="/asistente">Anaya</Link>.</p>
          )}

          {panel === "ninguno" && activa && (
            <section aria-label="Rutina de la semana">
              {rutinas.length > 1 && (
                <>
                  <label htmlFor="cual">Rutina que estás viendo</label>
                  <select id="cual" value={activa.id_rutina} onChange={(e) => { setElegida(e.target.value); setRegistrando(null); }}>
                    {rutinas.map((r) => <option key={r.id_rutina} value={r.id_rutina}>{r.titulo}</option>)}
                  </select>
                </>
              )}
              <div className="encabezado-plan">
                <h2>{activa.titulo}</h2>
                <div>
                  <button className="secundario" onClick={() => { limpiarMensajes(); setEdicion(activa); setPanel("editar"); }}>Editar</button>
                  <button className="peligro" onClick={() => eliminar(activa.id_rutina!)}>Eliminar</button>
                </div>
              </div>
              {activa.detalles.length === 0 && <p className="vacio">Esta rutina todavía no tiene ejercicios. Pulsa «Editar» para agregarlos.</p>}
              <SemanaRutina detalles={activa.detalles} duracion={activa.duracion_min} hoy={diaDeHoy()}
                accion={(dia) => registrando === dia ? (
                  <RegistroDia filas={activa.detalles.filter((d) => d.dia_semana === dia).sort((a, b) => a.orden - b.orden)}
                    duracion={activa.duracion_min ?? 30} onGuardar={(r) => registrar(dia, r)} onCancelar={() => setRegistrando(null)} />
                ) : (
                  <button className="secundario" onClick={() => { limpiarMensajes(); setRegistrando(dia); }}>Ya lo hice</button>
                )} />
              {activa.descripcion && <p className="ayuda">{activa.descripcion}</p>}
            </section>
          )}
        </>
      )}
    </>
  );
}
