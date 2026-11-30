import { AppState, Platform } from "react-native";
import "react-native-url-polyfill/auto";
import * as SecureStore from "expo-secure-store";
import { createClient, processLock } from "@supabase/supabase-js";

const CHUNK_SIZE = 1800;
const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const meta = await SecureStore.getItemAsync(key + ":chunk-count");
    if (!meta) return SecureStore.getItemAsync(key);
    const count = Number(meta);
    if (!Number.isInteger(count) || count < 1 || count > 20) return null;
    const chunks = await Promise.all(
      Array.from({ length: count }, (_, index) => SecureStore.getItemAsync(key + ":" + index))
    );
    if (chunks.some(chunk => chunk === null)) return null;
    try { return decodeURIComponent(chunks.join("")); }
    catch { return null; }
  },
  async setItem(key: string, value: string): Promise<void> {
    const previousCount = Number(await SecureStore.getItemAsync(key + ":chunk-count") || "0");
    const encoded = encodeURIComponent(value);
    const chunks = encoded.match(new RegExp(".{1," + CHUNK_SIZE + "}", "g")) ?? [""];
    if (chunks.length > 20) throw new Error("Authentication session is larger than secure storage allows.");
    await Promise.all(chunks.map((chunk, index) =>
      SecureStore.setItemAsync(key + ":" + index, chunk)
    ));
    await SecureStore.setItemAsync(key + ":chunk-count", String(chunks.length));
    await SecureStore.deleteItemAsync(key);
    for (let index = chunks.length; index < previousCount; index++) {
      await SecureStore.deleteItemAsync(key + ":" + index);
    }
  },
  async removeItem(key: string): Promise<void> {
    const count = Number(await SecureStore.getItemAsync(key + ":chunk-count") || "0");
    await SecureStore.deleteItemAsync(key);
    await SecureStore.deleteItemAsync(key + ":chunk-count");
    for (let index = 0; index < Math.min(count, 20); index++) {
      await SecureStore.deleteItemAsync(key + ":" + index);
    }
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://pddjualtnhgmplampucn.supabase.co";
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_31VRHyY4ze-5FqJU7CKooA_PzYUIYCH";

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("VynoTap production connection is not configured.");
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    ...(Platform.OS !== "web" ? { storage: secureSessionStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    lock: processLock,
  },
});

if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
