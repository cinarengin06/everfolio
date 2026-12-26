import { localize as l } from "./languages";
import { ProfileRow } from "./ProfileMenu";

import Trash from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { Linking, Platform, Text, TextInput, View } from "react-native";
import * as secure from "expo-secure-store";
import { useTranslation } from "react-i18next";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button, Sheet, useDesign } from "./design";
import type { Database } from "./auth";
import { favoriteKey, writePortfolioFavorites } from "./favoriteStore";

export function LegalLinks() {
  const { c, s } = useDesign();
  const tr = useTranslation().i18n.language === "tr";
  return (
    <View style={[s.wrap, { justifyContent: "center" }]}>
      {["privacy", "terms"].map((page, i) => (
        <Text
          key={page}
          accessibilityRole="link"
          style={{ color: c.accent, padding: 8 }}
          onPress={() =>
            Linking.openURL(
              "https://cinarengin06.github.io/everfolio/" +
                page +
                ".html" +
                l("", "?lang=en"),
            )
          }
        >
          {
            (tr
              ? ["Gizlilik", "Kullanım Koşulları"]
              : ["Privacy", "Terms"].map((x) => l(x, x)))[i]
          }
        </Text>
      ))}
    </View>
  );
}

export function Account({
  guest,
  db,
  uid,
  families,
  exit,
}: {
  guest?: boolean;
  db: SupabaseClient<Database>;
  uid: string;
  families: string[];
  exit: () => void;
}) {
  const { c, s } = useDesign();
  useTranslation();
  const [open, show] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const [done, finish] = useState(false);
  function close() {
    if (busy) return;
    if (done) return exit();
    setEmail("");
    setCode("");
    fail(false);
    show(false);
  }
  async function proceed() {
    if (busy) return;
    wait(true);
    fail(false);
    try {
      if (!guest) {
        if (!email) {
          const {
            data: { user },
          } = await db.auth.getUser();
          if (!user?.email || user.id !== uid) throw Error();
          const { error } = await db.auth.signInWithOtp({
            email: user.email,
            options: { shouldCreateUser: false },
          });
          if (error) throw error;
          setEmail(user.email);
          return;
        }
        const verified = await db.auth.verifyOtp({
          email,
          token: code,
          type: "email",
        });
        if (verified.error || verified.data.user?.id !== uid) throw Error();
      }
      const { data: rows } = await db.from("moments").select("id");
      const { data } = await db
        .rpc("request_account_deletion", { confirmation: "DELETE" })
        .throwOnError();
      if (data !== true) throw Error();
      finish(true);
      await writePortfolioFavorites(uid, []).catch(() => {});
      if (Platform.OS !== "web")
        await Promise.allSettled([
          ...families.map((id) =>
            secure.deleteItemAsync("ev.upload." + id + "." + uid),
          ),
          ...(rows ?? []).map((row) =>
            secure.deleteItemAsync(favoriteKey(uid, row.id)),
          ),
        ]);
    } catch {
      fail(true);
      setCode("");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <LegalLinks />
      <ProfileRow
        danger
        icon={Trash}
        label={l("Hesabımı sil", "Delete my account")}
        press={() => show(true)}
      />
      <Sheet open={open} close={close}>
        {done ? (
          <>
            <Text style={s.heading}>
              {l("Silme talebin alındı", "Deletion requested")}
            </Text>
            <Text style={s.body}>
              {l(
                "Arşivin kaldırıldı. Dosyalar ve giriş hesabın arka planda silinecek.",
                "Your archive was removed. Files and sign-in account will be deleted in the background.",
              )}
            </Text>
            <Button text={l("Çıkış yap", "Sign out")} press={exit} />
          </>
        ) : (
          <>
            <Text style={s.heading}>
              {l("Hesabımı kalıcı olarak sil", "Permanently delete my account")}
            </Text>
            <Text style={s.body}>
              {l(
                guest
                  ? "Bu cihazdaki aile erişimi kalıcı olarak silinir. Diğer aile üyelerinin anıları korunur."
                  : "Bu işlem geri alınamaz. Sahibi olduğun tüm ailelerin profilleri, diğer üyelerin ekledikleri dahil tüm anılar ve portfolyolar silinir. Diğer ailelerdeki anıların, dosyaların ve portfolyoların da kaldırılır. İlgili yayın ve bağlantılar kapanır. Önce saklamak istediklerini indir.",
                guest
                  ? "Remove your guest account permanently. The family keeps its memories."
                  : "This cannot be undone. All profiles, memories and portfolios in families you own, including other members’ contributions, will be erased. Your memories, files and portfolios in other families will also be removed. Related publications and links will close. Download anything you want to keep first.",
              )}
            </Text>
            {!!email && (
              <>
                <Text style={s.body}>{email}</Text>
                <TextInput
                  style={s.input}
                  value={code}
                  maxLength={6}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  placeholder={l("6 haneli kod", "6-digit code")}
                  onChangeText={setCode}
                />
              </>
            )}
            {error && (
              <Text accessibilityRole="alert" style={{ color: c.danger }}>
                {l(
                  "İşlem doğrulanamadı. Kodunu kontrol et veya yeni kod almak için yeniden başla.",
                  "Could not confirm. Check the code or restart to request a new one.",
                )}
              </Text>
            )}
            <Button
              disabled={busy || (!!email && !/^\d{6}$/.test(code))}
              press={proceed}
              text={
                busy
                  ? l("İşlem yapılıyor…", "Working…")
                  : guest || email
                    ? l("Kalıcı olarak sil", "Delete permanently")
                    : l("Doğrulama kodu gönder", "Send verification code")
              }
            />
            <Button
              disabled={busy}
              text={l("Vazgeç", "Cancel")}
              press={close}
            />
          </>
        )}
      </Sheet>
    </>
  );
}
