"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Alerta } from "@/components/Alerta";
import { CabeceraPublica } from "@/components/Cabecera";

export default function Recuperar() {
  const [correo, setCorreo] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const { error: err } = await supabase().auth.resetPasswordForEmail(correo.trim(), {
        redirectTo: `${window.location.origin}/restablecer`,
      });
      if (err) return setError(err.message);
      // Respuesta idéntica exista o no la cuenta, para no revelar qué correos están registrados.
      setEnviado(true);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "No se pudo enviar el correo.");
    }
  }

  return (
    <main id="contenido" className="pagina-publica">
      <div className="tarjeta tarjeta-acceso">
        <CabeceraPublica />
        <h1>Recuperar acceso</h1>
        {enviado ? (
          <Alerta tipo="info">Si el correo está registrado, recibirás un enlace temporal para crear una contraseña nueva.</Alerta>
        ) : (
          <form onSubmit={enviar}>
            <label htmlFor="correo">Correo electrónico</label>
            <input id="correo" type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
            <Alerta tipo="error">{error}</Alerta>
            <button type="submit">Enviar enlace</button>
          </form>
        )}
        <p><Link href="/ingresar">Volver a ingresar</Link></p>
      </div>
    </main>
  );
}
