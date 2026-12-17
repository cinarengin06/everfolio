import * as SplashScreen from "expo-splash-screen";
import { Platform } from "react-native";
import { useEffect } from "react";

let hidden = Platform.OS === "web";

export function finishLaunch() {
  if (hidden) return;
  hidden = true;
  SplashScreen.hide();
}

// Give the first committed screen time to reach the native view hierarchy.
export function useLaunchReady(ready: boolean) {
  useEffect(() => {
    if (!ready || hidden) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(finishLaunch);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
}
