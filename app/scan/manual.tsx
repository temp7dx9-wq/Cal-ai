import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, TextInput, ActivityIndicator, ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import { apiRequest } from "@/lib/query-client";
import * as Haptics from "expo-haptics";

interface NutritionResult {
  foodName: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  confidence: string;
}

const SUGGESTIONS = [
  "2 chapati with dal",
  "1 bowl of rice",
  "Masala dosa",
  "Chicken biryani",
  "Paneer tikka",
  "Idli sambar",
  "1 banana",
  "Greek yogurt 150g",
];

export default function ManualEntryScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);

  async function analyze(text: string) {
    const q = text.trim();
    if (!q) return;
    setQuery(q);
    setLoading(true);
    setResult(null);
    try {
      const res = await apiRequest("POST", "/api/ai/analyze-food-text", { query: q });
      const data = await res.json();
      setResult(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  }

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Nav */}
      <View style={styles.nav}>
        <Pressable style={styles.navBack} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.navTitle}>Search Food</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 32 },
        ]}
      >
        {/* Search input */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={20} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="e.g. 2 chapati with dal, chicken biryani…"
            placeholderTextColor={Colors.textTertiary}
            returnKeyType="search"
            onSubmitEditing={() => analyze(query)}
            autoFocus
          />
          {query.length > 0 && (
            <Pressable onPress={() => { setQuery(""); setResult(null); }}>
              <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [styles.analyzeBtn, pressed && { opacity: 0.85 }]}
          onPress={() => analyze(query)}
          disabled={loading || !query.trim()}
        >
          <LinearGradient
            colors={loading || !query.trim() ? [Colors.bgCard2, Colors.bgCard2] : [Colors.accent, Colors.accentDark]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.analyzeBtnGrad}
          >
            {loading ? (
              <>
                <ActivityIndicator color={Colors.accent} size="small" />
                <Text style={[styles.analyzeBtnText, { color: Colors.accent }]}>Analyzing…</Text>
              </>
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color={!query.trim() ? Colors.textTertiary : "#000"} />
                <Text style={[styles.analyzeBtnText, { color: !query.trim() ? Colors.textTertiary : "#000" }]}>
                  Get Nutrition
                </Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        {/* Quick suggestions */}
        {!result && !loading && (
          <View style={styles.suggestionsSection}>
            <Text style={styles.suggestionsTitle}>Quick search</Text>
            <View style={styles.suggestions}>
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  style={styles.suggestionChip}
                  onPress={() => analyze(s)}
                >
                  <Text style={styles.suggestionChipText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Result */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Ionicons name="sparkles" size={18} color={Colors.accent} />
              <Text style={styles.resultTitle}>AI Estimate</Text>
              <View style={styles.confidenceBadge}>
                <Text style={styles.confidenceText}>{result.confidence} confidence</Text>
              </View>
            </View>

            <Text style={styles.resultFoodName}>{result.foodName}</Text>
            <Text style={styles.resultServing}>{result.servingSize}</Text>

            <View style={styles.macroGrid}>
              {[
                { label: "Calories", value: Math.round(result.calories), unit: "kcal", color: Colors.accent },
                { label: "Protein", value: Math.round(result.protein), unit: "g", color: Colors.protein },
                { label: "Carbs", value: Math.round(result.carbs), unit: "g", color: Colors.carbs },
                { label: "Fats", value: Math.round(result.fats), unit: "g", color: Colors.fats },
              ].map((m) => (
                <View key={m.label} style={styles.macroItem}>
                  <Text style={[styles.macroVal, { color: m.color }]}>{m.value}</Text>
                  <Text style={styles.macroUnit}>{m.unit}</Text>
                  <Text style={styles.macroLbl}>{m.label}</Text>
                </View>
              ))}
            </View>

            <Pressable
              style={styles.logBtn}
              onPress={() => router.push({ pathname: "/scan/confirm", params: { data: JSON.stringify(result) } })}
            >
              <LinearGradient
                colors={[Colors.accent, Colors.accentDark]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.logBtnGrad}
              >
                <Ionicons name="add-circle-outline" size={20} color="#000" />
                <Text style={styles.logBtnText}>Log This Food</Text>
              </LinearGradient>
            </Pressable>

            <Pressable style={styles.tryAgainBtn} onPress={() => { setResult(null); }}>
              <Text style={styles.tryAgainText}>Search differently</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  navBack: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.bgCard,
    alignItems: "center", justifyContent: "center",
  },
  navTitle: { fontFamily: "Nunito_700Bold", fontSize: 17, color: Colors.textPrimary },
  scroll: { paddingHorizontal: 20 },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontFamily: "Nunito_400Regular", fontSize: 15, color: Colors.textPrimary },
  analyzeBtn: { borderRadius: 14, overflow: "hidden", marginBottom: 24 },
  analyzeBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  analyzeBtnText: { fontFamily: "Nunito_700Bold", fontSize: 16 },

  suggestionsSection: { gap: 12 },
  suggestionsTitle: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textSecondary },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  suggestionChip: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  suggestionChipText: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary },

  resultCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  resultTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary, flex: 1 },
  confidenceBadge: { backgroundColor: Colors.accentBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  confidenceText: { fontFamily: "Nunito_600SemiBold", fontSize: 11, color: Colors.accent },
  resultFoodName: { fontFamily: "Nunito_700Bold", fontSize: 20, color: Colors.textPrimary },
  resultServing: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, marginTop: -4 },

  macroGrid: { flexDirection: "row", backgroundColor: Colors.bgCard2, borderRadius: 14, overflow: "hidden" },
  macroItem: { flex: 1, alignItems: "center", paddingVertical: 12, gap: 2, borderRightWidth: 1, borderRightColor: Colors.border },
  macroVal: { fontFamily: "Nunito_700Bold", fontSize: 18 },
  macroUnit: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary },
  macroLbl: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  logBtn: { borderRadius: 14, overflow: "hidden" },
  logBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 },
  logBtnText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: "#000" },
  tryAgainBtn: { alignItems: "center", paddingVertical: 8 },
  tryAgainText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textTertiary },
});
