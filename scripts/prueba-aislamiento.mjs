// Prueba de aislamiento entre dos cuentas reales (RNF de seguridad: un usuario no puede ver ni tocar los datos del otro).
//
// Uso (cada persona escribe sus propias contraseñas; este script nunca las guarda):
//   1. Crea DOS cuentas de prueba en la aplicación, confirma sus correos y completa la evaluación inicial en cada una.
//   2. Ejecuta, por ejemplo en PowerShell:
//        $env:CUENTA_A_CORREO="a@ejemplo.com"; $env:CUENTA_A_CLAVE="..."
//        $env:CUENTA_B_CORREO="b@ejemplo.com"; $env:CUENTA_B_CLAVE="..."
//        npm run qa:aislamiento
//   3. Al terminar, el script borra todo lo que creó. Después puedes eliminar las cuentas desde Privacidad.
//
// Variables opcionales: APP_URL (por defecto la de producción), NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
// (si no existen se leen de .env.local). Con --ensayo se usa la misma cuenta como A y B solo para comprobar que el script corre.

import { readFileSync, existsSync } from "node:fs";

const ENSAYO = process.argv.includes("--ensayo");
const APP = process.env.APP_URL || "https://anamayaia-web.vercel.app";

function leerEnv() {
  const env = { ...process.env };
  if (existsSync(".env.local")) {
    for (const linea of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const m = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in env)) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return env;
}
const env = leerEnv();
const SUPABASE = env.NEXT_PUBLIC_SUPABASE_URL;
const CLAVE = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!SUPABASE || !CLAVE) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (.env.local)."); process.exit(2); }
for (const v of ["CUENTA_A_CORREO", "CUENTA_A_CLAVE", "CUENTA_B_CORREO", "CUENTA_B_CLAVE"]) {
  if (!env[v]) { console.error(`Falta la variable ${v}. Lee las instrucciones al inicio de scripts/prueba-aislamiento.mjs.`); process.exit(2); }
}

async function llamar(token, ruta, metodo = "GET", cuerpo, extra = {}) {
  const cab = { apikey: CLAVE, "Content-Type": "application/json", Prefer: "return=representation", ...extra };
  if (token) cab.Authorization = "Bearer " + token;
  const r = await fetch(SUPABASE + ruta, { method: metodo, headers: cab, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const texto = await r.text();
  let datos = null;
  try { datos = texto ? JSON.parse(texto) : null; } catch { datos = texto; }
  return { estado: r.status, datos };
}
async function entrar(correo, clave) {
  const r = await llamar(null, "/auth/v1/token?grant_type=password", "POST", { email: correo, password: clave });
  if (r.estado !== 200) throw new Error(`No se pudo iniciar sesión con ${correo}: ${r.datos?.msg || r.datos?.error_description || r.estado}`);
  return { token: r.datos.access_token, id: r.datos.user.id, correo };
}

let fallos = 0;
const ok = (c, msg, detalle = "") => { if (!c) fallos++; console.log(`${c ? "OK   " : "FALLA"} ${msg}${detalle ? " | " + detalle : ""}`); };

const A = await entrar(env.CUENTA_A_CORREO, env.CUENTA_A_CLAVE);
const B = await entrar(env.CUENTA_B_CORREO, env.CUENTA_B_CLAVE);
if (A.id === B.id && !ENSAYO) { console.error("Las cuentas A y B son la misma. Usa dos cuentas distintas."); process.exit(2); }
console.log(`Cuenta A: ${A.id.slice(0, 8)}…  Cuenta B: ${B.id.slice(0, 8)}…${ENSAYO ? "  (ENSAYO: misma cuenta, se omiten las pruebas cruzadas)" : ""}\n`);
for (const c of [A, B]) {
  const p = await llamar(c.token, `/rest/v1/perfiles_usuario?select=id_usuario&id_usuario=eq.${c.id}`);
  if (!p.datos?.length) { console.error(`La cuenta ${c.correo} no tiene perfil: completa primero la evaluación inicial.`); process.exit(2); }
}
const cat = (await llamar(A.token, "/rest/v1/catalogo_ejercicios?select=id_ejercicio&limit=3")).datos;
const etiqueta = "QA-aislamiento-" + Date.now();
const creados = { A: [], B: [] }; // [tabla, columna, id]

async function crearDatos(c, letra) {
  const m = (tabla, col, fila) => llamar(c.token, `/rest/v1/${tabla}`, "POST", fila).then((r) => {
    if (r.estado !== 201) throw new Error(`${letra}: no se pudo crear en ${tabla} (${r.estado} ${JSON.stringify(r.datos)})`);
    creados[letra].push([tabla, col, r.datos[0][col]]);
    return r.datos[0];
  });
  const datos = { rutinas: [] };
  datos.habito = await m("habitos", "id_habito", { id_usuario: c.id, nombre: `${etiqueta}-${letra}`, tipo_medicion: "check" });
  // Varias rutinas (con detalle) para cada cuenta
  for (let i = 1; i <= 3; i++) {
    const r = await m("rutinas", "id_rutina", { id_usuario: c.id, titulo: `${etiqueta}-${letra}-${i}`, descripcion: "prueba" });
    await m("rutina_detalles", "id_detalle", { id_rutina: r.id_rutina, id_ejercicio: cat[0].id_ejercicio, dia_semana: i, orden: 1, series_objetivo: 3, repeticiones_objetivo: "10" });
    datos.rutinas.push(r);
  }
  datos.sesion = await m("sesiones_ejercicio", "id_sesion", { id_usuario: c.id, titulo: `${etiqueta}-${letra}`, duracion_min: 20 });
  datos.comida = await m("registros_alimentacion", "id_registro", { id_usuario: c.id, descripcion: `${etiqueta}-${letra}` });
  datos.medida = await m("medidas_corporales", "id_medida", { id_usuario: c.id, peso_kg: 70, estatura_cm: 170 });
  datos.conv = await m("conversaciones", "id_conversacion", { id_usuario: c.id, titulo: `${etiqueta}-${letra}` });
  return datos;
}

let dA, dB;
try {
  [dA, dB] = await Promise.all([crearDatos(A, "A"), crearDatos(B, "B")]);
  ok(true, "Cada cuenta creó a la vez 1 hábito, 3 rutinas con detalle, 1 entrenamiento, 1 comida, 1 medida y 1 conversación");

  const propias = async (c, letra) => {
    const r = (await llamar(c.token, `/rest/v1/rutinas?select=id_rutina,titulo&titulo=like.${etiqueta}*`)).datos;
    return r.filter((x) => x.titulo.includes(`-${letra}-`));
  };
  ok((await propias(A, "A")).length === 3 && (await propias(B, "B")).length === 3, "Cada cuenta ve sus 3 rutinas");

  if (!ENSAYO) {
    const ajenasA = (await llamar(A.token, `/rest/v1/rutinas?select=titulo&titulo=like.${etiqueta}-B*`)).datos;
    const ajenasB = (await llamar(B.token, `/rest/v1/rutinas?select=titulo&titulo=like.${etiqueta}-A*`)).datos;
    ok(ajenasA.length === 0 && ajenasB.length === 0, "Ninguna cuenta ve las rutinas de la otra");

    // Revisión general: todas las filas visibles pertenecen a quien consulta
    const tablas = ["perfiles_usuario", "evaluaciones_iniciales", "preferencias_usuario", "rutinas", "sesiones_ejercicio", "planes_alimentarios",
      "registros_alimentacion", "habitos", "recordatorios", "consentimientos", "conversaciones", "memorias_ia", "solicitudes_privacidad", "medidas_corporales", "propuestas_ia", "auditoria_eventos"];
    for (const [c, letra] of [[A, "A"], [B, "B"]]) {
      let ajenas = 0;
      for (const t of tablas) {
        const r = await llamar(c.token, `/rest/v1/${t}?select=*&limit=1000`);
        if (Array.isArray(r.datos)) ajenas += r.datos.filter((f) => [f.id_usuario, f.actor_id].some((v) => v && v !== c.id)).length;
      }
      ok(ajenas === 0, `Al leer ${tablas.length} tablas, ${letra} no ve filas con dueño distinto`);
    }
    // Tablas hijas: solo cuelgan de filas propias
    const detB = (await llamar(B.token, "/rest/v1/rutina_detalles?select=id_rutina&limit=1000")).datos;
    const misRutB = new Set((await llamar(B.token, "/rest/v1/rutinas?select=id_rutina")).datos.map((r) => r.id_rutina));
    ok(detB.every((d) => misRutB.has(d.id_rutina)), "B solo ve detalles de sus propias rutinas");

    // Acceso directo por identificador a datos ajenos
    const pruebas = [["rutinas", "id_rutina", dA.rutinas[0].id_rutina], ["habitos", "id_habito", dA.habito.id_habito], ["sesiones_ejercicio", "id_sesion", dA.sesion.id_sesion],
      ["registros_alimentacion", "id_registro", dA.comida.id_registro], ["medidas_corporales", "id_medida", dA.medida.id_medida], ["conversaciones", "id_conversacion", dA.conv.id_conversacion]];
    for (const [t, col, id] of pruebas) {
      const r = await llamar(B.token, `/rest/v1/${t}?select=*&${col}=eq.${id}`);
      ok(Array.isArray(r.datos) && r.datos.length === 0, `B no puede leer por id un registro de A en ${t}`);
    }
    const anon = await llamar(null, `/rest/v1/rutinas?select=*&id_rutina=eq.${dA.rutinas[0].id_rutina}`);
    ok(Array.isArray(anon.datos) ? anon.datos.length === 0 : anon.estado >= 400, "Sin sesión tampoco se puede leer una rutina de A");

    // Modificar o borrar datos ajenos
    const pat = await llamar(B.token, `/rest/v1/rutinas?id_rutina=eq.${dA.rutinas[0].id_rutina}`, "PATCH", { titulo: "HACKEADA" });
    const del = await llamar(B.token, `/rest/v1/habitos?id_habito=eq.${dA.habito.id_habito}`, "DELETE");
    ok(Array.isArray(pat.datos) && pat.datos.length === 0, "B no puede modificar una rutina de A");
    ok(Array.isArray(del.datos) && del.datos.length === 0, "B no puede borrar un hábito de A");
    const intacto = (await llamar(A.token, `/rest/v1/rutinas?select=titulo&id_rutina=eq.${dA.rutinas[0].id_rutina}`)).datos;
    ok(intacto[0]?.titulo === `${etiqueta}-A-1`, "Los datos de A siguen intactos tras los intentos de B");

    // Escribir como otra persona o colgar datos de filas ajenas
    const i1 = await llamar(B.token, "/rest/v1/habitos", "POST", { id_usuario: A.id, nombre: "intruso", tipo_medicion: "check" });
    const i2 = await llamar(B.token, "/rest/v1/rutina_detalles", "POST", { id_rutina: dA.rutinas[0].id_rutina, id_ejercicio: cat[0].id_ejercicio, dia_semana: 1, orden: 9 });
    const i3 = await llamar(B.token, "/rest/v1/registros_habitos", "POST", { id_habito: dA.habito.id_habito, fecha: new Date().toISOString().slice(0, 10), estado: "realizado" });
    ok(i1.estado === 403 || i1.estado === 401, "B no puede crear un hábito a nombre de A", `http ${i1.estado}`);
    ok(i2.estado >= 400, "B no puede agregar ejercicios a una rutina de A", `http ${i2.estado}`);
    ok(i3.estado >= 400, "B no puede registrar avances en un hábito de A", `http ${i3.estado}`);

    // El asistente no abre conversaciones ajenas
    const chat = await fetch(APP + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + B.token }, body: JSON.stringify({ mensaje: "hola", id_conversacion: dA.conv.id_conversacion }) });
    ok(chat.status === 404, "El asistente de B rechaza la conversación de A", `http ${chat.status}`);
  }
} catch (e) {
  fallos++;
  console.error("FALLA al preparar o ejecutar la prueba:", e.message);
} finally {
  // Limpieza: cada cuenta borra solo lo que creó este script
  for (const [letra, c] of [["A", A], ["B", B]]) {
    for (const [tabla, col, id] of [...creados[letra]].reverse()) await llamar(c.token, `/rest/v1/${tabla}?${col}=eq.${id}`, "DELETE").catch(() => null);
  }
  console.log("\nLimpieza hecha: los datos de prueba fueron borrados.");
}
console.log(fallos === 0 ? "\nRESULTADO: todo correcto." : `\nRESULTADO: ${fallos} comprobación(es) con problema.`);
process.exit(fallos === 0 ? 0 : 1);
