import { Stack } from "expo-router";
import Colors from "@/constants/colors";

export default function ScanLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.bg },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="image" />
      <Stack.Screen name="barcode" />
      <Stack.Screen name="manual" />
      <Stack.Screen name="confirm" />
    </Stack>
  );
}
