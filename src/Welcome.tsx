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
import Camera from "lucide-react-native/icons/camera";
import Award from "lucide-react-native/icons/award";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import GraduationCap from "lucide-react-native/icons/graduation-cap";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { Brand, headingFont, lift, useDesign } from "./design";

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
const pictures = [
  require("./demo-photos/3.jpg"),
  require("./demo-photos/5.jpg"),
  require("./demo-photos/17.jpg"),
  require("./demo-photos/4.jpg"),
];
export function Welcome({ finish }: { finish: () => void }) {
  const { s, c } = useDesign();
  const { i18n } = useTranslation();
  const tr = i18n.language === "tr";
  const [step, go] = useState(0);
  const { height, width } = useWindowDimensions();
  const compact = height < 720;
  const pages = tr
    ? [
        [
          "İlk resmim",
          "Her çalışma bir anı",
          "Fotoğraf, video ve ses kaydı ekle. Sertifikaları, PDF’leri ve sunumları da aynı yerde sakla.",
        ],
        [
          "İlk konserim",
          "Yıllar içinde neler değişti?",
          "İlk piyano dersinden sahneye çıktığı güne kadar çocuğunun gelişimini takip et. Anılarını bir yıllıkta topla.",
        ],
        [
          "Robotik projem",
          "Okul başvurularına hazırlan",
          "Bazı okullar başvuruda portfolyo ister. Çocuğunun ilgilerini ve emeğini en iyi anlatan projeleri ve başarıları seç.",
        ],
        [
          "Sahne anılarım",
          "Neyi paylaşacağına sen karar ver",
          "Anıların aile alanında kalır. Seçtiklerini PDF olarak gönder veya süreli bir bağlantıyla paylaş.",
        ],
      ]
    : [
        [
          "My first painting",
          "Every creation tells a story",
          "Add photos, videos and audio. Keep certificates, PDFs and presentations together.",
        ],
        [
          "My first concert",
          "See how far they’ve come",
          "Follow your child from the first piano lesson to their first concert. Turn memories into a yearbook.",
        ],
        [
          "My robotics project",
          "Prepare for school applications",
          "Some schools ask for a portfolio. Choose projects and achievements that show your child’s interests and effort.",
        ],
        [
          "On stage",
          "You choose what to share",
          "Memories stay in your family space. Send selected work as a PDF or share a link that expires.",
        ],
      ];
  const [caption, title, body] = pages[step];
  const Icon = [Camera, Award, GraduationCap, ShieldCheck][step];
  const size = Math.min(width - 92, compact ? 210 : 282);
  const last = step === 3;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 540,
          alignSelf: "center",
          paddingHorizontal: 22,
          paddingBottom: 12,
        }}
      >
        <View style={[s.between, { minHeight: 56 }]}>
          <Brand />
          <Pressable
            accessibilityRole="button"
            style={{ padding: 12 }}
            onPress={() => void i18n.changeLanguage(tr ? "en" : "tr")}
          >
            <Text style={s.label}>{tr ? "EN" : "TR"}</Text>
          </Pressable>
        </View>
        <ScrollView
          key={step}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            gap: compact ? 12 : 19,
            paddingVertical: 14,
          }}
        >
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              height: size * 0.89 + 30,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                position: "absolute",
                width: size,
                height: size * 0.85,
                backgroundColor: ["#FFD8C3", "#D1E8EC", "#C8DDF5", "#FFD5D9"][
                  step
                ],
                transform: [{ rotate: "-7deg" }],
                borderRadius: 24,
              }}
            />
            <View
              style={{
                width: size,
                backgroundColor: "#fff",
                borderRadius: 21,
                padding: 9,
                ...lift,
                transform: [{ rotate: "3deg" }],
              }}
            >
              <Image
                source={pictures[step]}
                style={{ width: "100%", height: size * 0.62, borderRadius: 15 }}
              />
              <Text
                style={{
                  color: "#102B4C",
                  fontSize: 18,
                  fontFamily: headingFont,
                  margin: 9,
                }}
              >
                {caption}
              </Text>
              <View
                style={{
                  position: "absolute",
                  right: 10,
                  bottom: 23,
                  backgroundColor: "#102B4C",
                  borderRadius: 30,
                  padding: 13,
                  borderWidth: 3,
                  borderColor: "white",
                }}
              >
                <Icon color="white" size={25} />
              </View>
            </View>
          </View>
          <View
            style={[s.row, { alignSelf: "center" }]}
            accessible
            accessibilityLabel={
              tr
                ? "Adım " + (step + 1) + " / 4"
                : "Step " + (step + 1) + " of 4"
            }
          >
            {pages.map((_, i) => (
              <View
                key={i}
                style={{
                  height: 7,
                  width: i === step ? 26 : 7,
                  borderRadius: 5,
                  backgroundColor: i === step ? c.ink : c.line,
                }}
              />
            ))}
          </View>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={[
              s.title,
              { textAlign: "center", fontSize: compact ? 26 : 31 },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              s.body,
              {
                textAlign: "center",
                color: c.sub,
                fontSize: 17,
                lineHeight: 25,
                paddingHorizontal: 6,
              },
            ]}
          >
            {body}
          </Text>
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          onPress={() => (last ? finish() : go(step + 1))}
          style={({ pressed }) => [
            s.row,
            {
              justifyContent: "center",
              backgroundColor: c.ink,
              minHeight: 56,
              borderRadius: 18,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[s.label, { color: c.bg }]}>
            {last
              ? tr
                ? "E-posta ile başla"
                : "Continue with email"
              : tr
                ? "Devam et"
                : "Continue"}
          </Text>
          <ArrowRight size={20} color={c.bg} />
        </Pressable>
        <View style={[s.between, { minHeight: 48 }]}>
          {step > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => go(step - 1)}
              style={{ padding: 12 }}
            >
              <Text style={s.meta}>{tr ? "Geri" : "Back"}</Text>
            </Pressable>
          ) : (
            <View />
          )}
          {!last && (
            <Pressable
              accessibilityRole="button"
              onPress={finish}
              style={{ padding: 12 }}
            >
              <Text style={s.label}>
                {tr ? "Atla ve giriş yap" : "Skip and sign in"}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
