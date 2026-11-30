import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { supabase } from "../../src/lib/supabase";

type Merchant = { business_name: string; owner_name: string | null; phone: string | null; pay_now_enabled: boolean };
type Profile = { trading_name: string | null; description: string | null; industry: string | null; country: string | null; province: string | null; city: string | null; website: string | null; business_email: string | null; logo_url: string | null };

export default function PassportScreen() {
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setLoading(false); Alert.alert("Session expired", "Please sign in again."); return; }
    const [m, p] = await Promise.all([
      supabase.from("merchants").select("business_name,owner_name,phone,pay_now_enabled").eq("id", user.id).maybeSingle(),
      supabase.from("business_profiles").select("trading_name,description,industry,country,province,city,website,business_email,logo_url").eq("merchant_id", user.id).maybeSingle(),
    ]);
    if (m.error || p.error) Alert.alert("Business Passport unavailable", m.error?.message || p.error?.message || "Unable to load business profile.");
    setMerchant(m.data as Merchant | null);
    setProfile(p.data as Profile | null);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>BUSINESS IDENTITY · TRUST</Text><Text style={styles.title}>Business Passport</Text>
    <Text style={styles.muted}>Your existing production business profile, shared with the VynoTap website.</Text>
    <Pressable onPress={() => void load()} style={styles.refresh}><Text style={styles.link}>Refresh profile</Text></Pressable>
    {loading ? <ActivityIndicator color="#8B73FF" /> : <>
      <View style={styles.hero}><Text style={styles.kicker}>VYNOTAP BUSINESS</Text><Text style={styles.business}>{profile?.trading_name || merchant?.business_name || "Business name not set"}</Text><Text style={styles.muted}>{profile?.industry || "Business profile"}</Text></View>
      <View style={styles.card}>
        <Field label="Registered / account name" value={merchant?.business_name} />
        <Field label="Trading name" value={profile?.trading_name} />
        <Field label="Owner / contact" value={merchant?.owner_name} />
        <Field label="Phone" value={merchant?.phone} />
        <Field label="Business email" value={profile?.business_email} />
        <Field label="Location" value={[profile?.city, profile?.province, profile?.country].filter(Boolean).join(", ")} />
        <Field label="Website" value={profile?.website} />
        <Field label="Pay Now" value={merchant?.pay_now_enabled ? "Enabled" : "Not enabled"} />
        <Field label="Description" value={profile?.description} />
      </View>
      {!merchant && <Text style={styles.muted}>No merchant profile was found for this signed-in account. Complete business onboarding on the website first.</Text>}
    </>}
  </ScrollView>;
}
function Field({label,value}:{label:string;value?:string|null}) { return <View style={styles.field}><Text style={styles.label}>{label.toUpperCase()}</Text><Text style={styles.value}>{value || "Not provided"}</Text></View>; }
const styles=StyleSheet.create({screen:{flex:1,backgroundColor:"#0B1220"},content:{padding:20,paddingTop:58,paddingBottom:48},eyebrow:{color:"#A8B4C7",fontSize:10,fontWeight:"900",letterSpacing:1.8},title:{color:"#F8FAFC",fontSize:29,fontWeight:"900",marginTop:8},muted:{color:"#A8B4C7",fontSize:13,lineHeight:20,marginTop:8},refresh:{alignSelf:"flex-end",padding:10},link:{color:"#A78BFA",fontWeight:"700"},hero:{backgroundColor:"#123B36",borderWidth:1,borderColor:"#1D665B",borderRadius:20,padding:20,marginTop:14},kicker:{color:"#A7F3D0",fontSize:10,fontWeight:"900",letterSpacing:1.5},business:{color:"#F8FAFC",fontSize:24,fontWeight:"900",marginTop:8},card:{backgroundColor:"#151F30",borderWidth:1,borderColor:"#334155",borderRadius:18,padding:16,marginTop:14},field:{paddingVertical:10,borderBottomWidth:1,borderBottomColor:"#334155"},label:{color:"#A8B4C7",fontSize:9,fontWeight:"900",letterSpacing:1},value:{color:"#F8FAFC",fontSize:14,fontWeight:"700",marginTop:5}});
