import Link from "next/link";
import { BotonesAcceso } from "@/components/BotonesAcceso";
import { Icono, Logo } from "@/components/Iconos";
import { FondoHero, Hojas } from "@/components/Ilustraciones";

// Portada pública de AnamayaIA: presenta la aplicación y lleva al registro, al ingreso o a la demostración.
export default function Portada() {
  return (
    <>
      <header className="portada-nav">
        <div className="interior">
          <Link className="marca" href="/"><Logo /> AnamayaIA</Link>
          <nav aria-label="Navegación de la portada">
            <Link className="boton boton-borde" href="/ingresar" style={{ margin: 0 }}>Ingresar</Link>
          </nav>
        </div>
      </header>

      <main id="contenido">
        <section className="hero" aria-labelledby="titulo-hero">
          <FondoHero />
          <div className="interior">
            <div>
              <span className="insignia"><Icono nombre="hoja" tam={16} /> Bienestar general para personas adultas</span>
              <h1 id="titulo-hero" style={{ marginTop: "1rem" }}>Muévete mejor, come con calma y crea <span>hábitos que duran</span>.</h1>
              <p className="lead">
                AnamayaIA reúne tus rutinas, tu alimentación y tus hábitos en un solo lugar, con un asistente de IA que responde con fuentes y
                respeta tus límites. Sin presiones y sin dietas.
              </p>
              <BotonesAcceso grande />
              <div className="insignias">
                <span className="insignia"><Icono nombre="candado" tam={14} /> Tus datos son tuyos</span>
                <span className="insignia"><Icono nombre="privacidad" tam={14} /> Solo para mayores de 18</span>
                <span className="insignia"><Icono nombre="check" tam={14} /> Gratis y de código abierto</span>
              </div>
            </div>

            <div className="maqueta" aria-hidden="true">
              <div className="vidrio a">
                <h3><Icono nombre="habitos" tam={18} /> Beber agua · últimos 7 días</h3>
                <div className="mini-semana">
                  <i style={{ height: "55%" }} /><i style={{ height: "80%" }} /><i className="vacio" /><i style={{ height: "100%" }} />
                  <i style={{ height: "70%" }} /><i style={{ height: "90%" }} /><i style={{ height: "60%" }} />
                </div>
                <small className="suave">Los días sin registro no cuentan como fallo.</small>
              </div>
              <div className="vidrio b">
                <h3><Icono nombre="rutinas" tam={18} /> Tu rutina de hoy</h3>
                <ul className="mini-lista">
                  <li><span className="ok"><Icono nombre="check" tam={16} /></span> Caminata · 15 min</li>
                  <li><span className="ok"><Icono nombre="check" tam={16} /></span> Sentadilla · 2 series</li>
                  <li><span className="ok"><Icono nombre="check" tam={16} /></span> Plancha · 2 series</li>
                </ul>
              </div>
              <div className="vidrio c">
                <h3><Icono nombre="asistente" tam={18} /> Asistente</h3>
                <div className="mini-burbuja">
                  Empieza con metas pequeñas y asócialas a algo que ya haces cada día.
                  <small>Basada en: Constancia en los hábitos</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="seccion" aria-labelledby="titulo-modulos">
          <div className="interior">
            <h2 id="titulo-modulos" className="titulo">Todo lo que necesitas para empezar</h2>
            <p className="subtitulo">Cuatro módulos pensados para acompañarte, sin complicaciones ni juicios.</p>
            <div className="caracteristicas">
              <article className="caracteristica">
                <div className="icono-caja"><Icono nombre="entrenamientos" tam={26} /></div>
                <h3>Ejercicio a tu medida</h3>
                <p className="suave">Cuéntanos tu tiempo y tu equipo y te proponemos un borrador de rutina que tú revisas y confirmas. Registra series, repeticiones y carga.</p>
              </article>
              <article className="caracteristica">
                <div className="icono-caja c2"><Icono nombre="alimentacion" tam={26} /></div>
                <h3>Alimentación consciente</h3>
                <p className="suave">Una bitácora sencilla para observar cómo comes. Sin conteo obligatorio de calorías y sin dietas restrictivas.</p>
              </article>
              <article className="caracteristica">
                <div className="icono-caja c3"><Icono nombre="habitos" tam={26} /></div>
                <h3>Hábitos que se quedan</h3>
                <p className="suave">Marca lo que hiciste y mira tu semana en una gráfica clara. Un día sin registro nunca se cuenta como incumplimiento.</p>
              </article>
              <article className="caracteristica">
                <div className="icono-caja c4"><Icono nombre="asistente" tam={26} /></div>
                <h3>Asistente con fuentes</h3>
                <p className="suave">Resuelve dudas de bienestar general y te dice si su respuesta se apoya en una fuente. No diagnostica ni receta.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="seccion banda" aria-labelledby="titulo-pasos">
          <div className="interior">
            <h2 id="titulo-pasos" className="titulo">Empieza en tres pasos</h2>
            <p className="subtitulo">En unos minutos tendrás tu espacio listo.</p>
            <div className="pasos">
              <div className="paso"><h3>Cuéntanos de ti</h3><p className="suave">Nueve preguntas sencillas, sin datos médicos.</p></div>
              <div className="paso"><h3>Elige tu ritmo</h3><p className="suave">Prepara una rutina, crea un hábito o pregunta al asistente.</p></div>
              <div className="paso"><h3>Registra y avanza</h3><p className="suave">Cada pequeño avance cuenta y se ve en tu resumen.</p></div>
            </div>
          </div>
        </section>

        <section className="seccion" aria-labelledby="titulo-confianza">
          <div className="interior">
            <h2 id="titulo-confianza" className="titulo">Pensada para cuidarte</h2>
            <p className="subtitulo">La seguridad y la privacidad son parte del diseño, no un añadido.</p>
            <div className="caracteristicas">
              <article className="caracteristica">
                <div className="icono-caja"><Icono nombre="privacidad" tam={26} /></div>
                <h3>Solo personas adultas</h3>
                <p className="suave">El registro está limitado a mayores de 18 años mientras no existan las protecciones para menores.</p>
              </article>
              <article className="caracteristica">
                <div className="icono-caja c2"><Icono nombre="candado" tam={26} /></div>
                <h3>Tus datos, bajo tu control</h3>
                <p className="suave">Cada persona solo ve lo suyo. Puedes descargar tu información o eliminar tu cuenta cuando quieras.</p>
              </article>
              <article className="caracteristica">
                <div className="icono-caja c3"><Icono nombre="destello" tam={26} /></div>
                <h3>IA con límites claros</h3>
                <p className="suave">La IA es opcional, no escribe tus datos por su cuenta y rechaza consultas clínicas o de riesgo.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="seccion" style={{ paddingTop: 0 }}>
          <div className="interior">
            <div className="cta-final">
              <h2>¿Listo para dar el primer paso?</h2>
              <p>Crea tu cuenta gratis o explora la aplicación ahora mismo con el usuario de invitado.</p>
              <BotonesAcceso grande />
              <Hojas className="decor" />
            </div>
          </div>
        </section>
      </main>

      <footer className="pie">
        <p>AnamayaIA ofrece orientación de bienestar general. No diagnostica ni sustituye la atención de profesionales de la salud.</p>
        <p>Proyecto académico del TecNM San Juan del Río · <Link href="/aviso-de-privacidad">Aviso de privacidad</Link></p>
      </footer>
    </>
  );
}
