// Guarda en GitHub los dos secretos del respaldo, sin mostrarlos en pantalla ni dejarlos en archivos.
// Lo ejecuta una persona del equipo en su propia terminal:
//   node scripts/respaldo/guardar-secretos.mjs
// Pide SOLO la contraseña de la base de datos; la cadena de conexión la arma el script.

import { spawnSync } from "node:child_process";
import { randomInt } from "node:crypto";
import readline from "node:readline";

const REPO = "xoconoxtlecoco0/anamayaia-web";
const USUARIO = "postgres.bzlxfftoviowmvkowfvr";
const SERVIDOR = "aws-1-us-east-2.pooler.supabase.com:5432"; // Session pooler

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let oculto = false;
const escribirOriginal = rl._writeToOutput.bind(rl);
rl._writeToOutput = (texto) => { if (!oculto) escribirOriginal(texto); };

function preguntar(texto, esSecreto = false) {
  return new Promise((resolver) => {
    rl.question(texto, (respuesta) => {
      if (esSecreto) { oculto = false; process.stdout.write("\n"); }
      resolver(respuesta);
    });
    if (esSecreto) oculto = true;
  });
}

function guardar(nombre, valor) {
  // El valor viaja por la entrada estándar, no como argumento visible.
  const r = spawnSync("gh", ["secret", "set", nombre, "-R", REPO], { input: valor, encoding: "utf8" });
  if (r.status !== 0) {
    console.error(`No se pudo guardar ${nombre}: ${r.stderr || r.error?.message}`);
    console.error("Si dice que no has iniciado sesión, ejecuta: gh auth login");
    process.exit(1);
  }
  console.log(`✓ ${nombre} guardado.`);
}

console.log("Asistente del respaldo de AnamayaIA\n");
console.log("Pega SOLO la contraseña de la base de datos (no la cadena postgresql://). No se verá al pegarla.");
const clave = (await preguntar("Contraseña y Enter: ", true)).trim();

if (!clave) { console.error("No se recibió ninguna contraseña."); process.exit(1); }
if (clave.startsWith("postgres")) { console.error("Eso parece la cadena completa. Pega solo la contraseña."); process.exit(1); }
if (/[[\]\s]/.test(clave)) { console.error("La contraseña trae corchetes o espacios. Pega solo la contraseña."); process.exit(1); }
console.log(`Recibidos ${clave.length} caracteres.`);
if ((await preguntar("¿Es la longitud correcta? (s/n): ")).trim().toLowerCase() !== "s") {
  console.log("No se guardó nada. Vuelve a ejecutar el asistente.");
  process.exit(1);
}
guardar("SUPABASE_DB_URL", `postgresql://${USUARIO}:${encodeURIComponent(clave)}@${SERVIDOR}/postgres`);

const nueva = (await preguntar("\n¿Crear una frase de cifrado nueva? (s/n): ")).trim().toLowerCase() === "s";
if (nueva) {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const frase = Array.from({ length: 32 }, () => letras[randomInt(letras.length)]).join("");
  guardar("RESPALDO_CLAVE", frase);
  const copia = spawnSync("clip", [], { input: frase });
  if (copia.status === 0) {
    console.log("\nLa frase de cifrado está en tu portapapeles.");
    console.log("Pégala AHORA en un lugar privado (gestor de contraseñas o nota segura). Sin ella el respaldo no se puede abrir.");
  } else {
    console.log(`\nGuarda esta frase en un lugar privado y no la compartas:\n${frase}`);
  }
}
console.log("\nListo.");
rl.close();
