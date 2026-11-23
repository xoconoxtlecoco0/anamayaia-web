"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Alerta } from "@/components/Alerta";
import { CabeceraPublica } from "@/components/Cabecera";

// Pantalla a la que llega la persona desde el enlace de recuperación del correo (RF-CTA-03).
export default function Restablecer() {
  const router = useRouter();
  const [listaParaCambiar, setListaParaCambiar] = useState(false);
  const [clave, setClave] = useState("");
  const [repite, setRepite] = useState("");
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState(false);

  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((evento) => {
      if (evento === "PASSWORD_RECOVERY") setListaParaCambiar(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (clave.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (clave !== repite) return setError("Las contraseñas no coinciden.");
    const { error: err } = await supabase().auth.updateUser({ password: clave });
    if (err) return setError("El enlace venció o ya fue usado. Solicita uno nuevo.");
    setHecho(true);
    setTimeout(() => router.replace("/inicio"), 1500);
  }

  return (
    <main id="contenido" className="pagina-publica">
      <div className="tarjeta tarjeta-acceso">
        <CabeceraPublica />
        <h1>Crear contraseña nueva</h1>
        {hecho ? (
          <Alerta tipo="info">Contraseña actualizada. Te llevamos a tu espacio…</Alerta>
        ) : listaParaCambiar ? (
          <form onSubmit={guardar}>
            <label htmlFor="clave">Contraseña nueva (mínimo 8 caracteres)</label>
            <input id="clave" type="password" autoComplete="new-password" minLength={8} required value={clave} onChange={(e) => setClave(e.target.value)} />
            <label htmlFor="repite">Repite la contraseña</label>
            <input id="repite" type="password" autoComplete="new-password" minLength={8} required value={repite} onChange={(e) => setRepite(e.target.value)} />
            <Alerta tipo="error">{error}</Alerta>
            <button type="submit">Guardar contraseña</button>
          </form>
        ) : (
          <Alerta tipo="aviso">
            Abre esta página desde el enlace que te enviamos por correo. Si venció, <Link href="/recuperar">solicita uno nuevo</Link>.
          </Alerta>
        )}
      </div>
    </main>
  );
}
