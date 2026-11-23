// Cuenta de invitado para demostraciones. Sus credenciales son públicas a propósito:
// sirven solo para enseñar la aplicación sin confirmar un correo. No debe contener datos reales.
// Se crea con supabase/migrations/0003_usuario_invitado.sql.

export const CORREO_INVITADO = "invitado@anamayaia.app";
export const CLAVE_INVITADO = "invitado";

export function esInvitado(correo?: string | null): boolean {
  return (correo ?? "").trim().toLowerCase() === CORREO_INVITADO;
}

// Permite escribir solo "invitado" como usuario en la pantalla de ingreso.
export function normalizarUsuario(valor: string): string {
  const limpio = valor.trim();
  return limpio.toLowerCase() === "invitado" ? CORREO_INVITADO : limpio;
}
