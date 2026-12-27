import { Check } from "lucide-react-native";
import { useRef } from "react";
import { Keyboard, Pressable, TextInput, View, type TextInputInstance } from "react-native";
import { Field } from "@/components/ui/field";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Slider } from "@/components/ui/slider";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { haptics } from "@/lib/haptics";
import { choicesOf, NEW_ANSWER, personByName, picksOf, type Layout } from "@/lib/question-state";
import { cn } from "@/lib/utils";
import { Answer, usePicks, type VotingProps } from "./answer";
import { PairingVoting } from "./question-pairing";
import { QuestionPicture } from "./question-picture";
import { PictureVoting } from "./question-pictures";
import { usePageSize } from "./use-page-size";

/** The question and what you can answer. The button is in the bar below the page. */
export function QuestionVoting({
  layout,
  onReload,
  ...props
}: VotingProps & { layout: Layout; onReload: () => void }) {
  const { question } = props;

  return (
    <View className="grow gap-[18px]">
      <View className="gap-1">
        {/* The longest ones have 2000 letters. */}
        <Text variant={question.question.length > 160 ? "heading" : "question"}>
          {question.question}
        </Text>
        {question.multiSelect && question.questionType !== "pairing" ? (
          <Text className="text-subtle-foreground">Pick as many as you like</Text>
        ) : null}
      </View>
      {question.image && question.imageUrl ? (
        <QuestionPicture uri={question.imageUrl} cacheKey={question.image} onRetry={onReload} />
      ) : null}
      {layout === "rating" ? (
        <RatingVoting {...props} />
      ) : layout === "text" ? (
        <TextVoting {...props} />
      ) : layout === "pairing" ? (
        <PairingVoting {...props} />
      ) : layout === "people" ? (
        <PeopleVoting {...props} />
      ) : layout === "pictures" ? (
        <PictureVoting {...props} />
      ) : (
        <AnswerVoting {...props} layout={layout} />
      )}
    </View>
  );
}

const ANSWERS = {
  two: {
    list: "grow gap-3",
    row: "min-h-[178px] grow items-center rounded-[28px] px-6 py-5",
    text: "text-center text-[40px] font-bold leading-[46px] tracking-[-1px]",
  },
  short: {
    list: "mt-auto gap-2.5",
    row: "min-h-[84px] px-[22px] py-3.5",
    text: "text-[22px] font-semibold leading-[28px] tracking-[-0.2px]",
  },
  long: { list: "gap-2", row: "min-h-11 px-[18px] py-[11px]", text: "font-medium" },
  many: {
    list: "gap-1.5",
    row: "min-h-12 flex-row items-center gap-2.5 rounded-2xl py-2 pl-[18px] pr-4",
    text: "flex-1 font-medium",
  },
};

function AnswerVoting({ layout, ...props }: VotingProps & { layout: keyof typeof ANSWERS }) {
  const { question, draft, newAnswer, onNewAnswer } = props;
  const { isPicked, pick } = usePicks({ ...props, draft: picksOf(question, draft, newAnswer) });
  const styles = ANSWERS[layout];

  return (
    <View className={styles.list}>
      {choicesOf(question).map(({ value, label }) => {
        const selected = isPicked(value);
        return (
          <Answer
            key={value}
            label={label}
            selected={selected}
            several={layout === "many"}
            onPress={() => {
              // Out of the field, so that tapping it again picks it again.
              Keyboard.dismiss();
              pick(value);
            }}
            className={cn("justify-center", styles.row)}
          >
            <Text
              className={cn(styles.text, selected && "text-primary-foreground")}
              maxFontSizeMultiplier={layout === "two" ? 1.3 : 2}
            >
              {label}
            </Text>
            {layout === "many" ? (
              <View className="size-5">
                {selected ? (
                  <Icon as={Check} size={20} strokeWidth={2.8} className="text-primary-foreground" />
                ) : null}
              </View>
            ) : null}
          </Answer>
        );
      })}
      {question.canAddOptions ? (
        <NewAnswer
          layout={layout}
          text={newAnswer}
          onChangeText={onNewAnswer}
          selected={isPicked(NEW_ANSWER)}
          onPick={() => {
            if (!Array.isArray(draft) || !draft.includes(NEW_ANSWER)) pick(NEW_ANSWER);
          }}
          onRemove={() => pick(NEW_ANSWER)}
        />
      ) : null}
    </View>
  );
}

/** One more answer, to type yourself. Looks like the others, and typing picks it. */
function NewAnswer({
  layout,
  text,
  onChangeText,
  selected,
  onPick,
  onRemove,
}: {
  layout: keyof typeof ANSWERS;
  text: string;
  onChangeText: (text: string) => void;
  selected: boolean;
  onPick: () => void;
  onRemove: () => void;
}) {
  const field = useRef<TextInputInstance>(null);
  const styles = ANSWERS[layout];

  return (
    // Tapping next to the text works too. A screen reader goes to the field itself.
    <Pressable
      accessible={false}
      onPress={() => field.current?.focus()}
      className={cn(
        "justify-center rounded-[20px]",
        styles.row,
        selected ? "bg-primary" : "bg-card"
      )}
      style={{ borderCurve: "continuous" }}
    >
      <TextInput
        ref={field}
        multiline
        scrollEnabled={false}
        submitBehavior="blurAndSubmit"
        returnKeyType="done"
        maxLength={150}
        placeholder="Something missing? Add an answer"
        // While it is empty, the placeholder is read out by itself.
        accessibilityLabel={
          selected ? "Your own answer, picked" : text ? "Your own answer" : undefined
        }
        value={text}
        onFocus={() => {
          if (text.trim()) onPick();
        }}
        onChangeText={(next) => {
          onChangeText(next);
          // Leaving the field can still correct the last word. That is no pick.
          if (next.trim() && field.current?.isFocused()) onPick();
        }}
        maxFontSizeMultiplier={2}
        placeholderTextColorClassName="accent-muted-foreground"
        selectionColorClassName={selected ? "accent-primary-foreground" : "accent-foreground"}
        className={cn(
          "p-0 text-[17px] leading-[22px] text-foreground",
          styles.text,
          selected && "text-primary-foreground"
        )}
      />
      {layout === "many" && selected ? (
        <HapticPressable
          role="checkbox"
          accessibilityLabel="Your own answer"
          accessibilityState={{ checked: true }}
          hitSlop={12}
          onPress={() => {
            Keyboard.dismiss();
            onRemove();
          }}
          className="size-5"
        >
          <Icon as={Check} size={20} strokeWidth={2.8} className="text-primary-foreground" />
        </HapticPressable>
      ) : null}
    </Pressable>
  );
}

function PeopleVoting(props: VotingProps) {
  const { isPicked, pick } = usePicks(props);
  const { width, fontScale } = usePageSize();
  // Two columns leave room for about eight letters. Not with large text.
  const itemWidth = fontScale > 1.4 ? width : (width - 10) / 2;
  const choices = choicesOf(props.question)
    .map(({ value }) => ({ value, person: personByName(value, props.people) }))
    .sort((a, b) => Number(b.person.label === "You") - Number(a.person.label === "You"));

  return (
    <View className="flex-row flex-wrap gap-2.5">
      {choices.map(({ value, person }) => {
        const selected = isPicked(value);
        return (
          <Answer
            key={value}
            label={person.label}
            selected={selected}
            several={props.question.multiSelect}
            onPress={() => pick(value)}
            width={itemWidth}
            className="min-h-20 flex-row items-center gap-2.5 px-3.5"
          >
            <View
              className={cn(
                "rounded-full border-2",
                selected ? "border-primary-foreground" : "border-transparent"
              )}
            >
              <UserAvatar {...person} size={44} />
            </View>
            <Text
              numberOfLines={1}
              className={cn("shrink font-semibold", selected && "text-primary-foreground")}
            >
              {person.label}
            </Text>
          </Answer>
        );
      })}
    </View>
  );
}

function RatingVoting({ draft, onChange }: VotingProps) {
  const rating = Array.isArray(draft) ? draft[0] : undefined;

  return (
    <View className="grow justify-end pb-6">
      <View className="min-h-[180px] grow items-center justify-center">
        {rating ? (
          <Text
            className="px-3 text-[168px] font-bold leading-[180px] tracking-[-8px]"
            maxFontSizeMultiplier={1}
          >
            {rating}
          </Text>
        ) : (
          <Text className="text-subtle-foreground">Move the slider</Text>
        )}
      </View>
      <Slider
        label="Rating from 1 to 10"
        valueLabel={rating || "No number yet"}
        min={1}
        max={10}
        // In the middle until you touch it: every number then takes a move.
        value={rating ? Number(rating) : 5.5}
        onValueChange={(value) => {
          const next = String(Math.round(value));
          if (next === rating) return;
          haptics.selection();
          onChange([next]);
        }}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="mt-1 flex-row justify-between px-1"
      >
        <Text variant="secondary">1</Text>
        <Text variant="secondary">10</Text>
      </View>
    </View>
  );
}

function TextVoting({ draft, onChange }: VotingProps) {
  return (
    <Field
      multiline
      placeholder="Your answer"
      value={Array.isArray(draft) ? draft[0] : ""}
      onChangeText={(text) => onChange([text])}
      className="px-5"
      inputClassName="h-[190px] py-[18px] text-[22px] leading-[30px]"
    />
  );
}
