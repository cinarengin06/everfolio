import { use as registerPlugin } from "i18next";
import { initReactI18next } from "react-i18next";
const tr = {
  title: "Çocuğunun Yaşam Yolculuğu Tek Bir Yerde",
  body: "Çocuğunuzun ilklerini, anılarını ve çalışmalarını aile arşivinizde biriktirin.",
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
  title: "Your child’s journey in one place",
  body: "Keep your child’s firsts, memories and projects in your private family archive.",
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
void registerPlugin(initReactI18next).init({
  lng: "tr",
  fallbackLng: "en",
  resources: { tr: { translation: tr }, en: { translation: en } },
  interpolation: { escapeValue: false },
});
