// Christmas and New Year 2026 on a group's Home: snow in the card, on the two days
// of New Year a little firework instead, snow on the cards, party hats on the faces.
// It stops by itself. To take it out, delete this file and the lines in
// group-dashboard-screen.tsx and avatar-stack.tsx that then no longer compile.
import { useIsFocused } from "expo-router";
import { useState, useSyncExternalStore } from "react";
import { AppState, StyleSheet, useColorScheme, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useUniwind } from "uniwind";

/** The switch: on until the end of 6 January 2027. `false` turns it off now. */
export const CHRISTMAS = Date.now() < new Date(2027, 0, 7).getTime();

/** 31 December and 1 January, in the phone's time. */
function isNewYear() {
  const now = Date.now();
  return now >= new Date(2026, 11, 31).getTime() && now < new Date(2027, 0, 2).getTime();
}

/** The app can stay open in the background for days: look again when it comes back. */
function onAppState(check: () => void) {
  const subscription = AppState.addEventListener("change", check);
  return () => subscription.remove();
}

const FLAKES = 30;

/** Always the same "random" number from 0 to 1 for the same input. */
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Snow, or at New Year a firework, behind the content of a card. Goes first inside the card. */
export function Snowfall() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const newYear = useSyncExternalStore(onAppState, isNewYear);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="overflow-hidden rounded-[32px]"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
    >
      {!size
        ? null
        : newYear
          ? BURSTS.map((burst, index) => <Burst key={index} index={index} {...burst} {...size} />)
          : Array.from({ length: FLAKES }, (_, index) => (
              <Flake key={index} seed={index + 1} {...size} />
            ))}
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

/** They take turns, one every few seconds. `left` and `top` are parts of the card, away from the text. */
const BURSTS = [
  { left: 0.8, top: 0.5, radius: 46, onBlack: "#ffd479", onWhite: "#e0a020" },
  { left: 0.7, top: 0.2, radius: 28, onBlack: "#ff9d9d", onWhite: "#e56a72" },
  { left: 0.62, top: 0.58, radius: 36, onBlack: "#9cc9ff", onWhite: "#5b96e0" },
];
const SECONDS_BETWEEN = 3.5;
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
                "1.5%": { opacity: 0.85 },
                "6%": at(0.82, 0),
                "9%": { opacity: 0.75 },
                "17%": { opacity: 0, ...at(1, 5) },
                "100%": { opacity: 0, ...at(1, 5) },
              },
              animationDuration: `${SECONDS_BETWEEN * BURSTS.length}s`,
              animationDelay: `${1 + index * SECONDS_BETWEEN}s`,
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
