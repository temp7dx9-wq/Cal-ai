import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, ScrollView,
  Alert, ActivityIndicator, Animated,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

type PlanKey = "monthly" | "yearly";

const PLANS: Record<PlanKey, {
  label: string;
  price: string;
  period: string;
  perMonth: string;
  badge?: string;
  productId: string;
}> = {
  monthly: {
    label: "Monthly",
    price: "$0.99",
    period: "/month",
    perMonth: "$0.99/mo",
    productId: "calories_ai_monthly",
  },
  yearly: {
    label: "Yearly",
    price: "$4.99",
    period: "/year",
    perMonth: "$0.41/mo",
    badge: "BEST VALUE",
    productId: "calories_ai_yearly",
  },
};

const FEATURES = [
  { icon: "scan-outline", title: "Unlimited AI Scans", desc: "Scan as many meals as you want — no daily limits", color: Colors.accent },
  { icon: "sparkles", title: "Advanced AI Coach", desc: "Personalized meal plans and weekly nutrition reports", color: "#A78BFA" },
  { icon: "analytics-outline", title: "Detailed Analytics", desc: "Trends, insights, and progress reports over time", color: Colors.carbs },
  { icon: "notifications-outline", title: "Smart Reminders", desc: "Meal logging reminders and hydration alerts", color: Colors.warning },
  { icon: "ban-outline", title: "No Ads, Ever", desc: "Clean, distraction-free experience", color: Colors.protein },
  { icon: "people-outline", title: "Priority Support", desc: "Get help within 24 hours via email", color: Colors.fats },
];

export default function PremiumScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useApp();
  const [selectedPlan, setSelectedPlan] = useState<PlanKey>("yearly");
  const [loading, setLoading] = useState(false);
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  async function handleSubscribe() {
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      let Purchases: any;
      try {
        Purchases = require("react-native-purchases").default;
        const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY;

        if (apiKey) {
          await Purchases.configure({ apiKey });
          const offerings = await Purchases.getOfferings();
          const pkgs = offerings.current?.availablePackages || [];
          const targetId = PLANS[selectedPlan].productId;
          const pkg = pkgs.find((p: any) =>
            p.product?.productIdentifier === targetId || p.identifier === targetId
          ) || pkgs[0];

          if (pkg) {
            const { customerInfo } = await Purchases.purchasePackage(pkg);
            const isActive = Object.keys(customerInfo.entitlements.active).length > 0 ||
              customerInfo.activeSubscriptions?.length > 0;
            if (isActive) {
              await updateProfile({ isPremium: true });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert(
                "Welcome to Premium! 🎉",
                "All premium features are now unlocked. Enjoy your ad-free experience!",
                [{ text: "Let's Go!", onPress: () => router.back() }]
              );
              return;
            }
          }
        }
      } catch (rcError: any) {
        console.log("RevenueCat not available:", rcError.message);
      }

      // Fallback — show coming soon in sandbox/preview mode
      Alert.alert(
        "Premium Coming Soon",
        "Payment processing is being set up. Your subscription will be activated shortly. Thanks for your patience!",
        [
          { text: "OK", onPress: () => { } },
        ]
      );
    } catch (e: any) {
      if (e?.userCancelled) {
        // User cancelled — do nothing
      } else {
        Alert.alert("Purchase failed", "Please try again or contact support.");
      }
    } finally {
      setLoading(false);
    }
  }

  const plan = PLANS[selectedPlan];
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["rgba(74,222,128,0.07)", Colors.bg, Colors.bg]}
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Glow effect */}
      <View style={styles.glowTop} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: topPad + 8,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 32,
          },
        ]}
      >
        {/* Close button */}
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={20} color={Colors.textSecondary} />
        </Pressable>

        {/* Hero */}
        <View style={styles.hero}>
          <Animated.View style={[styles.heroIcon, { opacity: shimmerOpacity }]}>
            <LinearGradient
              colors={[Colors.accent, Colors.accentDark]}
              style={styles.heroIconGrad}
            >
              <Ionicons name="diamond" size={32} color="#000" />
            </LinearGradient>
          </Animated.View>
          <Text style={styles.heroTitle}>Calories AI Premium</Text>
          <Text style={styles.heroSubtitle}>
            Your complete AI nutrition coach — unlimited scans, no ads, smarter insights
          </Text>
        </View>

        {/* Social proof */}
        <View style={styles.socialProof}>
          <Ionicons name="star" size={14} color={Colors.warning} />
          <Ionicons name="star" size={14} color={Colors.warning} />
          <Ionicons name="star" size={14} color={Colors.warning} />
          <Ionicons name="star" size={14} color={Colors.warning} />
          <Ionicons name="star" size={14} color={Colors.warning} />
          <Text style={styles.socialProofText}>Loved by 10,000+ users</Text>
        </View>

        {/* Plan picker */}
        <View style={styles.planRow}>
          {(Object.entries(PLANS) as [PlanKey, typeof PLANS[PlanKey]][]).map(([key, p]) => (
            <Pressable
              key={key}
              style={[styles.planCard, selectedPlan === key && styles.planCardActive]}
              onPress={() => {
                setSelectedPlan(key);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              {selectedPlan === key && (
                <LinearGradient
                  colors={[Colors.accentBg, "transparent"]}
                  style={StyleSheet.absoluteFill}
                />
              )}
              {p.badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{p.badge}</Text>
                </View>
              )}
              <Text style={styles.planLabel}>{p.label}</Text>
              <Text style={[styles.planPrice, selectedPlan === key && { color: Colors.accent }]}>
                {p.price}
              </Text>
              <Text style={styles.planPeriod}>{p.period}</Text>
              <Text style={[styles.planPerMonth, selectedPlan === key && { color: Colors.accent }]}>
                {p.perMonth}
              </Text>
              {selectedPlan === key && (
                <View style={styles.planCheck}>
                  <Ionicons name="checkmark-circle" size={18} color={Colors.accent} />
                </View>
              )}
            </Pressable>
          ))}
        </View>

        {/* Features list */}
        <Text style={styles.featuresTitle}>Everything in Premium</Text>
        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.featureRow}>
              <View style={[styles.featureIcon, { backgroundColor: `${f.color}20` }]}>
                <Ionicons name={f.icon as any} size={18} color={f.color} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Subscribe button */}
        <Pressable
          style={({ pressed }) => [styles.subscribeBtn, pressed && { opacity: 0.88 }]}
          onPress={handleSubscribe}
          disabled={loading}
        >
          <LinearGradient
            colors={[Colors.accent, Colors.accentDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.subscribeBtnGrad}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Ionicons name="diamond" size={20} color="#000" />
                <Text style={styles.subscribeBtnText}>
                  Subscribe — {plan.price}{plan.period}
                </Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        {/* Trial note */}
        <Text style={styles.trialNote}>
          7-day free trial • Cancel anytime • Billed {selectedPlan === "yearly" ? "annually" : "monthly"}
        </Text>

        {/* Legal links */}
        <View style={styles.legalRow}>
          <Pressable>
            <Text style={styles.legalLink}>Restore Purchases</Text>
          </Pressable>
          <Text style={styles.legalDot}>·</Text>
          <Pressable>
            <Text style={styles.legalLink}>Privacy Policy</Text>
          </Pressable>
          <Text style={styles.legalDot}>·</Text>
          <Pressable>
            <Text style={styles.legalLink}>Terms</Text>
          </Pressable>
        </View>

        <Text style={styles.disclaimer}>
          Payment will be charged to your App Store / Play Store account at confirmation. 
          Subscription automatically renews unless canceled at least 24 hours before the end of the current period.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  glowTop: {
    position: "absolute",
    top: -150,
    alignSelf: "center",
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: "rgba(74,222,128,0.05)",
  },
  scroll: { paddingHorizontal: 24 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  hero: { alignItems: "center", marginBottom: 20 },
  heroIcon: {
    width: 80,
    height: 80,
    borderRadius: 22,
    overflow: "hidden",
    marginBottom: 20,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  heroIconGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroTitle: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 28,
    color: Colors.textPrimary,
    textAlign: "center",
    marginBottom: 10,
  },
  heroSubtitle: {
    fontFamily: "Nunito_400Regular",
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },

  socialProof: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    justifyContent: "center",
    marginBottom: 28,
  },
  socialProofText: {
    fontFamily: "Nunito_600SemiBold",
    fontSize: 13,
    color: Colors.textSecondary,
    marginLeft: 4,
  },

  planRow: { flexDirection: "row", gap: 12, marginBottom: 28 },
  planCard: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
    gap: 2,
  },
  planCardActive: { borderColor: Colors.accentBorder },
  badge: {
    position: "absolute",
    top: -1,
    right: -1,
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderTopRightRadius: 17,
    borderBottomLeftRadius: 10,
  },
  badgeText: { fontFamily: "Nunito_700Bold", fontSize: 10, color: "#000" },
  planLabel: { fontFamily: "Nunito_600SemiBold", fontSize: 13, color: Colors.textSecondary, marginTop: 8 },
  planPrice: { fontFamily: "Nunito_800ExtraBold", fontSize: 28, color: Colors.textPrimary, marginTop: 6 },
  planPeriod: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.textTertiary },
  planPerMonth: { fontFamily: "Nunito_600SemiBold", fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
  planCheck: { position: "absolute", top: 8, left: 8 },

  featuresTitle: {
    fontFamily: "Nunito_700Bold",
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 14,
  },
  features: {
    gap: 12,
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  featureText: { flex: 1, gap: 2 },
  featureTitle: { fontFamily: "Nunito_700Bold", fontSize: 14, color: Colors.textPrimary },
  featureDesc: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },

  subscribeBtn: { borderRadius: 16, overflow: "hidden", marginBottom: 12 },
  subscribeBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
  },
  subscribeBtnText: { fontFamily: "Nunito_700Bold", fontSize: 17, color: "#000" },

  trialNote: {
    fontFamily: "Nunito_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 16,
  },
  legalRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  legalLink: { fontFamily: "Nunito_400Regular", fontSize: 12, color: Colors.textTertiary, textDecorationLine: "underline" },
  legalDot: { color: Colors.textTertiary, fontSize: 12 },
  disclaimer: {
    fontFamily: "Nunito_400Regular",
    fontSize: 11,
    color: Colors.textTertiary,
    textAlign: "center",
    lineHeight: 16,
  },
});
