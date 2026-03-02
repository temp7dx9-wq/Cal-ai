import React, { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, TextInput, Platform,
  KeyboardAvoidingView, ScrollView, Alert,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import * as Haptics from "expo-haptics";

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { register } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert("Missing info", "Please fill in all fields");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Weak password", "Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/");
    } catch (e: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Registration failed", e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 32,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.textSecondary} />
        </Pressable>

        <View style={styles.header}>
          <View style={styles.logoCircle}>
            <LinearGradient colors={[Colors.accent, Colors.accentDark]} style={styles.logoGradient}>
              <Ionicons name="flame" size={28} color="#000" />
            </LinearGradient>
          </View>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Start your nutrition journey today</Text>
        </View>

        <View style={styles.form}>
          {[
            {
              label: "Full Name",
              icon: "person-outline",
              value: name,
              setter: setName,
              placeholder: "Rahul Sharma",
              type: "default" as const,
              secure: false,
            },
            {
              label: "Email",
              icon: "mail-outline",
              value: email,
              setter: setEmail,
              placeholder: "your@email.com",
              type: "email-address" as const,
              secure: false,
            },
          ].map((field) => (
            <View key={field.label} style={styles.inputGroup}>
              <Text style={styles.label}>{field.label}</Text>
              <View style={styles.inputWrap}>
                <Ionicons name={field.icon as any} size={18} color={Colors.textTertiary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={field.value}
                  onChangeText={field.setter}
                  placeholder={field.placeholder}
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType={field.type}
                  autoCapitalize={field.type === "email-address" ? "none" : "words"}
                  returnKeyType="next"
                />
              </View>
            </View>
          ))}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.textTertiary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Min. 6 characters"
                placeholderTextColor={Colors.textTertiary}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={18} color={Colors.textTertiary} />
              </Pressable>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            <LinearGradient
              colors={[Colors.accent, Colors.accentDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btnGradient}
            >
              <Text style={styles.btnText}>{loading ? "Creating account…" : "Create Account"}</Text>
            </LinearGradient>
          </Pressable>
        </View>

        <Pressable style={styles.switchRow} onPress={() => router.replace("/(auth)/login")}>
          <Text style={styles.switchText}>Already have an account? </Text>
          <Text style={styles.switchLink}>Sign In</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  back: { marginBottom: 24 },
  header: { alignItems: "center", marginBottom: 36 },
  logoCircle: { width: 64, height: 64, borderRadius: 16, overflow: "hidden", marginBottom: 20 },
  logoGradient: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Nunito_800ExtraBold", fontSize: 28, color: Colors.textPrimary, marginBottom: 6 },
  subtitle: { fontFamily: "Nunito_400Regular", fontSize: 15, color: Colors.textSecondary },
  form: { gap: 18 },
  inputGroup: { gap: 8 },
  label: { fontFamily: "Nunito_600SemiBold", fontSize: 14, color: Colors.textSecondary },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: "Nunito_400Regular", fontSize: 15, color: Colors.textPrimary },
  eyeBtn: { padding: 4 },
  btn: { borderRadius: 14, overflow: "hidden", marginTop: 8 },
  btnGradient: { paddingVertical: 17, alignItems: "center" },
  btnText: { fontFamily: "Nunito_700Bold", fontSize: 17, color: "#000" },
  switchRow: { flexDirection: "row", justifyContent: "center", marginTop: 32 },
  switchText: { fontFamily: "Nunito_400Regular", fontSize: 14, color: Colors.textSecondary },
  switchLink: { fontFamily: "Nunito_700Bold", fontSize: 14, color: Colors.accent },
});
