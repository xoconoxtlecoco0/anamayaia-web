// Plan de alimentación semanal a partir de reglas y de un banco de platillos revisable por el equipo.
// No calcula calorías, no elimina comidas y no es una dieta clínica. Las porciones se miden con la mano.
// Se arma sin enviar datos a ningún proveedor de IA.

import { indiceMasa, type ObjetivoPlan, etiquetaObjetivo } from "./planes";

export const RESTRICCIONES = [
  { valor: "lacteos", etiqueta: "Lácteos" },
  { valor: "huevo", etiqueta: "Huevo" },
  { valor: "gluten", etiqueta: "Gluten (trigo, avena)" },
  { valor: "frutos_secos", etiqueta: "Nueces y cacahuates" },
  { valor: "pescado", etiqueta: "Pescado y mariscos" },
  { valor: "soya", etiqueta: "Soya" },
  { valor: "carne_roja", etiqueta: "Carne de res y cerdo" },
  { valor: "vegetariano", etiqueta: "Soy vegetariano(a)" },
] as const;

export type Restriccion = (typeof RESTRICCIONES)[number]["valor"];
type Contiene = Exclude<Restriccion, "vegetariano"> | "ave";

export const TIEMPOS_COMIDA = [
  { valor: "desayuno", etiqueta: "Desayuno" },
  { valor: "colacion_manana", etiqueta: "Colación de media mañana" },
  { valor: "comida", etiqueta: "Comida" },
  { valor: "colacion_tarde", etiqueta: "Colación de la tarde" },
  { valor: "cena", etiqueta: "Cena" },
] as const;

export type TiempoComida = (typeof TIEMPOS_COMIDA)[number]["valor"];

export function etiquetaTiempo(valor: string): string {
  return TIEMPOS_COMIDA.find((t) => t.valor === valor)?.etiqueta ?? "Otra comida";
}

interface Platillo { texto: string; contiene: Contiene[] }
const p = (texto: string, ...contiene: Contiene[]): Platillo => ({ texto, contiene });

type Banco = "desayuno" | "colacion" | "comida" | "cena";

export const BANCO: Record<Banco, Platillo[]> = {
  desayuno: [
    p("Huevo a la mexicana, frijoles de la olla, tortillas de maíz y fruta", "huevo"),
    p("Avena cocida con leche, plátano y canela", "lacteos", "gluten"),
    p("Chilaquiles horneados con pollo, queso fresco y salsa verde", "ave", "lacteos"),
    p("Molletes de pan integral con frijol, queso panela y pico de gallo", "gluten", "lacteos"),
    p("Omelette de espinaca y champiñones con tortillas de maíz y papaya", "huevo"),
    p("Yogur natural con avena, fresas y nueces", "lacteos", "gluten", "frutos_secos"),
    p("Tacos de frijol con aguacate y nopales, y una naranja"),
    p("Tostadas horneadas con frijol, jitomate y aguacate, y melón"),
    p("Licuado de plátano con bebida de soya y un sándwich de aguacate", "soya", "gluten"),
    p("Papas con nopales y frijoles, tortillas de maíz y fruta de temporada"),
    p("Quesadillas de maíz con queso Oaxaca y champiñones, y guayaba", "lacteos"),
    p("Hot cakes de avena y plátano con huevo y fruta", "huevo", "gluten"),
  ],
  colacion: [
    p("Fruta de temporada con limón y chile en polvo"),
    p("Pepino y jícama con limón, y un puño de semillas de calabaza"),
    p("Yogur natural con fruta", "lacteos"),
    p("Un puño de nueces o almendras y una manzana", "frutos_secos"),
    p("Plátano con una cucharada de crema de cacahuate", "frutos_secos"),
    p("Huevo cocido con jitomates y sal", "huevo"),
    p("Tostada horneada con frijol y queso fresco", "lacteos"),
    p("Tostada horneada con aguacate y jitomate"),
    p("Hummus con bastones de zanahoria y apio"),
    p("Palomitas naturales hechas en casa y una mandarina"),
    p("Sándwich pequeño de atún en pan integral", "pescado", "gluten"),
    p("Vaso de leche y un puño de avena tostada con pasas", "lacteos", "gluten"),
  ],
  comida: [
    p("Pechuga de pollo a la plancha, arroz, ensalada verde y tortillas de maíz", "ave"),
    p("Caldo de pollo con verduras, garbanzos y aguacate", "ave"),
    p("Bistec de res a la mexicana con frijoles, nopales y tortillas", "carne_roja"),
    p("Picadillo de res con papa y zanahoria, arroz y ensalada", "carne_roja"),
    p("Filete de pescado al ajillo con arroz y verduras al vapor", "pescado"),
    p("Tostadas de atún con jitomate, pepino y aguacate", "pescado"),
    p("Lentejas guisadas con verduras, arroz y ensalada de pepino"),
    p("Tacos de papa con frijol, col y salsa, y sopa de verduras"),
    p("Garbanzos con espinaca en salsa de jitomate y arroz"),
    p("Enfrijoladas de maíz con calabacitas y aguacate"),
    p("Calabacitas con elote y frijoles negros, arroz y tortillas"),
    p("Tinga de pollo en tostadas horneadas con lechuga y frijoles", "ave"),
    p("Pasta integral con verduras y pollo", "gluten", "ave"),
    p("Tofu guisado a la mexicana con arroz y frijoles", "soya"),
    p("Chiles rellenos de queso horneados, arroz y ensalada", "lacteos"),
  ],
  cena: [
    p("Quesadillas de maíz con flor de calabaza y salsa", "lacteos"),
    p("Ensalada de pollo con verduras y tostadas horneadas", "ave"),
    p("Sopa de verduras con frijoles y tortillas de maíz"),
    p("Nopales asados con frijoles, aguacate y tortillas"),
    p("Huevo revuelto con calabacitas y tortillas de maíz", "huevo"),
    p("Sándwich integral de panela, jitomate y aguacate", "gluten", "lacteos"),
    p("Tacos de lechuga o maíz con atún y pico de gallo", "pescado"),
    p("Crema de calabaza sin lácteos con garbanzos tostados"),
    p("Tostadas horneadas de frijol con ensalada de col y aguacate"),
    p("Arroz con verduras y lentejas"),
    p("Caldo de pollo con arroz y verduras", "ave"),
    p("Avena con fruta y semillas", "gluten"),
  ],
};

export function permitido(platillo: Platillo, evitar: Restriccion[]): boolean {
  return !platillo.contiene.some((c) => {
    if (evitar.includes("vegetariano") && (c === "ave" || c === "carne_roja" || c === "pescado")) return true;
    return (evitar as string[]).includes(c);
  });
}

export interface DatosPlan {
  objetivo: ObjetivoPlan;
  sexo?: string | null;
  estaturaCm?: number | null;
  pesoKg?: number | null;
  grupoEdad?: string | null;
  diasEjercicio?: number | null;
  evitar: Restriccion[];
  comidasPorDia?: number | null; // si la persona prefiere otro número
}

export interface ComidaPlan { dia_semana: number; tiempo_comida: TiempoComida; descripcion: string; orden: number }

export interface PlanAlimentacion {
  titulo: string;
  objetivo: ObjetivoPlan;
  comidasPorDia: number;
  comidas: ComidaPlan[];
  indicaciones: string[];
}

export type ResultadoPlan = { ok: true; plan: PlanAlimentacion } | { ok: false; motivo: string };

export function comidasRecomendadas(d: Pick<DatosPlan, "objetivo" | "sexo" | "diasEjercicio">): { numero: number; razon: string } {
  const activa = (d.diasEjercicio ?? 0) >= 4;
  if (d.objetivo === "subir_peso") return { numero: 5, razon: "para subir de peso conviene repartir más comida en 5 momentos, sin forzarte en uno solo" };
  if (d.objetivo === "musculo") {
    return activa || d.sexo === "hombre"
      ? { numero: 5, razon: "para ganar músculo ayuda tener proteína repartida en 5 momentos del día" }
      : { numero: 4, razon: "para ganar músculo ayuda tener proteína repartida en 4 momentos del día" };
  }
  if (d.objetivo === "bajar_grasa") return { numero: 4, razon: "3 comidas y 1 colación ayudan a no llegar con demasiada hambre; no se trata de saltarte comidas" };
  return activa
    ? { numero: 4, razon: "como te mueves varios días, una colación te ayuda a mantener la energía" }
    : { numero: 3, razon: "para mantenerte, 3 comidas completas suelen ser suficientes" };
}

const TIEMPOS_POR_NUMERO: Record<number, TiempoComida[]> = {
  3: ["desayuno", "comida", "cena"],
  4: ["desayuno", "comida", "colacion_tarde", "cena"],
  5: ["desayuno", "colacion_manana", "comida", "colacion_tarde", "cena"],
};

const PORCIONES: Record<ObjetivoPlan, string[]> = {
  bajar_grasa: [
    "En comida y cena: medio plato de verduras, una palma de proteína (frijol, huevo, pollo, pescado) y un puño de arroz, tortilla o papa.",
    "Prefiere agua natural en lugar de refrescos y jugos. No te saltes comidas.",
  ],
  musculo: [
    "En cada comida: una a dos palmas de proteína (frijol, lentejas, huevo, pollo, pescado, queso) y dos puños de arroz, tortilla, avena o papa.",
    "Agrega verduras y come algo con proteína en las dos horas después de entrenar.",
  ],
  subir_peso: [
    "Sirve porciones un poco más grandes: dos puños de arroz, tortilla, avena o papa y una o dos palmas de proteína.",
    "Suma grasas saludables (aguacate, aceite vegetal, semillas) y toma el agua principalmente después de comer para no llenarte antes.",
  ],
  mantener: [
    "En comida y cena: la mitad del plato de verduras, una cuarta parte de proteína y una cuarta parte de cereal o tubérculo.",
    "Toma agua natural a lo largo del día.",
  ],
};

export function construirPlanAlimentacion(d: DatosPlan): ResultadoPlan {
  const imc = indiceMasa(d.estaturaCm, d.pesoKg);
  if (d.objetivo === "bajar_grasa" && imc !== null && imc < 18.5) {
    return {
      ok: false,
      motivo: "Con las medidas que registraste no es recomendable un plan para bajar grasa. Para cuidarte, consulta a un profesional de la salud o la nutrición. Si quieres, puedo armarte un plan para mantenerte o para subir de peso.",
    };
  }

  const recomendado = comidasRecomendadas(d);
  const numero = d.comidasPorDia && TIEMPOS_POR_NUMERO[d.comidasPorDia] ? d.comidasPorDia : recomendado.numero;
  const comidas: ComidaPlan[] = [];

  const opciones = (banco: Banco) => BANCO[banco].filter((x) => permitido(x, d.evitar));
  for (let dia = 1; dia <= 7; dia++) {
    TIEMPOS_POR_NUMERO[numero].forEach((tiempo, indice) => {
      const banco: Banco = tiempo === "colacion_manana" || tiempo === "colacion_tarde" ? "colacion" : tiempo;
      const lista = opciones(banco);
      if (lista.length === 0) return;
      // La colación de la tarde empieza en otro punto para no repetir la de la mañana.
      const desfase = tiempo === "colacion_tarde" ? Math.ceil(lista.length / 2) : 0;
      comidas.push({ dia_semana: dia, tiempo_comida: tiempo, descripcion: lista[(dia - 1 + desfase) % lista.length].texto, orden: indice + 1 });
    });
  }

  const indicaciones = [
    numero === recomendado.numero
      ? `${numero} comidas al día: ${recomendado.razon}.`
      : `Elegiste ${numero} comidas al día.`,
    ...PORCIONES[d.objetivo],
    "Las porciones se miden con tu propia mano; come según tu hambre y saciedad. No es necesario contar calorías.",
  ];
  if (d.grupoEdad === "60+") indicaciones.push("A partir de los 60 años conviene revisar tu alimentación con un profesional, sobre todo la proteína y la hidratación.");
  if (imc !== null && (imc < 18.5 || imc >= 35)) indicaciones.push("Con tus medidas te recomiendo acompañar este plan con un profesional de la salud o la nutrición.");
  if (!d.estaturaCm || !d.pesoKg) indicaciones.push("Si agregas tu estatura y peso en «Mis medidas», puedo cuidar mejor las recomendaciones.");
  indicaciones.push("Orientación general: no sustituye a un nutriólogo. Revisa los ingredientes si tienes alergias; ante alergias, enfermedades o embarazo consulta a un profesional.");

  return {
    ok: true,
    plan: {
      titulo: `Plan para ${etiquetaObjetivo(d.objetivo).toLowerCase()}`,
      objetivo: d.objetivo,
      comidasPorDia: numero,
      comidas,
      indicaciones,
    },
  };
}

// Propone otro platillo distinto para el mismo momento del día, respetando lo que la persona evita.
export function otroPlatillo(tiempo: TiempoComida, actual: string, evitar: Restriccion[]): string {
  const banco: Banco = tiempo === "colacion_manana" || tiempo === "colacion_tarde" ? "colacion" : tiempo;
  const lista = BANCO[banco].filter((x) => permitido(x, evitar)).map((x) => x.texto);
  if (lista.length === 0) return actual;
  return lista[(lista.indexOf(actual) + 1) % lista.length];
}
