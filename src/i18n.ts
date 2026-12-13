import { use as registerPlugin } from "i18next";
import { initReactI18next } from "react-i18next";
const tr = {
  title: "Her adımın bir hikâyesi var.",
  body: "Çocuğunuzun okul anılarını ve çalışmalarını aile arşivinizde saklayın.",
  email: "Veli e-posta adresi",
  send: "Giriş kodu gönder",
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
  title: "Every step has a story.",
  body: "Keep school memories and projects in your private family archive.",
  email: "Parent email address",
  send: "Send sign-in code",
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
void registerPlugin(initReactI18next).init({
  lng: "tr",
  fallbackLng: "en",
  resources: { tr: { translation: tr }, en: { translation: en } },
  interpolation: { escapeValue: false },
});
