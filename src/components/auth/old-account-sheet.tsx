import { useRef, useState, type Ref } from "react";
import { View } from "react-native";
import { askForOldAccount } from "@/components/help/contact";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { oldAccountProblem, savedId } from "@/lib/profile";

// On top of the server's own limit, against guessing.
const ATTEMPTS_PER_MINUTE = 5;

/** Paste the ID of an account without Google to get back into it. */
export function OldAccountSheet({
  ref,
  onSubmit,
}: {
  ref: Ref<SheetHandle>;
  onSubmit: (deviceId: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const attempts = useRef<number[]>([]);

  const submit = async () => {
    const deviceId = savedId(text);
    if (!deviceId) {
      setProblem("That’s not an ID. It has 36 letters and numbers, with dashes in between.");
      return;
    }
    const now = Date.now();
    attempts.current = attempts.current.filter((time) => now - time < 60_000);
    if (attempts.current.length >= ATTEMPTS_PER_MINUTE) {
      setProblem("That was a lot of tries. Wait a minute, then try again.");
      return;
    }
    attempts.current.push(now);

    setProblem(null);
    setIsSubmitting(true);
    try {
      await onSubmit(deviceId);
      // The app goes on by itself.
    } catch (error) {
      setProblem(
        oldAccountProblem(error instanceof ApiError ? error.status : undefined, getErrorMessage(error))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet
      ref={ref}
      onDismiss={() => {
        setText("");
        setProblem(null);
      }}
    >
      <View className="gap-1.5 px-1 pt-2">
        <Text variant="heading">Get back into an old account</Text>
        <Text className="text-muted-foreground">Paste the ID you copied from your profile.</Text>
      </View>
      <Field
        value={text}
        onChangeText={(next) => {
          setText(next);
          setProblem(null);
        }}
        placeholder="Your ID"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
      />
      {problem ? (
        <Text accessibilityLiveRegion="polite" className="px-1 text-destructive">
          {problem}
        </Text>
      ) : null}
      <View>
        <Button size="lg" disabled={!text.trim() || isSubmitting} onPress={() => void submit()}>
          <Text>{isSubmitting ? "Getting you back in" : "Get back in"}</Text>
        </Button>
        <Button variant="ghost" className="mt-1" onPress={() => void askForOldAccount()}>
          <Text className="font-normal text-muted-foreground">I don’t have my ID</Text>
        </Button>
      </View>
    </Sheet>
  );
}
