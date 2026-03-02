import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, Pressable, Platform, ActivityIndicator, Alert, ScrollView,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

interface NutritionResult {
  foodName: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export default function BarcodeScanScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);
  const [barcode, setBarcode] = useState<string | null>(null);

  async function handleBarcode({ data }: { data: string }) {
    if (scanned || loading) return;
    setScanned(true);
    setBarcode(data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await fetchBarcodeData(data);
  }

  async function fetchBarcodeData(code: string) {
    setLoading(true);
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`);
      const json = await res.json();

      if (json.status === 0 || !json.product) {
        Alert.alert("Product not found", "This barcode was not found in the database. Try manual entry.", [
          { text: "Manual Entry", onPress: () => router.replace("/scan/manual") },
          { text: "Scan Again", onPress: () => { setScanned(false); setLoading(false); } },
        ]);
        return;
      }

      const p = json.product;
      const n = p.nutriments || {};
      const nutrients = {
        foodName: p.product_name || p.product_name_en || "Unknown Product",
        servingSize: p.serving_size || "100g",
        calories: Math.round(n["energy-kcal_serving"] || n["energy-kcal_100g"] || 0),
        protein: Math.round((n["proteins_serving"] || n["proteins_100g"] || 0) * 10) / 10,
        carbs: Math.round((n["carbohydrates_serving"] || n["carbohydrates_100g"] || 0) * 10) / 10,
        fats: Math.round((n["fat_serving"] || n["fat_100g"] || 0) * 10) / 10,
      };
      setResult(nutrients);
    } catch (e) {
      Alert.alert("Error", "Could not fetch product info. Check your connection.");
      setScanned(false);
    } finally {
      setLoading(false);
    }
  }

  if (!permission) {
    return <View style={[styles.container, { paddingTop: insets.top }]}><ActivityIndicator color={Colors.accent} /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.permContainer, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </Pressable>
        <View style={styles.permContent}>
          <Ionicons name="camera-outline" size={56} color={Colors.textTertiary} />
          <Text style={styles.permTitle}>Camera Access Needed</Text>
          <Text style={styles.permDesc}>Allow camera access to scan barcodes</Text>
          <Pressable style={styles.permBtn} onPress={requestPermission}>
            <LinearGradient colors={[Colors.accent, Colors.accentDark]} style={styles.permBtnGrad}>
              <Text style={styles.permBtnText}>Allow Camera</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    );
  }

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Nav */}
      <View style={styles.nav}>
        <Pressable style={styles.navBack} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.navTitle}>Scan Barcode</Text>
        <View style={{ width: 36 }} />
      </View>

      {!result ? (
        <>
          {/* Camera view */}
          <View style={styles.cameraContainer}>
            <CameraView
              style={styles.camera}
              facing="back"
              onBarcodeScanned={scanned ? undefined : handleBarcode}
              barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "qr"] }}
            />
            {/* Scan frame overlay */}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <View style={styles.overlay}>
                <View style={styles.scanFrame}>
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />
                  {loading && <ActivityIndicator color={Colors.accent} size="large" style={styles.frameLoader} />}
                </View>
              </View>
            </View>
          </View>

          <View style={styles.hint}>
            <Ionicons name="barcode-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.hintText}>
              {loading ? "Looking up product…" : scanned ? "Found! Processing…" : "Point at any food barcode"}
            </Text>
          </View>

          {scanned && !loading && (
            <Pressable style={styles.rescanBtn} onPress={() => { setScanned(false); setResult(null); }}>
              <Text style={styles.rescanText}>Scan Again</Text>
            </Pressable>
          )}
        </>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.resultScroll,
            { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 32 },
          ]}
        >
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.accent} />
            <Text style={styles.successText}>Product Found!</Text>
          </View>

          <View style={styles.resultCard}>
            <Text style={styles.resultName}>{result.foodName}</Text>
            <Text style={styles.resultServing}>Per {result.servingSize}</Text>
            {barcode && <Text style={styles.barcodeText}>#{barcode}</Text>}

            <View style={styles.macroGrid}>
              {[
                { label: "Calories", value: result.calories, unit: "kcal", color: Colors.accent },
                { label: "Protein", value: result.protein, unit: "g", color: Colors.protein },
                { label: "Carbs", value: result.carbs, unit: "g", color: Colors.carbs },
                { label: "Fats", value: result.fats, unit: "g", color: Colors.fats },
              ].map((m) => (
                <View key={m.label} style={styles.macroItem}>
                  <Text style={[styles.macroVal, { color: m.color }]}>{m.value}</Text>
                  <Text style={styles.macroUnit}>{m.unit}</Text>
                  <Text style={styles.macroLbl}>{m.label}</Text>
                </View>
              ))}
            </View>

            <Pressable
              style={styles.logBtn}
              onPress={() => router.push({ pathname: "/scan/confirm", params: { data: JSON.stringify(result) } })}
            >
              <LinearGradient
                colors={[Colors.accent, Colors.accentDark]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.logBtnGrad}
              >
                <Ionicons name="add-circle-outline" size={20} color="#000" />
                <Text style={styles.logBtnText}>Log This Food</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={styles.scanAgainBtn}
              onPress={() => { setScanned(false); setResult(null); setBarcode(null); }}
            >
              <Ionicons name="barcode-outline" size={18} color={Colors.textSecondary} />
              <Text style={styles.scanAgainText}>Scan Another</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  permContainer: { paddingHorizontal: 20 },
  permContent: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  permTitle: { fontFamily: "Nunito_700Bold", fontSize: 22, color: Colors.textPrimary },
  permDesc: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  permBtn: { width: "100%", borderRadius: 14, overflow: "hidden" },
  permBtnGrad: { paddingVertical: 16, alignItems: "center" },
  permBtnText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: "#000" },
  backBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.bgCard,
    alignItems: "center", justifyContent: "center", marginBottom: 20,
  },

  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  navBack: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.bgCard,
    alignItems: "center", justifyContent: "center",
  },
  navTitle: { fontFamily: "Nunito_700Bold", fontSize: 17, color: Colors.textPrimary },

  cameraContainer: {
    flex: 1,
    margin: 20,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  camera: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  scanFrame: {
    width: 240,
    height: 160,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  corner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: Colors.accent,
    borderWidth: 3,
  },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 4 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 4 },
  frameLoader: { position: "absolute" },

  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "center",
    padding: 16,
  },
  hintText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary },
  rescanBtn: {
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  rescanText: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textSecondary },

  resultScroll: { paddingHorizontal: 20, paddingTop: 8 },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.accentBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  successText: { fontFamily: "Nunito_700Bold", fontSize: 15, color: Colors.accent },

  resultCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resultName: { fontFamily: "Nunito_700Bold", fontSize: 20, color: Colors.textPrimary },
  resultServing: { fontFamily: "Nunito_400Regular", fontSize: 13, color: Colors.textSecondary, marginTop: -6 },
  barcodeText: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary, marginTop: -6 },

  macroGrid: { flexDirection: "row", backgroundColor: Colors.bgCard2, borderRadius: 14, overflow: "hidden" },
  macroItem: { flex: 1, alignItems: "center", paddingVertical: 12, gap: 2, borderRightWidth: 1, borderRightColor: Colors.border },
  macroVal: { fontFamily: "Nunito_700Bold", fontSize: 18 },
  macroUnit: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textTertiary },
  macroLbl: { fontFamily: "Nunito_400Regular", fontSize: 11, color: Colors.textSecondary },

  logBtn: { borderRadius: 14, overflow: "hidden" },
  logBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 },
  logBtnText: { fontFamily: "Nunito_700Bold", fontSize: 16, color: "#000" },

  scanAgainBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scanAgainText: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textSecondary },
});
