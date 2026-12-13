import "react-native-url-polyfill/auto";
import { createClient, processLock } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as secure from "expo-secure-store";
import { config, type Database } from "./auth";
const env = config.safeParse({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  key: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
const native = Platform.OS !== "web";
export const client = env.success
  ? createClient<Database>(env.data.url, env.data.key, {
      auth: {
        persistSession: native,
        flowType: "implicit",
        detectSessionInUrl: !native,
        autoRefreshToken: true,
        lock: processLock,
        storage: native
          ? {
              getItem: secure.getItemAsync,
              setItem: secure.setItemAsync,
              removeItem: secure.deleteItemAsync,
            }
          : undefined,
      },
    })
  : null;
