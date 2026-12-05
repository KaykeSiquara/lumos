import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";
import "@kaykesiquara/s-system/styles.css";
import "../globals.css";
import { hasLocale, HTML_LANG, LOCALES, pick } from "@/i18n/locales";
import { THEME_SCRIPT } from "@/ui/ThemeToggle";

// Made for low vision: letters that are hard to confuse (Il1, O0, rn/m).
// Self-hosted at build time, so opening the page sends nothing to Google.
const font = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = pick(lang);
  return {
    title: "Lumos",
    description: t(
      "Assistente visual para pessoas cegas ou com baixa visão: descreve a cena, lê textos e responde perguntas sobre a foto.",
      "A visual assistant for blind and low-vision people: it describes the scene, reads text and answers questions about the photo.",
    ),
    applicationName: "Lumos",
    appleWebApp: { capable: true, title: "Lumos", statusBarStyle: "default" },
    alternates: { languages: { "pt-BR": "/pt", en: "/en" } },
  };
}

export const viewport: Viewport = {
  // Never block zoom: people with low vision depend on it.
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f1" },
    { media: "(prefers-color-scheme: dark)", color: "#12100c" },
  ],
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    // The theme script sets data-ss-theme before React hydrates; the settings set data-contrast.
    <html lang={HTML_LANG[lang]} className={font.variable} suppressHydrationWarning>
      <body className="ss-root">
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        {children}
      </body>
    </html>
  );
}
