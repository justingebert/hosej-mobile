import { Plus } from "lucide-react-native";
import { useRef } from "react";
import { Keyboard, Pressable, TextInput, View, type TextInputInstance } from "react-native";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { choicesOf, NEW_ANSWER, personByName, picksOf, type Layout } from "@/lib/question-state";
import { cn } from "@/lib/utils";
import { Answer, usePicks, type VotingProps } from "./answer";
import { PairingVoting } from "./question-pairing";
import { QuestionPicture } from "./question-picture";
import { PictureVoting } from "./question-pictures";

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
    list: "gap-2.5",
    row: "min-h-[84px] px-[22px] py-3.5",
    text: "text-[22px] font-semibold leading-[28px] tracking-[-0.2px]",
  },
  long: { list: "gap-2", row: "min-h-11 px-[18px] py-[11px]", text: "font-medium" },
  many: {
    list: "gap-1.5",
    row: "min-h-12 flex-row items-center px-[18px] py-2",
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
        />
      ) : null}
    </View>
  );
}

/** One more answer, to type yourself. Only an outline until there is one: typing picks it. */
function NewAnswer({
  layout,
  text,
  onChangeText,
  selected,
  onPick,
}: {
  layout: keyof typeof ANSWERS;
  text: string;
  onChangeText: (text: string) => void;
  selected: boolean;
  onPick: () => void;
}) {
  const field = useRef<TextInputInstance>(null);
  const styles = ANSWERS[layout];
  const isEmpty = !text;

  return (
    // Tapping next to the text works too. A screen reader goes to the field itself.
    <Pressable
      accessible={false}
      onPress={() => field.current?.focus()}
      className={cn(
        "justify-center rounded-[20px]",
        styles.row,
        isEmpty
          ? "min-h-[60px] flex-row items-center justify-start gap-2.5 border-[1.5px] border-dashed border-outline"
          : selected
            ? "bg-primary"
            : "bg-card"
      )}
      style={{ borderCurve: "continuous" }}
    >
      {isEmpty ? <Icon as={Plus} size={20} className="text-subtle-foreground" /> : null}
      <TextInput
        ref={field}
        multiline
        scrollEnabled={false}
        submitBehavior="blurAndSubmit"
        returnKeyType="done"
        maxLength={150}
        placeholder="Add an answer"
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
          isEmpty && "flex-1 text-[17px] font-medium leading-[22px]",
          selected && "text-primary-foreground"
        )}
      />
    </Pressable>
  );
}

function PeopleVoting(props: VotingProps) {
  const { isPicked, pick } = usePicks(props);
  const choices = choicesOf(props.question)
    .map(({ value }) => ({ value, person: personByName(value, props.people) }))
    .sort((a, b) => Number(b.person.label === "You") - Number(a.person.label === "You"));

  return (
    <View className="gap-2">
      {choices.map(({ value, person }) => {
        const selected = isPicked(value);
        return (
          <Answer
            key={value}
            label={person.label}
            selected={selected}
            several={props.question.multiSelect}
            onPress={() => pick(value)}
            className="min-h-[60px] flex-row items-center gap-3 px-3"
          >
            <View
              className={cn(
                "rounded-full border-2",
                selected ? "border-primary-foreground" : "border-transparent"
              )}
            >
              <UserAvatar {...person} size={36} />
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

const NUMBERS = [
  ["1", "2", "3", "4", "5"],
  ["6", "7", "8", "9", "10"],
];

function RatingVoting(props: VotingProps) {
  const { isPicked, pick } = usePicks(props);

  return (
    <View className="gap-2" role="radiogroup">
      {NUMBERS.map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((number) => (
            <Answer
              key={number}
              label={number}
              selected={isPicked(number)}
              onPress={() => pick(number)}
              className="h-[72px] flex-1 items-center justify-center"
            >
              <Text
                className={cn(
                  "text-[22px] font-semibold leading-[28px]",
                  isPicked(number) && "text-primary-foreground"
                )}
                maxFontSizeMultiplier={1.5}
              >
                {number}
              </Text>
            </Answer>
          ))}
        </View>
      ))}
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
