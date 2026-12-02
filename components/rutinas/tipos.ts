export interface Ejercicio {
  id_ejercicio: string;
  nombre: string;
  grupo: string | null;
  equipo: string | null;
  nivel: string | null;
}

export interface FilaRutina {
  id_ejercicio: string;
  nombre: string;
  dia_semana: number;
  orden: number;
  series_objetivo: number | null;
  repeticiones_objetivo: string | null;
}

export interface RutinaEditable {
  id_rutina?: string;
  titulo: string;
  descripcion: string;
  objetivo: string | null;
  duracion_min: number | null;
  detalles: FilaRutina[];
}
