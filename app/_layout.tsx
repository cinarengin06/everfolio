import { useState, useEffect } from "react";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { Image, View, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
export default function Layout() {
  const [loaded, error] = useFonts({
    NunitoBlack: require("@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf"),
    NunitoBold: require("@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf"),
    InterRegular: require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    InterSemi: require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
  });
  const dark = useColorScheme() === "dark";
  const backgroundColor = dark ? "#101723" : "#FFF4E6";
  const [launch, setLaunch] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLaunch(false), 1300);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor },
        }}
      />
      {(launch || (!loaded && !error)) && (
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
          <Image
            accessibilityLabel="Everfolio"
            resizeMode="contain"
            style={{ width: 226, height: 226 }}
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
