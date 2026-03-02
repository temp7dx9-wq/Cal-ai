import React, { useState, useRef } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, ScrollView,
  Animated, Dimensions, TextInput, Alert,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { useApp, Gender, Goal, ActivityLevel, DietPref } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

const { width } = Dimensions.get("window");

const STEPS = [
  "gender", "age", "height", "weight",
  "targetWeight", "activity", "goal", "diet",
];

type StepOption = { label: string; value: string; icon: string };

const GENDER_OPTIONS: StepOption[] = [
  { label: "Male", value: "male", icon: "male-outline" },
  { label: "Female", value: "female", icon: "female-outline" },
];

const ACTIVITY_OPTIONS: StepOption[] = [
  { label: "Sedentary", value: "sedentary", icon: "bed-outline" },
  { label: "Lightly Active", value: "light", icon: "walk-outline" },
  { label: "Moderately Active", value: "moderate", icon: "bicycle-outline" },
  { label: "Active", value: "active", icon: "barbell-outline" },
  { label: "Very Active", value: "very_active", icon: "fitness-outline" },
];

const GOAL_OPTIONS: StepOption[] = [
  { label: "Lose Weight", value: "lose", icon: "trending-down-outline" },
  { label: "Maintain Weight", value: "maintain", icon: "remove-outline" },
  { label: "Build Muscle", value: "gain", icon: "trending-up-outline" },
];

const DIET_OPTIONS: StepOption[] = [
  { label: "No Preference", value: "none", icon: "restaurant-outline" },
  { label: "Vegetarian", value: "vegetarian", icon: "leaf-outline" },
  { label: "Vegan", value: "vegan", icon: "nutrition-outline" },
  { label: "Keto", value: "keto", icon: "flame-outline" },
  { label: "Paleo", value: "paleo", icon: "earth-outline" },
];

const stepTitles: Record<string, string> = {
  gender: "What's your gender?",
  age: "How old are you?",
  height: "What's your height?",
  weight: "What's your current weight?",
  targetWeight: "What's your goal weight?",
  activity: "How active are you?",
  goal: "What's your goal?",
  diet: "Dietary preference?",
};

const stepSubtitles: Record<string, string> = {
  gender: "Helps calculate your metabolic rate",
  age: "Age affects your calorie needs",
  height: "Used to calculate your BMI",
  weight: "We'll track your progress",
  targetWeight: "Set a realistic target",
  activity: "Choose your typical activity level",
  goal: "We'll adjust your targets accordingly",
  diet: "We'll personalize your meal suggestions",
};

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { completeOnboarding, user } = useApp();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const [gender, setGender] = useState<Gender>("male");
  const [age, setAge] = useState("25");
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("70");
  const [targetWeight, setTargetWeight] = useState("65");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [goal, setGoal] = useState<Goal>("lose");
  const [dietPref, setDietPref] = useState<DietPref>("none");

  const stepKey = STEPS[currentStep];
  const progress = (currentStep + 1) / STEPS.length;

  function animateToStep(next: number) {
    const dir = next > currentStep ? 1 : -1;
    slideAnim.setValue(dir * width);
    setCurrentStep(next);
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: false,
      damping: 20,
      stiffness: 200,
    }).start();
  }

  function handleNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep < STEPS.length - 1) {
      animateToStep(currentStep + 1);
    } else {
      handleFinish();
    }
  }

  function handleBack() {
    if (currentStep > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      animateToStep(currentStep - 1);
    }
  }

  async function handleFinish() {
    const ageNum = parseInt(age);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);
    const targetWeightNum = parseFloat(targetWeight);

    if (isNaN(ageNum) || ageNum < 10 || ageNum > 100) {
      Alert.alert("Invalid age", "Please enter a valid age between 10 and 100");
      return;
    }
    if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
      Alert.alert("Invalid height", "Please enter a valid height in cm");
      return;
    }
    if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
      Alert.alert("Invalid weight", "Please enter a valid weight in kg");
      return;
    }

    setLoading(true);
    try {
      await completeOnboarding({
        name: user?.name || "User",
        email: user?.email || "",
        password: user?.password || "",
        gender,
        age: ageNum,
        height: heightNum,
        weight: weightNum,
        targetWeight: targetWeightNum,
        activityLevel,
        goal,
        dietPref,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  }

  function renderOptionGrid(options: StepOption[], value: string, setter: (v: any) => void) {
    return (
      <View style={styles.optionGrid}>
        {options.map((opt) => (
          <Pressable
            key={opt.value}
            style={[styles.optionCard, value === opt.value && styles.optionCardActive]}
            onPress={() => { setter(opt.value); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          >
            {value === opt.value && (
              <LinearGradient
                colors={[Colors.accentBg, "transparent"]}
                style={StyleSheet.absoluteFill}
              />
            )}
            <Ionicons
              name={opt.icon as any}
              size={24}
              color={value === opt.value ? Colors.accent : Colors.textSecondary}
            />
            <Text style={[styles.optionLabel, value === opt.value && styles.optionLabelActive]}>
              {opt.label}
            </Text>
            {value === opt.value && (
              <View style={styles.optionCheck}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.accent} />
              </View>
            )}
          </Pressable>
        ))}
      </View>
    );
  }

  function renderNumberInput(value: string, setter: (v: string) => void, unit: string, placeholder: string) {
    return (
      <View style={styles.numberInputSection}>
        <View style={styles.numberInputRow}>
          <TextInput
            style={styles.numberInput}
            value={value}
            onChangeText={setter}
            keyboardType="numeric"
            placeholder={placeholder}
            placeholderTextColor={Colors.textTertiary}
            maxLength={6}
          />
          <Text style={styles.unitLabel}>{unit}</Text>
        </View>
      </View>
    );
  }

  function renderStepContent() {
    switch (stepKey) {
      case "gender":
        return renderOptionGrid(GENDER_OPTIONS, gender, setGender);
      case "age":
        return renderNumberInput(age, setAge, "years", "25");
      case "height":
        return renderNumberInput(height, setHeight, "cm", "170");
      case "weight":
        return renderNumberInput(weight, setWeight, "kg", "70");
      case "targetWeight":
        return renderNumberInput(targetWeight, setTargetWeight, "kg", "65");
      case "activity":
        return renderOptionGrid(ACTIVITY_OPTIONS, activityLevel, setActivityLevel);
      case "goal":
        return renderOptionGrid(GOAL_OPTIONS, goal, setGoal);
      case "diet":
        return renderOptionGrid(DIET_OPTIONS, dietPref, setDietPref);
      default:
        return null;
    }
  }

  return (
    <View style={[styles.container, {
      paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
      paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0),
    }]}>
      {/* Progress bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressBarBg}>
          <Animated.View style={[styles.progressBarFill, { width: `${progress * 100}%` }]}>
            <LinearGradient
              colors={[Colors.accent, Colors.accentDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
        <Text style={styles.stepCounter}>{currentStep + 1} / {STEPS.length}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.stepContent, { transform: [{ translateX: slideAnim }] }]}>
          <Text style={styles.stepTitle}>{stepTitles[stepKey]}</Text>
          <Text style={styles.stepSubtitle}>{stepSubtitles[stepKey]}</Text>
          {renderStepContent()}
        </Animated.View>
      </ScrollView>

      {/* Navigation buttons */}
      <View style={styles.nav}>
        {currentStep > 0 ? (
          <Pressable style={styles.backBtn} onPress={handleBack}>
            <Ionicons name="chevron-back" size={22} color={Colors.textSecondary} />
          </Pressable>
        ) : <View style={styles.backBtn} />}

        <Pressable
          style={({ pressed }) => [styles.nextBtn, pressed && { opacity: 0.85 }]}
          onPress={handleNext}
          disabled={loading}
        >
          <LinearGradient
            colors={[Colors.accent, Colors.accentDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.nextGradient}
          >
            <Text style={styles.nextText}>
              {loading ? "Setting up…" : currentStep === STEPS.length - 1 ? "Finish" : "Continue"}
            </Text>
            {!loading && <Ionicons name="chevron-forward" size={18} color="#000" />}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  progressSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
  },
  progressBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.bgCard2,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 2,
    overflow: "hidden",
  },
  stepCounter: { fontFamily: "Nunito_600SemiBold", fontSize: 13, color: Colors.textTertiary },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingTop: 16 },
  stepContent: { flex: 1 },
  stepTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 28,
    color: Colors.textPrimary,
    marginBottom: 8,
    lineHeight: 34,
  },
  stepSubtitle: {
    fontFamily: "Nunito_400Regular",
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 32,
  },
  optionGrid: { gap: 12 },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    position: "relative",
  },
  optionCardActive: {
    borderColor: Colors.accentBorder,
  },
  optionLabel: {
    fontFamily: "Nunito_600SemiBold",
    fontSize: 15,
    color: Colors.textSecondary,
    flex: 1,
  },
  optionLabelActive: { color: Colors.textPrimary },
  optionCheck: { marginLeft: "auto" },
  numberInputSection: {
    alignItems: "center",
    paddingTop: 20,
  },
  numberInputRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 12,
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
  numberInput: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 56,
    color: Colors.accent,
    minWidth: 120,
    textAlign: "center",
  },
  unitLabel: {
    fontFamily: "Nunito_600SemiBold",
    fontSize: 20,
    color: Colors.textSecondary,
  },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 16,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nextBtn: { flex: 1, borderRadius: 14, overflow: "hidden" },
  nextGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 6,
  },
  nextText: { fontFamily: "Nunito_700Bold", fontSize: 17, color: "#000" },
});
