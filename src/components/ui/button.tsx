import { TextClassContext } from "@/components/ui/text";
import { haptics, type HapticStyle } from "@/lib/haptics";
import { rememberPress } from "@/lib/points";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { Children, isValidElement, useRef, type ReactNode } from "react";
import { Pressable, View, type ViewInstance, type ViewProps } from "react-native";
import { ButtonSurface } from "./button-surface";

const buttonVariants = cva("shrink-0 flex-row items-center justify-center gap-2", {
  variants: {
    size: {
      default: "min-h-11 px-5 py-2",
      sm: "min-h-11 gap-1.5 px-[18px] py-2",
      lg: "min-h-[52px] px-6 py-2",
      icon: "h-11 w-11",
    },
  },
  defaultVariants: { size: "default" },
});

const buttonTextVariants = cva("text-center font-semibold", {
  variants: {
    variant: {
      default: "text-primary-foreground",
      destructive: "text-white",
      outline: "text-foreground",
      secondary: "text-secondary-foreground",
      ghost: "text-foreground",
      link: "text-primary",
    },
    size: {
      default: "",
      sm: "text-[15px] leading-[20px]",
      lg: "",
      icon: "",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

type ButtonProps = Omit<ViewProps, "children"> &
  VariantProps<typeof buttonTextVariants> & {
    children?: ReactNode;
    disabled?: boolean;
    onPress?: () => void;
    /** Haptic fired on press. Defaults to "light"; pass false to disable. */
    haptic?: HapticStyle | false;
  };

/**
 * The system's own button (Liquid Glass on iOS, Material on Android) with a
 * React Native label on top. React Native decides the size, so `className`
 * works for layout (`flex-1`, `h-20`), while colour and shape are the system's.
 *
 * `ghost` and `link` have no background to be native about; they are plain
 * pressable text.
 */
function Button({
  className,
  variant,
  size,
  haptic = "light",
  disabled = false,
  onPress,
  children,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const ref = useRef<ViewInstance>(null);

  function handlePress() {
    if (haptic) haptics[haptic]();
    ref.current?.measureInWindow((x, y, width, height) =>
      rememberPress({ x: x + width / 2, y: y + height / 2 })
    );
    onPress?.();
  }

  const layout = cn(buttonVariants({ size }), className);

  if (variant === "ghost" || variant === "link") {
    return (
      <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
        <Pressable
          {...props}
          className={cn(layout, "active:opacity-50", disabled && "opacity-50")}
          role="button"
          accessibilityLabel={accessibilityLabel}
          disabled={disabled}
          onPress={handlePress}
        >
          {children}
        </Pressable>
      </TextClassContext.Provider>
    );
  }

  return (
    <TextClassContext.Provider
      value={cn(buttonTextVariants({ variant, size }), disabled && "text-muted-foreground")}
    >
      {/* Claiming the touch keeps a pressable card around the button from
          firing too: React Native doesn't know the native button took it. */}
      <View {...props} ref={ref} className={layout} onStartShouldSetResponder={() => true}>
        <ButtonSurface
          variant={variant ?? "default"}
          label={accessibilityLabel ?? textOf(children)}
          disabled={disabled}
          onPress={handlePress}
        />
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="shrink flex-row items-center justify-center gap-2"
        >
          {children}
        </View>
      </View>
    </TextClassContext.Provider>
  );
}

/** What a screen reader says: the words inside the button. */
function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) =>
      isValidElement<{ children?: ReactNode }>(child)
        ? ` ${textOf(child.props.children)} `
        : String(child)
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export { Button };
export type { ButtonProps };
