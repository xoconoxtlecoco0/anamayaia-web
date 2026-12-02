import { DIAS_SEMANA } from "@/lib/dominio/constantes";
import type { FilaRutina } from "./tipos";

// Vista de la semana: qué toca cada día, con series, repeticiones y duración.
export function SemanaRutina({ detalles, duracion, hoy, accion }: {
  detalles: FilaRutina[];
  duracion: number | null;
  hoy: number;
  accion?: (dia: number) => React.ReactNode;
}) {
  const descanso = DIAS_SEMANA.map((_, i) => i + 1).filter((d) => !detalles.some((x) => x.dia_semana === d));
  return (
    <>
      <div className="semana-plan">
        {DIAS_SEMANA.map((nombre, i) => {
          const dia = i + 1;
          const items = detalles.filter((d) => d.dia_semana === dia).sort((a, b) => a.orden - b.orden);
          if (items.length === 0) return null;
          return (
            <section key={dia} className={`dia-plan ${dia === hoy ? "hoy" : ""}`} aria-label={nombre}>
              <header>
                <h3>{nombre}{dia === hoy && <span className="etiqueta">Hoy</span>}</h3>
                <span className="suave">{duracion ? `${duracion} min · ` : ""}{items.length} {items.length === 1 ? "ejercicio" : "ejercicios"}</span>
              </header>
              <ol>
                {items.map((d) => (
                  <li key={`${d.id_ejercicio}-${d.orden}`}>
                    <span>{d.nombre}</span>
                    <span className="suave">
                      {[d.series_objetivo ? `${d.series_objetivo} ${d.series_objetivo === 1 ? "serie" : "series"}` : null, d.repeticiones_objetivo].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ol>
              {accion?.(dia)}
            </section>
          );
        })}
      </div>
      {descanso.length > 0 && descanso.length < 7 && (
        <p className="ayuda">Descanso: {descanso.map((d) => DIAS_SEMANA[d - 1].toLowerCase()).join(", ")}.</p>
      )}
    </>
  );
}
