import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, ActivityIndicator,
  Alert, Image, ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import { apiRequest } from "@/lib/query-client";
import * as Haptics from "expo-haptics";

interface NutritionResult {
  foodName: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  confidence: "high" | "medium" | "low";
  items?: { name: string; calories: number }[];
}

export default function ScanImageScreen() {
  const insets = useSafeAreaInsets();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);

  async function pickImage(fromCamera: boolean) {
    let permResult;
    if (fromCamera) {
      permResult = await ImagePicker.requestCameraPermissionsAsync();
    } else {
      permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    }

    if (!permResult.granted) {
      Alert.alert("Permission needed", "Camera access is required to scan food");
      return;
    }

    const pickerResult = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: "images",
          quality: 0.6,
          base64: true,
          allowsEditing: true,
          aspect: [4, 3],
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: "images",
          quality: 0.6,
          base64: true,
          allowsEditing: true,
          aspect: [4, 3],
        });

    if (pickerResult.canceled) return;

    const asset = pickerResult.assets[0];
    setImageUri(asset.uri);
    setResult(null);

    if (asset.base64) {
      await analyzeImage(asset.base64);
    }
  }

  async function analyzeImage(base64: string) {
    setAnalyzing(true);
    try {
      const res = await apiRequest("POST", "/api/ai/analyze-food-image", { image: base64 });
      const data = await res.json();
      setResult(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Analysis failed", "Could not analyze the food image. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  }

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Nav */}
      <View style={styles.nav}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.navTitle}>Scan Food</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 32 },
        ]}
      >
        {/* Image preview or placeholder */}
        <View style={styles.imageArea}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.foodImage} resizeMode="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera-outline" size={48} color={Colors.textTertiary} />
              <Text style={styles.placeholderText}>Take or pick a food photo</Text>
            </View>
          )}

          {analyzing && (
            <View style={styles.analyzingOverlay}>
              <View style={styles.analyzingCard}>
                <ActivityIndicator color={Colors.accent} size="large" />
                <Text style={styles.analyzingText}>AI is analyzing your food…</Text>
                <Text style={styles.analyzingSubtext}>Identifying ingredients and estimating nutrition</Text>
              </View>
            </View>
          )}
        </View>

        {/* Camera / Gallery buttons */}
        <View style={styles.captureRow}>
          <Pressable
            style={({ pressed }) => [styles.captureBtn, pressed && { opacity: 0.8 }]}
            onPress={() => pickImage(true)}
          >
            <LinearGradient
              colors={[Colors.accent, Colors.accentDark]}
              style={styles.captureBtnGrad}
            >
              <Ionicons name="camera" size={22} color="#000" />
              <Text style={styles.captureBtnText}>Camera</Text>
            </LinearGradient>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.galleryBtn, pressed && { opacity: 0.8 }]}
            onPress={() => pickImage(false)}
          >
            <Ionicons name="images-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.galleryBtnText}>Gallery</Text>
          </Pressable>
        </View>

        {/* Result */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Ionicons name="sparkles" size={18} color={Colors.accent} />
              <Text style={styles.resultTitle}>AI Analysis</Text>
              <View style={[styles.confidenceBadge, {
                backgroundColor: result.confidence === "high" ? Colors.accentBg : "rgba(251,191,36,0.15)"
              }]}>
                <Text style={[styles.confidenceText, {
                  color: result.confidence === "high" ? Colors.accent : Colors.warning
                }]}>
                  {result.confidence} confidence
                </Text>
              </View>
            </View>

            <Text style={styles.resultFoodName}>{result.foodName}</Text>
            <Text style={styles.resultServing}>{result.servingSize}</Text>

            {/* Macro grid */}
            <View style={styles.macroGrid}>
              {[
                { label: "Calories", value: Math.round(result.calories), unit: "kcal", color: Colors.accent },
                { label: "Protein", value: Math.round(result.protein), unit: "g", color: Colors.protein },
                { label: "Carbs", value: Math.round(result.carbs), unit: "g", color: Colors.carbs },
                { label: "Fats", value: Math.round(result.fats), unit: "g", color: Colors.fats },
              ].map((m) => (
                <View key={m.label} style={styles.macroItem}>
                  <Text style={[styles.macroVal, { color: m.color }]}>{m.value}</Text>
                  <Text style={styles.macroUnit}>{m.unit}</Text>
                  <Text style={styles.macroLbl}>{m.label}</Text>
                </View>
              ))}
            </View>

            {result.items && result.items.length > 0 && (
              <View style={styles.itemsList}>
                <Text style={styles.itemsTitle}>Items detected:</Text>
                {result.items.map((item, i) => (
                  <View key={i} style={styles.itemRow}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemCals}>{item.calories} kcal</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Log button */}
            <Pressable
              style={({ pressed }) => [styles.logBtn, pressed && { opacity: 0.85 }]}
              onPress={() => router.push({ pathname: "/scan/confirm", params: { data: JSON.stringify(result) } })}
            >
              <LinearGradient
                colors={[Colors.accent, Colors.accentDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.logBtnGrad}
              >
                <Ionicons name="add-circle-outline" size={20} color="#000" />
                <Text style={styles.logBtnText}>Log This Food</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}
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
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: { fontFamily: "Nunito_700Bold", fontSize: 17, color: Colors.textPrimary },
  scroll: { paddingHorizontal: 20 },

  imageArea: {
    height: 260,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: Colors.bgCard,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  foodImage: { width: "100%", height: "100%" },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  placeholderText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textTertiary },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8,8,8,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  analyzingCard: {
    backgroundColor: Colors.bgCard2,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  analyzingText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: Colors.textPrimary },
  analyzingSubtext: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, textAlign: "center" },

  captureRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  captureBtn: { flex: 1, borderRadius: 14, overflow: "hidden" },
  captureBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  captureBtnText: { fontFamily: "Nunito_700Bold", fontSize: 15, color: "#000" },
  galleryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  galleryBtnText: { fontFamily: "Nunito_600SemiBold", fontSize: 15, color: Colors.textSecondary },

  resultCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    gap: 12,
  },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  resultTitle: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.textPrimary, flex: 1 },
  confidenceBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  confidenceText: { fontFamily: "Nunito_600SemiBold", fontSize: 11 },
  resultFoodName: { fontFamily: "Nunito_700Bold", fontSize: 20, color: Colors.textPrimary },
  resultServing: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, marginTop: -4 },

  macroGrid: {
    flexDirection: "row",
    backgroundColor: Colors.bgCard2,
    borderRadius: 14,
    overflow: "hidden",
  },
  macroItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    gap: 2,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  macroVal: { fontFamily: "Nunito_700Bold", fontSize: 18 },
  macroUnit: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary },
  macroLbl: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  itemsList: { gap: 8 },
  itemsTitle: { fontFamily: "Nunito_600SemiBold", fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  itemRow: { flexDirection: "row", justifyContent: "space-between" },
  itemName: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textPrimary },
  itemCals: { fontFamily: "Nunito_600SemiBold", fontSize: 13, color: Colors.textSecondary },

  logBtn: { borderRadius: 14, overflow: "hidden" },
  logBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 },
  logBtnText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: "#000" },
});
