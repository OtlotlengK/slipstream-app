import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import * as Crypto from "expo-crypto";
import { supabase } from "../../src/lib/supabase";

type Invoice = { id: string; invoice_no: string; customer_name: string; total: number; currency: string; status: string; issue_date: string; due_date: string | null };
type CatalogueItem = { id: string; item_type: "product" | "service"; name: string; unit_price: number };
type LineItem = { description: string; quantity: number; unit_price: number };

export default function InvoicesScreen() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [currency, setCurrency] = useState("ZAR");
  const [customer, setCustomer] = useState("");
  const [dueDate, setDueDate] = useState(defaultDueDate());
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [lines, setLines] = useState<LineItem[]>([]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + Math.round(line.quantity * line.unit_price * 100) / 100, 0), [lines]);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setLoading(false); Alert.alert("Session expired", "Please sign in again."); return; }
    const [invoiceResult, catalogueResult, profileResult] = await Promise.all([
      supabase.from("invoices").select("id,invoice_no,customer_name,total,currency,status,issue_date,due_date")
        .eq("merchant_id", user.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("merchant_catalogue_items").select("id,item_type,name,unit_price")
        .eq("merchant_id", user.id).eq("is_active", true).order("name", { ascending: true }),
      supabase.from("business_profiles").select("currency_code").eq("merchant_id", user.id).maybeSingle(),
    ]);
    if (invoiceResult.error) Alert.alert("Invoices unavailable", invoiceResult.error.message);
    else setRows((invoiceResult.data ?? []) as Invoice[]);
    if (catalogueResult.error) Alert.alert("Catalogue unavailable", catalogueResult.error.message);
    else setCatalogue((catalogueResult.data ?? []) as CatalogueItem[]);
    if (profileResult.error) Alert.alert("Business currency unavailable", profileResult.error.message);
    else setCurrency(profileResult.data?.currency_code?.toUpperCase() || "ZAR");
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const addLine = (description: string, unitPrice: number) => {
    const qty = Number(quantity.replace(",", "."));
    if (!description.trim() || !Number.isFinite(unitPrice) || unitPrice <= 0 || !Number.isFinite(qty) || qty <= 0) {
      Alert.alert("Check line item", "Enter a valid item and a quantity and unit price greater than zero.");
      return;
    }
    setLines(current => [...current, { description: description.trim(), quantity: qty, unit_price: unitPrice }]);
    setItemName(""); setItemPrice(""); setQuantity("1");
  };

  const addCustomLine = () => {
    const price = Number(itemPrice.replace(",", "."));
    addLine(itemName, price);
  };

  const createInvoice = async () => {
    if (!customer.trim()) { Alert.alert("Customer required", "Enter the customer's name."); return; }
    if (lines.length === 0) { Alert.alert("Add an item", "Add at least one product or service to the invoice."); return; }
    const today = localDate();
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dueDate) || dueDate < today) { Alert.alert("Check due date", "Enter a valid due date that is today or later (YYYY-MM-DD)."); return; }
    if (subtotal <= 0) { Alert.alert("Invalid total", "The invoice total must be greater than zero."); return; }
    setBusy(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Your session has expired. Please sign in again.");
      const publicToken = Array.from(await Crypto.getRandomBytesAsync(32))
        .map(byte => byte.toString(16).padStart(2, "0")).join("");
      const issueDate = localDate();
      const { data, error } = await supabase.rpc("create_invoice", {
        p_customer_name: customer.trim(),
        p_customer_email: email.trim() || null,
        p_customer_phone: phone.trim() || null,
        p_issue_date: issueDate,
        p_due_date: dueDate,
        p_line_items: lines,
        p_subtotal: Number(subtotal.toFixed(2)),
        p_tax_rate: 0,
        p_discount_amount: 0,
        p_notes: notes.trim() || null,
        p_public_token: publicToken,
        p_currency: currency,
      });
      if (error) throw error;
      const created = data as { id?: string; invoice_no?: string; total?: number; currency?: string; public_token?: string } | null;
      if (!created?.id || !created.invoice_no) throw new Error("The invoice was not confirmed by the production service.");
      const invoiceToken = created.public_token || publicToken;
      const invoiceUrl = "https://www.vynotap.com/invoice.html?token=" + encodeURIComponent(invoiceToken);
      const shareMessage = "Hello " + customer.trim() + ",\\n\\nPlease find your VynoTap invoice " + created.invoice_no + ".\\nAmount due: " + currency + " " + Number(created.total ?? subtotal).toFixed(2) + "\\nDue date: " + dueDate + "\\n\\nSecure invoice link:\\n" + invoiceUrl;
      setCustomer(""); setEmail(""); setPhone(""); setLines([]); setNotes(""); setDueDate(defaultDueDate());
      await load();
      try { await Share.share({ message: shareMessage, title: "VynoTap invoice " + created.invoice_no }); }
      catch { Alert.alert("Invoice created", created.invoice_no + " was saved. You can share this secure link: " + invoiceUrl); }
    } catch (e) {
      Alert.alert("Could not create invoice", e instanceof Error ? e.message : "Please try again.");
    } finally { setBusy(false); }
  };

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={styles.eyebrow}>MONEY · BILLING</Text><Text style={styles.title}>Invoice Centre</Text>
    <Text style={styles.muted}>Create invoices with the production invoice RPC or view records created on the website.</Text>

    <View style={styles.form}>
      <Text style={styles.section}>Create an invoice</Text>
      <TextInput value={customer} onChangeText={setCustomer} placeholder="Customer name *" placeholderTextColor="#8290A4" style={styles.input} />
      <TextInput value={email} onChangeText={setEmail} placeholder="Customer email (optional)" placeholderTextColor="#8290A4" keyboardType="email-address" autoCapitalize="none" style={styles.input} />
      <TextInput value={phone} onChangeText={setPhone} placeholder="Customer phone (optional)" placeholderTextColor="#8290A4" keyboardType="phone-pad" style={styles.input} />
      <TextInput value={dueDate} onChangeText={setDueDate} placeholder="Due date (YYYY-MM-DD)" placeholderTextColor="#8290A4" style={styles.input} />

      {catalogue.length > 0 && <>
        <Text style={styles.subhead}>Choose from your shared catalogue · {currency}</Text>
        {catalogue.map(item => <Pressable key={item.id} onPress={() => addLine(item.name, Number(item.unit_price))} style={styles.catalogueItem}>
          <View style={{ flex: 1 }}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.itemType}>{item.item_type.toUpperCase()}</Text></View>
          <Text style={styles.price}>{currency} {Number(item.unit_price).toFixed(2)}  +</Text>
        </Pressable>)}
      </>}

      <Text style={styles.subhead}>Add a custom line item</Text>
      <TextInput value={itemName} onChangeText={setItemName} placeholder="Product or service description" placeholderTextColor="#8290A4" style={styles.input} />
      <View style={styles.row}>
        <TextInput value={itemPrice} onChangeText={setItemPrice} placeholder={`Unit price (${currency})`} placeholderTextColor="#8290A4" keyboardType="decimal-pad" style={[styles.input, { flex: 1 }]} />
        <TextInput value={quantity} onChangeText={setQuantity} placeholder="Qty" placeholderTextColor="#8290A4" keyboardType="decimal-pad" style={[styles.input, { width: 86 }]} />
      </View>
      <Pressable onPress={addCustomLine} style={styles.secondary}><Text style={styles.secondaryText}>Add line item</Text></Pressable>

      {lines.map((line, index) => <View key={index} style={styles.line}>
        <View style={{ flex: 1 }}><Text style={styles.itemName}>{line.description}</Text><Text style={styles.muted}>{line.quantity} × {currency} {line.unit_price.toFixed(2)}</Text></View>
        <Text style={styles.price}>{currency} {(line.quantity * line.unit_price).toFixed(2)}</Text>
        <Pressable onPress={() => setLines(current => current.filter((_, i) => i !== index))}><Text style={styles.remove}>×</Text></Pressable>
      </View>)}
      <TextInput value={notes} onChangeText={setNotes} placeholder="Notes (optional)" placeholderTextColor="#8290A4" style={[styles.input, { minHeight: 72 }]} multiline />
      <View style={styles.totalRow}><Text style={styles.totalLabel}>Subtotal · {currency}</Text><Text style={styles.total}>{currency} {subtotal.toFixed(2)}</Text></View>
      <Text style={styles.hint}>Tax and discount are currently set to zero. Your production database validates line items, subtotal and business currency.</Text>
      <Pressable disabled={busy} onPress={createInvoice} style={styles.primary}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Create invoice</Text>}
      </Pressable>
    </View>

    <View style={styles.listHeader}><Text style={styles.section}>Recent invoices</Text><Pressable onPress={() => void load()}><Text style={styles.link}>Refresh</Text></Pressable></View>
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

function localDate() { const now = new Date(); return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-"); }
function defaultDueDate() { const due = new Date(); due.setDate(due.getDate() + 7); return [due.getFullYear(), String(due.getMonth() + 1).padStart(2, "0"), String(due.getDate()).padStart(2, "0")].join("-"); }

const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:"#0B1220"},content:{padding:20,paddingTop:58,paddingBottom:48},
  eyebrow:{color:"#A8B4C7",fontSize:10,fontWeight:"900",letterSpacing:1.8},title:{color:"#F8FAFC",fontSize:29,fontWeight:"900",marginTop:8},
  muted:{color:"#A8B4C7",fontSize:12,lineHeight:19,marginTop:6},form:{backgroundColor:"#151F30",borderColor:"#334155",borderWidth:1,borderRadius:20,padding:16,marginTop:20},
  section:{color:"#F8FAFC",fontSize:18,fontWeight:"900"},subhead:{color:"#CBD5E1",fontSize:12,fontWeight:"800",marginTop:18,marginBottom:8},
  input:{color:"#F8FAFC",backgroundColor:"#0B1220",borderWidth:1,borderColor:"#475569",borderRadius:12,padding:13,marginTop:9},
  row:{flexDirection:"row",alignItems:"center",gap:8},catalogueItem:{flexDirection:"row",alignItems:"center",backgroundColor:"#0B1220",borderColor:"#334155",borderWidth:1,borderRadius:12,padding:12,marginTop:7},
  itemName:{color:"#F8FAFC",fontSize:13,fontWeight:"800"},itemType:{color:"#A78BFA",fontSize:9,fontWeight:"900",marginTop:4,letterSpacing:1},
  price:{color:"#A7F3D0",fontSize:13,fontWeight:"900"},secondary:{backgroundColor:"#2B3547",borderRadius:11,padding:13,alignItems:"center",marginTop:10},
  secondaryText:{color:"#F8FAFC",fontWeight:"800"},line:{flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderBottomColor:"#334155",paddingVertical:12},
  remove:{color:"#FCA5A5",fontSize:23,fontWeight:"700",paddingHorizontal:6},totalRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:18,paddingTop:14,borderTopWidth:1,borderTopColor:"#475569"},
  totalLabel:{color:"#CBD5E1",fontWeight:"800"},total:{color:"#F8FAFC",fontSize:21,fontWeight:"900",marginTop:8},hint:{color:"#A8B4C7",fontSize:10,lineHeight:16,marginTop:8},
  primary:{backgroundColor:"#6C4CF1",borderRadius:12,minHeight:52,alignItems:"center",justifyContent:"center",marginTop:16},primaryText:{color:"#fff",fontWeight:"900"},
  listHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:28,marginBottom:10},link:{color:"#A78BFA",fontWeight:"700"},
  card:{backgroundColor:"#151F30",borderColor:"#334155",borderWidth:1,borderRadius:16,padding:15,marginTop:10},invoiceNo:{color:"#F8FAFC",fontWeight:"900",fontSize:15},
  status:{color:"#A7F3D0",fontSize:10,fontWeight:"900"},customer:{color:"#CBD5E1",fontSize:14,marginTop:10}
});
