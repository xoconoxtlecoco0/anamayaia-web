import { describe, expect, it } from "vitest";
import { leerEstatura, leerPeso } from "@/lib/dominio/medidas";
import { formatearContexto } from "@/lib/dominio/contexto-personal";

describe("medidas corporales", () => {
  it("lee la estatura en centímetros o metros", () => {
    expect(leerEstatura("165")).toEqual({ ok: true, cm: 165 });
    expect(leerEstatura("1.65")).toEqual({ ok: true, cm: 165 });
    expect(leerEstatura("1,7")).toEqual({ ok: true, cm: 170 });
  });
  it("rechaza estaturas y pesos imposibles o con letras", () => {
    expect(leerEstatura("50").ok).toBe(false);
    expect(leerEstatura("300").ok).toBe(false);
    expect(leerEstatura("alto").ok).toBe(false);
    expect(leerPeso("20").ok).toBe(false);
    expect(leerPeso("500").ok).toBe(false);
    expect(leerPeso("62,5")).toEqual({ ok: true, kg: 62.5 });
  });
  it("el contexto incluye las medidas solo si existen", () => {
    const base = { habitos: [], sesionesUltimos7: 0 };
    expect(formatearContexto(base).texto).not.toContain("Medidas");
    const c = formatearContexto({ ...base, sexo: "mujer", estaturaCm: 165, pesoKg: 62 });
    expect(c.texto).toContain("sexo: mujer");
    expect(c.texto).toContain("165 cm");
    expect(c.usado).toContain("tus medidas");
  });
  it("no envía el sexo «prefiero no decir» al asistente", () => {
    const c = formatearContexto({ habitos: [], sesionesUltimos7: 0, sexo: "prefiero_no_decir" });
    expect(c.texto).not.toContain("sexo");
  });
});
