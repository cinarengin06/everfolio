import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./auth";

type NativePlatform = "android" | "ios";

export async function registerPushToken(
  db: SupabaseClient<Database>,
  userId: string,
) {
  if ((Platform.OS !== "android" && Platform.OS !== "ios") || !userId) {
    return null;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("likes", {
      name: "Portfolyo beğenileri",
      importance: 4, // AndroidImportance.HIGH (Expo enum value)
      vibrationPattern: [0, 250, 150, 250],
      lightColor: "#D6B47C",
    });
    await Notifications.setNotificationChannelAsync("family", {
      name: "Aile bildirimleri",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 250, 150, 250],
      lightColor: "#B3976C",
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (permission.status !== "granted") {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (permission.status !== "granted") return null;

  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error("EAS project ID is missing");

  const result = await Notifications.getExpoPushTokenAsync({ projectId });
  const platform = Platform.OS as NativePlatform;
  const { error } = await db.from("push_devices").upsert(
    {
      user_id: userId,
      expo_push_token: result.data,
      platform,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,expo_push_token" },
  );
  if (error) throw error;
  return result.data;
}

export async function unregisterPushToken(
  db: SupabaseClient<Database>,
  userId: string,
) {
  if ((Platform.OS !== "android" && Platform.OS !== "ios") || !userId) return;

  const permission = await Notifications.getPermissionsAsync();
  if (permission.status !== "granted") return;

  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return;

  const result = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await db
    .from("push_devices")
    .delete()
    .eq("user_id", userId)
    .eq("expo_push_token", result.data);
  if (error) throw error;
}
