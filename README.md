# HoseJ app

The iOS and Android app of HoseJ, for groups of friends: a few questions a day, photo Rallies, a Jukebox for
songs, a Photobooth, chats and points. Built with Expo.

The server and the web app are in [hosej](https://github.com/justingebert/hosej). The app only talks to its API.

## Start

You need Node 26, Xcode or Android Studio, and the server repo set up as its README says.

```bash
npm install
npm run dev:api    # the server, on http://localhost:3000 (the path in package.json fits one machine, change it for yours)
npm run ios        # or: npm run android
```

In development the app looks for the server on port 3000 of the computer Expo runs on, so it also works on a
real phone in the same Wi-Fi. Another address: `EXPO_PUBLIC_API_URL` in `.env.local`.

It has native code of its own, so Expo Go isn't enough.

## Check

```bash
npm run check      # types, lint and tests, the same as on GitHub
```

## Ship

- JavaScript, styles and images: merge into `main`, get `main`, then `npm run update:production`.
- Try an update first: `npm run update:preview`. It reaches only phones with a preview build
  (`npx eas-cli@latest build -p ios --profile preview`), which takes the place of the app from TestFlight.
- Native packages, `app.json`, icons: `npx eas-cli@latest build -p ios --profile production --submit`.

## Where things are

| Folder | What |
|---|---|
| `src/app` | the pages, a file is a route |
| `src/components` | the screens per feature, shared parts in `ui` |
| `src/lib` | rules of each feature with their tests |
| `src/lib/api` | requests to the server and their types |
| `src/lib/auth` | sign-in with this phone or Google |

Rules for working on the code, for people and AI tools: [AGENTS.md](AGENTS.md).
