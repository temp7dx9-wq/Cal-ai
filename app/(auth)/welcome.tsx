import React from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, Dimensions,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

const { width, height } = Dimensions.get("window");

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["rgba(74,222,128,0.08)", Colors.bg, Colors.bg]}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative glow circles */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <View style={[styles.content, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        {/* Logo / Brand */}
        <View style={styles.logoSection}>
          <View style={styles.logoCircle}>
            <LinearGradient
              colors={[Colors.accent, Colors.accentDark]}
              style={styles.logoGradient}
            >
              <Ionicons name="flame" size={40} color="#000" />
            </LinearGradient>
          </View>
          <Text style={styles.appName}>Calories AI</Text>
          <Text style={styles.tagline}>Your AI-powered nutrition coach</Text>
        </View>

        {/* Feature cards */}
        <View style={styles.featuresSection}>
          {[
            { icon: "scan-outline", title: "Scan Any Food", desc: "AI identifies meals from a single photo" },
            { icon: "barcode-outline", title: "Barcode Scanner", desc: "Instant nutrition for packaged foods" },
            { icon: "analytics-outline", title: "Smart Tracking", desc: "Personalized calorie & macro targets" },
          ].map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon as any} size={20} color={Colors.accent} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Bottom buttons */}
      <View style={[styles.buttons, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 24 }]}>
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
          onPress={() => router.push("/(auth)/register")}
        >
          <LinearGradient
            colors={[Colors.accent, Colors.accentDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryBtnGradient}
          >
            <Text style={styles.primaryBtnText}>Get Started Free</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.7 }]}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.secondaryBtnText}>I already have an account</Text>
        </Pressable>

        <Text style={styles.disclaimer}>
          Free forever. Premium features available.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  glowTop: {
    position: "absolute",
    top: -100,
    left: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: "rgba(74,222,128,0.04)",
  },
  glowBottom: {
    position: "absolute",
    bottom: 0,
    right: -150,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: "rgba(74,222,128,0.03)",
  },
  content: { flex: 1, paddingHorizontal: 28 },
  logoSection: { alignItems: "center", marginTop: 60, marginBottom: 48 },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 24,
    marginBottom: 20,
    overflow: "hidden",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  logoGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 36,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: "Nunito_400Regular",
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  featuresSection: { gap: 16 },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.accentBg,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { flex: 1 },
  featureTitle: {
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  featureDesc: {
    fontFamily: "Nunito_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  buttons: { paddingHorizontal: 24, gap: 12 },
  primaryBtn: { borderRadius: 16, overflow: "hidden" },
  primaryBtnGradient: {
    paddingVertical: 17,
    alignItems: "center",
  },
  primaryBtnText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 17,
    color: "#000",
  },
  secondaryBtn: {
    paddingVertical: 16,
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  secondaryBtnText: {
    fontFamily: "Nunito_600SemiBold",
    fontSize: 15,
    color: Colors.textSecondary,
  },
  disclaimer: {
    fontFamily: "Nunito_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: "center",
  },
});
