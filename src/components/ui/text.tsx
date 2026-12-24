import { cn } from "@/lib/utils";
import { Slot } from "@rn-primitives/slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { Platform, Text as RNText, type Role } from "react-native";

const textVariants = cva("text-foreground text-[17px] leading-[22px]", {
  variants: {
    variant: {
      default: "",
      /** The one big line on a main card. */
      headline: "text-[48px] font-bold leading-[50px] tracking-[-1.7px]",
      /** Page and group titles. */
      title: "text-[34px] font-bold leading-[41px] tracking-[-0.7px]",
      /** The question while voting. */
      question: "text-[28px] font-bold leading-[34px] tracking-[-0.6px]",
      /** Card titles, and the question above its results. */
      heading: "text-[22px] font-bold leading-[28px] tracking-[-0.2px]",
      body: "",
      /** Small text for hints and second lines. */
      secondary: "text-subtle-foreground text-[15px] leading-[20px]",
      caption: "text-subtle-foreground text-[13px] leading-[16px]",

      // From before the redesign. Goes once the last screen stopped using them.
      h1: "text-center text-4xl font-extrabold tracking-tight",
      h2: "border-border border-b pb-2 text-3xl font-semibold tracking-tight",
      h3: "text-2xl font-semibold tracking-tight",
      h4: "text-xl font-semibold tracking-tight",
      p: "mt-3 leading-7 sm:mt-6",
      blockquote: "mt-4 border-l-2 pl-3 italic sm:mt-6 sm:pl-6",
      code: "bg-muted relative rounded px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold",
      lead: "text-muted-foreground text-xl",
      large: "text-lg font-semibold",
      small: "text-sm font-medium leading-none",
      muted: "text-muted-foreground text-sm",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

type TextVariantProps = VariantProps<typeof textVariants>;

type TextVariant = NonNullable<TextVariantProps["variant"]>;

const ROLE: Partial<Record<TextVariant, Role>> = {
  headline: "heading",
  title: "heading",
  question: "heading",
  heading: "heading",
  h1: "heading",
  h2: "heading",
  h3: "heading",
  h4: "heading",
  blockquote: Platform.select({ web: "blockquote" as Role }),
  code: Platform.select({ web: "code" as Role }),
};

/**
 * Text grows with the phone's setting, at most to twice its size. Big text grows
 * less: at 1.3 "answered" no longer fits next to the ring and breaks in two.
 */
const MAX_GROWTH: Partial<Record<TextVariant, number>> = {
  headline: 1.1,
  title: 1.3,
  question: 1.3,
  heading: 1.3,
};

const TextClassContext = React.createContext<string | undefined>(undefined);

function Text({
  className,
  asChild = false,
  variant = "default",
  ...props
}: React.ComponentProps<typeof RNText> &
  React.RefAttributes<typeof RNText> &
  TextVariantProps & {
    asChild?: boolean;
  }) {
  const textClass = React.useContext(TextClassContext);
  const Component = asChild ? Slot : RNText;
  return (
    <Component
      className={cn(textVariants({ variant }), textClass, className)}
      role={variant ? ROLE[variant] : undefined}
      maxFontSizeMultiplier={(variant && MAX_GROWTH[variant]) ?? 2}
      {...props}
    />
  );
}

export { Text, TextClassContext };
