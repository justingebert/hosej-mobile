# HoseJ app

Expo app (iOS first, Android next) for groups of friends: daily questions, Rallies, Jukebox, Photobooth.
The server and the web app are a second repo, [hosej](https://github.com/justingebert/hosej);
`npm run dev:api` says where it lies on Justin's machine.

Expo has changed since your training data. Read the docs of the version in `package.json` before you write
code: https://docs.expo.dev/versions/v58.0.0/

## Read first

Open the file before you change anything it covers:

- [docs/screens.md](docs/screens.md): a screen, a list or a request. How loading, errors and empty pages look.
- [docs/ui.md](docs/ui.md): a component or styles. The shared parts, when to use which, and the styling traps.

## Commands

```bash
npm run dev:api      # server on http://localhost:3000, the app finds it by itself
npm run ios          # build and start (or: npm run android)
npm run check        # what GitHub runs: types, types of the tests, lint, tests
node --import ./src/test/setup.ts --test src/lib/profile.test.ts   # one test file
```

`hosejmobile://kit` opens a page with all shared UI parts.

## Changes and updates

- Work on a branch and open a pull request. `main` only takes green checks.
- Commits and pull requests name no AI tool: no co-author line, no "generated with".
- Both repos are public. No secrets, and nothing about a security hole that is still open.
- `npm run update:production` sends the code to everybody's phone. Only when Justin asks. It only takes what is
  on GitHub's `main`.
- `npm run update:preview` sends the code you have right now to phones with a preview build. They use the live server.
- An update carries JavaScript, styles and images. A new or upgraded native package, `app.json` and the icon need a
  new build. Say so before you add one.

## Where things are

- `src/app/` has only routes; the screens are in `src/components/<feature>/`.
- `src/lib/api/` has one file with React Query hooks per resource. `src/lib/api/types/` is copied from the server
  by hand: change both sides.
- `src/lib/*.ts` has the rules of a feature as plain functions with tests next to them, such as `rally-state.ts`. Put
  logic there, not in a component.

## Things that surprise

- `groupId` comes from `useGroupId()`. `useLocalSearchParams` returns nothing for it inside the tabs (a bug in
  expo-router).
- `PUT /api/groups/:id` merges one setting at a time. Send only what changed; a whole feature overwrites
  what somebody else just saved.
- Server and app go out separately, so either can be the older one. A field that is new on the server is
  optional in the types.
- Server errors: loading fails → a card, an action fails → a toast, a refresh fails → nothing. See `docs/screens.md`.
- Tests run on Node without React Native. Native modules come from `src/test/native.ts`; one that is missing there
  also goes into `src/test/setup.ts`. Files that pull in Expo itself can't be loaded, so test the plain function.
- Icons are `lucide-react-native`.
- Release builds talk to the live server unless `EXPO_PUBLIC_API_URL` is set.

## How to work here

- Say what you assume. If a request can mean two things, or there is a simpler way, say so before you build.
- The smallest change that solves it: no extra options, no abstraction for one use, no handling of cases that
  can't happen.
- Touch only what the task needs and match the style around it. Mention other problems, don't fix them on the side.
- A bug fix starts with a test that fails.
