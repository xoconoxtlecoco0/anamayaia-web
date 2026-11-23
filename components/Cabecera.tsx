// Encabezado de las pantallas públicas.
import Link from "next/link";

export function CabeceraPublica() {
  return (
    <p>
      <Link className="marca" href="/">
        AnamayaIA
      </Link>
    </p>
  );
}
