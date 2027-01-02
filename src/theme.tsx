import { appPalettes, premiumPaletteIndex } from "./palettes";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";

const defaultPalette = premiumPaletteIndex;
const paletteKey = "everfolio.palette";
const key = "everfolio.theme";
export const modes = ["light", "dark", "system"] as const;
type Mode = (typeof modes)[number];
const Theme = createContext<{
  palette: number;
  setPalette: (index: number) => void;
  mode: Mode;
  dark: boolean;
  ready: boolean;
  saving: boolean;
  failed: boolean;
  choose: (value: Mode) => void;
}>({
  palette: defaultPalette,
  setPalette: () => {},
  mode: "light",
  dark: false,
  ready: false,
  saving: false,
  failed: false,
  choose: () => {},
});
export const useTheme = () => useContext(Theme);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [palette, select] = useState<number>(defaultPalette);
  const [mode, setMode] = useState<Mode>("light");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const system = useColorScheme();
  useEffect(() => {
    let live = true;
    async function restore() {
      try {
        const value =
          Platform.OS === "web"
            ? localStorage.getItem(key)
            : await SecureStore.getItemAsync(key);
        if (
          live &&
          (value === "light" || value === "dark" || value === "system")
        )
          setMode(value);
        const index = Number(
          (Platform.OS === "web"
            ? localStorage.getItem(paletteKey)
            : await SecureStore.getItemAsync(paletteKey)) ?? defaultPalette,
        );
        if (live && appPalettes[index]) select(index);
      } catch {
        if (live) setFailed(true);
      } finally {
        if (live) setReady(true);
      }
    }
    void restore();
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (ready && Platform.OS !== "web")
      Appearance.setColorScheme(mode === "system" ? "auto" : mode);
  }, [mode, ready]);
  async function setPalette(index: number) {
    if (saving || !ready || !appPalettes[index]) return;
    select(index);
    setSaving(true);
    setFailed(false);
    try {
      if (Platform.OS === "web")
        localStorage.setItem(paletteKey, String(index));
      else await SecureStore.setItemAsync(paletteKey, String(index));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  async function choose(value: Mode) {
    if (saving || !ready) return;
    setMode(value);
    setSaving(true);
    setFailed(false);
    try {
      if (Platform.OS === "web") localStorage.setItem(key, value);
      else await SecureStore.setItemAsync(key, value);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  const dark = mode === "system" ? system === "dark" : mode === "dark";
  return (
    <Theme.Provider
      value={{ palette, setPalette, mode, dark, ready, saving, failed, choose }}
    >
      {children}
    </Theme.Provider>
  );
}
