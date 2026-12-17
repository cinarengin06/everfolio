import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { useEffect } from "react";

let hidden = Platform.OS === "web";

const listeners = new Set<() => void>();
export function useLaunching() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => !hidden,
    () => false,
  );
}
export function finishLaunch() {
  if (hidden) return;
  hidden = true;
  listeners.forEach((fn) => fn());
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
