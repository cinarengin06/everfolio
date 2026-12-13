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
import { Capture } from "../src/Capture";
import type { Moment } from "../src/auth";
import { authenticate, logout, signInError } from "../src/auth";

const web = Platform.OS === "web";
const navy = "#20354B",
  teal = "#226F6A";
export default function Home() {
  const { t, i18n } = useTranslation();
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
  const [records, update] = useState<Moment[]>([]);
  const [expired, setExpired] = useState(
    () =>
      web &&
      typeof window !== "undefined" &&
      /[?#&]error(_code)?=/.test(window.location.href),
  );
  useEffect(() => {
    if (!client) return;
    const auth = client.auth;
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
          web ? undefined : code,
          web ? window.location.origin + "/" : undefined,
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
  if (demo && signed === false) {
    const students = ["Deniz", "Ege"].map((display_name, i) => ({
      display_name,
      id: String(i),
      family_id: "demo",
      school: null,
      grade: null,
      archived_at: null,
    }));
    return (
      <SafeAreaView style={s.page}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.content}
        >
          <View style={s.row}>
            <Text style={s.brand}>Everfolio · Demo</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                update([]);
                openDemo(false);
                setError("");
                if (web) window.history.replaceState(null, "", "/");
              }}
            >
              <Text style={s.link}>{tr ? "Girişe dön" : "Sign in"}</Text>
            </Pressable>
          </View>
          <Text style={s.title}>{t("home")}</Text>
          <Text style={s.body}>
            {tr
              ? "Örnek öğrencilerle anı eklemeyi deneyin. Dosya yükleme kapalı. Kayıtlar demodan çıkınca silinir."
              : "Try adding memories for sample students. Uploads are disabled. Entries disappear when you leave."}
          </Text>
          <Capture
            db={null}
            students={students}
            onDemo={(r) => update((prev) => [r, ...prev])}
          />
          {records.map((r) => (
            <View key={r.id} style={s.input}>
              <Text style={s.brand}>{r.title}</Text>
              <Text style={s.body}>
                {[
                  students[Number(r.student_id)].display_name,
                  r.event_date,
                  r.status === "draft" ? (tr ? "Taslak" : "Draft") : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              <Text style={s.body}>{r.description}</Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }
  const waiting = web && code !== undefined && !signed;
  const label = code === undefined ? t("email") : t("code");
  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
      >
        <View style={s.row}>
          <Text style={s.brand}>Everfolio</Text>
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
        {signed && client ? (
          <Family key={uid} db={client} />
        ) : (
          <Text style={s.body}>
            {t(signed === null ? "loading" : waiting ? "checkLink" : "body", {
              email: email.trim(),
            })}
          </Text>
        )}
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
                      : web
                        ? "sendLink"
                        : code === undefined
                          ? "send"
                          : "verify",
                  )}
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
            <Text style={s.link}>{t(web ? "retryLink" : "back")}</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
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
