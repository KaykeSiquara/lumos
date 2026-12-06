"use client";

import { usePathname } from "next/navigation";
import { HTML_LANG, LOCALE_NAME, pick, swapLocale, type Locale } from "@/i18n/locales";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./prefs.module.css";

/** The theme and the language, at the top of every page. */
export function Prefs({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const other: Locale = locale === "pt" ? "en" : "pt";
  const t = pick(locale);
  return (
    <div className={styles.prefs}>
      <ThemeToggle label={t("Tema", "Theme")} light={t("Tema claro", "Light theme")} dark={t("Tema escuro", "Dark theme")} />
      {/* A plain <a>: the root layout changes with the language, so the page loads whole. */}
      <a
        href={swapLocale(pathname, other)}
        hrefLang={HTML_LANG[other]}
        lang={HTML_LANG[other]}
        className={styles.lang}
        onClick={() => {
          document.cookie = `lang=${other}; path=/; max-age=31536000; samesite=lax`;
        }}
      >
        {LOCALE_NAME[other]}
      </a>
    </div>
  );
}
