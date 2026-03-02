import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, Alert,
} from "react-native";
import AdBanner from "@/components/AdBanner";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp, FoodEntry, MealType } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

const MEALS: { key: MealType; label: string; icon: string; color: string }[] = [
  { key: "breakfast", label: "Breakfast", icon: "sunny-outline", color: Colors.warning },
  { key: "lunch", label: "Lunch", icon: "partly-sunny-outline", color: Colors.carbs },
  { key: "dinner", label: "Dinner", icon: "moon-outline", color: Colors.fats },
  { key: "snack", label: "Snacks", icon: "cafe-outline", color: Colors.protein },
];

function FoodItem({ entry, onDelete }: { entry: FoodEntry; onDelete: () => void }) {
  return (
    <View style={styles.foodItem}>
      <View style={styles.foodInfo}>
        <Text style={styles.foodName} numberOfLines={1}>{entry.foodName}</Text>
        <Text style={styles.foodServing}>{entry.servingSize}</Text>
      </View>
      <View style={styles.foodMacros}>
        <Text style={styles.foodCals}>{Math.round(entry.calories)} kcal</Text>
        <View style={styles.foodMacroRow}>
          <Text style={[styles.macroChip, { color: Colors.protein }]}>P {Math.round(entry.protein)}g</Text>
          <Text style={[styles.macroChip, { color: Colors.carbs }]}>C {Math.round(entry.carbs)}g</Text>
          <Text style={[styles.macroChip, { color: Colors.fats }]}>F {Math.round(entry.fats)}g</Text>
        </View>
      </View>
      <Pressable
        style={styles.deleteBtn}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          Alert.alert("Remove food?", entry.foodName, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: onDelete },
          ]);
        }}
      >
        <Ionicons name="trash-outline" size={16} color={Colors.danger} />
      </Pressable>
    </View>
  );
}

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const { todayEntries, deleteFoodEntry, getTodayTotals, user } = useApp();
  const [selectedDate] = useState(new Date().toISOString().split("T")[0]);

  const totals = getTodayTotals();
  const targets = {
    calories: user?.calorieTarget || 2000,
    protein: user?.proteinTarget || 150,
    carbs: user?.carbsTarget || 200,
    fats: user?.fatsTarget || 65,
  };

  function getEntriesForMeal(meal: MealType) {
    return todayEntries.filter((e) => e.mealType === meal);
  }

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <AdBanner isPremium={user?.isPremium} />
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Food Log</Text>
        <Text style={styles.headerDate}>
          {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 90 },
        ]}
      >
        {/* Daily summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            {[
              { label: "Calories", value: Math.round(totals.calories), target: targets.calories, unit: "kcal", color: Colors.accent },
              { label: "Protein", value: Math.round(totals.protein), target: targets.protein, unit: "g", color: Colors.protein },
              { label: "Carbs", value: Math.round(totals.carbs), target: targets.carbs, unit: "g", color: Colors.carbs },
              { label: "Fats", value: Math.round(totals.fats), target: targets.fats, unit: "g", color: Colors.fats },
            ].map((item, i) => (
              <View key={i} style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: item.color }]}>{item.value}</Text>
                <Text style={styles.summaryLabel}>{item.label}</Text>
                <Text style={styles.summaryTarget}>{item.target}{item.unit}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Meals */}
        {MEALS.map((meal) => {
          const entries = getEntriesForMeal(meal.key);
          const mealCals = entries.reduce((s, e) => s + e.calories, 0);

          return (
            <View key={meal.key} style={styles.mealSection}>
              <View style={styles.mealHeader}>
                <View style={styles.mealHeaderLeft}>
                  <View style={[styles.mealIcon, { backgroundColor: `${meal.color}20` }]}>
                    <Ionicons name={meal.icon as any} size={16} color={meal.color} />
                  </View>
                  <Text style={styles.mealTitle}>{meal.label}</Text>
                  {mealCals > 0 && (
                    <Text style={[styles.mealCals, { color: meal.color }]}>
                      {Math.round(mealCals)} kcal
                    </Text>
                  )}
                </View>
                <Pressable
                  style={styles.addFoodBtn}
                  onPress={() => router.push("/scan")}
                >
                  <Ionicons name="add" size={18} color={Colors.accent} />
                </Pressable>
              </View>

              {entries.length === 0 ? (
                <Pressable style={styles.emptyMeal} onPress={() => router.push("/scan")}>
                  <Text style={styles.emptyMealText}>Tap + to log food</Text>
                </Pressable>
              ) : (
                <View style={styles.foodList}>
                  {entries.map((entry) => (
                    <FoodItem
                      key={entry.id}
                      entry={entry}
                      onDelete={() => deleteFoodEntry(entry.id)}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        })}

        {todayEntries.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="restaurant-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No food logged yet</Text>
            <Text style={styles.emptySubtitle}>Scan or search to add your first meal</Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => router.push("/scan")}
            >
              <Ionicons name="add" size={18} color="#000" />
              <Text style={styles.emptyBtnText}>Add Food</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  headerTitle: { fontFamily: "Nunito_800ExtraBold", fontSize: 28, color: Colors.textPrimary },
  headerDate: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary },
  scroll: { paddingHorizontal: 20 },

  summaryCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryItem: { alignItems: "center", flex: 1 },
  summaryValue: { fontFamily: "Nunito_700Bold", fontSize: 20 },
  summaryLabel: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  summaryTarget: { fontFamily: "Nunito_400Regular", fontSize: 10, color: Colors.textTertiary },

  mealSection: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    marginBottom: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  mealHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  mealHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  mealIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  mealTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary },
  mealCals: { fontFamily: "Nunito_600SemiBold", fontSize: 13 },
  addFoodBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.accentBg,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyMeal: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  emptyMealText: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textTertiary },
  foodList: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  foodItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.bgCard2,
    borderRadius: 12,
    padding: 12,
  },
  foodInfo: { flex: 1 },
  foodName: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textPrimary },
  foodServing: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.textTertiary },
  foodMacros: { alignItems: "flex-end" },
  foodCals: { fontFamily: "Nunito_700Bold", fontSize: 14, color: Colors.accent, marginBottom: 4 },
  foodMacroRow: { flexDirection: "row", gap: 6 },
  macroChip: { fontFamily: "Nunito_400Regular", fontSize: 11 },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "rgba(239,68,68,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: { fontFamily: "Nunito_700Bold", fontSize: 20, color: Colors.textPrimary },
  emptySubtitle: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyBtnText: { fontFamily: "Nunito_700Bold", fontSize: 15, color: "#000" },
});
