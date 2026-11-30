// Presentación de las fuentes citadas en una respuesta del asistente (RF-IA-03).
// Antes se repetía «(v. borrador-0.2)» tras cada título; ahora los títulos van limpios y la versión
// se explica una sola vez, indicando si son guías internas todavía pendientes de revisión profesional.

export interface CitaFuente { titulo: string; version: string }

export function resumenFuentes(citas: CitaFuente[]): { titulos: string[]; nota: string } {
  const titulos = [...new Set(citas.map((c) => c.titulo.trim()).filter(Boolean))];
  const versiones = [...new Set(citas.map((c) => c.version.trim()).filter(Boolean))];
  if (titulos.length === 0) return { titulos, nota: "" };
  const lista = versiones.length > 1 ? versiones.slice(0, -1).join(", ") + " y " + versiones[versiones.length - 1] : versiones[0];
  const esBorrador = versiones.length > 0 && versiones.every((v) => v.startsWith("borrador"));
  if (esBorrador) {
    return { titulos, nota: `Son guías internas del equipo (versión ${lista}), aún pendientes de revisión profesional.` };
  }
  return { titulos, nota: versiones.length > 0 ? `Versión de las fuentes: ${lista}.` : "" };
}
