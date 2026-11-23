// Ilustraciones vectoriales propias (sin imágenes externas): ligeras, sin derechos de autor
// y adaptables a cualquier tamaño de pantalla.

// Fondo decorativo de la portada: colinas suaves, sol y hojas.
export function FondoHero() {
  return (
    <svg className="fondo-svg" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="g-sol" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="1020" cy="140" r="220" fill="url(#g-sol)" />
      <circle cx="1020" cy="140" r="54" fill="#fde68a" opacity="0.85" />
      <path d="M0 520 C 200 440, 380 470, 560 520 S 900 600, 1200 480 L1200 700 L0 700 Z" fill="#ffffff" opacity="0.08" />
      <path d="M0 580 C 220 520, 420 560, 640 590 S 980 640, 1200 560 L1200 700 L0 700 Z" fill="#ffffff" opacity="0.1" />
      <g fill="#ffffff" opacity="0.1">
        <path d="M150 120c-30 44-70 58-70 104a52 52 0 0 0 104 0c0-46-34-60-34-104z" transform="rotate(-18 150 160)" />
        <path d="M330 60c-20 30-46 38-46 70a34 34 0 0 0 68 0c0-32-22-40-22-70z" transform="rotate(24 330 100)" />
        <path d="M880 430c-24 36-56 46-56 84a41 41 0 0 0 82 0c0-38-26-48-26-84z" transform="rotate(12 880 480)" />
      </g>
    </svg>
  );
}

// Adorno de hojas para los paneles de acceso y la bienvenida.
export function Hojas({ className = "decor" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round">
        <path d="M60 380C70 280 130 200 220 150" />
        <path d="M120 300c-40-10-66-34-76-70 40 0 70 16 86 44" />
        <path d="M150 250c-30-24-42-56-38-92 34 14 56 42 58 76" />
        <path d="M190 200c-8-34 6-68 36-90 14 32 8 66-14 94" />
        <path d="M260 150c30-8 60 0 84 24-22 24-54 30-88 20" />
        <path d="M120 300c30-28 70-34 106-22-16 32-50 48-90 40" />
      </g>
      <circle cx="320" cy="70" r="46" fill="#ffffff" opacity="0.35" />
    </svg>
  );
}
