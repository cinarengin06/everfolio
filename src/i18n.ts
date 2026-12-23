import { languages, word } from "./languages";
import * as secure from "expo-secure-store";
import { Platform } from "react-native";
import { use as registerPlugin } from "i18next";
import { initReactI18next } from "react-i18next";
const tr = {
  title: "E-posta ile giriş yap",
  body: "E-posta adresine 6 haneli bir kod göndereceğiz. İlk kez giriş yapıyorsan hesabın bu kodla oluşturulur.",
  mailLimit:
    "E-posta gönderim sınırına ulaşıldı. Yeni e-posta gönderilmedi. Bir süre sonra tekrar deneyin veya demoyu açın.",
  slowDown: "Çok sık deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.",
  invalidInput: "E-posta adresini veya doğrulama kodunu kontrol edin.",
  email: "Veli e-posta adresi",
  sendLink: "Giriş e-postası gönder",
  checkLink: "{{email}} adresine gelen son 6 haneli kodu girin.",
  resend: "Yeniden gönder",
  expired: "Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.",
  send: "Doğrulama kodu gönder",
  verify: "Giriş yap",
  code: "E-postanıza gelen kod",
  back: "E-posta adresini değiştir",
  missing: "Giriş için Supabase bağlantısı kurulmalı.",
  error: "İşlem tamamlanamadı. Bilgilerinizi ve bağlantınızı kontrol edin.",
  home: "Aile arşiviniz",
  empty: "Henüz bir öğrenci eklenmedi.",
  exit: "Çıkış yap",
  loading: "Oturum kontrol ediliyor…",
};
const en: Record<keyof typeof tr, string> = {
  title: "Sign in with email",
  body: "We’ll send a six-digit code. If you’re new, entering it creates your account.",
  mailLimit:
    "Email limit reached. No new email was sent. Try later or open the demo.",
  slowDown: "Too many attempts. Please wait before trying again.",
  invalidInput: "Check the email address or verification code.",
  email: "Parent email address",
  sendLink: "Send sign-in email",
  checkLink: "Enter the latest 6-digit code sent to {{email}}.",
  resend: "Resend",
  expired: "This link is invalid or expired. Request a new link.",
  send: "Send verification code",
  verify: "Sign in",
  code: "Code from your email",
  back: "Change email address",
  missing: "Connect Supabase to enable sign-in.",
  error: "Unable to continue. Check your details and connection.",
  home: "Your family archive",
  empty: "No students added yet.",
  exit: "Sign out",
  loading: "Checking session…",
};
const i18n = registerPlugin(initReactI18next);
const initialized = i18n.init({
  lng: "tr",
  fallbackLng: "en",
  resources: Object.fromEntries(
    Object.keys(languages).map((lang) => [
      lang,
      {
        translation: Object.fromEntries(
          Object.entries(en).map(([k, v]) => [
            k,
            word(lang, tr[k as keyof typeof tr], v),
          ]),
        ),
      },
    ]),
  ),
  interpolation: { escapeValue: false },
});

const languageKey = "everfolio.language";
export const restoreLanguage = initialized.then(async () => {
  try {
    const saved =
      Platform.OS === "web"
        ? localStorage.getItem(languageKey)
        : await secure.getItemAsync(languageKey);
    if (saved && Object.prototype.hasOwnProperty.call(languages, saved))
      await i18n.changeLanguage(saved);
  } catch {
    /* Default to Turkish when local preferences are unavailable. */
  }
  i18n.on("languageChanged", (lang) => {
    if (Platform.OS === "web") {
      try {
        localStorage.setItem(languageKey, lang);
      } catch {}
    } else void secure.setItemAsync(languageKey, lang).catch(() => {});
  });
  return i18n.language;
});
