# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v58.0.0/ before writing any code.

The exisitng Webapplication Hosej lives: /Users/justingebert/Projects/Personal/HoseJ/hosej

when using Icons use lucide-react-native icons

# Changes and Updates

- Work on a branch and open a pull request. `main` only takes green checks.
- `npm run check` is what GitHub runs: types, lint and tests.
- Tests run on `node --test`. Native modules come from `src/test/native.ts`; one that is missing
  there also has to be listed in `src/test/setup.ts`.
- `npm run update:production` only sends what is on GitHub's `main`.

# Data Fetching & Screen States

Server state flows through React Query hooks in `src/lib/api/*` (one query-key
factory per resource). Loading/error/empty render with **explicit, in-place
branches** — no render-prop wrappers, no hidden control flow. The repeated views
are shared primitives in `src/components/ui/`; reuse them instead of hand-rolling
per screen:

- `Screen` — scrollable container with themed background + optional
  pull-to-refresh. Pass `onRefresh={refetch}` and `refreshing={isRefetching}`.
  With `fill` the content ends exactly above the tab bar or home indicator, so
  `grow` and `mt-auto` inside can fill the page.
- `ErrorCard` — the single error view for a failed query. Renders where the
  content would be, with an optional retry button. Props: `title`, `error`,
  `onRetry`, `isRetrying`. Says "Check your connection and try again." unless the
  server refused with a message of its own.
- `EmptyState` — "no content yet" (distinct from an error). Props: `title`,
  optional `description`.
- `PageNote` — title and one line in the middle of the page, no card. What
  `ErrorCard` and `EmptyState` are made of; use it directly when a page with
  nothing on it has its button at the bottom.
- `Skeleton` — placeholder-bar primitive. Compose into a content-shaped
  skeleton kept **local** to each screen.

There are **two tiers**. Use Tier 1 for whole route screens; Tier 2 for a data
region embedded inside otherwise-valid content (e.g. the chat list under the
vote results).

## Tier 1 — route screens

Explicit 4-branch chain, in this order. `Screen` wraps it (except lists — see
below):

```tsx
const { data, error, isLoadingError, isPending, isRefetching, refetch } = useThing();
const items = data?.items ?? [];

return (
  <Screen onRefresh={refetch} refreshing={isRefetching}>
    {isPending ? (
      <ThingSkeleton />
    ) : isLoadingError ? (
      <ErrorCard title="Could not load things" error={error} onRetry={refetch} isRetrying={isRefetching} />
    ) : items.length === 0 ? (
      <EmptyState title="No things yet" />
    ) : (
      <ThingList items={items} />
    )}
  </Screen>
);
```

- Branch **order is load-bearing** (pending → error → empty → content).
- `isPending` must be paired with a guaranteed-`enabled` query. A query disabled
  via `enabled: false` (e.g. an empty `groupId`) sits in `isPending` forever, so
  the skeleton never clears — gate the branch, don't enable a half-built query.
- **Multiple required queries on one screen** (e.g. results = `useQuestionResults`
  + `useQuestion`): combine the booleans —
  `isPending = a.isPending || b.isPending`,
  `isLoadingError = a.isLoadingError || b.isLoadingError`,
  and the retry refetches both. Non-essential sub-regions stay Tier 2.
- **Empty states**: a bare title/description uses the shared `EmptyState`. An
  empty that needs **actions** (buttons/links — e.g. the question screen's
  Activate / Go-to-Create guide) is a **local component** (like a skeleton), not
  a bloated `EmptyState`.

## Tier 2 — embedded regions

A region inside a screen whose surrounding content is still valid. **Convention,
not a component** — there's one today (the chat list), so don't abstract it;
extract a primitive the day a second region needs it.

- Flows inline — **no `flex-1` centering**.
- Loading → a small **local skeleton** (no spinner — skeletons everywhere).
- Error → a subtle **`Button`** (`variant="link"`, `size="sm"`) that calls
  `refetch` ("Couldn't load … · Try again"). A retry is an action, so it's a real
  `Button`, not a bare `Pressable` (see UI Components) — but never `ErrorCard`
  (too heavy, steals focus from the valid content above it). Never a silent
  dead-end.
- Empty → one-line muted `Text`.

## Paginated lists (`FlatList`)

A long feed (history) uses `FlatList`, **not** `Screen` — a `ScrollView` would
render every row. `group-history-screen.tsx` is the canonical reference. Route
the same 4 states through the list and its slots:

- pending → local list skeleton · error → `ErrorCard` · empty → `EmptyState`
  (distinguish filtered "no matches" from truly "none yet").
- `RefreshControl` goes on the `FlatList` directly.
- Next page: `ListFooterComponent` = skeleton row while `isFetchingNextPage`.
- **Accepted as-is:** load-more failure is silent (re-tries on next scroll);
  changing filters flashes the full skeleton **on purpose** (visible loading is
  wanted there) — do not add `keepPreviousData`.

## Errors: cards, toasts, and silence

- **Query first-load error → `ErrorCard`** (Tier 1) / inline retry (Tier 2). This
  is the only time the user has nothing to look at.
- **Mutation/action error → toast**, not a card — the screen content is still
  valid. Wired globally: `MutationCache.onError` in `src/lib/query.ts` reads
  `meta.errorToastTitle` (opt out with `meta.suppressErrorToast`).
- **Background refetch failure → silent, by design.** A failed
  refetch keeps the stale data, but React Query still sets `isError`. So error
  branches use `isLoadingError` (failed with nothing to show), never `isError`,
  or a short connection loss replaces a loaded page. The same goes for a failed
  next page and a failed pull-to-refresh: they show nothing. There is no `QueryCache.onError`; don't add one.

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

Conventions:
- react-native `Text` → ui `Text` everywhere.
- Action buttons → `<Button>`. This includes **text/inline actions** like a
  "Try again" retry — use `variant="link"` (and `size="sm"`) rather than a bare
  `Pressable` around a `Text`, so they stay accessible and consistent. Leave
  **tappable surfaces** (cards, tabs, segmented toggles, icon-only header taps,
  bespoke-styled controls like the chat send button) as `Pressable` — Button
  imposes button sizing/semantics that break those.

# General Guidelines

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

