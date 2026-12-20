import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export function favoriteKey(uid: string, id: string) {
  return "everfolio.favorite." + (uid || "demo") + "." + id;
}

export async function isFavorite(key: string) {
  const value =
    Platform.OS === "web"
      ? localStorage.getItem(key)
      : await SecureStore.getItemAsync(key);
  return value === "1";
}

export async function setFavorite(key: string, selected: boolean) {
  if (Platform.OS === "web") {
    if (selected) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } else if (selected) {
    await SecureStore.setItemAsync(key, "1");
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}
