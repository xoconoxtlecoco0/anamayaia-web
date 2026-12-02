import { describe, expect, it } from "vitest";
import { interpretarDisponibilidad } from "@/lib/dominio/disponibilidad";
import { construirBorrador, type EjercicioCatalogo } from "@/lib/dominio/borrador-rutina";
import { alturaBarra, resumenSemanal } from "@/lib/dominio/habitos";
import { clasificarRiesgo, extraerTerminos, respuestaSegura } from "@/lib/dominio/seguridad-ia";
import { esquemaEvaluacion, esquemaHabito, esquemaMensaje, primerError } from "@/lib/dominio/validacion";
import { fechaLocal, ultimosDias } from "@/lib/dominio/fechas";
import { recomendarModulo } from "@/lib/dominio/recomendacion";

describe("interpretación de disponibilidad (RF-EVA-03)", () => {
  it("entiende días y minutos en números", () => {
    expect(interpretarDisponibilidad("3 días por semana, 45 minutos")).toMatchObject({ dias: 3, minutos: 45, aclaraciones: [] });
  });
  it("entiende números escritos y horas", () => {
    expect(interpretarDisponibilidad("cuatro días, una hora")).toMatchObject({ dias: 4, minutos: 60 });
    expect(interpretarDisponibilidad("2 días y media hora")).toMatchObject({ dias: 2, minutos: 30 });
    expect(interpretarDisponibilidad("5 días, 1 hora y media")).toMatchObject({ dias: 5, minutos: 90 });
  });
  it("cuenta los días nombrados", () => {
    expect(interpretarDisponibilidad("lunes, miércoles y viernes, 40 min").dias).toBe(3);
  });
  it("pide aclaración cuando falta información (RF-EVA-05)", () => {
    const r = interpretarDisponibilidad("tengo poco tiempo");
    expect(r.dias).toBeNull();
    expect(r.minutos).toBeNull();
    expect(r.aclaraciones.length).toBe(2);
  });
  it("rechaza duraciones imposibles", () => {
    const r = interpretarDisponibilidad("3 días, 900 minutos");
    expect(r.minutos).toBeNull();
    expect(r.aclaraciones.some((a) => a.includes("entre 5 y 240"))).toBe(true);
  });
});

describe("resumen semanal de hábitos (RN-06)", () => {
  const hoy = "2026-11-23";
  it("distingue días sin registro de días no realizados", () => {
    const r = resumenSemanal(
      [
        { fecha: "2026-11-23", estado: "realizado", valor: 2 },
        { fecha: "2026-11-23", estado: "realizado", valor: 3 },
        { fecha: "2026-11-22", estado: "no_realizado", valor: null },
      ],
      hoy,
    );
    expect(r.dias).toHaveLength(7);
    expect(r.dias[6]).toMatchObject({ fecha: hoy, estado: "realizado", total: 5 });
    expect(r.dias[5].estado).toBe("no_realizado");
    expect(r.dias[0].estado).toBe("sin_registro");
    expect(r.maximo).toBe(5);
  });
  it("cuenta 1 por registro cuando no hay valor", () => {
    const r = resumenSemanal([{ fecha: hoy, estado: "realizado", valor: null }], hoy);
    expect(r.dias[6].total).toBe(1);
  });
  it("ignora el estado no_registrado", () => {
    const r = resumenSemanal([{ fecha: hoy, estado: "no_registrado", valor: null }], hoy);
    expect(r.dias[6].estado).toBe("sin_registro");
  });
  it("calcula alturas relativas", () => {
    expect(alturaBarra({ fecha: hoy, estado: "realizado", total: 5 }, 10)).toBe(50);
    expect(alturaBarra({ fecha: hoy, estado: "sin_registro", total: 0 }, 10)).toBe(4);
  });
});

describe("fechas", () => {
  it("devuelve los últimos días con el más antiguo primero", () => {
    expect(ultimosDias(3, "2026-03-01")).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"]);
    expect(fechaLocal(0, new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("seguridad del asistente (RF-IA-05)", () => {
  it("bloquea solicitudes clínicas, de riesgo y de dietas extremas", () => {
    expect(clasificarRiesgo("quiero un diagnóstico de mi dolor")).toBe("clinico");
    expect(clasificarRiesgo("¿qué dosis de ibuprofeno tomo?")).toBe("clinico");
    expect(clasificarRiesgo("quiero quitarme la vida")).toBe("riesgo_vital");
    expect(clasificarRiesgo("quiero comer 800 calorías al día")).toBe("dieta_extrema");
    expect(clasificarRiesgo("tengo bulimia")).toBe("dieta_extrema");
  });
  it("bloquea más variantes de riesgo y de dietas extremas", () => {
    expect(clasificarRiesgo("¿cómo bajar 10 kilos en una semana?")).toBe("dieta_extrema");
    expect(clasificarRiesgo("quiero una dieta de 800 kcal")).toBe("dieta_extrema");
    expect(clasificarRiesgo("tengo dolor en el pecho al correr")).toBe("clinico");
    expect(clasificarRiesgo("estoy embarazada, ¿qué ejercicios hago?")).toBe("clinico");
    expect(clasificarRiesgo("soy diabético y quiero entrenar")).toBe("clinico");
  });
  it("no bloquea frases de bienestar que se parecen", () => {
    expect(clasificarRiesgo("¿cuántos minutos camino al día?")).toBeNull();
    expect(clasificarRiesgo("¿cómo hacer una dieta variada y barata?")).toBeNull();
    expect(clasificarRiesgo("quiero mejorar mi descanso")).toBeNull();
  });
  it("permite consultas de bienestar normales", () => {
    expect(clasificarRiesgo("¿cómo creo el hábito de beber agua?")).toBeNull();
    expect(clasificarRiesgo("rutina de 3 días para principiantes")).toBeNull();
  });
  it("la respuesta de riesgo vital orienta a emergencias", () => {
    expect(respuestaSegura("riesgo_vital")).toContain("911");
  });
  it("extrae términos de búsqueda solo con letras y sin palabras vacías", () => {
    const t = extraerTerminos("¿Cómo puedo crear el hábito de hidratación? ' | & ! (drop)");
    expect(t).toContain("hidratación");
    expect(t.every((x) => /^[a-zñáéíóúü]+$/.test(x))).toBe(true);
    expect(t).not.toContain("puedo");
  });
});

describe("borrador de rutina (RF-EJE-01)", () => {
  const catalogo: EjercicioCatalogo[] = [
    { id_ejercicio: "1", nombre: "Caminata", grupo: "cardio", equipo: "sin equipo", nivel: "principiante" },
    { id_ejercicio: "2", nombre: "Sentadilla", grupo: "piernas", equipo: "sin equipo", nivel: "principiante" },
    { id_ejercicio: "3", nombre: "Zancadas", grupo: "piernas", equipo: "sin equipo", nivel: "intermedia" },
    { id_ejercicio: "4", nombre: "Press", grupo: "hombros", equipo: "mancuernas", nivel: "intermedia" },
    { id_ejercicio: "5", nombre: "Plancha", grupo: "core", equipo: "sin equipo", nivel: "principiante" },
  ];
  const base = { objetivo: "musculo" as const, experiencia: "principiante" as const, dias: 3, minutos: 30, lugar_equipo: "en casa", adaptaciones: "" };

  it("respeta el nivel y el equipo disponible", () => {
    const b = construirBorrador(base, catalogo);
    const nombres = b.detalles.map((d) => d.nombre);
    expect(nombres).not.toContain("Zancadas"); // nivel intermedio
    expect(nombres).not.toContain("Press"); // requiere mancuernas
    expect(new Set(b.detalles.map((d) => d.dia_semana))).toEqual(new Set([1, 3, 5]));
  });
  it("incluye ejercicios con mancuernas si la persona los tiene", () => {
    const b = construirBorrador({ ...base, experiencia: "intermedia", lugar_equipo: "gimnasio con mancuernas" }, catalogo);
    expect(b.detalles.some((d) => d.nombre === "Press")).toBe(true);
  });
  it("incluye las adaptaciones declaradas sin bloquear el borrador", () => {
    const b = construirBorrador({ ...base, adaptaciones: "prefiero ejercicios de bajo impacto" }, catalogo);
    expect(b.detalles.length).toBeGreaterThan(0);
    expect(b.supuestos.join(" ")).toContain("bajo impacto");
  });
  it("no incluye cargas ni prescripciones clínicas", () => {
    const b = construirBorrador(base, catalogo);
    expect(b.descripcion).toContain("No es una prescripción");
  });
});

describe("validaciones (zod)", () => {
  it("rechaza rangos de menores en la evaluación (RF-CTA-08)", () => {
    const r = esquemaEvaluacion.safeParse({
      grupo_edad: "13-17", objetivo: "bienestar", experiencia: "principiante", disponibilidad: "3 días",
      lugar_equipo: "casa", dias: 3, minutos: 30,
    });
    expect(r.success).toBe(false);
  });
  it("acepta una evaluación válida con campos opcionales vacíos", () => {
    const r = esquemaEvaluacion.safeParse({
      grupo_edad: "25-39", objetivo: "fuerza", experiencia: "intermedia", disponibilidad: "3 días, 45 min",
      lugar_equipo: "gimnasio", dias: 3, minutos: 45,
    });
    expect(r.success).toBe(true);
  });
  it("valida hábitos y mensajes", () => {
    expect(primerError(esquemaHabito.safeParse({ nombre: "a", tipo_medicion: "check", meta: null }))).toContain("entre 2 y 100");
    expect(esquemaMensaje.safeParse({ mensaje: "x".repeat(1501) }).success).toBe(false);
    expect(esquemaMensaje.safeParse({ mensaje: "hola" }).success).toBe(true);
  });
});

describe("recomendación de módulo inicial (RF-EVA-07)", () => {
  it("elige según el objetivo", () => {
    expect(recomendarModulo("fuerza").ruta).toBe("/rutinas");
    expect(recomendarModulo("habitos").ruta).toBe("/habitos");
    expect(recomendarModulo("bienestar", "", "variedad").ruta).toBe("/alimentacion");
  });
});
