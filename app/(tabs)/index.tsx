import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform,
  RefreshControl, ActivityIndicator,
} from "react-native";
import AdBanner from "@/components/AdBanner";
import Animated, {
  useSharedValue, useAnimatedProps, withTiming, useAnimatedStyle,
  withSpring, Easing,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { apiRequest } from "@/lib/query-client";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const RING_R = 84;
const RING_STROKE = 13;
const CIRCUMFERENCE = 2 * Math.PI * RING_R;

interface MacroCardProps {
  label: string;
  consumed: number;
  target: number;
  color: string;
  bgColor: string;
  unit: string;
  icon: string;
}

function MacroCard({ label, consumed, target, color, bgColor, unit, icon }: MacroCardProps) {
  const progress = Math.min(consumed / Math.max(target, 1), 1);
  const barWidth = useSharedValue(0);

  useEffect(() => {
    barWidth.value = withTiming(progress, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value * 100}%`,
  }));

  return (
    <View style={[styles.macroCard, { backgroundColor: Colors.bgCard }]}>
      <View style={[styles.macroIconWrap, { backgroundColor: bgColor }]}>
        <Ionicons name={icon as any} size={16} color={color} />
      </View>
      <Text style={styles.macroLabel}>{label}</Text>
      <View style={styles.macroProgress}>
        <View style={styles.macroBarBg}>
          <Animated.View style={[styles.macroBarFill, { backgroundColor: color }, barStyle]} />
        </View>
      </View>
      <Text style={[styles.macroValue, { color }]}>
        {Math.round(consumed)}<Text style={styles.macroTarget}>/{target}{unit}</Text>
      </Text>
    </View>
  );
}

function WaterGlass({ filled, onPress }: { filled: boolean; onPress: () => void }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable onPress={() => {
      scale.value = withSpring(1.3, {}, () => { scale.value = withSpring(1); });
      onPress();
    }}>
      <Animated.View style={[styles.waterGlass, filled && styles.waterGlassFilled, style]}>
        <Ionicons
          name={filled ? "water" : "water-outline"}
          size={18}
          color={filled ? Colors.water : Colors.textTertiary}
        />
      </Animated.View>
    </Pressable>
  );
}

interface AISuggestion {
  nextMeal: string;
  avoid: string;
  tip: string;
  motivation: string;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, todayEntries, todayWater, streak, getTodayTotals, setWaterGlasses } = useApp();
  const [suggestion, setSuggestion] = useState<AISuggestion | null>(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const totals = getTodayTotals();
  const targets = {
    calories: user?.calorieTarget || 2000,
    protein: user?.proteinTarget || 150,
    carbs: user?.carbsTarget || 200,
    fats: user?.fatsTarget || 65,
  };

  const calorieProgress = Math.min(totals.calories / Math.max(targets.calories, 1), 1);
  const ringProgress = useSharedValue(0);

  useEffect(() => {
    ringProgress.value = withTiming(calorieProgress, {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  }, [calorieProgress]);

  const animatedRingProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - ringProgress.value),
  }));

  const remaining = Math.max(0, targets.calories - totals.calories);
  const isOver = totals.calories > targets.calories;

  async function fetchSuggestion() {
    if (!user) return;
    setLoadingSuggestion(true);
    try {
      const res = await apiRequest("POST", "/api/ai/daily-suggestion", {
        consumed: totals,
        targets,
        goal: user.goal,
        remaining,
      });
      const data = await res.json();
      setSuggestion(data);
    } catch {
      // silently fail
    } finally {
      setLoadingSuggestion(false);
    }
  }

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchSuggestion();
    setRefreshing(false);
  }, [totals, targets]);

  useEffect(() => {
    fetchSuggestion();
  }, []);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <AdBanner isPremium={user?.isPremium} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
        }
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 90 },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good {getTimeGreeting()},</Text>
            <Text style={styles.userName}>{user?.name?.split(" ")[0] || "there"}</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={16} color={Colors.warning} />
            <Text style={styles.streakText}>{streak}</Text>
          </View>
        </View>

        {/* Calorie ring */}
        <View style={styles.ringSection}>
          <View style={styles.ringContainer}>
            <Svg width={206} height={206} viewBox="0 0 206 206">
              <Defs>
                <SvgGrad id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={isOver ? Colors.danger : Colors.accent} />
                  <Stop offset="1" stopColor={isOver ? "#B91C1C" : Colors.accentDark} />
                </SvgGrad>
              </Defs>
              <Circle
                cx={103} cy={103} r={RING_R}
                stroke={Colors.bgCard2}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <AnimatedCircle
                cx={103} cy={103} r={RING_R}
                stroke="url(#ringGrad)"
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                animatedProps={animatedRingProps}
                transform="rotate(-90, 103, 103)"
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.calorieNumber, isOver && { color: Colors.danger }]}>
                {Math.round(totals.calories)}
              </Text>
              <Text style={styles.calorieUnit}>kcal consumed</Text>
              <View style={[styles.remainingPill, isOver && { backgroundColor: "rgba(239,68,68,0.15)" }]}>
                <Text style={[styles.remainingText, isOver && { color: Colors.danger }]}>
                  {isOver ? `${Math.round(totals.calories - targets.calories)} over` : `${Math.round(remaining)} left`}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.ringStats}>
            <View style={styles.ringStat}>
              <Ionicons name="flame-outline" size={16} color={Colors.warning} />
              <Text style={styles.ringStatValue}>{targets.calories}</Text>
              <Text style={styles.ringStatLabel}>Target</Text>
            </View>
            <View style={styles.ringDivider} />
            <View style={styles.ringStat}>
              <Ionicons name="restaurant-outline" size={16} color={Colors.accent} />
              <Text style={styles.ringStatValue}>{todayEntries.length}</Text>
              <Text style={styles.ringStatLabel}>Meals</Text>
            </View>
            <View style={styles.ringDivider} />
            <View style={styles.ringStat}>
              <Ionicons name="fitness-outline" size={16} color={Colors.carbs} />
              <Text style={styles.ringStatValue}>{Math.round(targets.calories * 0.7 + totals.calories * 0.3)}</Text>
              <Text style={styles.ringStatLabel}>Burned</Text>
            </View>
          </View>
        </View>

        {/* Macros */}
        <Text style={styles.sectionTitle}>Macros</Text>
        <View style={styles.macrosGrid}>
          <MacroCard
            label="Protein"
            consumed={totals.protein}
            target={targets.protein}
            color={Colors.protein}
            bgColor={Colors.proteinBg}
            unit="g"
            icon="barbell-outline"
          />
          <MacroCard
            label="Carbs"
            consumed={totals.carbs}
            target={targets.carbs}
            color={Colors.carbs}
            bgColor={Colors.carbsBg}
            unit="g"
            icon="pizza-outline"
          />
          <MacroCard
            label="Fats"
            consumed={totals.fats}
            target={targets.fats}
            color={Colors.fats}
            bgColor={Colors.fatsBg}
            unit="g"
            icon="water-outline"
          />
        </View>

        {/* Water tracker */}
        <Text style={styles.sectionTitle}>Hydration</Text>
        <View style={styles.waterCard}>
          <View style={styles.waterHeader}>
            <View style={styles.waterHeaderLeft}>
              <Ionicons name="water" size={20} color={Colors.water} />
              <Text style={styles.waterTitle}>Daily Water</Text>
            </View>
            <Text style={[styles.waterCount, { color: Colors.water }]}>
              {todayWater} / 8 glasses
            </Text>
          </View>
          <View style={styles.waterGlasses}>
            {Array.from({ length: 8 }, (_, i) => (
              <WaterGlass
                key={i}
                filled={i < todayWater}
                onPress={() => setWaterGlasses(i < todayWater ? todayWater - 1 : i + 1)}
              />
            ))}
          </View>
        </View>

        {/* AI Suggestion */}
        <Text style={styles.sectionTitle}>AI Coach</Text>
        <View style={styles.suggestionCard}>
          <LinearGradient
            colors={[Colors.accentBg, "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.suggestionHeader}>
            <View style={styles.aiIconWrap}>
              <Ionicons name="sparkles" size={16} color={Colors.accent} />
            </View>
            <Text style={styles.suggestionTitle}>Today's Recommendation</Text>
            <Pressable onPress={fetchSuggestion} disabled={loadingSuggestion}>
              <Ionicons
                name="refresh-outline"
                size={18}
                color={loadingSuggestion ? Colors.textTertiary : Colors.accent}
              />
            </Pressable>
          </View>

          {loadingSuggestion ? (
            <View style={styles.suggestionLoading}>
              <ActivityIndicator color={Colors.accent} size="small" />
              <Text style={styles.suggestionLoadingText}>Analyzing your nutrition…</Text>
            </View>
          ) : suggestion ? (
            <View style={styles.suggestionContent}>
              {suggestion.motivation && (
                <Text style={styles.suggestionMotivation}>"{suggestion.motivation}"</Text>
              )}
              {[
                { icon: "restaurant-outline", color: Colors.accent, label: "Next Meal", text: suggestion.nextMeal },
                { icon: "warning-outline", color: Colors.warning, label: "Avoid", text: suggestion.avoid },
                { icon: "bulb-outline", color: Colors.carbs, label: "Tip", text: suggestion.tip },
              ].map((item) => (
                <View key={item.label} style={styles.suggestionRow}>
                  <Ionicons name={item.icon as any} size={16} color={item.color} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.suggestionRowLabel, { color: item.color }]}>{item.label}</Text>
                    <Text style={styles.suggestionRowText}>{item.text}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Pressable style={styles.suggestionEmpty} onPress={fetchSuggestion}>
              <Ionicons name="sparkles" size={24} color={Colors.accentBg} />
              <Text style={styles.suggestionEmptyText}>Tap to get AI suggestions</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    paddingTop: 8,
  },
  greeting: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary },
  userName: { fontFamily: "Nunito_800ExtraBold", fontSize: 28, color: Colors.textPrimary, marginTop: 2 },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(251,191,36,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.25)",
  },
  streakText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: Colors.warning },

  ringSection: { alignItems: "center", marginBottom: 28 },
  ringContainer: { position: "relative", width: 206, height: 206, alignItems: "center", justifyContent: "center" },
  ringCenter: { position: "absolute", alignItems: "center" },
  calorieNumber: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 44,
    color: Colors.textPrimary,
    lineHeight: 50,
  },
  calorieUnit: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  remainingPill: {
    backgroundColor: Colors.accentBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 6,
  },
  remainingText: { fontFamily: "Nunito_600SemiBold", fontSize: 12, color: Colors.accent },

  ringStats: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 0,
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    width: "100%",
  },
  ringStat: { flex: 1, alignItems: "center", gap: 3 },
  ringStatValue: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary },
  ringStatLabel: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },
  ringDivider: { width: 1, height: 32, backgroundColor: Colors.border },

  sectionTitle: {
    fontFamily: "Nunito_700Bold",
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 12,
    marginTop: 4,
  },

  macrosGrid: { flexDirection: "row", gap: 10, marginBottom: 24 },
  macroCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  macroIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  macroLabel: { fontFamily: "Nunito_600SemiBold", fontSize: 12, color: Colors.textSecondary },
  macroProgress: { height: 4, borderRadius: 2, overflow: "hidden" },
  macroBarBg: { flex: 1, backgroundColor: Colors.bgCard2, borderRadius: 2, overflow: "hidden" },
  macroBarFill: { height: "100%", borderRadius: 2 },
  macroValue: { fontFamily: "Nunito_700Bold", fontSize: 15 },
  macroTarget: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary },

  waterCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waterHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  waterHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  waterTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary },
  waterCount: { fontFamily: "Nunito_600SemiBold", fontSize: 14 },
  waterGlasses: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  waterGlass: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.bgCard2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waterGlassFilled: {
    backgroundColor: Colors.waterBg,
    borderColor: "rgba(34,211,238,0.3)",
  },

  suggestionCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    overflow: "hidden",
  },
  suggestionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  aiIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.accentBg,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary, flex: 1 },
  suggestionLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 16,
  },
  suggestionLoadingText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary },
  suggestionMotivation: {
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
    color: Colors.accent,
    marginBottom: 14,
    lineHeight: 22,
  },
  suggestionContent: { gap: 14 },
  suggestionRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  suggestionRowLabel: { fontFamily: "Nunito_700Bold", fontSize: 12, marginBottom: 2 },
  suggestionRowText: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  suggestionEmpty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 20,
  },
  suggestionEmptyText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textTertiary },
});
