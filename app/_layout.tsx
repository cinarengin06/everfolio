import { restoreLanguage } from "../src/i18n";
import { useLaunching } from "../src/launch";
import { useState, useEffect } from "react";
import { ThemeProvider, useTheme } from "../src/theme";
import * as SplashScreen from "expo-splash-screen";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { Platform, Image, View } from "react-native";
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
    NunitoBlack: require("@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf"),
    NunitoBold: require("@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf"),
    InterRegular: require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    InterSemi: require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
  });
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
  const backgroundColor = dark ? "#1E1326" : "#FFFDF7";
  if (Platform.OS !== "web" && (!language || !ready || (!loaded && !error)))
    return null;
  return (
    <>
      <StatusBar style={!splash && dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor },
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
          <Image
            fadeDuration={0}
            accessibilityLabel={
              language === "en"
                ? "Everfolio. Moments that last forever."
                : "Everfolio. Küçük anlar, sonsuz hatıralar."
            }
            source={
              language === "en"
                ? require("../assets/brand/splash-en.png")
                : require("../assets/brand/splash-tr.png")
            }
            style={{ width: 320, height: 320 }}
            resizeMode="contain"
            onLoadEnd={() => paint(true)}
          />
        </View>
      )}
    </>
  );
}
