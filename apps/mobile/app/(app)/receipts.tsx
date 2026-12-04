import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { supabase } from "../../src/lib/supabase";

type Receipt = { id: string; receipt_no: string | null; customer_name: string; amount: number; currency_code: string; status: string; created_at: string; description: string | null };

export default function ReceiptsScreen() {
  const [rows, setRows] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setLoading(false); Alert.alert("Session expired", "Please sign in again."); return; }
    const { data, error } = await supabase.from("receipts")
      .select("id,receipt_no,customer_name,amount,currency_code,status,created_at,description")
      .eq("merchant_id", user.id).order("created_at", { ascending: false }).limit(50);
    if (error) Alert.alert("Receipts unavailable", error.message);
    else setRows((data ?? []) as Receipt[]);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>PAYMENTS · PROOF</Text><Text style={styles.title}>Receipt Vault</Text>
    <Text style={styles.muted}>Issued receipts from your shared VynoTap production account.</Text>
    <Pressable onPress={() => void load()} style={styles.refresh}><Text style={styles.link}>Refresh receipts</Text></Pressable>
    {loading ? <ActivityIndicator color="#8B73FF" /> : rows.length === 0 ? <Text style={styles.muted}>No receipts found for this account yet.</Text> : rows.map(row =>
      <View key={row.id} style={styles.card}>
        <View style={styles.row}><Text style={styles.receiptNo}>{row.receipt_no || "Receipt"}</Text><Text style={styles.status}>{row.status.toUpperCase()}</Text></View>
        <Text style={styles.customer}>{row.customer_name}</Text>
        <Text style={styles.amount}>{row.currency_code} {Number(row.amount).toFixed(2)}</Text>
        <Text style={styles.muted}>{row.description || "Transaction receipt"} · {new Date(row.created_at).toLocaleDateString()}</Text>
      </View>
    )}
  </ScrollView>;
}
const styles=StyleSheet.create({screen:{flex:1,backgroundColor:"#0B1220"},content:{padding:20,paddingTop:58,paddingBottom:48},eyebrow:{color:"#A8B4C7",fontSize:10,fontWeight:"900",letterSpacing:1.8},title:{color:"#F8FAFC",fontSize:29,fontWeight:"900",marginTop:8},muted:{color:"#A8B4C7",fontSize:13,lineHeight:20,marginTop:8},refresh:{alignSelf:"flex-end",padding:10},link:{color:"#A78BFA",fontWeight:"700"},card:{backgroundColor:"#151F30",borderColor:"#334155",borderWidth:1,borderRadius:16,padding:15,marginTop:10},row:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},receiptNo:{color:"#F8FAFC",fontWeight:"900",fontSize:15},status:{color:"#A7F3D0",fontSize:10,fontWeight:"900"},customer:{color:"#CBD5E1",fontSize:14,marginTop:10},amount:{color:"#F8FAFC",fontSize:20,fontWeight:"900",marginTop:7}});
