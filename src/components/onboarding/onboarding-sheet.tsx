import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import { ChevronRight } from "lucide-react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { useAuth } from "@/lib/auth/auth-context";
import { getOnboardingSeen, setOnboardingSeen } from "@/lib/onboarding";
import { StepIndicator } from "./step-indicator";
import { ChatStep } from "./steps/chat-step";
import { CreateStep } from "./steps/create-step";
import { DailyQuestionsStep } from "./steps/daily-questions-step";
import { HistoryStatsStep } from "./steps/history-stats-step";
import { JukeboxStep } from "./steps/jukebox-step";
import { NotificationsStep } from "./steps/notifications-step";
import { RallyStep } from "./steps/rally-step";
import { WelcomeStep } from "./steps/welcome-step";

// The three group features first, in dashboard order, then the things that cut
// across them (create, chat, history) and finally the permission ask.
const STEPS = [
  WelcomeStep,
  DailyQuestionsStep,
  RallyStep,
  JukeboxStep,
  CreateStep,
  ChatStep,
  HistoryStatsStep,
  NotificationsStep,
];

// Fits the tallest step's content + sheet chrome (grabber, indicator, footer).
const SHEET_HEIGHT = 600;

export type OnboardingSheetRef = { present: () => void };

export const OnboardingSheet = forwardRef<OnboardingSheetRef>(function OnboardingSheet(_, ref) {
  const modalRef = useRef<SheetHandle>(null);
  const { height } = useWindowDimensions();
  // Fixed height tuned to fit the tallest steps (Welcome's feature grid, Rally's
  // phase timeline) so the sheet never resizes between steps; capped so it always
  // fits the screen — on short phones the cap wins and the tall steps scroll. The body is
  // top-aligned so every step's StepHeader lands at the
  // same place; shorter steps just leave space below. Nudge SHEET_HEIGHT if step
  // content changes.
  const sheetHeight = Math.min(SHEET_HEIGHT, Math.round(height * 0.9));

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const total = STEPS.length;
  const isLast = step === total - 1;
  const Current = STEPS[step];

  useImperativeHandle(ref, () => ({ present: () => modalRef.current?.present() }), []);

  const next = () => {
    if (isLast) {
      modalRef.current?.dismiss();
      return;
    }
    setDirection(1);
    setStep((s) => s + 1);
  };

  const back = () => {
    setDirection(-1);
    setStep((s) => Math.max(0, s - 1));
  };

  // Fires on any close (Get Started, Skip, swipe-down, backdrop). Persist once and
  // reset so a replay (from Help) starts at the first step.
  const handleDismissed = () => {
    void setOnboardingSeen();
    setStep(0);
    setDirection(1);
  };

  return (
    <Sheet
      ref={modalRef}
      height={sheetHeight}
      onDismiss={handleDismissed}
      className="gap-0 px-0"
    >
      <View className="flex-row items-center justify-between px-5 pb-1">
        <StepIndicator total={total} current={step} />
        <Button variant="link" size="sm" onPress={() => modalRef.current?.dismiss()}>
          <Text>Skip</Text>
        </Button>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 8 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View key={step} entering={direction >= 0 ? FadeInRight : FadeInLeft}>
          <Current />
        </Animated.View>
      </ScrollView>

      <View className="flex-row gap-3 px-5 pt-2">
        {step > 0 ? (
          <Button variant="outline" className="flex-1" onPress={back}>
            <Text>Back</Text>
          </Button>
        ) : (
          <View className="flex-1" />
        )}
        <Button className="flex-1" onPress={next}>
          <Text>{isLast ? "Get Started" : "Next"}</Text>
          <Icon as={ChevronRight} className="size-4" />
        </Button>
      </View>
    </Sheet>
  );
});

/**
 * Auto-presents the onboarding sheet once per fresh install — on the groups root,
 * after the user is fully authed (past the name-setup bounce) and only if unseen.
 */
export function useAutoPresentOnboarding(ref: RefObject<OnboardingSheetRef | null>) {
  const { status, needsNameSetup } = useAuth();
  const presented = useRef(false);

  useEffect(() => {
    if (presented.current || status !== "authed" || needsNameSetup) return;
    presented.current = true;
    let active = true;
    void getOnboardingSeen().then((seen) => {
      if (active && !seen) ref.current?.present();
    });
    return () => {
      active = false;
    };
  }, [status, needsNameSetup, ref]);
}
