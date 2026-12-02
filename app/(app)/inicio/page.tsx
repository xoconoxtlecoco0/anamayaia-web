"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useSesion } from "@/lib/sesion";
import { recomendarModulo, type Recomendacion } from "@/lib/dominio/recomendacion";
import { esInvitado } from "@/lib/dominio/invitado";
import type { Objetivo } from "@/lib/dominio/constantes";
import { Icono, type NombreIcono } from "@/components/Iconos";
import { Hojas } from "@/components/Ilustraciones";
import { fechaLocal } from "@/lib/dominio/fechas";
import { generarSugerencias, type Sugerencia } from "@/lib/dominio/sugerencias";

interface Conteos {
  rutinas: number;
  sesiones: number;
  comidas: number;
  habitos: number;
}

async function contar(tabla: string): Promise<number> {
  const { count } = await supabase().from(tabla).select("*", { count: "exact", head: true });
  return count ?? 0;
}

const TARJETAS: { clave: keyof Conteos; etiqueta: string; icono: NombreIcono; clase: string; ruta: string }[] = [
  { clave: "rutinas", etiqueta: "Rutinas guardadas", icono: "rutinas", clase: "", ruta: "/rutinas" },
  { clave: "sesiones", etiqueta: "Entrenamientos hechos", icono: "entrenamientos", clase: "c2", ruta: "/rutinas?vista=historial" },
  { clave: "comidas", etiqueta: "Comidas registradas", icono: "alimentacion", clase: "c3", ruta: "/alimentacion" },
  { clave: "habitos", etiqueta: "Hábitos creados", icono: "habitos", clase: "c4", ruta: "/habitos" },
];

export default function Inicio() {
  const { usuario, perfil } = useSesion();
  const [conteos, setConteos] = useState<Conteos | null>(null);
  const [recomendacion, setRecomendacion] = useState<Recomendacion | null>(null);
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const nombre = esInvitado(usuario.email) ? "Invitado" : perfil?.alias || (usuario.email ?? "").split("@")[0];

  useEffect(() => {
    if (!perfil) return;
    (async () => {
      const [rutinas, sesiones, comidas, habitos] = await Promise.all([
        contar("rutinas"), contar("sesiones_ejercicio"), contar("registros_alimentacion"), contar("habitos"),
      ]);
      setConteos({ rutinas, sesiones, comidas, habitos });
      const { data } = await supabase()
        .from("evaluaciones_iniciales")
        .select("respuestas")
        .order("fecha", { ascending: false })
        .limit(1)
        .maybeSingle();
      // Sugerencias para hoy: seguimiento sencillo con las reglas de lib/dominio/sugerencias.ts
      const hoy = fechaLocal(0);
      const [{ data: hab }, { data: regs }, { count: ses }] = await Promise.all([
        supabase().from("habitos").select("id_habito, nombre").eq("activo", true).limit(8),
        supabase().from("registros_habitos").select("id_habito, fecha, estado").gte("fecha", fechaLocal(-6)).lte("fecha", hoy).limit(500),
        supabase().from("sesiones_ejercicio").select("*", { count: "exact", head: true }).gte("inicio", new Date(Date.now() - 7 * 86400000).toISOString()),
      ]);
      setSugerencias(generarSugerencias({
        hoy, tienePerfil: true, habitos: (hab ?? []) as { id_habito: string; nombre: string }[],
        registros: (regs ?? []) as { id_habito: string; fecha: string; estado: string }[], sesionesUltimos7: ses ?? 0,
      }));
      const r = (data?.respuestas ?? {}) as Record<string, string>;
      if (perfil.objetivo_prioritario) {
        setRecomendacion(recomendarModulo(perfil.objetivo_prioritario as Objetivo, r.habito_inicial, r.aspecto_alimentacion));
      }
    })();
  }, [perfil]);

  return (
    <>
      <section className="bienvenida" aria-labelledby="titulo-bienvenida">
        <h1 id="titulo-bienvenida">Hola, {nombre}</h1>
        <p>
          {perfil
            ? "Un paso a la vez: cada pequeño avance cuenta. Aquí tienes un resumen de tu espacio."
            : "Todo empieza por conocerte. Completa tu evaluación inicial para poder registrar tu información."}
        </p>
        {!perfil && <Link className="boton boton-claro" href="/evaluacion">Hacer mi evaluación <Icono nombre="flecha" /></Link>}
        {recomendacion && (
          <Link className="boton boton-claro" href={recomendacion.ruta}>
            Continuar en {recomendacion.modulo} <Icono nombre="flecha" />
          </Link>
        )}
        <Hojas />
      </section>

      {conteos && (
        <section aria-labelledby="titulo-resumen">
          <h2 id="titulo-resumen">Tu resumen</h2>
          <div className="rejilla">
            {TARJETAS.map((t) => (
              <Link key={t.clave} href={t.ruta} style={{ textDecoration: "none", color: "inherit" }}>
                <div className="tarjeta estadistica" style={{ marginBottom: 0 }}>
                  <div className={`icono-caja ${t.clase}`}><Icono nombre={t.icono} tam={24} /></div>
                  <div>
                    <div className="dato">{conteos[t.clave]}</div>
                    <div className="suave">{t.etiqueta}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {sugerencias.length > 0 && (
        <section aria-labelledby="titulo-sugerencias" style={{ marginTop: "1.2rem" }}>
          <h2 id="titulo-sugerencias">Para hoy</h2>
          <div className="rejilla">
            {sugerencias.map((sg) => (
              <div key={sg.id} className="tarjeta" style={{ marginBottom: 0 }}>
                <p style={{ marginBottom: 8 }}>{sg.tono === "celebracion" ? "🎉 " : ""}{sg.texto}</p>
                <Link className="boton secundario" href={sg.ruta} style={{ margin: 0 }}>{sg.etiqueta}</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {recomendacion && (
        <div className="tarjeta" style={{ marginTop: "1.2rem" }}>
          <h2>Por dónde empezar</h2>
          <p>Te sugerimos <strong>{recomendacion.modulo}</strong>. {recomendacion.motivo} Puedes usar cualquier módulo cuando quieras.</p>
        </div>
      )}

      <p className="suave" style={{ marginTop: "1.5rem" }}>
        AnamayaIA ofrece orientación de bienestar general. No diagnostica ni sustituye la atención de profesionales de la salud.
      </p>
    </>
  );
}
