import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft } from "lucide-react-native";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { BackHandler, Linking, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScopedTheme } from "uniwind";
import {
  CreateExample,
  JukeboxExample,
  NotificationsExample,
  QuestionExample,
  RallyExample,
  ResultsExample,
} from "@/components/onboarding/steps";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";
import { setOnboardingSeen } from "@/lib/onboarding";
import { usePushPermission } from "@/lib/push/hooks";
import { cn } from "@/lib/utils";

const STEP_COUNT = 6;

type Page = {
  /** The results still belong to the question. */
  step: number;
  title: string;
  text: string;
  example: ReactNode;
};

/** The intro: six steps to try out. Opens once per phone, and from the profile. */
export function WelcomeScreen() {
  const router = useRouter();
  const push = usePushPermission();
  const [index, setIndex] = useState(0);
  const [topping, setTopping] = useState<string | null>(null);

  const next = () => setIndex(index + 1);
  const close = () => {
    void setOnboardingSeen();
    router.back();
  };

  // Android's back button goes back one page, and leaves on the first.
  const goBack = useEffectEvent(() => {
    if (index > 0) setIndex(index - 1);
    else close();
    return true;
  });
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => goBack());
    return () => subscription.remove();
  }, []);

  if (index === 0) {
    return (
      <>
        <StatusBarStyle style="light" />
        <Start onNext={next} onSkip={close} />
      </>
    );
  }

  const pages: Page[] = [
    {
      step: 2,
      title: "Answer the question",
      text: "Everyone in your group gets the same one. Try\u00a0it.",
      example: <QuestionExample picked={topping} onPick={setTopping} />,
    },
    {
      step: 2,
      title: "Then talk about it",
      text: "Results and chat open once you’ve voted.",
      example: <ResultsExample picked={topping} />,
    },
    {
      step: 3,
      title: "Same task, everyone’s photo",
      text: "In a Rally you all send a photo, then vote without seeing whose is whose.",
      example: <RallyExample />,
    },
    {
      step: 4,
      title: "Rate each other’s songs",
      text: "Everyone adds one. You see the group’s score once you’ve given yours.",
      example: <JukeboxExample />,
    },
    {
      step: 5,
      title: "Ask your own questions",
      text: "Everyone can write questions and start Rallies. Tap one to see an example.",
      example: <CreateExample />,
    },
    {
      step: 6,
      title: "Want to know when there’s a new one?",
      text: "Only what happens in your groups. You can change it in your profile.",
      example: <NotificationsExample />,
    },
  ];
  const { step, title, text, example } = pages[index - 1];
  const isQuestion = index === 1;
  const isLast = index === pages.length;

  const turnOn = async () => {
    if (push.state === "blocked") {
      await Linking.openSettings();
      return;
    }
    await push.ask();
    close();
  };

  return (
    <Frame step={step} onBack={() => setIndex(index - 1)} onSkip={isLast ? undefined : close}>
      <StatusBarStyle style="auto" />
      {/* The key: every page starts at its top. */}
      <Screen key={index} contentContainerClassName="grow px-5 pb-2 pt-[22px]">
        <View className="pb-6">
          <Text variant="title" className="text-[40px] leading-[43px] tracking-[-1.4px]">
            {title}
          </Text>
          <Text className="mt-2.5 text-subtle-foreground">{text}</Text>
        </View>
        <View className="mt-auto">{example}</View>
      </Screen>

      <BottomBar className="gap-2">
        {!isLast ? (
          <Button size="lg" disabled={isQuestion && !topping} onPress={next}>
            <Text>{isQuestion ? "Vote" : "Next"}</Text>
          </Button>
        ) : push.state === "on" ? (
          <Button size="lg" onPress={close}>
            <Text>Done</Text>
          </Button>
        ) : (
          <>
            {push.state === "blocked" ? (
              <Text className="pb-2 text-subtle-foreground">
                Your phone is blocking notifications for HoseJ.
              </Text>
            ) : null}
            <Button size="lg" disabled={push.isAsking} onPress={() => void turnOn()}>
              <Text>
                {push.state === "blocked" ? "Open phone settings" : "Turn on notifications"}
              </Text>
            </Button>
            <Button size="lg" variant="secondary" disabled={push.isAsking} onPress={close}>
              <Text>Not now</Text>
            </Button>
          </>
        )}
      </BottomBar>
    </Frame>
  );
}

/** iOS asks the page for the color of its clock, Android the whole window. */
function StatusBarStyle({ style }: { style: "light" | "auto" }) {
  return Platform.OS === "ios" ? (
    <Stack.Screen options={{ statusBarStyle: style }} />
  ) : (
    <StatusBar style={style} />
  );
}

/** The first page is black, on a light phone too. */
function Start({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  return (
    <ScopedTheme theme="dark">
      <Frame step={1} onSkip={onSkip}>
        <Screen contentContainerClassName="grow justify-end px-5 pb-[22px] pt-6">
          <Text
            role="heading"
            className="text-[64px] font-bold leading-[64px] tracking-[-3.2px]"
            maxFontSizeMultiplier={1.1}
          >
            {"No feed.\nNo ads.\nOnly your friends."}
          </Text>
          <Text className="mt-5 text-muted-foreground">
            Every group gets questions, photo tasks and songs to argue about.
          </Text>
        </Screen>
        <BottomBar>
          <Button size="lg" onPress={onNext}>
            <Text>Show me</Text>
          </Button>
        </BottomBar>
      </Frame>
    </ScopedTheme>
  );
}

function Frame({
  step,
  onBack,
  onSkip,
  children,
}: {
  step: number;
  onBack?: () => void;
  /** Missing on the last page, where the buttons below already end it. */
  onSkip?: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className={cn("z-10 min-h-12 flex-row items-center gap-4 pr-5", onBack ? "pl-4" : "pl-5")}>
        {onBack ? (
          <Button size="icon" variant="outline" accessibilityLabel="Back" onPress={onBack}>
            <Icon as={ChevronLeft} size={26} strokeWidth={2.2} />
          </Button>
        ) : null}
        <View
          accessible
          role="img"
          accessibilityLabel={`Step ${step} of ${STEP_COUNT}`}
          className="flex-1 flex-row gap-[5px]"
        >
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <View
              key={i}
              className={cn("h-1 flex-1 rounded-full", i < step ? "bg-primary" : "bg-fill")}
            />
          ))}
        </View>
        {onSkip ? (
          <Button variant="ghost" className="px-0" onPress={onSkip}>
            <Text className="font-normal text-subtle-foreground">Skip</Text>
          </Button>
        ) : null}
      </View>
      {children}
    </View>
  );
}
