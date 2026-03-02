import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, Alert, Switch, TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp, calculateTargets } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

function SettingRow({ icon, iconColor = Colors.accent, label, value, onPress, showChevron = true }: {
  icon: string; iconColor?: string; label: string; value?: string; onPress?: () => void; showChevron?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.settingRow, pressed && onPress && { opacity: 0.7 }]}
      onPress={onPress}
    >
      <View style={[styles.settingIcon, { backgroundColor: `${iconColor}20` }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.settingRight}>
        {value && <Text style={styles.settingValue}>{value}</Text>}
        {showChevron && onPress && <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />}
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile, logout } = useApp();
  const [editingGoals, setEditingGoals] = useState(false);
  const [tempCalories, setTempCalories] = useState(user?.calorieTarget.toString() || "");
  const [tempProtein, setTempProtein] = useState(user?.proteinTarget.toString() || "");

  async function handleLogout() {
    Alert.alert("Log out?", "You will need to log in again.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/");
        },
      },
    ]);
  }

  async function saveGoals() {
    const cal = parseInt(tempCalories);
    const prot = parseInt(tempProtein);
    if (isNaN(cal) || cal < 800 || cal > 6000) {
      Alert.alert("Invalid", "Calorie target must be between 800 and 6000");
      return;
    }
    await updateProfile({ calorieTarget: cal, proteinTarget: isNaN(prot) ? user?.proteinTarget : prot });
    setEditingGoals(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const goalLabel = user?.goal === "lose" ? "Lose Weight" : user?.goal === "gain" ? "Build Muscle" : "Maintain";
  const activityLabel: Record<string, string> = {
    sedentary: "Sedentary",
    light: "Lightly Active",
    moderate: "Moderately Active",
    active: "Active",
    very_active: "Very Active",
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 90 },
        ]}
      >
        {/* Profile card */}
        <View style={styles.profileCard}>
          <LinearGradient
            colors={[Colors.accentBg, "transparent"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.profileBadges}>
              <View style={styles.badge}>
                <Ionicons name="trophy" size={12} color={Colors.warning} />
                <Text style={styles.badgeText}>{goalLabel}</Text>
              </View>
              {user?.dietPref !== "none" && (
                <View style={[styles.badge, { backgroundColor: Colors.accentBg }]}>
                  <Ionicons name="leaf" size={12} color={Colors.accent} />
                  <Text style={[styles.badgeText, { color: Colors.accent }]}>
                    {user?.dietPref?.charAt(0).toUpperCase() + (user?.dietPref?.slice(1) || "")}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: "Height", value: `${user?.height}`, unit: "cm", icon: "man-outline", color: Colors.carbs },
            { label: "Weight", value: `${user?.weight}`, unit: "kg", icon: "scale-outline", color: Colors.protein },
            { label: "Age", value: `${user?.age}`, unit: "yrs", icon: "calendar-outline", color: Colors.fats },
          ].map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Ionicons name={s.icon as any} size={18} color={s.color} />
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statUnit}>{s.unit}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Premium card */}
        {!user?.isPremium && (
          <Pressable style={styles.premiumCard} onPress={() => router.push("/premium")}>
            <LinearGradient
              colors={["rgba(74,222,128,0.2)", "rgba(22,163,74,0.1)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.premiumContent}>
              <View style={styles.premiumIcon}>
                <Ionicons name="diamond" size={22} color={Colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.premiumTitle}>Upgrade to Premium</Text>
                <Text style={styles.premiumSubtitle}>Unlimited scans · No ads · AI coach</Text>
              </View>
              <View style={styles.premiumPrice}>
                <Text style={styles.premiumAmount}>$4.99</Text>
                <Text style={styles.premiumPeriod}>/mo</Text>
              </View>
            </View>
          </Pressable>
        )}

        {/* Goals section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Nutrition Goals</Text>
            <Pressable
              onPress={() => {
                if (editingGoals) saveGoals();
                else {
                  setTempCalories(user?.calorieTarget.toString() || "");
                  setTempProtein(user?.proteinTarget.toString() || "");
                  setEditingGoals(true);
                }
              }}
            >
              <Text style={styles.editBtn}>{editingGoals ? "Save" : "Edit"}</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            {editingGoals ? (
              <View style={styles.editGoals}>
                <View style={styles.editGoalRow}>
                  <Text style={styles.editGoalLabel}>Daily Calories</Text>
                  <View style={styles.editGoalInputWrap}>
                    <TextInput
                      style={styles.editGoalInput}
                      value={tempCalories}
                      onChangeText={setTempCalories}
                      keyboardType="numeric"
                      placeholder="2000"
                      placeholderTextColor={Colors.textTertiary}
                    />
                    <Text style={styles.editGoalUnit}>kcal</Text>
                  </View>
                </View>
                <View style={styles.editGoalRow}>
                  <Text style={styles.editGoalLabel}>Protein Target</Text>
                  <View style={styles.editGoalInputWrap}>
                    <TextInput
                      style={styles.editGoalInput}
                      value={tempProtein}
                      onChangeText={setTempProtein}
                      keyboardType="numeric"
                      placeholder="150"
                      placeholderTextColor={Colors.textTertiary}
                    />
                    <Text style={styles.editGoalUnit}>g</Text>
                  </View>
                </View>
              </View>
            ) : (
              <>
                <SettingRow icon="flame-outline" label="Calorie Target" value={`${user?.calorieTarget} kcal`} showChevron={false} />
                <SettingRow icon="barbell-outline" iconColor={Colors.protein} label="Protein" value={`${user?.proteinTarget}g`} showChevron={false} />
                <SettingRow icon="pizza-outline" iconColor={Colors.carbs} label="Carbs" value={`${user?.carbsTarget}g`} showChevron={false} />
                <SettingRow icon="water-outline" iconColor={Colors.fats} label="Fats" value={`${user?.fatsTarget}g`} showChevron={false} />
              </>
            )}
          </View>
        </View>

        {/* Body info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Info</Text>
          <View style={styles.card}>
            <SettingRow icon="flag-outline" label="Goal" value={goalLabel} showChevron={false} />
            <SettingRow icon="walk-outline" iconColor={Colors.carbs} label="Activity Level" value={activityLabel[user?.activityLevel || "moderate"]} showChevron={false} />
            <SettingRow icon="leaf-outline" iconColor={Colors.accent} label="Diet" value={user?.dietPref === "none" ? "No preference" : user?.dietPref || "—"} showChevron={false} />
            <SettingRow icon="star-outline" iconColor={Colors.warning} label="Plan" value={user?.isPremium ? "Premium" : "Free"} showChevron={false} />
          </View>
        </View>

        {/* Logout */}
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8 },
  headerTitle: { fontFamily: "Nunito_800ExtraBold", fontSize: 28, color: Colors.textPrimary },
  scroll: { paddingHorizontal: 20 },

  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    overflow: "hidden",
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: Colors.accentBg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.accentBorder,
  },
  avatarText: { fontFamily: "Nunito_800ExtraBold", fontSize: 26, color: Colors.accent },
  profileInfo: { flex: 1, gap: 4 },
  profileName: { fontFamily: "Nunito_700Bold", fontSize: 18, color: Colors.textPrimary },
  profileEmail: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary },
  profileBadges: { flexDirection: "row", gap: 8, marginTop: 4 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(251,191,36,0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: { fontFamily: "Nunito_600SemiBold", fontSize: 11, color: Colors.warning },

  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: { fontFamily: "Nunito_700Bold", fontSize: 18 },
  statUnit: { fontFamily: "Nunito_400Regular", fontSize: 10, color: Colors.textTertiary },
  statLabel: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  premiumCard: {
    borderRadius: 20,
    marginBottom: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    backgroundColor: Colors.bgCard,
  },
  premiumContent: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  premiumIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.accentBg,
    alignItems: "center",
    justifyContent: "center",
  },
  premiumTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary, marginBottom: 2 },
  premiumSubtitle: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.textSecondary },
  premiumPrice: { alignItems: "flex-end" },
  premiumAmount: { fontFamily: "Nunito_800ExtraBold", fontSize: 20, color: Colors.accent },
  premiumPeriod: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { fontFamily: "Nunito_700Bold", fontSize: 16, color: Colors.textSecondary },
  editBtn: { fontFamily: "Nunito_700Bold", fontSize: 14, color: Colors.accent },

  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  settingIcon: { width: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  settingLabel: { flex: 1, fontFamily: "Nunito_400Regular", fontSize: 15, color: Colors.textPrimary },
  settingRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  settingValue: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textSecondary },

  editGoals: { padding: 16, gap: 16 },
  editGoalRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  editGoalLabel: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textPrimary, flex: 1 },
  editGoalInputWrap: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.bgCard2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: Colors.accentBorder },
  editGoalInput: { fontFamily: "Nunito_700Bold", fontSize: 16, color: Colors.accent, width: 70, textAlign: "right" },
  editGoalUnit: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary },

  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(239,68,68,0.1)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.2)",
    marginBottom: 8,
  },
  logoutText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: Colors.danger },
});
