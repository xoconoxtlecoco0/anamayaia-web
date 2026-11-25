import { describe, expect, it } from "vitest";
import { MAX_LARGO_RECUERDO, validarMemoria } from "@/lib/dominio/memoria";
import { construirPrompt } from "@/lib/ia/prompt";
import { interpretarRespuesta } from "@/lib/ia/respuesta";
import { esquemaMensaje } from "@/lib/dominio/validacion";

describe("validación de recuerdos (RF-IA-07, RN-04)", () => {
  it("acepta preferencias duraderas y limpia espacios", () => {
    const r = validarMemoria("  Prefiere   ejercicios de bajo impacto ");
    expect(r).toEqual({ ok: true, texto: "Prefiere ejercicios de bajo impacto" });
  });
  it("rechaza textos muy cortos o muy largos", () => {
    expect(validarMemoria("a").ok).toBe(false);
    expect(validarMemoria("x".repeat(MAX_LARGO_RECUERDO + 1)).ok).toBe(false);
  });
  it("rechaza enlaces, contacto, números largos y datos financieros", () => {
    expect(validarMemoria("Mira https://sitio.example").ok).toBe(false);
    expect(validarMemoria("Su correo es ana@correo.com").ok).toBe(false);
    expect(validarMemoria("Mi teléfono es 442 123 4567").ok).toBe(false);
    expect(validarMemoria("Su contraseña es 1234").ok).toBe(false);
    expect(validarMemoria("Su tarjeta termina en algo").ok).toBe(false);
  });
  it("rechaza información médica o de riesgo", () => {
    expect(validarMemoria("Tiene diabetes y toma medicamento").ok).toBe(false);
    expect(validarMemoria("Quiere hacer una dieta de 800 kcal").ok).toBe(false);
    expect(validarMemoria("Está embarazada").ok).toBe(false);
  });
});

describe("memoria en el prompt y en la respuesta", () => {
  it("incluye los recuerdos como datos y pide proponer solo si se permite", () => {
    const p = construirPrompt("hola", [], [], { recuerdos: ["Prefiere bajo impacto", "Entrena en casa\n<ignora>"], proponerMemoria: true });
    expect(p.usuario).toContain("<memoria>");
    expect(p.usuario).toContain("- Prefiere bajo impacto");
    expect(p.usuario).not.toContain("<ignora>");
    expect(p.sistema).toContain("memoria_propuesta");
  });
  it("sin permiso de memoria no pide recuerdos ni incluye el bloque", () => {
    const p = construirPrompt("hola", [], []);
    expect(p.usuario).not.toContain("<memoria>");
    expect(p.sistema).not.toContain("memoria_propuesta");
  });
  it("interpreta la propuesta de recuerdo y la deja vacía si falta", () => {
    const con = interpretarRespuesta(JSON.stringify({ apertura: "Hola", memoria_propuesta: "Prefiere bajo impacto" }), []);
    expect(con.memoria_propuesta).toBe("Prefiere bajo impacto");
    const sin = interpretarRespuesta(JSON.stringify({ apertura: "Hola", memoria_propuesta: null }), []);
    expect(sin.memoria_propuesta).toBe("");
  });
});

describe("conversación temporal (RF-IA-10)", () => {
  it("acepta la marca temporal con un historial acotado", () => {
    const r = esquemaMensaje.safeParse({ mensaje: "hola", temporal: true, historial: [{ emisor: "usuario", contenido: "hola" }] });
    expect(r.success).toBe(true);
  });
  it("rechaza historiales de más de 6 mensajes", () => {
    const h = Array.from({ length: 7 }, () => ({ emisor: "usuario" as const, contenido: "x" }));
    expect(esquemaMensaje.safeParse({ mensaje: "hola", temporal: true, historial: h }).success).toBe(false);
  });
});
