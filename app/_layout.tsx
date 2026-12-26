import { useDesign } from "../src/design";
import { word } from "../src/languages";
import { useTranslation } from "react-i18next";
import { restoreLanguage } from "../src/i18n";
import { useLaunching } from "../src/launch";
import { useState, useEffect } from "react";
import { ThemeProvider, useTheme } from "../src/theme";
import * as SplashScreen from "expo-splash-screen";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { Platform, Image, View, Text } from "react-native";
import { StatusBar } from "expo-status-bar";
// Keep the native launch screen visible until the initial route is ready.
if (Platform.OS !== "web")
  void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  return (
    <ThemeProvider>
      <Root />
    </ThemeProvider>
  );
}
function Root() {
  const [loaded, error] = useFonts({
    InterRegular: require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    InterSemi: require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
  });
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState("");
  const launching = useLaunching();
  const [painted, paint] = useState(false);
  const [minimum, elapsed] = useState(false);
  useEffect(() => {
    void restoreLanguage.then(setLanguage, () => setLanguage("tr"));
  }, []);
  useEffect(() => {
    if (!painted || Platform.OS === "web") return;
    const frame = requestAnimationFrame(() => SplashScreen.hide());
    const timer = setTimeout(() => elapsed(true), 700);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [painted]);
  const splash = Platform.OS !== "web" && (launching || !minimum);
  const { dark, ready } = useTheme();
  const backgroundColor = useDesign().c.bg;
  if (Platform.OS !== "web" && (!language || !ready || (!loaded && !error)))
    return null;
  return (
    <>
      <StatusBar style={!splash && dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor,
            direction: i18n.language === "ar" ? "rtl" : "ltr",
          },
        }}
      />
      {splash && (
        <View
          accessibilityViewIsModal
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "#F5F6F8",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {language === "en" || language === "tr" ? (
            <Image
              fadeDuration={0}
              accessibilityLabel={
                language !== "tr"
                  ? "Everfolio. Moments that last forever."
                  : "Everfolio. Küçük anlar, sonsuz hatıralar."
              }
              source={
                language !== "tr"
                  ? require("../assets/brand/splash-en.png")
                  : require("../assets/brand/splash-tr.png")
              }
              style={{ width: 320, height: 320 }}
              resizeMode="contain"
              onLoadEnd={() => paint(true)}
            />
          ) : (
            <View
              style={{ alignItems: "center", gap: 12, paddingHorizontal: 24 }}
            >
              <Image
                fadeDuration={0}
                source={require("../assets/brand/mark.png")}
                style={{ width: 116, height: 116 }}
                resizeMode="contain"
                onLoadEnd={() => paint(true)}
              />
              <Text
                style={{ fontSize: 36, color: "#17283D", fontWeight: "700" }}
              >
                Everfolio
              </Text>
              <Text
                style={{ textAlign: "center", fontSize: 17, color: "#46556B" }}
              >
                {word(
                  language,
                  "Küçük anlar, sonsuz hatıralar.",
                  "Moments that last forever.",
                )}
              </Text>
            </View>
          )}
        </View>
      )}
    </>
  );
}
