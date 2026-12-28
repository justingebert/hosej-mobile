// Christmas 2026 on a group's Home: snow in the card, snow on the cards, hats on
// the faces. It stops by itself. To take it out, revert the commit that added
// it, or delete this file and the lines in group-dashboard-screen.tsx and
// avatar-stack.tsx that then no longer compile.
import { useIsFocused } from "expo-router";
import { useState } from "react";
import { StyleSheet, useColorScheme, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useUniwind } from "uniwind";

/** The switch: on until the end of 6 January 2027. `false` turns it off now. */
export const CHRISTMAS = Date.now() < new Date(2027, 0, 7).getTime();

const FLAKES = 30;

/** Always the same "random" number from 0 to 1 for the same input. */
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Snow falling behind the content of a card. Goes first inside the card. */
export function Snowfall() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="overflow-hidden rounded-[32px]"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
    >
      {size
        ? Array.from({ length: FLAKES }, (_, index) => <Flake key={index} seed={index + 1} {...size} />)
        : null}
    </View>
  );
}

function Flake({ seed, width, height }: { seed: number; width: number; height: number }) {
  const still = useReducedMotion();
  // Tab pages stay alive in the background: don't animate what nobody sees.
  const focused = useIsFocused();
  // Near flakes are big, bright and fast, far ones the opposite.
  const near = noise(seed);
  const diameter = 2.5 + near * 4;
  const sway = 6 + noise(seed + 50) * 12;
  const seconds = 15 - near * 7;
  const start = noise(seed + 100);
  const at = (part: number, x: number) => ({
    transform: [{ translateY: part * (height + 20) - 10 }, { translateX: x }],
  });

  return (
    <Animated.View
      style={[
        { position: "absolute", left: noise(seed + 200) * width, opacity: 0.35 + near * 0.6 },
        still
          ? at(start, 0)
          : {
              animationName: {
                "0%": at(0, 0),
                "25%": at(0.25, sway),
                "50%": at(0.5, 0),
                "75%": at(0.75, -sway),
                "100%": at(1, 0),
              },
              animationDuration: `${seconds}s`,
              animationDelay: `${-start * seconds}s`,
              animationIterationCount: "infinite",
              animationTimingFunction: "linear",
              animationPlayState: focused ? "running" : "paused",
            },
      ]}
    >
      <View
        className="rounded-full bg-[#b4c8de] dark:bg-white"
        style={{ width: diameter, height: diameter }}
      />
    </Animated.View>
  );
}

const ABOVE = 8;
const CAP_HEIGHT = 44;

/** Snow lying on the top edge of a card. Goes last inside the card. */
export function SnowCap({ seed, depth = 1 }: { seed: number; depth?: number }) {
  const [width, setWidth] = useState(0);
  // White snow can't be seen on a white page or, in dark mode, on the white active card.
  const page = useColorScheme();
  const { theme: card } = useUniwind();
  const [snow, shade] =
    page === "dark" && card === "dark" ? ["#ffffff", "#c9d8e8"] : ["#e6eff8", "#b9cee4"];

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", left: 0, right: 0, top: -ABOVE, height: CAP_HEIGHT }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Svg width={width} height={CAP_HEIGHT}>
          <Path d={capPath(width, seed, depth, 2.5)} fill={shade} />
          <Path d={capPath(width, seed, depth, 0)} fill={snow} />
        </Svg>
      ) : null}
    </View>
  );
}

function capPath(width: number, seed: number, depth: number, lower: number) {
  const side = ABOVE + 9 * depth;
  const steps = Math.max(4, Math.round(width / 38 / 2) * 2);
  // Along the bottom from right to left: thick and thin places in turn, thick at both ends.
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const thick = index % 2 === 0;
    const shift = index > 0 && index < steps ? (noise(seed * 7 + index) - 0.5) * 14 : 0;
    return {
      x: width - 13 - (index * (width - 26)) / steps + shift,
      y: ABOVE + (thick ? 13 + noise(seed * 31 + index) * 9 : 4 + noise(seed * 57 + index) * 5) * depth + lower,
    };
  });
  const [first] = points;
  const last = points[steps];

  let path = `M0 ${side} C0 6 14 1 32 1 L${width - 32} 1 C${width - 14} 1 ${width} 6 ${width} ${side}`;
  path += ` C${width} ${first.y - 3} ${width - 5} ${first.y} ${first.x} ${first.y}`;
  for (let index = 1; index <= steps; index++) {
    const from = points[index - 1];
    const to = points[index];
    const middle = (from.x + to.x) / 2;
    path += ` C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
  }
  return `${path} C5 ${last.y} 0 ${last.y - 3} 0 ${side} Z`;
}

/** Sits on a face of this size. */
export function SantaHat({ size }: { size: number }) {
  return (
    <Svg
      pointerEvents="none"
      width={size * 0.86}
      height={size * 0.68}
      viewBox="0 0 43 34"
      style={{
        position: "absolute",
        top: -size * 0.4,
        left: -size * 0.03,
        transform: [{ rotate: "-14deg" }, { scaleX: -1 }],
      }}
    >
      <Path d="M6 25 C7 11 17 3 27 4 C34 5 38 11 39 19 C35 15 32 14 31 15 C33 18 33 22 33 25 Z" fill="#d7263d" />
      <Path d="M31 15 C33 18 33 22 33 25 L29 25 C30 20 30 16 31 15 Z" fill="#a81a2e" />
      <Circle cx={38.5} cy={20.5} r={4} fill="#ffffff" />
      <Path d="M6.5 22.5 H33 A4 4 0 0 1 33 30.5 H6.5 A4 4 0 0 1 6.5 22.5 Z" fill="#ffffff" />
    </Svg>
  );
}
