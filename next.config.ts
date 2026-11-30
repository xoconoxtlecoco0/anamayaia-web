import type { NextConfig } from "next";

// Configuración de Next.js. Se añaden cabeceras de seguridad básicas.
const configuracion: NextConfig = {
  reactStrictMode: true,
  // Evita que Next.js tome otro package-lock.json de una carpeta superior como raíz del proyecto.
  turbopack: { root: __dirname },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Política de contenido sin restringir scripts (Next.js los inserta en línea): impide incrustar la app en otros
          // sitios, objetos externos y formularios hacia otros dominios, y limita los iframes a YouTube sin cookies.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-src https://www.youtube-nocookie.com" },
        ],
      },
    ];
  },
};

export default configuracion;
