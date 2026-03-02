import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, ScrollView, Alert, TextInput,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import { useApp, MealType } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

const MEALS: { key: MealType; label: string; icon: string }[] = [
  { key: "breakfast", label: "Breakfast", icon: "sunny-outline" },
  { key: "lunch", label: "Lunch", icon: "partly-sunny-outline" },
  { key: "dinner", label: "Dinner", icon: "moon-outline" },
  { key: "snack", label: "Snack", icon: "cafe-outline" },
];

function suggestMeal(): MealType {
  const hour = new Date().getHours();
  if (hour < 10) return "breakfast";
  if (hour < 14) return "lunch";
  if (hour < 18) return "snack";
  return "dinner";
}

export default function ConfirmScreen() {
  const insets = useSafeAreaInsets();
  const { data: dataParam } = useLocalSearchParams<{ data: string }>();
  const { addFoodEntry } = useApp();
  const [mealType, setMealType] = useState<MealType>(suggestMeal());
  const [saving, setSaving] = useState(false);

  let foodData: any = {};
  try {
    foodData = JSON.parse(dataParam || "{}");
  } catch {}

  const today = new Date().toISOString().split("T")[0];

  async function handleSave() {
    setSaving(true);
    try {
      await addFoodEntry({
        date: today,
        mealType,
        foodName: foodData.foodName || "Unknown",
        servingSize: foodData.servingSize || "1 serving",
        calories: foodData.calories || 0,
        protein: foodData.protein || 0,
        carbs: foodData.carbs || 0,
        fats: foodData.fats || 0,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismissAll();
      router.replace("/(tabs)/log");
    } catch {
      Alert.alert("Error", "Could not save food entry. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.nav}>
        <Pressable style={styles.navBack} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.navTitle}>Confirm & Log</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 32 },
        ]}
      >
        {/* Food summary */}
        <View style={styles.foodCard}>
          <LinearGradient
            colors={[Colors.accentBg, "transparent"]}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.foodName}>{foodData.foodName}</Text>
          <Text style={styles.foodServing}>{foodData.servingSize}</Text>

          <View style={styles.macroGrid}>
            {[
              { label: "Calories", value: Math.round(foodData.calories || 0), unit: "kcal", color: Colors.accent },
              { label: "Protein", value: Math.round(foodData.protein || 0), unit: "g", color: Colors.protein },
              { label: "Carbs", value: Math.round(foodData.carbs || 0), unit: "g", color: Colors.carbs },
              { label: "Fats", value: Math.round(foodData.fats || 0), unit: "g", color: Colors.fats },
            ].map((m) => (
              <View key={m.label} style={styles.macroItem}>
                <Text style={[styles.macroVal, { color: m.color }]}>{m.value}</Text>
                <Text style={styles.macroUnit}>{m.unit}</Text>
                <Text style={styles.macroLbl}>{m.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Meal type picker */}
        <Text style={styles.sectionTitle}>Add to meal</Text>
        <View style={styles.mealPicker}>
          {MEALS.map((meal) => (
            <Pressable
              key={meal.key}
              style={[styles.mealOption, mealType === meal.key && styles.mealOptionActive]}
              onPress={() => {
                setMealType(meal.key);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Ionicons
                name={meal.icon as any}
                size={20}
                color={mealType === meal.key ? Colors.accent : Colors.textSecondary}
              />
              <Text style={[styles.mealOptionText, mealType === meal.key && { color: Colors.accent }]}>
                {meal.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Date display */}
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={16} color={Colors.textTertiary} />
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </Text>
        </View>

        {/* Save button */}
        <Pressable
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <LinearGradient
            colors={[Colors.accent, Colors.accentDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveBtnGrad}
          >
            <Ionicons name={saving ? "hourglass-outline" : "checkmark-circle"} size={22} color="#000" />
            <Text style={styles.saveBtnText}>{saving ? "Saving…" : "Save to Log"}</Text>
          </LinearGradient>
        </Pressable>

        <Pressable style={styles.cancelBtn} onPress={() => router.dismissAll()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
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

  foodCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    overflow: "hidden",
    gap: 8,
  },
  foodName: { fontFamily: "Nunito_700Bold", fontSize: 22, color: Colors.textPrimary },
  foodServing: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary, marginBottom: 8 },

  macroGrid: { flexDirection: "row", backgroundColor: Colors.bgCard2, borderRadius: 14, overflow: "hidden" },
  macroItem: { flex: 1, alignItems: "center", paddingVertical: 12, gap: 2, borderRightWidth: 1, borderRightColor: Colors.border },
  macroVal: { fontFamily: "Nunito_700Bold", fontSize: 18 },
  macroUnit: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary },
  macroLbl: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  sectionTitle: {
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  mealPicker: { flexDirection: "row", gap: 10, marginBottom: 20 },
  mealOption: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  mealOptionActive: {
    borderColor: Colors.accentBorder,
    backgroundColor: Colors.accentBg,
  },
  mealOptionText: {
    fontFamily: "Nunito_600SemiBold",
    fontSize: 11,
    color: Colors.textSecondary,
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    marginBottom: 20,
  },
  dateText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textTertiary },

  saveBtn: { borderRadius: 16, overflow: "hidden", marginBottom: 12 },
  saveBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
  },
  saveBtnText: { fontFamily: "Nunito_700Bold", fontSize: 17, color: "#000" },

  cancelBtn: { alignItems: "center", paddingVertical: 12 },
  cancelText: { fontFamily: "Nunito_400Regular", fontSize: 15, color: Colors.textTertiary },
});
