"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { entrarComoInvitado } from "@/lib/acceso-invitado";
import { Icono } from "@/components/Iconos";

// Botones de la portada: cambian si ya hay una sesión iniciada y permiten entrar como invitado.
export function BotonesAcceso({ grande = false }: { grande?: boolean }) {
  const router = useRouter();
  const [sesion, setSesion] = useState<boolean | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const tam = grande ? "boton-grande" : "";

  useEffect(() => {
    try {
      supabase().auth.getSession().then(({ data }) => setSesion(!!data.session)).catch(() => setSesion(false));
    } catch {
      setSesion(false);
    }
  }, []);

  async function invitado() {
    setError(""); setCargando(true);
    const mensaje = await entrarComoInvitado();
    if (mensaje) { setError(mensaje); setCargando(false); return; }
    router.push("/inicio");
  }

  if (sesion) {
    return <Link className={`boton boton-claro ${tam}`} href="/inicio">Ir a mi espacio <Icono nombre="flecha" /></Link>;
  }
  return (
    <div>
      <Link className={`boton boton-claro ${tam}`} href="/registro">Crear mi cuenta</Link>
      <Link className={`boton boton-borde ${tam}`} href="/ingresar">Ingresar</Link>
      <button className={`boton-invitado ${tam}`} onClick={invitado} disabled={cargando}>
        <Icono nombre="destello" /> {cargando ? "Entrando…" : "Probar como invitado"}
      </button>
      {error && <p role="alert" style={{ color: "#fecaca", marginTop: 8 }}>{error}</p>}
    </div>
  );
}
