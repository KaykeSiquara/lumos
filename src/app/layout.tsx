import type { Metadata, Viewport } from "next";
import "@kaykesiquara/s-system/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lumos",
  description: "Assistente visual para pessoas cegas ou com baixa visão: descreve a cena, lê textos e responde perguntas sobre a foto.",
  applicationName: "Lumos",
  appleWebApp: { capable: true, title: "Lumos", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Never block zoom: people with low vision depend on it.
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d12" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body className="ss-root">{children}</body>
    </html>
  );
}
