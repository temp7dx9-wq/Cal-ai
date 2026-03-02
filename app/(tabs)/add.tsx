import { useEffect } from "react";
import { router } from "expo-router";

export default function AddPlaceholder() {
  useEffect(() => {
    router.push("/scan");
  }, []);
  return null;
}
