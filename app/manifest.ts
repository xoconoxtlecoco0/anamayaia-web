import type { MetadataRoute } from "next";

// Manifiesto de la PWA: permite instalar la aplicación desde el navegador del teléfono.
export default function manifiesto(): MetadataRoute.Manifest {
  return {
    name: "AnamayaIA",
    short_name: "AnamayaIA",
    description: "Ejercicio, alimentación y hábitos con apoyo de IA",
    start_url: "/inicio",
    display: "standalone",
    background_color: "#f6f5f1",
    theme_color: "#1f6b57",
    lang: "es",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icono.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
