import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lumos",
    short_name: "Lumos",
    description: "Descreve a cena, lê textos e responde perguntas sobre a foto.",
    lang: "pt-BR",
    // Opened from the home screen, it goes straight to the app.
    start_url: "/demo",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
