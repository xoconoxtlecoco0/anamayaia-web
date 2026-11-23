import Link from "next/link";
import { Icono, Logo } from "@/components/Iconos";
import { Hojas } from "@/components/Ilustraciones";

// Marco de las pantallas de acceso: panel de bienvenida a la izquierda y formulario a la derecha.
export function PlantillaAuth({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-lado">
        <Link className="marca" href="/"><Logo /> AnamayaIA</Link>
        <div>
          <h2>Pequeños pasos, cambios que se quedan.</h2>
          <p>Ejercicio, alimentación y hábitos en un solo lugar, con un asistente que te orienta sin sustituir a tus profesionales de la salud.</p>
          <ul>
            <li><span className="circulo"><Icono nombre="entrenamientos" /></span> Rutinas y registros a tu ritmo</li>
            <li><span className="circulo"><Icono nombre="habitos" /></span> Constancia sin juicios ni culpas</li>
            <li><span className="circulo"><Icono nombre="candado" /></span> Tus datos son tuyos</li>
          </ul>
        </div>
        <p className="suave" style={{ color: "rgba(255,255,255,0.75)", fontSize: "0.85rem", margin: 0 }}>Proyecto académico · TecNM San Juan del Río</p>
        <Hojas />
      </aside>
      <main id="contenido" className="auth-form">
        <div className="tarjeta">{children}</div>
      </main>
    </div>
  );
}
