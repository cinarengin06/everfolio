import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./auth";

export async function registerAndroidPushToken(
  db: SupabaseClient<Database>,
  userId: string,
) {
  if (Platform.OS !== "android" || !userId) return null;

  await Notifications.setNotificationChannelAsync("likes", {
    name: "Portfolyo beğenileri",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
    lightColor: "#D6B47C",
  });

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
  const { error } = await db.from("push_devices").upsert(
    {
      user_id: userId,
      expo_push_token: result.data,
      platform: "android",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,expo_push_token" },
  );
  if (error) throw error;
  return result.data;
}
