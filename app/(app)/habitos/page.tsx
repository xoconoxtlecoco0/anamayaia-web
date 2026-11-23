"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { mensajeError, useSesion } from "@/lib/sesion";
import { Alerta } from "@/components/Alerta";
import { esquemaHabito, primerError } from "@/lib/dominio/validacion";
import { fechaLocal, formatoCorto } from "@/lib/dominio/fechas";
import { alturaBarra, resumenSemanal, type RegistroHabito } from "@/lib/dominio/habitos";

interface Habito { id_habito: string; nombre: string; tipo_medicion: "check" | "cantidad" | "duracion"; unidad: string; meta: number | null }
interface FilaRegistro extends RegistroHabito { id_registro: string; id_habito: string; creado_en: string }

const ETIQUETA_TIPO = { check: "Sí / no", cantidad: "Cantidad", duracion: "Duración (minutos)" } as const;

// Hábitos con registro diario y gráfica de siete días (RF-HAB-01 a RF-HAB-03, RF-HAB-06).
export default function Habitos() {
  const { usuario } = useSesion();
  const [habitos, setHabitos] = useState<Habito[]>([]);
  const [registros, setRegistros] = useState<FilaRegistro[]>([]);
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState<Habito["tipo_medicion"]>("check");
  const [unidad, setUnidad] = useState("");
  const [meta, setMeta] = useState("");
  const [valores, setValores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const hoy = fechaLocal(0);

  const cargar = useCallback(async () => {
    const cliente = supabase();
    const [{ data: h, error: e1 }, { data: r, error: e2 }] = await Promise.all([
      cliente.from("habitos").select("id_habito, nombre, tipo_medicion, unidad, meta").eq("activo", true).order("creado_en", { ascending: false }),
      cliente.from("registros_habitos").select("id_registro, id_habito, fecha, estado, valor, creado_en")
        .gte("fecha", fechaLocal(-6)).lte("fecha", hoy).order("creado_en", { ascending: false }).limit(1000),
    ]);
    if (e1 || e2) return setError(mensajeError(e1 ?? e2, "No se pudieron cargar tus hábitos."));
    setHabitos((h as Habito[]) ?? []);
    setRegistros(((r ?? []) as FilaRegistro[]).map((x) => ({ ...x, valor: x.valor === null ? null : Number(x.valor) })));
  }, [hoy]);

  useEffect(() => { cargar(); }, [cargar]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo("");
    const v = esquemaHabito.safeParse({ nombre, tipo_medicion: tipo, unidad, meta: meta === "" ? null : Number(meta) });
    if (!v.success) return setError(primerError(v) ?? "Revisa los datos.");
    const { error: err } = await supabase().from("habitos").insert({ id_usuario: usuario.id, ...v.data });
    if (err) return setError(mensajeError(err, "No se pudo crear el hábito."));
    setNombre(""); setUnidad(""); setMeta(""); setInfo("Hábito creado."); cargar();
  }

  async function registrar(h: Habito, estado: "realizado" | "no_realizado") {
    setError(""); setInfo("");
    let valor: number | null = null;
    if (estado === "realizado") {
      if (h.tipo_medicion === "check") valor = 1;
      else {
        valor = Number(valores[h.id_habito] ?? "");
        if (!Number.isFinite(valor) || valor <= 0) return setError("Escribe un valor mayor que cero.");
      }
    }
    const { error: err } = await supabase().from("registros_habitos").insert({ id_habito: h.id_habito, fecha: hoy, estado, valor });
    if (err) return setError(mensajeError(err, "No se pudo guardar el registro."));
    setValores({ ...valores, [h.id_habito]: "" });
    cargar();
  }

  async function deshacer(h: Habito) {
    const ultimo = registros.find((r) => r.id_habito === h.id_habito && r.fecha === hoy);
    if (!ultimo) return;
    const { error: err } = await supabase().from("registros_habitos").delete().eq("id_registro", ultimo.id_registro);
    if (err) return setError(mensajeError(err, "No se pudo deshacer."));
    cargar();
  }

  async function eliminar(h: Habito) {
    if (!window.confirm(`¿Eliminar el hábito «${h.nombre}» y todos sus registros?`)) return;
    const { error: err } = await supabase().from("habitos").delete().eq("id_habito", h.id_habito);
    if (err) return setError(mensajeError(err, "No se pudo eliminar el hábito."));
    cargar();
  }

  return (
    <>
      <h1>Hábitos</h1>
      <p className="suave">La constancia también es progreso. Un día sin registro no se cuenta como incumplimiento.</p>
      <Alerta tipo="error">{error}</Alerta>
      <Alerta tipo="info">{info}</Alerta>

      <form className="tarjeta" onSubmit={crear}>
        <h2>Nuevo hábito</h2>
        <label htmlFor="nombre">Nombre del hábito</label>
        <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Beber agua" />
        <label htmlFor="tipo">¿Cómo lo vas a registrar?</label>
        <select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as Habito["tipo_medicion"])}>
          {Object.entries(ETIQUETA_TIPO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
        {tipo === "cantidad" && (
          <>
            <label htmlFor="unidad">Unidad (opcional)</label>
            <input id="unidad" value={unidad} onChange={(e) => setUnidad(e.target.value)} placeholder="Ej.: vasos" />
          </>
        )}
        <label htmlFor="meta">Meta diaria (opcional, sin obligación)</label>
        <input id="meta" type="number" min={0} value={meta} onChange={(e) => setMeta(e.target.value)} />
        <button type="submit">Crear hábito</button>
      </form>

      {habitos.length === 0 && <p className="suave">Todavía no tienes hábitos. Puedes empezar con uno sencillo.</p>}
      {habitos.map((h) => {
        const propios = registros.filter((r) => r.id_habito === h.id_habito);
        const resumen = resumenSemanal(propios, hoy);
        const deHoy = resumen.dias[resumen.dias.length - 1];
        const unidadTexto = h.tipo_medicion === "duracion" ? "min" : h.unidad;
        return (
          <article key={h.id_habito} className="tarjeta" aria-labelledby={`h-${h.id_habito}`}>
            <h2 id={`h-${h.id_habito}`}>{h.nombre}</h2>
            <p className="suave">
              {ETIQUETA_TIPO[h.tipo_medicion]}{h.meta !== null ? ` · meta diaria: ${h.meta} ${unidadTexto}` : ""}
              {" · "}Hoy: {deHoy.estado === "sin_registro" ? "sin registro" : deHoy.estado === "no_realizado" ? "marcado como no realizado" : `${deHoy.total} ${unidadTexto || "registro(s)"}`}
            </p>

            {h.tipo_medicion !== "check" && (
              <>
                <label htmlFor={`v-${h.id_habito}`}>Valor de hoy {unidadTexto ? `(${unidadTexto})` : ""}</label>
                <input id={`v-${h.id_habito}`} type="number" min={0} step="0.5" value={valores[h.id_habito] ?? ""}
                  onChange={(e) => setValores({ ...valores, [h.id_habito]: e.target.value })} />
              </>
            )}
            <button onClick={() => registrar(h, "realizado")}>{h.tipo_medicion === "check" ? "Marcar como realizado" : "Registrar"}</button>
            <button className="secundario" onClick={() => registrar(h, "no_realizado")}>Hoy no lo hice</button>
            <button className="secundario" onClick={() => deshacer(h)} disabled={deHoy.estado === "sin_registro"}>Deshacer último registro de hoy</button>

            <h3>Últimos 7 días</h3>
            <div className="semana" role="group" aria-label={`Actividad de los últimos siete días de ${h.nombre}`}>
              {resumen.dias.map((d) => (
                <div key={d.fecha} className="dia">
                  <div className="area">
                    <div className={`barra ${d.estado === "no_realizado" ? "no-realizado" : d.estado === "sin_registro" ? "sin-registro" : ""}`}
                      style={{ height: `${alturaBarra(d, resumen.maximo)}%` }} />
                  </div>
                  <strong>{d.estado === "sin_registro" ? "—" : d.estado === "no_realizado" ? "No" : d.total}</strong>
                  <div>{formatoCorto(d.fecha)}</div>
                  <span className="solo-lectores">
                    {d.estado === "sin_registro" ? "sin registro" : d.estado === "no_realizado" ? "marcado como no realizado" : `total ${d.total}`}
                  </span>
                </div>
              ))}
            </div>
            <p className="ayuda">Las barras con rayas son días sin registro: no cuentan como incumplimiento. Las barras son relativas al día con más actividad.</p>
            <button className="peligro" onClick={() => eliminar(h)}>Eliminar hábito</button>
          </article>
        );
      })}
    </>
  );
}
