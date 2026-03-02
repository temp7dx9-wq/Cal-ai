import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, TextInput, Alert,
} from "react-native";
import Svg, { Rect, Line, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";

function WeeklyChart({ data, target }: { data: { date: string; calories: number }[]; target: number }) {
  const maxVal = Math.max(...data.map((d) => d.calories), target, 100);
  const chartH = 100;
  const barW = 28;
  const gapW = 12;
  const totalW = data.length * (barW + gapW) - gapW;

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <View style={styles.chartContainer}>
      <Svg width={totalW + 10} height={chartH + 36}>
        {/* Target line */}
        <Line
          x1={0}
          y1={(chartH * (1 - target / maxVal))}
          x2={totalW + 10}
          y2={(chartH * (1 - target / maxVal))}
          stroke={Colors.accentBorder}
          strokeWidth={1}
          strokeDasharray="4,4"
        />
        {data.map((d, i) => {
          const barH = Math.max((d.calories / maxVal) * chartH, d.calories > 0 ? 4 : 0);
          const x = i * (barW + gapW);
          const y = chartH - barH;
          const day = new Date(d.date).getDay();
          const isToday = d.date === new Date().toISOString().split("T")[0];
          const overTarget = d.calories > target;

          return (
            <React.Fragment key={i}>
              <Rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={6}
                fill={d.calories === 0 ? Colors.bgCard2 : overTarget ? Colors.danger : Colors.accent}
                opacity={isToday ? 1 : 0.65}
              />
              <SvgText
                x={x + barW / 2}
                y={chartH + 20}
                textAnchor="middle"
                fill={isToday ? Colors.accent : Colors.textTertiary}
                fontSize={11}
                fontFamily="Nunito_400Regular"
              >
                {days[day]}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const { user, getWeeklyData, weightLog, addWeightEntry, getTodayTotals, todayEntries } = useApp();
  const [newWeight, setNewWeight] = useState("");
  const [showWeightInput, setShowWeightInput] = useState(false);

  const weeklyData = getWeeklyData();
  const totals = getTodayTotals();
  const calorieTarget = user?.calorieTarget || 2000;

  const weeklyAvg = weeklyData.reduce((sum, d) => sum + d.calories, 0) / Math.max(weeklyData.filter(d => d.calories > 0).length, 1);
  const currentWeight = weightLog[0]?.weight || user?.weight || 0;
  const targetWeight = user?.targetWeight || 0;
  const startWeight = user?.weight || 0;
  const weightProgress = Math.abs(startWeight - currentWeight) / Math.max(Math.abs(startWeight - targetWeight), 0.1);

  async function handleLogWeight() {
    const w = parseFloat(newWeight);
    if (isNaN(w) || w < 20 || w > 300) {
      Alert.alert("Invalid weight", "Please enter a valid weight in kg");
      return;
    }
    await addWeightEntry(w);
    setNewWeight("");
    setShowWeightInput(false);
  }

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Progress</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 90 },
        ]}
      >
        {/* Weekly overview */}
        <View style={styles.statsRow}>
          {[
            { label: "Weekly Avg", value: `${Math.round(weeklyAvg)}`, unit: "kcal", color: Colors.accent },
            { label: "Today", value: `${Math.round(totals.calories)}`, unit: "kcal", color: totals.calories > calorieTarget ? Colors.danger : Colors.carbs },
            { label: "Meals Today", value: `${todayEntries.length}`, unit: "meals", color: Colors.protein },
          ].map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statUnit}>{s.unit}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Weekly chart */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="stats-chart-outline" size={18} color={Colors.accent} />
            <Text style={styles.cardTitle}>Weekly Calories</Text>
            <View style={styles.targetLegend}>
              <View style={[styles.legendDot, { backgroundColor: Colors.accentBorder }]} />
              <Text style={styles.legendText}>Target</Text>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <WeeklyChart data={weeklyData} target={calorieTarget} />
          </ScrollView>
        </View>

        {/* Weight tracker */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="scale-outline" size={18} color={Colors.carbs} />
            <Text style={styles.cardTitle}>Weight Tracker</Text>
            <Pressable
              style={styles.logWeightBtn}
              onPress={() => setShowWeightInput(!showWeightInput)}
            >
              <Ionicons name="add" size={16} color={Colors.accent} />
              <Text style={styles.logWeightText}>Log</Text>
            </Pressable>
          </View>

          {showWeightInput && (
            <View style={styles.weightInputRow}>
              <TextInput
                style={styles.weightInput}
                value={newWeight}
                onChangeText={setNewWeight}
                placeholder="70.5"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="numeric"
              />
              <Text style={styles.weightUnit}>kg</Text>
              <Pressable style={styles.weightSaveBtn} onPress={handleLogWeight}>
                <Ionicons name="checkmark" size={20} color="#000" />
              </Pressable>
            </View>
          )}

          <View style={styles.weightStats}>
            <View style={styles.weightStat}>
              <Text style={styles.weightStatLabel}>Current</Text>
              <Text style={[styles.weightStatValue, { color: Colors.textPrimary }]}>{currentWeight} kg</Text>
            </View>
            <View style={styles.weightArrow}>
              <Ionicons
                name={currentWeight <= targetWeight ? "arrow-down" : "arrow-up"}
                size={20}
                color={currentWeight <= targetWeight ? Colors.accent : Colors.danger}
              />
            </View>
            <View style={styles.weightStat}>
              <Text style={styles.weightStatLabel}>Target</Text>
              <Text style={[styles.weightStatValue, { color: Colors.accent }]}>{targetWeight} kg</Text>
            </View>
          </View>

          {weightLog.length > 0 && (
            <View style={styles.weightProgress}>
              <View style={styles.weightProgressBar}>
                <View
                  style={[
                    styles.weightProgressFill,
                    { width: `${Math.min(weightProgress * 100, 100)}%` },
                  ]}
                >
                  <LinearGradient
                    colors={[Colors.accent, Colors.accentDark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
              </View>
              <Text style={styles.weightProgressText}>
                {Math.round(Math.min(weightProgress * 100, 100))}% to goal
              </Text>
            </View>
          )}

          {weightLog.length > 0 && (
            <View style={styles.weightHistory}>
              <Text style={styles.weightHistoryTitle}>Recent</Text>
              {weightLog.slice(0, 5).map((entry, i) => (
                <View key={i} style={styles.weightHistoryRow}>
                  <Text style={styles.weightHistoryDate}>
                    {new Date(entry.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </Text>
                  <Text style={styles.weightHistoryValue}>{entry.weight} kg</Text>
                  {i > 0 && (
                    <Text style={[
                      styles.weightHistoryDiff,
                      { color: entry.weight < weightLog[i - 1].weight ? Colors.accent : Colors.danger },
                    ]}>
                      {entry.weight < weightLog[i - 1].weight ? "" : "+"}
                      {(entry.weight - weightLog[i - 1].weight).toFixed(1)}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Goal card */}
        <View style={[styles.card, { borderColor: Colors.accentBorder }]}>
          <LinearGradient
            colors={[Colors.accentBg, "transparent"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.cardHeader}>
            <Ionicons name="trophy-outline" size={18} color={Colors.accent} />
            <Text style={styles.cardTitle}>Goal Overview</Text>
          </View>
          <View style={styles.goalStats}>
            {[
              { label: "Goal", value: user?.goal === "lose" ? "Lose Weight" : user?.goal === "gain" ? "Build Muscle" : "Maintain", icon: "flag-outline" },
              { label: "Daily Target", value: `${user?.calorieTarget || 0} kcal`, icon: "flame-outline" },
              { label: "Activity", value: user?.activityLevel?.replace("_", " ") || "—", icon: "barbell-outline" },
              { label: "Diet", value: user?.dietPref === "none" ? "No preference" : user?.dietPref || "—", icon: "leaf-outline" },
            ].map((g) => (
              <View key={g.label} style={styles.goalRow}>
                <Ionicons name={g.icon as any} size={16} color={Colors.accent} />
                <Text style={styles.goalLabel}>{g.label}</Text>
                <Text style={styles.goalValue}>{g.value}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8 },
  headerTitle: { fontFamily: "Nunito_800ExtraBold", fontSize: 28, color: Colors.textPrimary },
  scroll: { paddingHorizontal: 20 },

  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 2,
  },
  statValue: { fontFamily: "Nunito_800ExtraBold", fontSize: 22 },
  statUnit: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary },
  statLabel: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary, flex: 1 },
  targetLegend: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 2, borderRadius: 1 },
  legendText: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },
  chartContainer: { paddingVertical: 8 },

  logWeightBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.accentBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logWeightText: { fontFamily: "Nunito_600SemiBold", fontSize: 12, color: Colors.accent },
  weightInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.bgCard2,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  weightInput: {
    flex: 1,
    fontFamily: "Nunito_700Bold",
    fontSize: 24,
    color: Colors.accent,
  },
  weightUnit: { fontFamily: "Nunito_400Regular", fontSize: 16, color: Colors.textSecondary },
  weightSaveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },

  weightStats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    marginBottom: 16,
  },
  weightStat: { alignItems: "center", gap: 4 },
  weightStatLabel: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.textSecondary },
  weightStatValue: { fontFamily: "Nunito_700Bold", fontSize: 22 },
  weightArrow: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.bgCard2,
    alignItems: "center",
    justifyContent: "center",
  },

  weightProgress: { gap: 8, marginBottom: 16 },
  weightProgressBar: {
    height: 6,
    backgroundColor: Colors.bgCard2,
    borderRadius: 3,
    overflow: "hidden",
  },
  weightProgressFill: { height: "100%", borderRadius: 3, overflow: "hidden" },
  weightProgressText: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.accent },

  weightHistory: { gap: 10 },
  weightHistoryTitle: { fontFamily: "Nunito_600SemiBold", fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  weightHistoryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  weightHistoryDate: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, flex: 1 },
  weightHistoryValue: { fontFamily: "Nunito_700Bold", fontSize: 14, color: Colors.textPrimary },
  weightHistoryDiff: { fontFamily: "Nunito_600SemiBold", fontSize: 13, width: 40, textAlign: "right" },

  goalStats: { gap: 12 },
  goalRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  goalLabel: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary, flex: 1 },
  goalValue: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textPrimary, textTransform: "capitalize" },
});
