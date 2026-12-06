import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import Script from "next/script";
import "@kaykesiquara/s-system/styles.css";
import "../globals.css";
import { THEME_SCRIPT } from "@/ui/ThemeToggle";

const font = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Lumos",
  description: "Escolha o idioma · Choose your language",
  robots: { index: false },
};

/** Its own root layout: the choice comes before either language's site. */
export default function LanguageLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={font.variable} suppressHydrationWarning>
      <body className="ss-root">
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        {children}
      </body>
    </html>
  );
}
