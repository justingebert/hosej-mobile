import { Check, CircleAlert, Info, type LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import type { ToastConfig, ToastConfigParams } from "react-native-toast-message";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

function toast(icon: LucideIcon) {
  return function ToastMessage({ text1, text2 }: ToastConfigParams<unknown>) {
    return (
      <View className="w-full px-5">
        <View
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="min-h-[52px] flex-row items-center gap-3 rounded-[28px] bg-active px-[22px] py-2.5"
          style={{ borderCurve: "continuous" }}
        >
          <Icon as={icon} size={20} strokeWidth={2.8} className="text-active-foreground" />
          <View className="flex-1">
            {text1 ? <Text className="font-semibold text-active-foreground">{text1}</Text> : null}
            {text2 ? (
              <Text variant="secondary" className="text-active-muted">
                {text2}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    );
  };
}

/** The short message at the top, shown through `@/lib/toast`. */
export const toastConfig: ToastConfig = {
  success: toast(Check),
  error: toast(CircleAlert),
  info: toast(Info),
};
