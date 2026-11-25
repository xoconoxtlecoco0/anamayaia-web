"use client";

import { useState } from "react";
import { urlEnYoutube, urlIncrustada, type RecursoVideo } from "@/lib/dominio/recursos";
import { Icono } from "@/components/Iconos";

// Tarjeta de video de la biblioteca curada. No se carga nada de YouTube hasta que la persona pulsa
// «Reproducir» (privacidad) y se usa el dominio sin cookies de seguimiento.
export function VideoRecurso({ recurso }: { recurso: RecursoVideo }) {
  const [activo, setActivo] = useState(false);
  return (
    <figure className="video-card">
      {activo ? (
        <div className="video-marco">
          <iframe
            src={urlIncrustada(recurso.id_externo)}
            title={recurso.titulo}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <button type="button" className="video-portada" onClick={() => setActivo(true)} aria-label={`Reproducir el video: ${recurso.titulo}`}>
          <span className="video-play" aria-hidden="true"><Icono nombre="flecha" tam={26} /></span>
          <span className="video-etiqueta">Video recomendado</span>
        </button>
      )}
      <figcaption>
        <strong>{recurso.titulo}</strong>
        <span className="suave"> · {recurso.canal}</span>
        <br />
        <a href={urlEnYoutube(recurso.id_externo)} target="_blank" rel="noopener noreferrer" className="ayuda">Abrir en YouTube</a>
        <span className="ayuda"> · Video externo, pendiente de revisión profesional.</span>
      </figcaption>
    </figure>
  );
}
