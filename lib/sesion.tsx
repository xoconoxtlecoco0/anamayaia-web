"use client";

import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

// Contexto de sesión compartido por todas las pantallas autenticadas.

export interface Perfil {
  id_usuario: string;
  alias: string | null;
  grupo_edad: "18-24" | "25-39" | "40-59" | "60+";
  objetivo_prioritario: "condicion" | "fuerza" | "habitos" | "bienestar" | null;
  sexo?: "mujer" | "hombre" | "prefiero_no_decir" | null;
}

export interface ContextoSesion {
  usuario: User;
  perfil: Perfil | null;
  recargarPerfil: () => Promise<void>;
}

export const SesionContexto = createContext<ContextoSesion | null>(null);

export function useSesion(): ContextoSesion {
  const ctx = useContext(SesionContexto);
  if (!ctx) throw new Error("useSesion debe usarse dentro del diseño autenticado.");
  return ctx;
}

// Traduce errores técnicos de Supabase a mensajes comprensibles (sin exponer detalles internos).
export function mensajeError(error: unknown, porDefecto = "No se pudo completar la operación."): string {
  const msg = typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "";
  if (/row-level security|permission denied/i.test(msg)) return "No tienes permiso para esta acción. Completa primero tu evaluación inicial.";
  if (/violates check constraint|invalid input/i.test(msg)) return "Alguno de los datos no es válido. Revísalos e inténtalo de nuevo.";
  if (/fetch|network|failed/i.test(msg)) return "No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.";
  return porDefecto;
}
