import { AppState, Platform } from "react-native";
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock } from "@supabase/supabase-js";

// IMPORTANT: the native client points to the exact production Supabase project
// used by vynotap.com. This is a public publishable key, never a service-role key.
// Auth identities, merchant IDs, invoices, receipts and catalogue rows are shared.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://pddjualtnhgmplampucn.supabase.co";
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_31VRHyY4ze-5FqJU7CKooA_PzYUIYCH";

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("VynoTap production connection is not configured.");
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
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
