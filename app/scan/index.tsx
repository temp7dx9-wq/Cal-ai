import React from "react";
import {
  View, Text, StyleSheet, Pressable, Platform,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const SCAN_OPTIONS = [
  {
    id: "image",
    title: "Scan Food Photo",
    desc: "Take a photo — AI identifies the food and estimates nutrition instantly",
    icon: "camera-outline",
    gradient: [Colors.accent, Colors.accentDark] as [string, string],
    iconBg: Colors.accentBg,
    route: "/scan/image",
  },
  {
    id: "barcode",
    title: "Scan Barcode",
    desc: "Point at any packaged food barcode for accurate nutritional data",
    icon: "barcode-outline",
    gradient: [Colors.carbs, "#2563EB"] as [string, string],
    iconBg: Colors.carbsBg,
    route: "/scan/barcode",
  },
  {
    id: "manual",
    title: "Search Manually",
    desc: "Type any food name — AI estimates calories and macros for you",
    icon: "search-outline",
    gradient: [Colors.protein, "#C2410C"] as [string, string],
    iconBg: Colors.proteinBg,
    route: "/scan/manual",
  },
];

export default function ScanIndexScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, {
      paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
      paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0),
    }]}>
      {/* Handle */}
      <View style={styles.handle} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Add Food</Text>
          <Text style={styles.subtitle}>Choose how to log your meal</Text>
        </View>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>

      {/* Options */}
      <View style={styles.options}>
        {SCAN_OPTIONS.map((opt, i) => (
          <Pressable
            key={opt.id}
            style={({ pressed }) => [styles.optionCard, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push(opt.route as any);
            }}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.optionIconWrap, { backgroundColor: opt.iconBg }]}>
                <Ionicons name={opt.icon as any} size={26} color={opt.gradient[0]} />
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{opt.title}</Text>
                <Text style={styles.optionDesc}>{opt.desc}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
          </Pressable>
        ))}
      </View>

      <Text style={styles.freeNote}>
        Free plan: 3 scans/day. Upgrade for unlimited.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, paddingHorizontal: 20 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.bgCard3,
    alignSelf: "center",
    marginBottom: 16,
    marginTop: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 28,
  },
  title: { fontFamily: "Nunito_800ExtraBold", fontSize: 26, color: Colors.textPrimary },
  subtitle: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  options: { gap: 12, flex: 1 },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  optionIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: { flex: 1 },
  optionTitle: { fontFamily: "Nunito_700Bold", fontSize: 16, color: Colors.textPrimary, marginBottom: 4 },
  optionDesc: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  freeNote: {
    fontFamily: "Nunito_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: "center",
    marginTop: 16,
    marginBottom: 8,
  },
});
