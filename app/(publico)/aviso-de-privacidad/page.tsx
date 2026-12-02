import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Aviso de privacidad" };

// Aviso de privacidad simplificado del prototipo académico. Debe ser revisado por la persona
// responsable de la parte legal antes de cualquier uso fuera del proyecto escolar.
export default function AvisoPrivacidad() {
  return (
    <main id="contenido" className="contenedor">
      <p><Link href="/registro">← Volver</Link></p>
      <h1>Aviso de privacidad</h1>
      <p className="suave">Prototipo académico del TecNM San Juan del Río. Versión 2026-11-v1.</p>
      <h2>Qué datos guardamos</h2>
      <p>
        Tu correo, tu rango de edad (nunca tu fecha de nacimiento), las respuestas de tu evaluación inicial y lo que decidas registrar:
        rutinas, entrenamientos, planes de alimentación, comidas y hábitos. De forma opcional puedes registrar tu sexo, estatura y peso para que las recomendaciones se adapten a ti: son datos de salud, solo tú los ves y puedes borrarlos cuando quieras. No solicitamos diagnósticos ni datos clínicos.
      </p>
      <h2>Para qué los usamos</h2>
      <p>Únicamente para mostrarte tu información y personalizar la orientación de bienestar general. No vendemos ni compartimos tus datos.</p>
      <h2>Asistente de IA (opcional)</h2>
      <p>
        El asistente solo funciona si lo activas en el Centro de privacidad. Al usarlo, el texto de tu pregunta se envía al proveedor de IA
        configurado por el equipo (por ejemplo, un modelo local o un servicio con nivel gratuito). No se envían tu correo ni tus registros personales.
        Puedes retirar tu consentimiento cuando quieras.
      </p>
      <h2>Tus derechos</h2>
      <p>Desde el Centro de privacidad puedes exportar una copia de tus datos y eliminar tu cuenta con todos tus registros.</p>
      <h2>Límites</h2>
      <p>AnamayaIA ofrece orientación general y no sustituye la atención de profesionales de la salud. Es solo para personas de 18 años o más.</p>
    </main>
  );
}
