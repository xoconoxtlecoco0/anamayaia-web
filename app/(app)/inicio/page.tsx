"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useSesion } from "@/lib/sesion";
import { recomendarModulo, type Recomendacion } from "@/lib/dominio/recomendacion";
import type { Objetivo } from "@/lib/dominio/constantes";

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

export default function Inicio() {
  const { perfil } = useSesion();
  const [conteos, setConteos] = useState<Conteos | null>(null);
  const [recomendacion, setRecomendacion] = useState<Recomendacion | null>(null);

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
      const r = (data?.respuestas ?? {}) as Record<string, string>;
      if (perfil.objetivo_prioritario) {
        setRecomendacion(recomendarModulo(perfil.objetivo_prioritario as Objetivo, r.habito_inicial, r.aspecto_alimentacion));
      }
    })();
  }, [perfil]);

  return (
    <>
      <h1>Tu espacio de bienestar</h1>
      <p className="suave">Un paso a la vez. Cada avance cuenta.</p>

      {!perfil && (
        <div className="tarjeta">
          <h2>Empecemos por conocerte</h2>
          <p>Completa tu evaluación inicial para poder registrar tu información.</p>
          <Link className="boton" href="/evaluacion">Hacer mi evaluación</Link>
        </div>
      )}

      {recomendacion && (
        <div className="tarjeta">
          <h2>Por dónde empezar</h2>
          <p>
            Te sugerimos empezar por <strong>{recomendacion.modulo}</strong>. {recomendacion.motivo} Puedes usar cualquier módulo cuando quieras.
          </p>
          <Link className="boton" href={recomendacion.ruta}>Ir a {recomendacion.modulo}</Link>
        </div>
      )}

      {conteos && (
        <section aria-labelledby="titulo-resumen">
          <h2 id="titulo-resumen">Tu resumen</h2>
          <div className="rejilla">
            <div className="tarjeta"><div className="dato">{conteos.rutinas}</div>Rutinas guardadas</div>
            <div className="tarjeta"><div className="dato">{conteos.sesiones}</div>Entrenamientos registrados</div>
            <div className="tarjeta"><div className="dato">{conteos.comidas}</div>Comidas registradas</div>
            <div className="tarjeta"><div className="dato">{conteos.habitos}</div>Hábitos creados</div>
          </div>
        </section>
      )}

      <p className="suave">
        AnamayaIA ofrece orientación de bienestar general. No diagnostica ni sustituye la atención de profesionales de la salud.
      </p>
    </>
  );
}
