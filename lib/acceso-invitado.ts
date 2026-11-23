import { supabase } from "@/lib/supabase";
import { CLAVE_INVITADO, CORREO_INVITADO } from "@/lib/dominio/invitado";

// Inicia sesión con la cuenta de demostración. Devuelve un mensaje de error o null si todo salió bien.
export async function entrarComoInvitado(): Promise<string | null> {
  try {
    const { error } = await supabase().auth.signInWithPassword({ email: CORREO_INVITADO, password: CLAVE_INVITADO });
    return error ? "La cuenta de invitado todavía no está disponible. Inténtalo más tarde." : null;
  } catch (e) {
    return e instanceof Error ? e.message : "No se pudo entrar como invitado.";
  }
}
