"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Alerta } from "@/components/Alerta";
import { CabeceraPublica } from "@/components/Cabecera";

export default function Registro() {
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [esAdulto, setEsAdulto] = useState(false);
  const [aceptaAviso, setAceptaAviso] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!esAdulto) return setError("AnamayaIA está disponible solo para personas de 18 años o más.");
    if (!aceptaAviso) return setError("Debes leer y aceptar el aviso de privacidad para crear tu cuenta.");
    if (clave.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    setCargando(true);
    try {
      const { error: err } = await supabase().auth.signUp({
        email: correo.trim(),
        password: clave,
        options: { emailRedirectTo: `${window.location.origin}/ingresar` },
      });
      if (err) return setError(err.message);
      setListo(true);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "No se pudo crear la cuenta.");
    } finally {
      setCargando(false);
    }
  }

  if (listo) {
    return (
      <main id="contenido" className="pagina-publica">
        <div className="tarjeta tarjeta-acceso">
          <CabeceraPublica />
          <h1>Revisa tu correo</h1>
          <Alerta tipo="info">
            Si el correo es válido, recibirás un mensaje para confirmar tu cuenta. Después podrás ingresar.
          </Alerta>
          <Link className="boton" href="/ingresar">Ir a ingresar</Link>
        </div>
      </main>
    );
  }

  return (
    <main id="contenido" className="pagina-publica">
      <div className="tarjeta tarjeta-acceso">
        <CabeceraPublica />
        <h1>Crear cuenta</h1>
        <form onSubmit={registrar}>
          <label htmlFor="correo">Correo electrónico</label>
          <input id="correo" type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
          <label htmlFor="clave">Contraseña (mínimo 8 caracteres)</label>
          <input id="clave" type="password" autoComplete="new-password" minLength={8} required value={clave} onChange={(e) => setClave(e.target.value)} />
          <div className="fila-check">
            <input id="adulto" type="checkbox" checked={esAdulto} onChange={(e) => setEsAdulto(e.target.checked)} />
            <label htmlFor="adulto" style={{ fontWeight: 400, margin: 0 }}>Confirmo que tengo 18 años o más.</label>
          </div>
          <div className="fila-check">
            <input id="aviso" type="checkbox" checked={aceptaAviso} onChange={(e) => setAceptaAviso(e.target.checked)} />
            <label htmlFor="aviso" style={{ fontWeight: 400, margin: 0 }}>
              He leído el <Link href="/aviso-de-privacidad" target="_blank">aviso de privacidad</Link>.
            </label>
          </div>
          <Alerta tipo="error">{error}</Alerta>
          <button type="submit" disabled={cargando}>{cargando ? "Creando…" : "Crear cuenta"}</button>
        </form>
        <p>¿Ya tienes cuenta? <Link href="/ingresar">Ingresar</Link></p>
      </div>
    </main>
  );
}
