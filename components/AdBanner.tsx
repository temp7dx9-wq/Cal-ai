import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

const AD_CONTENT = [
  { headline: "Zomato Pro", desc: "Free delivery on every order", icon: "bicycle-outline" },
  { headline: "HealthifyMe", desc: "Talk to a certified nutritionist", icon: "medkit-outline" },
  { headline: "Cult.fit", desc: "30-day free fitness trial", icon: "barbell-outline" },
  { headline: "MuscleBlaze", desc: "Premium whey protein — 20% off", icon: "nutrition-outline" },
];

const AD = AD_CONTENT[Math.floor(Math.random() * AD_CONTENT.length)];

interface AdBannerProps {
  isPremium?: boolean;
}

export default function AdBanner({ isPremium }: AdBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (isPremium || dismissed) return null;

  return (
    <View style={styles.container}>
      <View style={styles.adLabel}>
        <Text style={styles.adLabelText}>Ad</Text>
      </View>

      <View style={styles.adContent}>
        <View style={styles.adIcon}>
          <Ionicons name={AD.icon as any} size={18} color={Colors.textSecondary} />
        </View>
        <View style={styles.adText}>
          <Text style={styles.adHeadline}>{AD.headline}</Text>
          <Text style={styles.adDesc}>{AD.desc}</Text>
        </View>
        <Pressable
          style={styles.upgradeBtn}
          onPress={() => router.push("/premium")}
        >
          <Text style={styles.upgradeBtnText}>Remove</Text>
        </Pressable>
        <Pressable style={styles.dismissBtn} onPress={() => setDismissed(true)}>
          <Ionicons name="close" size={14} color={Colors.textTertiary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bgCard2,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  adLabel: {
    position: "absolute",
    top: 4,
    left: 14,
    backgroundColor: Colors.bgCard3,
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  adLabelText: {
    fontFamily: "Nunito_400Regular",
    fontSize: 9,
    color: Colors.textTertiary,
    letterSpacing: 0.5,
  },
  adContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 8,
  },
  adIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: Colors.bgCard3,
    alignItems: "center",
    justifyContent: "center",
  },
  adText: { flex: 1 },
  adHeadline: { fontFamily: "Nunito_600SemiBold", fontSize: 13, color: Colors.textPrimary },
  adDesc: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },
  upgradeBtn: {
    backgroundColor: Colors.accentBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  upgradeBtnText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 11,
    color: Colors.accent,
  },
  dismissBtn: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
