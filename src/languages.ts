import { translations } from "./translations";
import { getI18n } from "react-i18next";
export const languages: Record<string, string> = {
  tr: "Türkçe",
  en: "English",
  de: "Deutsch",
  it: "Italiano",
  es: "Español",
  ar: "العربية",
  ru: "Русский",
};
const columns: Record<string, number> = { de: 0, it: 1, es: 2, ar: 3, ru: 4 };
export function currentLanguage() {
  return getI18n()?.language ?? "tr";
}
export function word(lang: string, tr: string, en: string) {
  if (lang === "tr") return tr;
  if (lang === "en") return en;
  const value = translations[en.trim().toLowerCase()]?.[columns[lang]];
  return value ? en.replace(/\S[\s\S]*\S|\S/, () => value) : en;
}
export function localize(tr: string, en: string) {
  return word(currentLanguage(), tr, en);
}
export function dateLocale(english = "en-US") {
  const language = currentLanguage();
  return language === "tr" ? "tr-TR" : language === "en" ? english : language;
}
