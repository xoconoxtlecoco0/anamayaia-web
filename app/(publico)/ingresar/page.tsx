"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { entrarComoInvitado } from "@/lib/acceso-invitado";
import { normalizarUsuario } from "@/lib/dominio/invitado";
import { Alerta } from "@/components/Alerta";
import { Icono } from "@/components/Iconos";
import { PlantillaAuth } from "@/components/PlantillaAuth";

export default function Ingresar() {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function ingresar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const { error: err } = await supabase().auth.signInWithPassword({ email: normalizarUsuario(usuario), password: clave });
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

  async function invitado() {
    setError(""); setCargando(true);
    const mensaje = await entrarComoInvitado();
    if (mensaje) { setError(mensaje); setCargando(false); return; }
    router.replace("/inicio");
  }

  return (
    <PlantillaAuth>
      <h1>Qué gusto verte</h1>
      <p className="suave">Ingresa para continuar con tu bienestar.</p>
      <form onSubmit={ingresar}>
        <label htmlFor="usuario">Correo electrónico</label>
        <input id="usuario" type="text" inputMode="email" autoComplete="username" required value={usuario} onChange={(e) => setUsuario(e.target.value)} />
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
        <Alerta tipo="error">{error}</Alerta>
        <button type="submit" disabled={cargando} style={{ width: "100%", marginRight: 0 }}>{cargando ? "Ingresando…" : "Ingresar"}</button>
      </form>
      <p style={{ marginTop: 6 }}><Link href="/recuperar">¿Olvidaste tu contraseña?</Link></p>
      <div className="separador">o</div>
      <button className="boton-invitado" onClick={invitado} disabled={cargando} style={{ width: "100%", marginRight: 0 }}>
        <Icono nombre="destello" /> Entrar como invitado
      </button>
      <p className="ayuda">Explora la aplicación con una cuenta de demostración, sin confirmar correo.</p>
      <p>¿Aún no tienes cuenta? <Link href="/registro">Crear cuenta</Link></p>
    </PlantillaAuth>
  );
}
