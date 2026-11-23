"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { SesionContexto, type Perfil } from "@/lib/sesion";

const SECCIONES = [
  { ruta: "/inicio", etiqueta: "Inicio" },
  { ruta: "/evaluacion", etiqueta: "Evaluación" },
  { ruta: "/rutinas", etiqueta: "Rutinas" },
  { ruta: "/entrenamientos", etiqueta: "Entrenamientos" },
  { ruta: "/alimentacion", etiqueta: "Alimentación" },
  { ruta: "/habitos", etiqueta: "Hábitos" },
  { ruta: "/asistente", etiqueta: "Asistente" },
  { ruta: "/privacidad", etiqueta: "Privacidad" },
];

// Diseño de las pantallas autenticadas: protege el acceso y carga el perfil de la persona.
export default function DisenoApp({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const ruta = usePathname();
  const [usuario, setUsuario] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [listo, setListo] = useState(false);

  const cargarPerfil = useCallback(async (id: string) => {
    const { data } = await supabase().from("perfiles_usuario").select("*").eq("id_usuario", id).maybeSingle();
    setPerfil((data as Perfil | null) ?? null);
  }, []);

  useEffect(() => {
    let activo = true;
    let cancelar = () => {};
    try {
      const cliente = supabase();
      cliente.auth.getSession().then(async ({ data }) => {
        if (!activo) return;
        if (!data.session) return router.replace("/ingresar");
        setUsuario(data.session.user);
        await cargarPerfil(data.session.user.id);
        if (activo) setListo(true);
      });
      const { data } = cliente.auth.onAuthStateChange((evento, sesion) => {
        if (evento === "SIGNED_OUT" || !sesion) router.replace("/ingresar");
      });
      cancelar = () => data.subscription.unsubscribe();
    } catch {
      router.replace("/ingresar");
    }
    return () => {
      activo = false;
      cancelar();
    };
  }, [router, cargarPerfil]);

  // Sin perfil (evaluación pendiente) solo se puede usar la evaluación y el centro de privacidad.
  useEffect(() => {
    if (listo && !perfil && ruta !== "/evaluacion" && ruta !== "/privacidad") router.replace("/evaluacion");
  }, [listo, perfil, ruta, router]);

  if (!listo || !usuario) {
    return (
      <main id="contenido" className="pagina-publica">
        <p role="status">Cargando tu espacio…</p>
      </main>
    );
  }

  return (
    <SesionContexto.Provider value={{ usuario, perfil, recargarPerfil: () => cargarPerfil(usuario.id) }}>
      <div className="app">
        <aside className="lateral">
          <Link className="marca" href="/inicio">AnamayaIA</Link>
          <nav aria-label="Secciones principales">
            <ul>
              {SECCIONES.map((s) => (
                <li key={s.ruta}>
                  <Link href={s.ruta} aria-current={ruta === s.ruta ? "page" : undefined}>{s.etiqueta}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="suave" title={usuario.email ?? ""}>{usuario.email}</p>
            <button
              className="secundario"
              onClick={async () => {
                await supabase().auth.signOut();
                router.replace("/ingresar");
              }}
            >
              Cerrar sesión
            </button>
          </div>
        </aside>
        <main id="contenido" className="principal">{children}</main>
      </div>
    </SesionContexto.Provider>
  );
}
