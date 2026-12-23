import { DemoEntry } from "./Demo";
import { useEffect, useState } from "react";
import {
  Image,
  View,
  Text,
  ScrollView,
  Pressable,
  Platform,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { useTranslation } from "react-i18next";
import Check from "lucide-react-native/icons/circle-check";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { useDesign } from "./design";

const key = "everfolio.intro.v1";
export function useWelcome(signed: boolean | null) {
  const [seen, set] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    async function restore() {
      try {
        const flag =
          Platform.OS === "web"
            ? localStorage.getItem(key)
            : await SecureStore.getItemAsync(key);
        if (live) set(flag === "1");
      } catch {
        if (live) set(false);
      }
    }
    void restore();
    return () => {
      live = false;
    };
  }, []);
  function finish() {
    set(true);
    if (Platform.OS === "web") {
      try {
        localStorage.setItem(key, "1");
      } catch {
        /* private browsing */
      }
    } else void SecureStore.setItemAsync(key, "1").catch(() => {});
  }
  useEffect(() => {
    if (signed && seen === false) finish();
  }, [signed, seen]);
  return { seen, finish };
}
export function Welcome({
  finish,
  demo,
  join,
}: {
  join?: () => void;
  finish: () => void;
  demo?: () => void;
}) {
  const { s, c } = useDesign();
  const { i18n } = useTranslation(),
    tr = i18n.language === "tr";
  const [step, go] = useState(0);
  const { height } = useWindowDimensions();
  const pages = tr
    ? [
        [
          "Bebeklikten üniversiteye",
          "İlk adımlarını, katıldığı etkinlikleri ve sınav sonuçlarını biriktir. Kazandığı dereceleri, madalyaları ve ödülleri de hikâyesine ekle.",
          "İlk fotoğraftan mezuniyet gününe",
        ],
        [
          "Her anıya yer var",
          "Bir konserin videosunu, ilk şarkısının ses kaydını ya da çizdiği bir resmin fotoğrafını ekle.",
          "PDF, sunum, fotoğraf, video ve ses",
        ],
        [
          "Bir hikâye, farklı portfolyolar",
          "Anıları seçerek bir STEM koleksiyonu, akademik portfolyo veya yıllık oluştur.",
          "Okul başvuruları için çalışmalarını bir araya getir.",
        ],
        [
          "Şimdi sen de çocuğun için başla",
          "Portfolyoyu yazdır, PDF olarak gönder veya dijital sunum bağlantısını paylaş.",
          "İlk anını eklemek için bir fotoğraf ya da birkaç cümle yeter.",
        ],
      ]
    : [
        [
          "From baby steps to graduation",
          "Keep first steps, school events and exam results alongside medals, awards and competition results.",
          "From the first photo to graduation day",
        ],
        [
          "A place for every memory",
          "Add a concert video, a recording of a first song or a picture of a drawing.",
          "PDFs, slides, photos, video and audio",
        ],
        [
          "One story, many portfolios",
          "Turn selected memories into a STEM collection, an academic portfolio or a yearbook.",
          "Gather work for school applications.",
        ],
        [
          "Start your child’s story",
          "Print a portfolio, send a PDF or share a link to a digital presentation.",
          "Start with a picture or a few words.",
        ],
      ];
  const [title, text, hint] = pages[step];
  const last = step === pages.length - 1;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        key={step}
        contentContainerStyle={{
          flexGrow: 1,
          gap: 18,
          paddingHorizontal: 23,
          paddingVertical: 12,
          width: "100%",
          maxWidth: 520,
          alignSelf: "center",
        }}
      >
        <View style={s.between}>
          <View style={s.row}>
            <Pressable
              accessibilityRole="button"
              style={{ padding: 10 }}
              onPress={() => void i18n.changeLanguage(tr ? "en" : "tr")}
            >
              <Text style={s.label}>{tr ? "EN" : "TR"}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={{ paddingVertical: 13 }}
              onPress={finish}
            >
              <Text style={s.meta}>
                {demo ? (tr ? "Atla" : "Skip") : tr ? "Kapat" : "Close"}
              </Text>
            </Pressable>
          </View>
        </View>
        <View
          style={{ flex: 1, gap: demo ? 12 : 20, justifyContent: "center" }}
        >
          <View
            style={{
              width: "82%",
              maxWidth: Math.min(285, height * (demo ? 0.27 : 0.34)),
              aspectRatio: 1,
              borderRadius: 24,
              overflow: "hidden",
              alignSelf: "center",
            }}
          >
            <Image
              accessible={false}
              source={require("../assets/brand/album-scenes.png")}
              style={{
                position: "absolute",
                width: "200%",
                height: "200%",
                left: [3, 0, 1, 2][step] % 2 ? "-100%" : 0,
                top: [3, 0, 1, 2][step] >= 2 ? "-100%" : 0,
              }}
            />
          </View>
          <View style={{ gap: 11 }}>
            <Text style={s.meta}>{step + 1} / 4</Text>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={s.title}
            >
              {title}
            </Text>
            <Text style={[s.body, { lineHeight: 24 }]}>{text}</Text>
            <View style={s.row}>
              <Check size={19} color={c.accent} />
              <Text style={[s.meta, { flex: 1 }]}>{hint}</Text>
            </View>
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <View
            style={[s.row, { justifyContent: "center", paddingVertical: 5 }]}
          >
            {pages.map((_, i) => (
              <View
                key={i}
                style={{
                  height: 6,
                  width: i === step ? 26 : 7,
                  borderRadius: 6,
                  backgroundColor: i === step ? c.action : c.line,
                }}
              />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            style={[
              s.row,
              {
                minHeight: 54,
                borderRadius: 18,
                backgroundColor: c.action,
                justifyContent: "center",
              },
            ]}
            onPress={() => (last ? finish() : go(step + 1))}
          >
            <Text style={[s.label, { color: c.onAction }]}>
              {last && !demo
                ? tr
                  ? "Bitir"
                  : "Finish"
                : last
                  ? tr
                    ? "E-posta ile başla"
                    : "Continue with email"
                  : tr
                    ? "Devam"
                    : "Continue"}
            </Text>
            <ArrowRight color={c.onAction} size={20} />
          </Pressable>
          {demo && (
            <>
              <View style={s.row}>
                {[finish, join].map(
                  (action, i) =>
                    action && (
                      <Pressable
                        accessibilityRole="button"
                        key={i}
                        style={{
                          flex: 1,
                          minHeight: 45,
                          justifyContent: "center",
                          padding: 6,
                          borderRadius: 12,
                          backgroundColor: c.soft,
                        }}
                        onPress={action}
                      >
                        <Text
                          style={[
                            s.label,
                            { fontSize: 14, textAlign: "center" },
                          ]}
                        >
                          {i
                            ? tr
                              ? "Aile koduyla giriş yap"
                              : "Family code"
                            : tr
                              ? "E-posta ile giriş yap"
                              : "Email"}
                        </Text>
                      </Pressable>
                    ),
                )}
              </View>
              <DemoEntry tr={tr} open={demo} />
            </>
          )}
          <View style={s.between}>
            {step > 0 ? (
              <Pressable
                accessibilityRole="button"
                style={{ paddingVertical: 14 }}
                onPress={() => go(step - 1)}
              >
                <Text style={s.meta}>{tr ? "Geri" : "Back"}</Text>
              </Pressable>
            ) : (
              <View />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
