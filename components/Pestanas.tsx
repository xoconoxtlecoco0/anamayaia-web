// Pestañas sencillas para dividir una sección sin cambiar de página.
export function Pestanas<T extends string>({ opciones, activa, onCambiar, etiqueta }: {
  opciones: { valor: T; etiqueta: string }[];
  activa: T;
  onCambiar: (valor: T) => void;
  etiqueta: string;
}) {
  return (
    <div className="pestanas" role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button key={o.valor} type="button" aria-pressed={activa === o.valor} onClick={() => onCambiar(o.valor)}>{o.etiqueta}</button>
      ))}
    </div>
  );
}
