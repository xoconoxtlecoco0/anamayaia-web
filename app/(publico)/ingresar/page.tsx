"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Alerta } from "@/components/Alerta";
import { CabeceraPublica } from "@/components/Cabecera";

export default function Ingresar() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function ingresar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const { error: err } = await supabase().auth.signInWithPassword({ email: correo.trim(), password: clave });
      if (err) {
        // Mensaje genérico: no revela si el correo existe.
        setError(err.message.toLowerCase().includes("confirm") ? "Confirma tu correo antes de ingresar." : "Correo o contraseña incorrectos.");
        return;
      }
      router.replace("/inicio");
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "No se pudo iniciar sesión.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <main id="contenido" className="pagina-publica">
      <div className="tarjeta tarjeta-acceso">
        <CabeceraPublica />
        <h1>Ingresar</h1>
        <p className="suave">Orientación de bienestar general para personas adultas.</p>
        <form onSubmit={ingresar}>
          <label htmlFor="correo">Correo electrónico</label>
          <input id="correo" type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
          <label htmlFor="clave">Contraseña</label>
          <input id="clave" type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
          <Alerta tipo="error">{error}</Alerta>
          <button type="submit" disabled={cargando}>{cargando ? "Ingresando…" : "Ingresar"}</button>
        </form>
        <p><Link href="/recuperar">¿Olvidaste tu contraseña?</Link></p>
        <p>¿Aún no tienes cuenta? <Link href="/registro">Crear cuenta</Link></p>
        <p className="suave">AnamayaIA no sustituye la atención médica ni de otros profesionales de la salud.</p>
      </div>
    </main>
  );
}
