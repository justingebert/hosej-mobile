---
paths:
  - "src/app/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/global.css"
---

# UI Components

Reusable primitives live in `src/components/ui/`, styled with uniwind
(`className`). The base set (`Text`, `Button`, `Card`) is copied from React
Native Reusables' **uniwind** registry (`packages/registry/src/uniwind/...`),
re-pointed at the project's `@/lib/utils` `cn`. Do **not** run the RNR CLI — it
misdetects this project's custom `dtsFile` path and would wire up NativeWind. Add
new RNR components by copying the uniwind source manually.

- `Text` (`@/components/ui/text`) — use instead of react-native `Text`. Themed by
  default; supports `asChild` and `variant`: headline, title, question, heading,
  body, secondary, caption. Sizes also cap how far text grows with the phone's
  setting. Inherits color from `TextClassContext` (set by `Button`/`Card`).
- `Button` (`@/components/ui/button`) — real action buttons only. Variants:
  default, destructive, outline, secondary, ghost, link; sizes: default, sm, lg,
  icon. Put a `<Text>` child inside; it picks up the button's text color via
  context automatically. The filled variants are the system's button
  (`button-surface*.tsx`) stretched behind that label, so `className` is for
  layout only: a background or border set there does nothing.
- The page is light grey. The title, its question and short hints sit directly on it,
  20 from the edge like the cards; everything you tap or read through is a card.
- Corners: 32 for main cards and sheets, 28 for the other cards and fields, 20 for rows,
  answers and bubbles, 14 for small pictures.
- `Card` — `tone="active"` is the card that needs you, black and in dark mode white;
  `size` main, small or
  section (one part of a page: results, chat), `onPress` makes all of it tappable.
  Text, buttons and rings inside take the right colors by themselves, and
  `bg-card` inside a card is grey.
- `HomeCard` (`components/groups/home-card`) — every card on a group's Home, with
  `HOME_ROWS` for what is in it. No card there changes its size or place when its state
  changes: rows stay when they are empty, and loading and errors use the same card.
- `BottomBar` — the button or field that stays at the bottom, above the keyboard.
  Goes after `Screen`, both in one `flex-1` View. Not on tab pages.
- `Field` — the text field; `left`/`right` for icons, `multiline`.
- `Row` in `RowGroup` — settings-like lists: `value`, `arrow`, `destructive`, or a
  control as child.
- `Chip` — filters and small choices: `selected`, `removable`, `size="small"`.
- `UserAvatar` — a face; without a photo the initial on the color of that `id`.
  `id={null}` is a deleted user. `AvatarStack` — at most 7 faces, then
  "+3", never "+1".
- `CountBadge` — how much is new, on a card's corner. Goes after the card, both in one
  View; the card's label has to say the number.
- `ProgressRing` — how many answered, 0 to 100. Needs a `label` to be read out.
- Points — an action that gives some says so in its mutation: `meta: { points: POINTS.rally }`
  (`lib/points`, same numbers as the server). They then fly from the pressed `Button` to the
  `HeaderTrophy`, which the page needs in its header. No success toast on top of that.
- `ResultBar` — one answer with its share, the same for every kind of question.
- `useHeaderOptions`, `HeaderButton`, `HeaderBackButton` (`ui/header`) — the
  system's header in the app's colors. Titles are the navigator's `title`.
- `ChatMessages` + `ChatComposer` (`components/chat/chat`) — messages go inside
  `Screen`, the composer after it. Read-only: leave the composer out.

Native controls (Expo UI: SwiftUI on iOS, Jetpack Compose on Android). Open
`hosejmobile://kit` to see them all; add new ones there.

- `Segmented` — one choice out of a few short ones, also for tabs in a screen.
- `Switch`, `Slider` — controlled. `label` is only read out: show the text yourself.
- `Menu` / `PhotoMenu` — the system's menu on top of any child.
- `Sheet` — the system's bottom sheet. Plain `ScrollView`/`TextInput` inside; it
  handles the keyboard, the bottom inset and Android's back button itself. Give
  it `fullHeight` or a `height` when its content scrolls.
- Wrap anything new in `NativeHost`, not Expo UI's `Host`: it swaps Android's
  wallpaper colors for the app's.

Styling traps:
- `className` only works on React Native's own components. On any other it does nothing and says
  nothing: wrap it once with `withUniwind`, or use `style`.
- The color of a hint is `placeholderTextColorClassName="accent-…"`; `placeholder:text-…` does nothing.
- A color in code: `useCSSVariable("--color-…")`.
- iOS adds the tab bar's height to the first `ScrollView` of a tab. Tab pages that use `Screen fill`
  need `disableAutomaticContentInsets` in `(tabs)/_layout.tsx`. You only see it by swiping.

Conventions:
- react-native `Text` → ui `Text` everywhere.
- Action buttons → `<Button>`. This includes **text/inline actions** like a
  "Try again" retry — use `variant="link"` (and `size="sm"`) rather than a bare
  `Pressable` around a `Text`, so they stay accessible and consistent. Leave
  **tappable surfaces** (cards, tabs, segmented toggles, icon-only header taps,
  bespoke-styled controls like the chat send button) as `Pressable` — Button
  imposes button sizing/semantics that break those.
