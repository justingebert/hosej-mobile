import { Alert } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useAuth } from "@/lib/auth/auth-context";
import { toastSuccess } from "@/lib/toast";

export async function copyId(deviceId: string) {
  await Clipboard.setStringAsync(deviceId);
  toastSuccess("Your ID is copied", "Keep it somewhere safe.");
}

/**
 * Logging out forgets the ID, and without Google that is the only way back. So
 * those accounts are asked first. With Google there is no ID to lose.
 */
export function useLogOut() {
  const { deviceId, signOut } = useAuth();

  return () => {
    if (!deviceId) {
      void signOut();
      return;
    }
    Alert.alert("Save your ID first", "It’s the only way back into this account.", [
      { text: "Copy ID and log out", onPress: () => void copyId(deviceId).then(signOut) },
      { text: "Log out anyway", style: "destructive", onPress: () => void signOut() },
      { text: "Cancel", style: "cancel" },
    ]);
  };
}
