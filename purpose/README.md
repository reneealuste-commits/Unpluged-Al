# Purpose

A small daily practice for finding a purpose and living it. The app opens with a default compass:

> Reduce the suffering around you and, if possible, help others to do the same.

In Estonian: "Vähenda kannatusi enda ümber ja võimalusel aita teistel teha sama."

You can keep that sentence, edit it, or answer ten short questions and save a draft built from your answers. Each day the app offers one concrete action. Mark it done, leave a sentence about what you noticed, and the journal keeps the streak, level, and marks.

Everything stays in `localStorage` on this phone. There is no account and no server.

## Run

```bash
cd purpose
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

`npm run build` typechecks, then writes a static site to `purpose/dist`.

## Deploy

The owner deploys this repo on Vercel. Set the project **Root Directory** to `purpose`. The included `vercel.json` builds with Vite and publishes `dist`.

Vercel serves real files before the rewrite, so the service worker and manifest stay reachable. After the first visit the service worker caches the built site so it can open again offline.

## What is in the app

- **Introduction.** Three short screens on why reducing suffering nearby is a workable compass.
- **Discover.** Ten questions. Choices shape a template sentence. Written answers are kept beside the draft and one of them can be woven in. You can edit the sentence before saving. The default purpose stays available.
- **Today.** One action from a list of 46, across you, people close to you, people you know, strangers, the living world, and passing the practice on. Swap if today needs a different one. One completion per local day.
- **Journal.** Streak, longest run, points, level, marks, and the history of actions and notes.
- **Language.** English by default. ET / EN in the header, remembered on this device.
- **Home screen.** Installable PWA. Manifest, icons, and an offline service worker.

## Assumptions

- English stays the default even if the phone is set to Estonian. The ET/EN control is the only switch, and the choice is stored on the device.
- The product name stays **Purpose** in both languages. In the Estonian interface the user's sentence is called "suund" (a direction), not a heavier word for the meaning of life.
- The personal sentence is assembled with templates from the answers. Nothing is sent to an AI service. Written answers stay as the person typed them, including when the interface language changes.
- If you edit the draft in one language, the other language keeps its template until you edit that one too, or tap "Rebuild from answers".
- The default sentence is always available and is shown in the current interface language.
- One action per calendar day, using the phone's local date. The action stays the same for that day unless you ask for another. Recently completed actions are avoided when there is something else to offer.
- A streak stays alive through today and yesterday. Missing a day shows it as resting until the next completion starts it again. The longest run is kept.
- Points and marks are calculated from history. Undoing today removes that day and recalculates them. A note of about a sentence (8 characters or more) adds a few points. Actions that pass the practice on add a few more.
- Sharing uses the phone share sheet when the browser allows it, and copies the sentence otherwise. The multiply actions themselves are things you do with people, not things the app posts.
- Light theme only. It is meant to feel like a calm practice, including on a 360–390px wide phone.
- This is a personal practice, not medical or therapeutic treatment.
- Private mode, or a browser that blocks storage, may not keep the practice. The app says so if saving fails.
- Adding it to the home screen depends on the phone browser (Add to Home Screen / Install app). The offline cache covers the app shell after the first successful load, not a visit that never finished loading.
