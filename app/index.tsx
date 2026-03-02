import { useEffect } from "react";
import { router } from "expo-router";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useApp } from "@/context/AppContext";
import Colors from "@/constants/colors";

export default function Index() {
  const { user, isLoading, onboardingDone } = useApp();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/(auth)/welcome");
    } else if (!onboardingDone) {
      router.replace("/(onboarding)");
    } else {
      router.replace("/(tabs)");
    }
  }, [user, isLoading, onboardingDone]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={Colors.accent} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
});
