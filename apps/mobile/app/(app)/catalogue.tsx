import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "../../src/lib/supabase";

type Item = { id: string; item_type: "product" | "service"; name: string; description: string | null; unit_price: number; is_active: boolean };

export default function CatalogueScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [itemType, setItemType] = useState<"product" | "service">("product");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setLoading(false); Alert.alert("Session expired", "Please sign in again."); return; }
    const { data, error } = await supabase.from("merchant_catalogue_items")
      .select("id,item_type,name,description,unit_price,is_active")
      .eq("merchant_id", user.id).eq("is_active", true).order("created_at", { ascending: false });
    if (error) Alert.alert("Catalogue unavailable", error.message);
    else setItems((data ?? []) as Item[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const addItem = async () => {
    const numericPrice = Number(price.replace(",", "."));
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      Alert.alert("Check item details", "Enter an item name and a price greater than zero.");
      return;
    }
    setBusy(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setBusy(false); Alert.alert("Session expired", "Please sign in again."); return; }
    const { error } = await supabase.from("merchant_catalogue_items").insert({
      merchant_id: user.id, item_type: itemType, name: name.trim(),
      description: description.trim() || null, unit_price: numericPrice,
    });
    setBusy(false);
    if (error) { Alert.alert("Could not save item", error.message); return; }
    setName(""); setPrice(""); setDescription("");
    await load();
  };

  const deactivate = async (id: string) => {
    const { error } = await supabase.from("merchant_catalogue_items")
      .update({ is_active: false, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) Alert.alert("Could not update item", error.message);
    else await load();
  };

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>PRODUCTS · SERVICES</Text>
    <Text style={styles.title}>Product Catalogue</Text>
    <Text style={styles.muted}>Saved here, available to select when you create invoices on the website or app.</Text>
    <View style={styles.card}>
      <Text style={styles.section}>Add an item</Text>
      <View style={styles.row}>
        <Pressable onPress={() => setItemType("product")} style={[styles.type, itemType === "product" && styles.selected]}><Text style={styles.typeText}>Product</Text></Pressable>
        <Pressable onPress={() => setItemType("service")} style={[styles.type, itemType === "service" && styles.selected]}><Text style={styles.typeText}>Service</Text></Pressable>
      </View>
      <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor="#8290A4" style={styles.input} />
      <TextInput value={price} onChangeText={setPrice} placeholder="Unit price (ZAR)" placeholderTextColor="#8290A4" keyboardType="decimal-pad" style={styles.input} />
      <TextInput value={description} onChangeText={setDescription} placeholder="Description (optional)" placeholderTextColor="#8290A4" style={styles.input} />
      <Pressable disabled={busy} onPress={addItem} style={styles.primary}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Save to catalogue</Text>}
      </Pressable>
    </View>
    <View style={styles.listHeader}><Text style={styles.section}>Your saved items</Text><Pressable onPress={() => void load()}><Text style={styles.link}>Refresh</Text></Pressable></View>
    {loading ? <ActivityIndicator color="#8B73FF" /> : items.length === 0 ? <Text style={styles.muted}>No products or services saved yet.</Text> : items.map(item =>
      <View key={item.id} style={styles.item}>
        <View style={{ flex: 1 }}>
          <Text style={styles.itemType}>{item.item_type.toUpperCase()}</Text>
          <Text style={styles.itemName}>{item.name}</Text>
          {!!item.description && <Text style={styles.muted}>{item.description}</Text>}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.price}>R {Number(item.unit_price).toFixed(2)}</Text>
          <Pressable onPress={() => void deactivate(item.id)}><Text style={styles.remove}>Archive</Text></Pressable>
        </View>
      </View>
    )}
  </ScrollView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0B1220" }, content: { padding: 20, paddingTop: 58, paddingBottom: 48 },
  eyebrow: { color: "#A8B4C7", fontSize: 10, fontWeight: "900", letterSpacing: 1.8 },
  title: { color: "#F8FAFC", fontSize: 29, fontWeight: "900", marginTop: 8 },
  muted: { color: "#A8B4C7", fontSize: 13, lineHeight: 20, marginTop: 8 },
  card: { backgroundColor: "#151F30", borderColor: "#334155", borderWidth: 1, borderRadius: 20, padding: 16, marginTop: 22 },
  section: { color: "#F8FAFC", fontSize: 17, fontWeight: "800" }, row: { flexDirection: "row", gap: 10, marginTop: 14, marginBottom: 8 },
  type: { flex: 1, borderWidth: 1, borderColor: "#475569", borderRadius: 12, padding: 12, alignItems: "center" },
  selected: { backgroundColor: "#4530A8", borderColor: "#8B73FF" }, typeText: { color: "#F8FAFC", fontWeight: "700" },
  input: { color: "#F8FAFC", backgroundColor: "#0B1220", borderWidth: 1, borderColor: "#475569", borderRadius: 12, padding: 14, marginTop: 10 },
  primary: { backgroundColor: "#6C4CF1", borderRadius: 12, minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 14 },
  primaryText: { color: "#fff", fontWeight: "800" }, listHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 26, marginBottom: 10 },
  link: { color: "#A78BFA", fontWeight: "700" }, item: { flexDirection: "row", alignItems: "center", backgroundColor: "#151F30", borderColor: "#334155", borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 9 },
  itemType: { color: "#A78BFA", fontSize: 9, fontWeight: "900", letterSpacing: 1 }, itemName: { color: "#F8FAFC", fontWeight: "800", fontSize: 15, marginTop: 4 },
  price: { color: "#A7F3D0", fontWeight: "900" }, remove: { color: "#FCA5A5", fontSize: 11, marginTop: 8, fontWeight: "700" },
});
