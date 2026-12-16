import Svg, { Defs, LinearGradient, Stop, Path } from "react-native-svg";
import { ThemeProvider, useTheme } from "../src/theme";
import { useState, useEffect } from "react";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { Image, View } from "react-native";
import { StatusBar } from "expo-status-bar";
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
  const [launch, setLaunch] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLaunch(false), 1300);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor },
        }}
      />
      {(!ready || launch || (!loaded && !error)) && (
        <View
          accessibilityViewIsModal
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              bottom: 0,
              width: "100%",
              height: "31%",
            }}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 390 270"
              preserveAspectRatio="none"
            >
              <Defs>
                <LinearGradient id="leaf" x1="0%" y1="0%" x2="20%" y2="100%">
                  <Stop offset="0" stopColor={dark ? "#263551" : "#FFFFFF"} />
                  <Stop offset="1" stopColor={dark ? "#111829" : "#DDE4EF"} />
                </LinearGradient>
              </Defs>
              <Path
                d="M0 206 C85 218 210 50 390 12 V270 H0Z"
                fill="url(#leaf)"
              />
              <Path
                d="M0 213 C150 180 201 100 390 83 V270 H0Z"
                fill="url(#leaf)"
              />
              <Path d="M0 215 Q210 145 390 154 V270 H0Z" fill="url(#leaf)" />
              <Path d="M0 216 Q210 177 390 207 V270 H0Z" fill="url(#leaf)" />
            </Svg>
          </View>
          <Image
            accessibilityLabel="Everfolio. Little moments. Lasting memories."
            resizeMode="contain"
            style={{ width: "84%", maxWidth: 320, aspectRatio: 1 }}
            source={
              dark
                ? require("../assets/brand/splash-dark.png")
                : require("../assets/brand/splash.png")
            }
          />
        </View>
      )}
    </>
  );
}
