import { useEffect, useState } from "react";
import { ActivityIndicator, Text, Pressable, View } from "react-native";
import { Redirect } from "expo-router";
import { supabase } from "../src/lib/supabase";

type Destination = "/sign-in" | "/(app)" | "/(app)/onboarding";
type Stage = "Starting VynoTap…" | "Checking secure sign-in…" | "Verifying account…" | "Loading business profile…";

function withTimeout<T>(operation: PromiseLike<T>, label: string, ms = 15000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    operation.then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

export default function IndexRoute() {
  const [destination, setDestination] = useState<Destination>();
  const [problem, setProblem] = useState("");
  const [stage, setStage] = useState<Stage>("Starting VynoTap…");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const resolve = async () => {
      setDestination(undefined);
      setProblem("");
      setStage("Checking secure sign-in…");
      try {
        const { data: { session }, error: sessionError } = await withTimeout(
          supabase.auth.getSession(),
          "VynoTap couldn't read the secure sign-in session. Please retry."
        );
        if (sessionError) throw sessionError;
        if (!session) {
          if (active) setDestination("/sign-in");
          return;
        }

        if (active) setStage("Verifying account…");
        const { data: { user }, error: userError } = await withTimeout(
          supabase.auth.getUser(),
          "VynoTap couldn't verify your account. Check your internet connection and retry."
        );
        if (userError) throw userError;
        if (!user) {
          if (active) setDestination("/sign-in");
          return;
        }

        if (active) setStage("Loading business profile…");
        const { data: merchant, error } = await withTimeout(
          supabase.from("merchants").select("id,business_name").eq("id", user.id).maybeSingle(),
          "VynoTap couldn't load your business profile. Check your internet connection and retry."
        );
        if (error) throw new Error("We couldn't load your business profile. Please retry.");
        if (active) setDestination(merchant?.business_name ? "/(app)" : "/(app)/onboarding");
      } catch (e) {
        if (active) setProblem(e instanceof Error ? e.message : "VynoTap couldn't start. Please try again.");
      }
    };
    void resolve();
    return () => { active = false; };
  }, [retry]);

  if (problem) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: "#0B1220" }}>
        <Text style={{ color: "#F8FAFC", fontSize: 20, fontWeight: "900", textAlign: "center" }}>VynoTap couldn't finish starting</Text>
        <Text style={{ color: "#CBD5E1", fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 12 }}>{problem}</Text>
        <Pressable onPress={() => setRetry(value => value + 1)} style={{ marginTop: 22, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, backgroundColor: "#6C4CF1" }}>
          <Text style={{ color: "#FFFFFF", fontWeight: "800" }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!destination) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: "#0B1220" }}>
        <ActivityIndicator color="#6C4CF1" size="large" />
        <Text style={{ color: "#CBD5E1", marginTop: 18, fontSize: 14 }}>{stage}</Text>
      </View>
    );
  }
  return <Redirect href={destination} />;
}
