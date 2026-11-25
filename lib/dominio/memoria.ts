// Memoria del asistente (RF-IA-07, RF-IA-08, RN-04). Solo se guarda con permiso aparte y
// confirmación de la persona. Estas reglas impiden guardar datos sensibles, de contacto o clínicos.

import { clasificarRiesgo } from "./seguridad-ia";

export const MAX_RECUERDOS = 20;
export const MAX_LARGO_RECUERDO = 200;

export type ResultadoMemoria = { ok: true; texto: string } | { ok: false; motivo: string };

const PATRONES_PROHIBIDOS: { patron: RegExp; motivo: string }[] = [
  { patron: /https?:\/\/|www\./i, motivo: "No guardo enlaces." },
  { patron: /\S+@\S+\.\S+/, motivo: "No guardo correos ni datos de contacto." },
  { patron: /\d[\d\s().-]{7,}\d/, motivo: "No guardo números de teléfono, cuentas ni documentos." },
  { patron: /contrase[nñ]a|password|tarjeta|cuenta bancaria|clabe|curp|rfc/i, motivo: "No guardo contraseñas ni datos financieros o personales." },
];

export function validarMemoria(entrada: string): ResultadoMemoria {
  const texto = entrada.replace(/\s+/g, " ").trim();
  if (texto.length < 3) return { ok: false, motivo: "El recuerdo es demasiado corto." };
  if (texto.length > MAX_LARGO_RECUERDO) return { ok: false, motivo: `Máximo ${MAX_LARGO_RECUERDO} caracteres.` };
  for (const { patron, motivo } of PATRONES_PROHIBIDOS) {
    if (patron.test(texto)) return { ok: false, motivo };
  }
  if (clasificarRiesgo(texto)) {
    return { ok: false, motivo: "Por tu seguridad no guardo información médica ni de riesgo." };
  }
  return { ok: true, texto };
}
