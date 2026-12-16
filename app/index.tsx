import { useDesign, tokens, serif } from "../src/design";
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
const navy = "#20354B",
  teal = tokens.navy;
export default function Home() {
  const { s: ds, c } = useDesign();
  const s = {
    ...shared,
    page: [shared.page, { backgroundColor: c.bg }],
    input: ds.input,
    title: [shared.title, { color: c.ink, fontFamily: serif }],
    brand: [shared.brand, { color: c.ink, fontFamily: serif }],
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
  async function submit() {
    if (!client || busy) return;
    setBusy(true);
    setExpired(false);
    setError("");
    try {
      if (signed) await logout(client.auth);
      else {
        await authenticate(
          client.auth,
          email,
          undefined,
          web ? window.location.origin + "/" : Linking.createURL("/"),
        );
        if (code === undefined) setCode("");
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
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
      >
        <View style={s.row}>
          <Text style={s.brand}>
            everfolio<Text style={{ color: tokens.gold }}>.</Text>
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => i18n.changeLanguage(tr ? "en" : "tr")}
          >
            <Text style={s.link}>{tr ? "English" : "Türkçe"}</Text>
          </Pressable>
        </View>
        <View style={s.rule} />
        <Text accessibilityRole="header" style={s.title}>
          {t(signed ? "home" : "title")}
        </Text>
        <Text style={s.body}>
          {t(signed === null ? "loading" : waiting ? "checkLink" : "body", {
            email: email.trim(),
          })}
        </Text>
        {expired && !signed && (
          <Text accessibilityRole="alert" style={s.body}>
            {t("expired")}
          </Text>
        )}
        {signed === false && !waiting && (
          <>
            <Text style={s.label}>{label}</Text>
            <TextInput
              key={label}
              accessibilityLabel={label}
              editable={!!client && !busy}
              style={s.input}
              value={code ?? email}
              onChangeText={code === undefined ? setEmail : setCode}
              autoCapitalize="none"
              keyboardType={code === undefined ? "email-address" : "number-pad"}
              autoComplete={code === undefined ? "email" : "one-time-code"}
              onSubmitEditing={submit}
            />
          </>
        )}
        {!client && <Text style={s.body}>{t("missing")}</Text>}
        {error && (
          <Text accessibilityRole="alert" style={{ color: "#922C29" }}>
            {t(error)}
          </Text>
        )}
        {signed !== null && !waiting && (
          <Pressable
            accessibilityRole="button"
            disabled={!client || busy}
            style={[
              signed ? {} : s.action,
              (!client || busy) && { backgroundColor: "#586C77" },
            ]}
            onPress={submit}
          >
            <Text style={signed ? s.link : s.white}>
              {busy
                ? "…"
                : t(
                    signed
                      ? "exit"
                      : code === undefined
                        ? "sendLink"
                        : code === undefined
                          ? "send"
                          : "verify",
                  )}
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
        {code !== undefined && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setCode(undefined);
              setError("");
            }}
          >
            <Text style={s.link}>{t("retryLink")}</Text>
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
    padding: 24,
    gap: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { fontSize: 24, fontWeight: "800", color: navy },
  rule: {
    width: 48,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#D69A55",
    marginTop: 48,
  },
  title: { fontSize: 38, fontWeight: "700", letterSpacing: -1, color: navy },
  body: { fontSize: 17, lineHeight: 26, color: "#465969" },
  link: { paddingVertical: 14, color: teal, fontWeight: "600" },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#72818B",
    borderRadius: 12,
    padding: 16,
    fontSize: 17,
    color: navy,
  },
  label: { marginTop: 16, fontWeight: "600", color: navy },
  action: { backgroundColor: teal, padding: 18, borderRadius: 14 },
  white: {
    textAlign: "center",
    fontWeight: "700",
    color: "white",
    fontSize: 16,
  },
});
