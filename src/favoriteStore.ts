import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export function favoriteKey(uid: string, id: string) {
  return "everfolio.favorite." + (uid || "demo") + "." + id;
}

export async function claimThemePrompt(uid: string) {
  const key = "everfolio.theme-prompt." + uid;
  if (Platform.OS === "web") {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
  } else {
    if (await SecureStore.getItemAsync(key)) return false;
    await SecureStore.setItemAsync(key, "1");
  }
  return true;
}

function portfolioKey(uid: string) {
  return "everfolio.portfolio-favorites." + uid;
}

export async function readPortfolioFavorites(uid: string): Promise<string[]> {
  const key = portfolioKey(uid);
  const raw =
    Platform.OS === "web"
      ? localStorage.getItem(key)
      : await SecureStore.getItemAsync(key);
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  return Array.isArray(value)
    ? value.filter((id): id is string => typeof id === "string")
    : [];
}

export async function writePortfolioFavorites(uid: string, ids: string[]) {
  const key = portfolioKey(uid);
  if (Platform.OS === "web") {
    if (ids.length) localStorage.setItem(key, JSON.stringify(ids));
    else localStorage.removeItem(key);
  } else if (ids.length)
    await SecureStore.setItemAsync(key, JSON.stringify(ids));
  else await SecureStore.deleteItemAsync(key);
}
