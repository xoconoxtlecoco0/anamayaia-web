import { describe, expect, it } from "vitest";
import { construirBorrador, type EjercicioCatalogo } from "@/lib/dominio/borrador-rutina";
import { detectarPlanes } from "@/lib/dominio/planes";
import { BANCO, comidasRecomendadas, construirPlanAlimentacion, otroPlatillo, RESTRICCIONES, type Restriccion } from "@/lib/dominio/plan-alimentacion";

describe("detección de peticiones de rutina o dieta", () => {
  it("reconoce el mensaje que antes se rechazaba", () => {
    expect(detectarPlanes("y si quiero que de igual manera me generes una rutina para bajar de peso y una dieta porfavor")).toEqual([
      { tipo: "rutina", objetivo: "bajar_grasa" },
      { tipo: "alimentacion", objetivo: "bajar_grasa" },
    ]);
  });
  it("distingue el objetivo", () => {
    expect(detectarPlanes("hazme una dieta para ganar masa muscular")[0].objetivo).toBe("musculo");
    expect(detectarPlanes("quiero un plan de alimentación para subir de peso")[0].objetivo).toBe("subir_peso");
    expect(detectarPlanes("dame una rutina")[0].objetivo).toBeNull();
  });
  it("no confunde la rutina de sueño ni preguntas generales", () => {
    expect(detectarPlanes("¿qué rutina antes de dormir me recomiendas?")).toEqual([]);
    expect(detectarPlanes("quiero beber más agua")).toEqual([]);
  });
});

describe("plan de alimentación", () => {
  const base = { objetivo: "mantener" as const, evitar: [] as Restriccion[] };

  it("elige de 3 a 5 comidas según el objetivo y la actividad", () => {
    expect(comidasRecomendadas({ objetivo: "mantener", diasEjercicio: 2 }).numero).toBe(3);
    expect(comidasRecomendadas({ objetivo: "bajar_grasa" }).numero).toBe(4);
    expect(comidasRecomendadas({ objetivo: "musculo", sexo: "mujer", diasEjercicio: 3 }).numero).toBe(4);
    expect(comidasRecomendadas({ objetivo: "subir_peso" }).numero).toBe(5);
  });
  it("llena los siete días y respeta el número elegido", () => {
    const r = construirPlanAlimentacion({ ...base, comidasPorDia: 5 });
    expect(r.ok && r.plan.comidas).toHaveLength(35);
    if (r.ok) expect(r.plan.comidas.slice(0, 5).map((c) => c.tiempo_comida)).toEqual(["desayuno", "colacion_manana", "comida", "colacion_tarde", "cena"]);
  });
  it("nunca incluye lo que la persona evita, aun con todo marcado", () => {
    const todo = RESTRICCIONES.map((r) => r.valor);
    const r = construirPlanAlimentacion({ ...base, evitar: todo, comidasPorDia: 5 });
    expect(r.ok && r.plan.comidas).toHaveLength(35);
    const conAlgoEvitado = Object.values(BANCO).flat().filter((p) => p.contiene.length > 0).map((p) => p.texto);
    if (r.ok) expect(r.plan.comidas.filter((c) => conAlgoEvitado.includes(c.descripcion))).toEqual([]);
  });
  it("ofrece otra idea permitida", () => {
    const evitar: Restriccion[] = ["vegetariano", "lacteos", "huevo", "gluten", "soya"];
    const actual = BANCO.desayuno[6].texto;
    const otra = otroPlatillo("desayuno", actual, evitar);
    expect(otra).not.toBe(actual);
    expect(BANCO.desayuno.find((p) => p.texto === otra)?.contiene).toEqual([]);
  });
  it("no arma un plan para bajar grasa si el peso ya es bajo", () => {
    expect(construirPlanAlimentacion({ ...base, objetivo: "bajar_grasa", estaturaCm: 170, pesoKg: 48 }).ok).toBe(false);
  });
  it("no da calorías ni muestra el índice de masa", () => {
    const r = construirPlanAlimentacion({ ...base, objetivo: "bajar_grasa", estaturaCm: 165, pesoKg: 100 });
    const texto = r.ok ? r.plan.indicaciones.join(" ") : "";
    expect(texto).not.toMatch(/\d+ ?(kcal|calor)/i);
    expect(texto).not.toMatch(/IMC|36\./);
    expect(texto).toContain("profesional");
  });
});

describe("rutina semanal según el objetivo", () => {
  const e = (id: string, nombre: string, grupo: string): EjercicioCatalogo => ({ id_ejercicio: id, nombre, grupo, equipo: "sin equipo", nivel: "principiante" });
  const catalogo = [
    e("1", "Caminata", "cardio"), e("2", "Sentadilla", "piernas"), e("3", "Puente", "piernas"), e("4", "Flexiones en la pared", "pecho"),
    e("5", "Superman", "espalda"), e("6", "Elevaciones", "hombros"), e("7", "Plancha", "core"), e("8", "Estiramientos", "movilidad"),
    e("9", "Fondos", "brazos"), e("10", "Saltos de tijera", "cardio"),
  ];
  const base = { experiencia: "principiante" as const, dias: 4, minutos: 45, lugar_equipo: "en casa", adaptaciones: "" };
  const diasDe4 = [1, 2, 4, 5];

  it("para músculo alterna tren superior y piernas, sin repetir ejercicio en el mismo día", () => {
    const b = construirBorrador({ ...base, objetivo: "musculo" }, catalogo);
    const nombres = (dia: number) => b.detalles.filter((d) => d.dia_semana === dia).map((d) => d.nombre);
    expect(nombres(1)).toContain("Flexiones en la pared");
    expect(nombres(2)).toContain("Sentadilla");
    expect(nombres(2)).not.toContain("Flexiones en la pared");
    for (const dia of diasDe4) expect(new Set(nombres(dia)).size).toBe(nombres(dia).length);
    expect(b.duracion_min).toBe(45);
  });
  it("para bajar grasa incluye cardio cada día", () => {
    const b = construirBorrador({ ...base, objetivo: "bajar_grasa" }, catalogo);
    for (const dia of diasDe4) expect(b.detalles.some((d) => d.dia_semana === dia && ["1", "10"].includes(d.id_ejercicio))).toBe(true);
  });
  it("evita saltos cuando hay que cuidar el impacto", () => {
    const b = construirBorrador({ ...base, objetivo: "bajar_grasa", cuidarImpacto: true }, catalogo);
    expect(b.detalles.map((d) => d.nombre)).not.toContain("Saltos de tijera");
  });
});
