// New Year 2026 on a group's Home: a firework in the card and party hats on the faces.
// It stops by itself. To take it out, delete this file and the lines in
// group-dashboard-screen.tsx and avatar-stack.tsx that then no longer compile.
import { useIsFocused } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useUniwind } from "uniwind";

/** The switch: on until the end of 6 January 2027. `false` turns it off now. */
export const CHRISTMAS = Date.now() < new Date(2027, 0, 7).getTime();

/** A firework behind the content of a card. Goes inside the card. */
export function Firework() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="overflow-hidden rounded-[28px]"
      style={[StyleSheet.absoluteFill, { zIndex: -1 }]}
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
    >
      {size
        ? BURSTS.map((burst, index) => <Burst key={index} index={index} {...burst} {...size} />)
        : null}
    </View>
  );
}

/** They take turns, about one a second: nobody stays on Home for long. `left` and `top` are parts of the card, away from the text. */
const BURSTS = [
  { left: 0.8, top: 0.46, radius: 50, onBlack: "#ffd479", onWhite: "#e0a020" },
  { left: 0.75, top: 0.32, radius: 28, onBlack: "#ff9d9d", onWhite: "#e56a72" },
  { left: 0.93, top: 0.62, radius: 34, onBlack: "#a8e6b8", onWhite: "#3fa566" },
  { left: 0.72, top: 0.52, radius: 34, onBlack: "#9cc9ff", onWhite: "#5b96e0" },
  { left: 0.87, top: 0.56, radius: 40, onBlack: "#d9b8ff", onWhite: "#9a68d8" },
];
const SECONDS_BETWEEN = 1.1;
const RAYS = 12;

/** One small firework: opens, sinks a little and fades, then waits for its next turn. */
function Burst({
  index,
  left,
  top,
  radius,
  onBlack,
  onWhite,
  width,
  height,
}: (typeof BURSTS)[number] & { index: number; width: number; height: number }) {
  const still = useReducedMotion();
  // Tab pages stay alive in the background: don't animate what nobody sees.
  const focused = useIsFocused();
  // Inside a card this is the card's own theme: the active one is white in dark mode.
  const { theme } = useUniwind();
  const color = theme === "dark" ? onBlack : onWhite;
  const at = (scale: number, sink: number) => ({
    transform: [{ translateY: sink }, { scale }],
  });

  return (
    <Animated.View
      style={[
        { position: "absolute", left: left * width - radius, top: top * height - radius },
        still
          ? // All at once would be too much: the third would lie on the first.
            { opacity: index < 2 ? 0.4 : 0 }
          : {
              opacity: 0,
              animationName: {
                "0%": { opacity: 0, ...at(0.1, 0) },
                "3%": { opacity: 0.85 },
                "11%": at(0.82, 0),
                "17%": { opacity: 0.75 },
                "32%": { opacity: 0, ...at(1, 5) },
                "100%": { opacity: 0, ...at(1, 5) },
              },
              animationDuration: `${SECONDS_BETWEEN * BURSTS.length}s`,
              animationDelay: `${0.4 + index * SECONDS_BETWEEN}s`,
              animationIterationCount: "infinite",
              animationTimingFunction: "ease-out",
              animationPlayState: focused ? "running" : "paused",
            },
      ]}
    >
      <Svg width={radius * 2} height={radius * 2} viewBox="-50 -50 100 100">
        {Array.from({ length: RAYS }, (_, ray) => {
          // Long and short in turn, with a spark at the end of the short ones.
          const long = ray % 2 === 0;
          return (
            <G key={ray} rotation={(ray * 360) / RAYS + index * 11 + 8}>
              <Path
                d={long ? "M0 -24 V-46" : "M0 -20 V-31"}
                stroke={color}
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              {long ? null : <Circle cy={-40} r={2.2} fill={color} />}
            </G>
          );
        })}
      </Svg>
    </Animated.View>
  );
}

/** Cone, and its stripes and pompom. */
const HATS = [
  ["#e5485d", "#ffd166"],
  ["#3d7be0", "#b5dcff"],
  ["#f0ab2e", "#e5485d"],
  ["#2a9d7f", "#ffe08a"],
  ["#8a5cd6", "#ffb3d1"],
];

/** Sits on a face of this size. `index` picks the colours, so neighbours differ. */
export function PartyHat({ size, index }: { size: number; index: number }) {
  const [cone, stripes] = HATS[index % HATS.length];

  return (
    <Svg
      pointerEvents="none"
      width={size * 0.54}
      height={size * 0.63}
      viewBox="0 0 24 28"
      style={{
        position: "absolute",
        top: -size * 0.42,
        left: size * 0.13,
        transform: [{ rotate: "-12deg" }],
      }}
    >
      <Path d="M12 4 L21.5 25 Q12 29 2.5 25 Z" fill={cone} />
      <Path d="M7.5 14 L14.7 10 L16.5 14 L5.7 18 Z M3.9 22 L18.3 18 L20.1 22 L9 26.9 Q5.5 26.4 2.5 25 Z" fill={stripes} />
      <Circle cx={12} cy={4} r={3.6} fill={stripes} />
    </Svg>
  );
}
