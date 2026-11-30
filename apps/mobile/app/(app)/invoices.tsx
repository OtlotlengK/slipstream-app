import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, Alert } from "react-native";
import { supabase } from "../../src/lib/supabase";

type Invoice = { id: string; invoice_no: string; customer_name: string; total: number; currency: string; status: string; issue_date: string; due_date: string | null };

export default function InvoicesScreen() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setLoading(false); Alert.alert("Session expired", "Please sign in again."); return; }
    const { data, error } = await supabase.from("invoices")
      .select("id,invoice_no,customer_name,total,currency,status,issue_date,due_date")
      .eq("merchant_id", user.id).order("created_at", { ascending: false }).limit(50);
    if (error) Alert.alert("Invoices unavailable", error.message);
    else setRows((data ?? []) as Invoice[]);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>MONEY · BILLING</Text><Text style={styles.title}>Invoice Centre</Text>
    <Text style={styles.muted}>Live invoices from the same VynoTap account used on the website.</Text>
    <Pressable onPress={() => void load()} style={styles.refresh}><Text style={styles.link}>Refresh invoices</Text></Pressable>
    {loading ? <ActivityIndicator color="#8B73FF" /> : rows.length === 0 ? <Text style={styles.muted}>No invoices found for this account yet.</Text> : rows.map(row =>
      <View key={row.id} style={styles.card}>
        <View style={styles.row}><Text style={styles.invoiceNo}>{row.invoice_no}</Text><Text style={styles.status}>{row.status.toUpperCase()}</Text></View>
        <Text style={styles.customer}>{row.customer_name}</Text>
        <Text style={styles.total}>{row.currency} {Number(row.total).toFixed(2)}</Text>
        <Text style={styles.muted}>Issued {row.issue_date}{row.due_date ? ` · Due ${row.due_date}` : ""}</Text>
      </View>
    )}
  </ScrollView>;
}
const styles=StyleSheet.create({screen:{flex:1,backgroundColor:"#0B1220"},content:{padding:20,paddingTop:58,paddingBottom:48},eyebrow:{color:"#A8B4C7",fontSize:10,fontWeight:"900",letterSpacing:1.8},title:{color:"#F8FAFC",fontSize:29,fontWeight:"900",marginTop:8},muted:{color:"#A8B4C7",fontSize:13,lineHeight:20,marginTop:8},refresh:{alignSelf:"flex-end",padding:10},link:{color:"#A78BFA",fontWeight:"700"},card:{backgroundColor:"#151F30",borderColor:"#334155",borderWidth:1,borderRadius:16,padding:15,marginTop:10},row:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},invoiceNo:{color:"#F8FAFC",fontWeight:"900",fontSize:15},status:{color:"#A7F3D0",fontSize:10,fontWeight:"900"},customer:{color:"#CBD5E1",fontSize:14,marginTop:10},total:{color:"#F8FAFC",fontSize:20,fontWeight:"900",marginTop:7}});
