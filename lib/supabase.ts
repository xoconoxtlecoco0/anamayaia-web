import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Cliente de Supabase para el navegador. Usa únicamente la clave pública (anon/publishable);
// los datos privados se protegen con políticas RLS en la base de datos.
let cliente: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!cliente) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !clave || url.includes("TU-PROYECTO") || clave.startsWith("TU_CLAVE")) {
      throw new Error(
        "Falta configurar Supabase. Copia .env.example a .env.local y escribe la URL y la clave pública de tu proyecto.",
      );
    }
    cliente = createClient(url, clave, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return cliente;
}
