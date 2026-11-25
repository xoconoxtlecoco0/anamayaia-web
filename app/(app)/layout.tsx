"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { SesionContexto, type Perfil } from "@/lib/sesion";
import { esInvitado } from "@/lib/dominio/invitado";
import { Icono, Logo, type NombreIcono } from "@/components/Iconos";

const SECCIONES: { ruta: string; etiqueta: string; icono: NombreIcono }[] = [
  { ruta: "/inicio", etiqueta: "Inicio", icono: "inicio" },
  { ruta: "/evaluacion", etiqueta: "Evaluación", icono: "evaluacion" },
  { ruta: "/medidas", etiqueta: "Mis medidas", icono: "usuario" },
  { ruta: "/rutinas", etiqueta: "Rutinas", icono: "rutinas" },
  { ruta: "/entrenamientos", etiqueta: "Entrenamientos", icono: "entrenamientos" },
  { ruta: "/alimentacion", etiqueta: "Alimentación", icono: "alimentacion" },
  { ruta: "/habitos", etiqueta: "Hábitos", icono: "habitos" },
  { ruta: "/asistente", etiqueta: "Asistente", icono: "asistente" },
  { ruta: "/privacidad", etiqueta: "Privacidad", icono: "privacidad" },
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
      <div className="pagina-publica">
        <p role="status">Cargando tu espacio…</p>
      </div>
    );
  }

  const nombre = esInvitado(usuario.email) ? "Invitado" : perfil?.alias || (usuario.email ?? "").split("@")[0];

  return (
    <SesionContexto.Provider value={{ usuario, perfil, recargarPerfil: () => cargarPerfil(usuario.id) }}>
      <div className="app">
        <aside className="lateral">
          <Link className="marca" href="/inicio"><Logo /> AnamayaIA</Link>
          <nav aria-label="Secciones principales">
            <ul>
              {SECCIONES.map((s) => (
                <li key={s.ruta}>
                  <Link href={s.ruta} aria-current={ruta === s.ruta ? "page" : undefined}>
                    <Icono nombre={s.icono} /> {s.etiqueta}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="pie-lateral">
            <div className="usuario-caja">
              <div className="avatar" aria-hidden="true">{nombre.charAt(0).toUpperCase()}</div>
              <div style={{ minWidth: 0 }}>
                <div className="nombre">{nombre}</div>
                <div className="correo" title={usuario.email ?? ""}>{esInvitado(usuario.email) ? "Cuenta de demostración" : usuario.email}</div>
              </div>
            </div>
            <button
              className="salir"
              onClick={async () => {
                await supabase().auth.signOut();
                router.replace("/ingresar");
              }}
            >
              <Icono nombre="salir" /> Cerrar sesión
            </button>
          </div>
        </aside>
        <main id="contenido" className="principal">{children}</main>
      </div>
    </SesionContexto.Provider>
  );
}
