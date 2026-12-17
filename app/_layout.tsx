import { ThemeProvider, useTheme } from "../src/theme";
import * as SplashScreen from "expo-splash-screen";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { Platform } from "react-native";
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
  const { dark, ready } = useTheme();
  const backgroundColor = dark ? "#101723" : "#F5F6F8";
  if (Platform.OS !== "web" && (!ready || (!loaded && !error))) return null;
  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor },
        }}
      />
    </>
  );
}
