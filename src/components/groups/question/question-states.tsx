import { View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";

export function QuestionSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="grow justify-between gap-6 pt-1">
      <View className="gap-3">
        <Skeleton className="h-7 w-5/6" />
        <Skeleton className="h-7 w-1/2" />
      </View>
      <View className="gap-2.5">
        <Skeleton className="h-[84px] rounded-[20px]" />
        <Skeleton className="h-[84px] rounded-[20px]" />
        <Skeleton className="h-[84px] rounded-[20px]" />
      </View>
    </View>
  );
}

export function ResultsSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="gap-2.5 pt-3">
      <Skeleton className="mb-3 h-4 w-28" />
      <Skeleton className="h-[68px] rounded-[20px]" />
      <Skeleton className="h-[68px] rounded-[20px]" />
      <Skeleton className="h-[68px] rounded-[20px]" />
    </View>
  );
}
