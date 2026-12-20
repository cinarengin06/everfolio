import Mail from "lucide-react-native/icons/mail";
import Check from "lucide-react-native/icons/check";
import { LegalLinks } from "../src/Account";
import { Welcome, useWelcome } from "../src/Welcome";
import { finishLaunch, useLaunchReady } from "../src/launch";
import { useDesign, tokens, Brand, Journey, Loading } from "../src/design";
import * as Linking from "expo-linking";
import { Family } from "../src/Family";
import "../src/i18n";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import {
  AppState,
  useWindowDimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { client } from "../src/client";

import { Portfolio } from "../src/Portfolio";

import { authenticate, logout, signInError } from "../src/auth";

const web = Platform.OS === "web";
const teal = tokens.navy;
const EMAIL_LOGIN_ENABLED = false;
export default function Home() {
  const { s: ds, c } = useDesign();
  const s = {
    ...shared,
    page: [shared.page, { backgroundColor: c.bg }],
    input: ds.input,
    title: ds.title,
    label: ds.label,
    link: [shared.link, { color: c.ink }],
    body: ds.body,
  };
  const { t, i18n } = useTranslation();
  const { height, width, fontScale } = useWindowDimensions();
  const compact = height < 735 || width < 360 || fontScale > 1.15;
  const [uid, setUid] = useState("");
  const [signed, setSigned] = useState<boolean | null>(client ? null : false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demo, openDemo] = useState(
    () =>
      web &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("demo") === "1",
  );

  const [expired, setExpired] = useState(
    () =>
      web &&
      typeof window !== "undefined" &&
      /[?#&]error(_code)?=/.test(window.location.href),
  );
  useEffect(() => {
    if (!client) return;
    const auth = client.auth;
    async function callback(url: string | null) {
      if (web || !url || !url.startsWith(Linking.createURL("/"))) return;
      const frag = new URLSearchParams(url.split("#")[1] ?? "");
      const access_token = frag.get("access_token"),
        refresh_token = frag.get("refresh_token");
      if (access_token && refresh_token) {
        const { error } = await auth.setSession({
          access_token,
          refresh_token,
        });
        if (error) setExpired(true);
      }
    }
    if (!web) void Linking.getInitialURL().then(callback);
    const incoming = web
      ? null
      : Linking.addEventListener("url", (e) => void callback(e.url));

    const { data } = auth.onAuthStateChange((event, session) => {
      setUid(session?.user.id ?? "");
      setSigned(!!session);
      if (event === "SIGNED_OUT" || session) {
        setCode(undefined);
        setEmail("");
        setError("");
      }
    });
    const refresh = (state: string) => {
      if (state === "active") auth.startAutoRefresh();
      else auth.stopAutoRefresh();
    };
    if (Platform.OS !== "web") refresh(AppState.currentState ?? "active");
    const listener =
      Platform.OS === "web"
        ? null
        : AppState.addEventListener("change", refresh);
    return () => {
      incoming?.remove();
      data.subscription.unsubscribe();
      listener?.remove();
      if (listener) auth.stopAutoRefresh();
    };
  }, []);
  const [cooldown, tick] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => tick((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  async function submit() {
    return request(false);
  }
  async function request(resend: boolean) {
    if (!client || busy || (resend && cooldown > 0)) return;
    setBusy(true);
    setExpired(false);
    setError("");
    try {
      if (signed) await logout(client.auth);
      else {
        await authenticate(
          client.auth,
          email,
          resend ? undefined : code,
          web ? window.location.origin + "/" : Linking.createURL("/"),
        );
        if (code === undefined || resend) {
          setCode("");
          tick(60);
        }
      }
    } catch (e) {
      setError(signInError(e));
    } finally {
      setBusy(false);
    }
  }
  const intro = useWelcome(signed);
  useLaunchReady(signed === false && intro.seen !== null);
  useEffect(() => {
    if (web) return;
    const fallback = setTimeout(finishLaunch, 6000);
    return () => clearTimeout(fallback);
  }, []);
  const tr = i18n.language === "tr";
  if (signed && client)
    return (
      <Family key={uid} db={client} uid={uid} exit={submit} authError={error} />
    );
  if (demo && signed === false)
    return (
      <Portfolio
        db={null}
        students={["Deniz", "Ege"].map((display_name, i) => ({
          id: String(i),
          display_name,
          school: null,
          grade: i ? "4" : "6",
          family_id: "demo",
          archived_at: null,
        }))}
        writable
        uid="demo"
        exit={() => {
          openDemo(false);
          setError("");
          if (web) window.history.replaceState(null, "", "/");
        }}
      />
    );
  if (signed === null || intro.seen === null)
    return (
      <SafeAreaView style={s.page}>
        <Loading label={t("loading")} />
      </SafeAreaView>
    );
  if (!intro.seen && !expired)
    return <Welcome demo={() => openDemo(true)} finish={intro.finish} />;
  if (!EMAIL_LOGIN_ENABLED && signed === false) {
    return (
      <SafeAreaView style={s.page}>
        <ScrollView contentContainerStyle={s.content}>
          <View style={s.row}>
            <Brand />
            <Pressable
              accessibilityRole="button"
              onPress={() => i18n.changeLanguage(tr ? "en" : "tr")}
            >
              <Text style={s.link}>{tr ? "English" : "Türkçe"}</Text>
            </Pressable>
          </View>
          <Text accessibilityRole="header" style={s.title}>
            {tr ? "Giriş geçici olarak kapalı" : "Sign-in is temporarily unavailable"}
          </Text>
          <Text style={s.body}>
            {tr
              ? "E-posta ile giriş Everfolio’da şimdilik kullanılamıyor."
              : "Email sign-in is temporarily unavailable in Everfolio."}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => openDemo(true)}
            style={{ minHeight: 48, justifyContent: "center" }}
          >
            <Text style={[s.link, { textAlign: "center", color: c.accent }]}>
              {tr ? "Demo Sürüm" : "Demo"}
            </Text>
          </Pressable>
          <LegalLinks />
        </ScrollView>
      </SafeAreaView>
    );
  }
  const waiting = code !== undefined && !signed;
  const label = code === undefined ? t("email") : t("code");
  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.content, { gap: compact ? 8 : 12 }]}
        keyboardDismissMode="on-drag"
      >
        <View style={s.row}>
          <Brand />
          <Pressable
            accessibilityRole="button"
            onPress={() => i18n.changeLanguage(tr ? "en" : "tr")}
          >
            <Text style={s.link}>{tr ? "English" : "Türkçe"}</Text>
          </Pressable>
        </View>

        <Text
          accessibilityRole="header"
          style={[
            s.title,
            { textAlign: "center", fontSize: compact ? 22 : 26 },
          ]}
        >
          {waiting ? t("code") : t(signed ? "home" : "title")}
        </Text>
        {!waiting && !compact && (
          <Journey height={Math.min(160, height * 0.17)} />
        )}
        {signed === null ? (
          <Loading label={t("loading")} />
        ) : (
          <Text
            style={[
              s.body,
              { textAlign: "center", fontSize: 15, lineHeight: 21 },
            ]}
          >
            {t(waiting ? "checkLink" : "body", {
              email: email.trim(),
            })}
          </Text>
        )}
        {expired && !signed && (
          <Text accessibilityRole="alert" style={s.body}>
            {t("expired")}
          </Text>
        )}
        {signed === false && (
          <>
            <Text style={s.label}>{label}</Text>
            <TextInput
              key={label}
              accessibilityLabel={label}
              editable={!!client && !busy}
              style={s.input}
              value={code ?? email}
              onChangeText={
                code === undefined
                  ? setEmail
                  : (v) => setCode(v.replace(/\D/g, "").slice(0, 6))
              }
              maxLength={waiting ? 6 : 254}
              textContentType={waiting ? "oneTimeCode" : "emailAddress"}
              autoCorrect={false}
              autoCapitalize="none"
              keyboardType={code === undefined ? "email-address" : "number-pad"}
              autoComplete={code === undefined ? "email" : "one-time-code"}
              onSubmitEditing={submit}
            />
          </>
        )}
        {!client && <Text style={s.body}>{t("missing")}</Text>}
        {error && (
          <Text
            accessibilityRole="alert"
            style={{ color: c.danger, fontFamily: "InterSemi" }}
          >
            {t(error)}
          </Text>
        )}
        {signed !== null && (
          <Pressable
            accessibilityRole="button"
            disabled={
              !client || busy || (waiting && !/^\d{6}$/.test(code ?? ""))
            }
            style={[
              signed
                ? {}
                : [
                    s.action,
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    },
                  ],
              (!client || busy) && { opacity: 0.6 },
            ]}
            onPress={submit}
          >
            {!signed &&
              !busy &&
              (waiting ? (
                <Check color={tokens.navy} size={19} />
              ) : (
                <Mail color={tokens.navy} size={19} />
              ))}
            <Text style={signed ? s.link : s.white}>
              {busy ? "…" : t(signed ? "exit" : waiting ? "verify" : "send")}
            </Text>
          </Pressable>
        )}
        {signed === false && !waiting && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => openDemo(true)}
            style={{ minHeight: 48, justifyContent: "center" }}
          >
            <Text style={[s.link, { textAlign: "center", color: c.accent }]}>
              {tr ? "Demo Sürüm" : "Demo"}
            </Text>
          </Pressable>
        )}
        {waiting && (
          <Pressable
            accessibilityRole="button"
            disabled={busy || cooldown > 0}
            onPress={() => void request(true)}
          >
            <Text style={s.link}>
              {t("resend")}
              {cooldown ? " (" + cooldown + " s)" : ""}
            </Text>
          </Pressable>
        )}
        {code !== undefined && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setCode(undefined);
              setError("");
            }}
          >
            <Text style={s.link}>{t("back")}</Text>
          </Pressable>
        )}
        {signed === false && <LegalLinks />}
      </ScrollView>
    </SafeAreaView>
  );
}
const shared = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF7F2" },
  content: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexGrow: 1,
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  link: { paddingVertical: 14, color: teal, fontFamily: "InterSemi" },
  action: { backgroundColor: tokens.coral, padding: 16, borderRadius: 18 },
  white: {
    textAlign: "center",
    fontFamily: "NunitoBold",
    color: tokens.navy,
    fontSize: 16,
  },
});
