import { use as registerPlugin } from "i18next";
import { initReactI18next } from "react-i18next";
const tr = {
  title: "Her adımın bir hikâyesi var.",
  body: "Çocuğunuzun okul anılarını ve çalışmalarını aile arşivinizde saklayın.",
  mailLimit:
    "E-posta gönderim sınırına ulaşıldı. Yeni bağlantı gönderilmedi. Bir süre sonra tekrar deneyin veya demoyu açın.",
  slowDown: "Çok sık deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.",
  invalidInput: "E-posta adresini veya doğrulama kodunu kontrol edin.",
  email: "Veli e-posta adresi",
  sendLink: "Giriş bağlantısı gönder",
  checkLink:
    "{{email}} adresine bir bağlantı gönderdik. En son e-postadaki bağlantıyı bu telefonda açın. Giriş yeni sekmede tamamlanacak.",
  retryLink: "Yeniden gönder veya adresi değiştir",
  expired: "Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.",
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
  mailLimit:
    "Email limit reached. No new link was sent. Try later or open the demo.",
  slowDown: "Too many attempts. Please wait before trying again.",
  invalidInput: "Check the email address or verification code.",
  email: "Parent email address",
  sendLink: "Send sign-in link",
  checkLink:
    "We sent a link to {{email}}. Open the latest email link on this phone to sign in in a new tab.",
  retryLink: "Resend or change email",
  expired: "This link is invalid or expired. Request a new link.",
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
