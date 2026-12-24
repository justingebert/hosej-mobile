import { View, type ViewProps } from "react-native";
import { cn } from "@/lib/utils";

/** A grey shape where content will be. Works on the page and on cards. */
export function Skeleton({ className, ...props }: ViewProps) {
  return <View className={cn("rounded-xl bg-control", className)} {...props} />;
}
