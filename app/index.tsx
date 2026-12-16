import { useDesign, tokens, Brand, Journey, Loading } from "../src/design";
import * as Linking from "expo-linking";
import { Family } from "../src/Family";
import "../src/i18n";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import {
  AppState,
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
import { PortfolioLibrary } from "../src/PortfolioLibrary";
import { Portfolio } from "../src/Portfolio";

import { authenticate, logout, signInError } from "../src/auth";

const web = Platform.OS === "web";
const teal = tokens.navy;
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
  const [browse, setBrowse] = useState(false);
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
  const tr = i18n.language === "tr";
  if (signed && client)
    return (
      <Family key={uid} db={client} uid={uid} exit={submit} authError={error} />
    );
  if (browse && client && signed === false)
    return (
      <SafeAreaView style={s.page}>
        <ScrollView contentContainerStyle={{ gap: 18, padding: 20 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setBrowse(false)}
            style={{ paddingVertical: 14 }}
          >
            <Text style={s.link}>
              {tr ? "← Girişe dön" : "← Back to sign in"}
            </Text>
          </Pressable>
          <PortfolioLibrary
            publicOnly
            db={client}
            studentId=""
            uid=""
            tr={tr}
            moments={[]}
            localBooks={[]}
            open={() => {}}
          />
        </ScrollView>
      </SafeAreaView>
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
  const waiting = code !== undefined && !signed;
  const label = code === undefined ? t("email") : t("code");
  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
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
          style={[s.title, { textAlign: "center", fontSize: 30 }]}
        >
          {waiting ? t("code") : t(signed ? "home" : "title")}
        </Text>
        {!waiting && <Journey />}
        {signed === null ? (
          <Loading label={t("loading")} />
        ) : (
          <Text style={s.body}>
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
              signed ? {} : s.action,
              (!client || busy) && { opacity: 0.6 },
            ]}
            onPress={submit}
          >
            <Text style={signed ? s.link : s.white}>
              {busy ? "…" : t(signed ? "exit" : waiting ? "verify" : "send")}
            </Text>
          </Pressable>
        )}
        {signed === false && client && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setBrowse(true)}
            style={{ paddingVertical: 10 }}
          >
            <Text style={[s.link, { textAlign: "center" }]}>
              {tr ? "Herkese Açık Portfolyolar" : "Public portfolios"}
            </Text>
          </Pressable>
        )}
        {signed === false && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => openDemo(true)}
          >
            <Text style={[s.link, { textAlign: "center" }]}>
              {tr
                ? "Giriş yapmadan demoyu dene"
                : "Try the demo without signing in"}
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
    padding: 20,
    gap: 16,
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
