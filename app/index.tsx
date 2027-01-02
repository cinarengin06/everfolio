import { KeyboardScrollView, KeyboardTextInput } from "../src/KeyboardForm";
import { responsiveLayout } from "../src/responsive";
import { localize as l } from "../src/languages";
import { LanguagePicker } from "../src/LanguagePicker";
import Mail from "lucide-react-native/icons/mail";
import Check from "lucide-react-native/icons/check";
import { Welcome, useWelcome } from "../src/Welcome";
import { finishLaunch, useLaunchReady } from "../src/launch";
import { useDesign, tokens, Journey, Loading } from "../src/design";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { useRouter, useLocalSearchParams } from "expo-router";
import { registerPushToken, unregisterPushToken } from "../src/push";
import { FamilyRoleSetup } from "../src/FamilyRoleSetup";
import { setPreviewAccount } from "../src/ThumbnailImage";
import { relationshipOf, type FamilyRelationship } from "../src/familyActivity";
import { Family } from "../src/Family";
import "../src/i18n";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  useWindowDimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { client } from "../src/client";

import { Portfolio } from "../src/Portfolio";
import { DemoEntry } from "../src/Demo";

import { authenticate, logout, signInError } from "../src/auth";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const web = Platform.OS === "web";
const teal = tokens.navy;
export default function Home() {
  const router = useRouter();
  const params = useLocalSearchParams<{ openPortfolioId?: string; openMomentId?: string; openStudentId?: string }>();
  const { s: ds, c } = useDesign();
  const s = {
    ...shared,
    action: [shared.action, { backgroundColor: c.action }],
    white: [shared.white, { color: c.onAction }],
    page: [shared.page, { backgroundColor: c.bg }],
    input: ds.input,
    title: ds.title,
    label: ds.label,
    link: [shared.link, { color: c.ink }],
    body: ds.body,
  };
  const { t, i18n } = useTranslation();
  const { height, width, fontScale } = useWindowDimensions();
  const density = responsiveLayout(width, fontScale);
  const compact = height < 735 || density.compact;
  const [guest, isGuest] = useState(false);
  const [uid, setUid] = useState("");
  const [relationship, setRelationship] = useState<FamilyRelationship | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [notificationPortfolioId, setNotificationPortfolioId] = useState("");
  const [notificationMoment, setNotificationMoment] = useState<{ id: string; studentId: string }>();
  const [signed, setSigned] = useState<boolean | null>(client ? null : false);
  const [familyMode, family] = useState(false);
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("");
  const [reviewPassword, setReviewPassword] = useState("");
  const [code, setCode] = useState<string>();
  const reviewLogin = !familyMode && code === undefined && email.trim().toLowerCase() === "lunaacademy2026+everfolio-review@gmail.com";
  const [busy, setBusy] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [error, setError] = useState("");
  const [focusEmail, setFocusEmail] = useState(false);
  const [demo, openDemo] = useState(
    () =>
      web &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("demo") === "1",
  );

  useEffect(() => {
    if (Platform.OS !== "android" && Platform.OS !== "ios") return;
    const openFromNotification = (response: Notifications.NotificationResponse | null) => {
      const portfolioId = response?.notification.request.content.data?.portfolioId;
      if (typeof portfolioId === "string" && portfolioId) {
        router.push({ pathname: "/", params: { openPortfolioId: portfolioId } });
        void Notifications.clearLastNotificationResponseAsync();
      } else {
        const momentId = response?.notification.request.content.data?.momentId;
        const studentId = response?.notification.request.content.data?.studentId;
        if (typeof momentId === "string" && momentId && typeof studentId === "string" && studentId) {
          router.push({ pathname: "/", params: { openMomentId: momentId, openStudentId: studentId } });
          void Notifications.clearLastNotificationResponseAsync();
        }
      }
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(
      openFromNotification,
    );
    void Notifications.getLastNotificationResponseAsync().then(openFromNotification);
    return () => subscription.remove();
  }, [router]);

  useEffect(() => {
    const portfolioId = params.openPortfolioId;
    if (signed && typeof portfolioId === "string" && portfolioId) {
      const timer = setTimeout(() => {
        setNotificationMoment(undefined);
        setNotificationPortfolioId(portfolioId);
        router.setParams({ openPortfolioId: undefined });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [params.openPortfolioId, signed, router]);

  useEffect(() => {
    const momentId = params.openMomentId, studentId = params.openStudentId;
    if (signed && typeof momentId === "string" && momentId && typeof studentId === "string" && studentId) {
      const timer = setTimeout(() => {
        setNotificationPortfolioId("");
        setNotificationMoment({ id: momentId, studentId });
        router.setParams({ openMomentId: undefined, openStudentId: undefined });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [params.openMomentId, params.openStudentId, signed, router]);

  useEffect(() => {
    if ((Platform.OS !== "android" && Platform.OS !== "ios") || !client || !uid || !signed) return;
    void registerPushToken(client, uid).catch((error) => {
      console.warn("Unable to register push token", error);
    });
  }, [uid, signed]);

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
      setPreviewAccount(session?.user.id ?? "");
      isGuest(session?.user.app_metadata.family_guest === true);
      setUid(session?.user.id ?? "");
      setRelationship(relationshipOf(session?.user.user_metadata.family_relationship));
      const name = session?.user.user_metadata.full_name ?? session?.user.user_metadata.name;
      setDisplayName(typeof name === "string" && !name.includes("@") ? name.slice(0, 80) : "");
      setSigned(!!session);
      if (event === "SIGNED_OUT") {
        setLegalAccepted(false);
        setNotificationMoment(undefined);
        setNotificationPortfolioId("");
      }
      if (event === "SIGNED_OUT" || session) {
        setCode(undefined);
        setEmail("");
        setReviewPassword("");
        family(false);
        setPin("");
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
    if (!client || busy || (!signed && !legalAccepted) || (!signed && reviewLogin && !reviewPassword) || (resend && cooldown > 0)) return;
    setBusy(true);
    setExpired(false);
    setError("");
    try {
      if (signed) {
        if (uid) {
          try {
            await unregisterPushToken(client, uid);
          } catch (pushError) {
            console.warn("Unable to unregister this device push token", pushError);
          }
        }
        await logout(client.auth);
      }
      else if (familyMode) {
        const { data, error } = await client.functions.invoke("family-login", {
          body: { pin },
        });
        if (error || !data?.access_token) throw Error();
        const result = await client.auth.setSession(data);
        if (result.error) throw result.error;
      } else if (reviewLogin) {
        const { data, error } = await client.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password: reviewPassword,
        });
        if (error || !data.session) throw Error();
      } else {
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
      setError(familyMode ? "familyCode" : reviewLogin ? "reviewLogin" : signInError(e));
    } finally {
      setBusy(false);
    }
  }
  const intro = useWelcome(signed);
  useLaunchReady((signed === false && intro.seen !== null) || (signed === true && relationship === null));
  useEffect(() => {
    if (web) return;
    const fallback = setTimeout(finishLaunch, 6000);
    return () => clearTimeout(fallback);
  }, []);
  const tr = i18n.language === "tr";
  if (signed && client && !relationship)
    return <FamilyRoleSetup key={uid} name={displayName} exit={() => void submit()} save={async (role, name) => {
      const { error } = await client!.auth.updateUser({ data: { family_relationship: role, full_name: name } });
      if (error) throw error;
      setRelationship(role);
      setDisplayName(name);
    }} />;
  if (signed && client)
    return (
      <Family
        guest={guest}
        key={uid}
        db={client}
        uid={uid}
        exit={submit}
        authError={error}
        openPortfolioId={notificationPortfolioId}
        openMoment={notificationMoment}
        onMomentOpened={() => setNotificationMoment(undefined)}
      />
    );
  if (demo && signed === false) {
    function leave(start: boolean) {
      setError("");
      setFocusEmail(start);
      family(false);
      setPin("");
      if (start) {
        setCode(undefined);
        setExpired(false);
        intro.finish();
      }
      if (web) {
        const url = new URL(window.location.href);
        url.searchParams.delete("demo");
        window.history.replaceState(null, "", url.toString());
      }
      openDemo(false);
    }
    return (
      <Portfolio
        db={null}
        students={[
          {
            id: "sample",
            family_id: "sample",
            display_name: "Deniz Kaya",
            school: "Beştepe",
            grade: "8",
            archived_at: null,
          },
        ]}
        writable={false}
        uid=""
        exit={() => leave(false)}
        demoStart={() => leave(true)}
      />
    );
  }
  if (signed === null || intro.seen === null)
    return (
      <SafeAreaView style={s.page}>
        <Loading label={t("loading")} />
      </SafeAreaView>
    );
  if (!intro.seen && !expired)
    return (
      <Welcome
        join={() => {
          family(true);
          intro.finish();
        }}
        demo={() => openDemo(true)}
        finish={intro.finish}
      />
    );
  const waiting = code !== undefined && !signed;
  const label = familyMode
    ? l("6 haneli aile kodu", "6-digit family code")
    : code === undefined
      ? t("email")
      : t("code");
  return (
    <SafeAreaView style={s.page}>
      <KeyboardScrollView
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          s.content,
          { gap: compact ? 8 : 12 },
          Platform.OS === "android" && compact && { justifyContent: "flex-start" },
        ]}
        keyboardDismissMode="on-drag"
      >
        <View style={s.row}>
          <LanguagePicker />
        </View>

        <Text
          accessibilityRole="header"
          style={[
            s.title,
            { textAlign: "center", fontSize: compact ? 22 : 26 },
          ]}
        >
          {waiting ? t("code") : signed ? t("home") : "Everfolio"}
        </Text>
        {!waiting && (
          <View style={[s.row, { gap: 8, flexDirection: density.stackLogin ? "column" : "row", alignItems: "stretch" }]}>
            {[false, true].map((x) => (
              <Pressable
                key={String(x)}
                accessibilityRole="tab"
                accessibilityState={{ selected: x === familyMode }}
                disabled={busy}
                onPress={() => {
                  family(x);
                  setError("");
                  setPin("");
                  setReviewPassword("");
                }}
                style={{
                  flex: density.stackLogin ? undefined : 1,
                  minWidth: 0,
                  padding: 10,
                  minHeight: 55,
                  borderRadius: 14,
                  justifyContent: "center",
                  backgroundColor: x === familyMode ? c.action : c.card,
                }}
              >
                <Text
                  style={[
                    s.label,
                    {
                      textAlign: "center",
                      color: x === familyMode ? c.onAction : c.ink,
                    },
                  ]}
                >
                  {x
                    ? l("Aile koduyla giriş yap", "Sign in with family code")
                    : l("E-posta ile giriş yap", "Sign in with email")}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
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
            {familyMode
              ? l(
                  "Ailenden aldığın tek kullanımlık davet kodunu gir.",
                  "Enter your single-use family invitation code.",
                )
              : t(waiting ? "checkLink" : "body", {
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
            <KeyboardTextInput
              key={label}
              autoFocus={focusEmail && !waiting}
              onFocus={() => setFocusEmail(false)}
              accessibilityLabel={label}
              editable={!!client && !busy}
              style={s.input}
              value={familyMode ? pin : (code ?? email)}
              onChangeText={
                familyMode
                  ? (v) => setPin(v.replace(/\D/g, "").slice(0, 6))
                  : code === undefined
                    ? (v) => { setEmail(v); setReviewPassword(""); }
                    : (v) => setCode(v.replace(/\D/g, "").slice(0, 6))
              }
              maxLength={waiting || familyMode ? 6 : 254}
              textContentType={
                waiting || familyMode ? "oneTimeCode" : "emailAddress"
              }
              autoCorrect={false}
              autoCapitalize="none"
              keyboardType={
                !familyMode && code === undefined
                  ? "email-address"
                  : "number-pad"
              }
              autoComplete={
                !familyMode && code === undefined ? "email" : "one-time-code"
              }
              onSubmitEditing={reviewLogin ? undefined : submit}
            />
            {reviewLogin && <>
              <Text style={s.label}>{l("Parola", "Password")}</Text>
              <KeyboardTextInput
                accessibilityLabel={l("Parola", "Password")}
                value={reviewPassword}
                onChangeText={setReviewPassword}
                style={s.input}
                editable={!!client && !busy}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                autoComplete="current-password"
                onSubmitEditing={submit}
              />
            </>}
          </>
        )}
        {!client && <Text style={s.body}>{t("missing")}</Text>}
        {error && (
          <Text
            accessibilityRole="alert"
            style={{ color: c.danger, fontFamily: "InterSemi" }}
          >
            {error === "familyCode"
              ? l(
                  "Giriş yapılamadı. Kodun süresini kontrol et veya yeni bir kod iste.",
                  "Unable to join. Check the code or request a new one.",
                )
              : error === "reviewLogin"
                ? l("Giriş yapılamadı. E-posta ve parolayı kontrol et.", "Unable to sign in. Check the email and password.")
                : t(error)}
          </Text>
        )}
        {signed === false && !waiting && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={l("Kullanım Koşullarını kabul ediyorum, Gizlilik Politikasını okudum", "I accept the Terms of Use and have read the Privacy Policy")}
              accessibilityState={{ checked: legalAccepted, disabled: busy }}
              disabled={busy}
              onPress={() => setLegalAccepted((value) => !value)}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <View style={{ width: 20, height: 20, borderWidth: 1.5, borderColor: c.action, borderRadius: 5, backgroundColor: legalAccepted ? c.action : "transparent", alignItems: "center", justifyContent: "center" }}>
                {legalAccepted && <Check size={15} color={c.onAction} />}
              </View>
            </Pressable>
            <Text style={[s.body, { flex: 1, fontSize: 13, lineHeight: 20 }]}>
              {l("", "I accept the ")}
              <Text accessibilityRole="link" style={{ color: c.ink, textDecorationLine: "underline" }} onPress={() => void Linking.openURL("https://cinarengin06.github.io/everfolio/terms.html").catch(() => Alert.alert(l("Bağlantı açılamadı.", "Unable to open the link.")))}>{l("Kullanım Koşulları", "Terms of Use")}</Text>
              {l("’nı kabul ediyorum, ", " and have read the ")}
              <Text accessibilityRole="link" style={{ color: c.ink, textDecorationLine: "underline" }} onPress={() => void Linking.openURL("https://cinarengin06.github.io/everfolio/privacy.html").catch(() => Alert.alert(l("Bağlantı açılamadı.", "Unable to open the link.")))}>{l("Gizlilik Politikası", "Privacy Policy")}</Text>
              {l("’nı okudum.", ".")}
            </Text>
          </View>
        )}
        {signed !== null && (
          <Pressable
            accessibilityRole="button"
            disabled={
              !client ||
              busy ||
              (!signed && !legalAccepted) ||
              (!signed && reviewLogin && !reviewPassword) ||
              (familyMode && pin.length !== 6) ||
              (waiting && !/^\d{6}$/.test(code ?? ""))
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
              (!client || busy || (!signed && (!legalAccepted || (reviewLogin && !reviewPassword)))) && { opacity: 0.6 },
            ]}
            onPress={submit}
          >
            {!signed &&
              !busy &&
              (waiting || reviewLogin ? (
                <Check color={c.onAction} size={19} />
              ) : (
                <Mail color={c.onAction} size={19} />
              ))}
            <Text style={signed ? s.link : s.white}>
              {busy
                ? l("İşlem yapılıyor…", "Working…")
                : familyMode
                  ? l("Aileye katıl", "Join family")
                  : reviewLogin && !signed
                    ? l("Giriş yap", "Sign in")
                    : t(signed ? "exit" : waiting ? "verify" : "send")}
            </Text>
          </Pressable>
        )}
        {signed === false && !waiting && (
          <DemoEntry tr={tr} disabled={busy} open={() => openDemo(true)} />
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
      </KeyboardScrollView>
    </SafeAreaView>
  );
}
const shared = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAFAF9" },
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
    fontFamily: "InterSemi",
    color: tokens.navy,
    fontSize: 16,
    flexShrink: 1,
    minWidth: 0,
  },
});

