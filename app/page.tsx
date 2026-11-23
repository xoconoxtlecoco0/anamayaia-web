"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// Página raíz: lleva a la aplicación si hay sesión y a la pantalla de ingreso si no la hay.
export default function Raiz() {
  const router = useRouter();
  useEffect(() => {
    try {
      supabase()
        .auth.getSession()
        .then(({ data }) => router.replace(data.session ? "/inicio" : "/ingresar"))
        .catch(() => router.replace("/ingresar"));
    } catch {
      router.replace("/ingresar");
    }
  }, [router]);
  return (
    <main id="contenido" className="pagina-publica">
      <p role="status">Preparando tu espacio…</p>
    </main>
  );
}
