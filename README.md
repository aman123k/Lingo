# Lingo — AI English Tutor (Web & PWA)

Lingo helps people practise spoken and written English by talking with an AI tutor. Learners chat with Jennifer, debate topics, act out real-life roleplays, talk with famous characters, and get instant grammar corrections, translations and spoken replies.

This repository is the **front end**: a Next.js app that installs on phones as a Progressive Web App (PWA). The API lives in the companion repository, [Lingo-server](https://github.com/aman123k/Lingo-server).

> The screenshots below use a demo account and demo conversation.

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Learning modes](#learning-modes)
- [Plans](#plans)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Mobile layout](#mobile-layout)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Screenshots

### Mobile

|                                     Dashboard                                     |                                          Explore                                           |                                   Chat with Jennifer                                   |
| :-------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/mobile-home.jpg" width="250" alt="Mobile dashboard" /> | <img src="docs/screenshots/mobile-explore.jpg" width="250" alt="Explore page on mobile" /> | <img src="docs/screenshots/mobile-chat.jpg" width="250" alt="Chat screen on mobile" /> |

|                                           Debates                                           |                                           Progress                                           |                                          Voice settings                                          |
| :-----------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/mobile-debates.jpg" width="250" alt="Debate topics on mobile" /> | <img src="docs/screenshots/mobile-progress.jpg" width="250" alt="Progress page on mobile" /> | <img src="docs/screenshots/mobile-voice.jpg" width="250" alt="Voice settings sheet on mobile" /> |

### Desktop

**Dashboard**

<img src="docs/screenshots/desktop-home.jpg" alt="Desktop dashboard" />

**Chat with grammar corrections**

<img src="docs/screenshots/desktop-chat.jpg" alt="Desktop chat with corrections" />

|                                    Explore                                    |                                    Roleplays                                     |                                    Progress                                     |
| :---------------------------------------------------------------------------: | :------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------: |
| <img src="docs/screenshots/desktop-explore.jpg" alt="Desktop Explore page" /> | <img src="docs/screenshots/desktop-roleplays.jpg" alt="Desktop roleplay list" /> | <img src="docs/screenshots/desktop-progress.jpg" alt="Desktop progress page" /> |

---

## Features

**Conversation practice**

- Eight learning modes, from free chat to debates, roleplays and travel scenarios (see [Learning modes](#learning-modes)).
- Replies stream in word by word, so the learner starts reading straight away.
- Speak instead of typing: the microphone uses the browser's speech recognition and sends automatically after a short pause.

**Feedback on every message**

- Grammar check on each message the learner sends, with the corrected sentence and a short explanation.
- **Say it better:** natural, casual and formal rewrites of the learner's sentence.
- **Hints:** suggested replies when the learner is stuck.
- **Translate:** any tutor message, into the learner's chosen language.

**Voice replies**

- Tutor replies are read aloud with the voices built into the learner's device.
- Speech starts straight away, with nothing to download.
- **Natural voice** (optional, laptops with WebGPU): lifelike Kokoro voices that run on the learner's own computer after a one-time 326 MB download.
- Replay at normal or slow speed.
- Paid users choose the tutor voice and speed; each character has its own voice.

**Progress and motivation**

- XP, a daily goal and a daily streak.
- Progress page: weekly activity, grammar accuracy, time spent in each mode, and a list of past mistakes with corrections.
- Word of the Day with pronunciation, example sentence and translation.
- Share-my-progress card.

**Account and access**

- Try as a guest without signing up; the guest chat history carries over on sign-up.
- Sign in with email and password, Google or GitHub; password reset by email code.
- A short survey sets level, goal and translation language.
- Gold and Platinum plans paid through Razorpay.
- Data export and account deletion from the Account page.

**Installable app**

- Installs on Android, iOS and desktop as a PWA, with an install prompt above the bottom tab bar.
- Offline fallback page and app icons for every platform.

---

## Learning modes

| Mode              | Route                            | What the learner does                                                                      |   Free   |        Gold        | Platinum  |
| ----------------- | -------------------------------- | ------------------------------------------------------------------------------------------ | :------: | :----------------: | :-------: |
| Chat              | `/learning-modes/chat`           | Everyday conversation with Jennifer                                                        | 10 / day |     Unlimited      | Unlimited |
| Character Talks   | `/learning-modes/characters`     | Talk with historical and fictional figures                                                 |    —     |     Unlimited      | Unlimited |
| Debates           | `/learning-modes/debates`        | Argue for or against a topic                                                               |    —     |     Unlimited      | Unlimited |
| Roleplays         | `/learning-modes/roleplays`      | Act out real situations (taxi, hotel, café…)                                               |    —     |     Unlimited      | Unlimited |
| Travel Survival   | `/learning-modes/travels`        | Handle common travel situations                                                            |    —     |      20 / day      | Unlimited |
| Business Coach    | `/learning-modes/business-coach` | Pick a coach: workplace English (Jennifer), mock interview (Mr. George Wilson — custom roles & 6/10/12 natural questions), salary negotiation (David) or client presentation (Sophia) |    —     | 20 / day per coach | Unlimited |
| Vocab Arena       | `/learning-modes/vocab-arena`    | Word-guessing game                                                                         |    —     |      20 / day      | Unlimited |
| Story Co-creation | `/learning-modes/co-write-story` | Write a story together, one sentence at a time                                             |    —     |      20 / day      | Unlimited |

Guests get a few chat messages per day (5 by default). The server enforces all limits; the app only shows them.

---

## Plans

| Plan     | Price  | Length   |
| -------- | ------ | -------- |
| Free     | ₹0     | —        |
| Gold     | ₹799   | 30 days  |
| Platinum | ₹5,999 | 365 days |

When a plan expires the account goes back to Free automatically. Prices and limits are defined on the server in `src/shared/plans.ts`.

---

## Tech stack

| Area                | Library                                                     |
| ------------------- | ----------------------------------------------------------- |
| Framework           | Next.js 16 (App Router), React 19, TypeScript               |
| Styling             | Tailwind CSS v4 with design tokens in `src/app/globals.css` |
| Server state        | TanStack Query v5                                           |
| App state           | Zustand                                                     |
| Icons and animation | lucide-react, Lottie                                        |
| Speech input        | react-speech-recognition (browser Web Speech API)           |
| Sign-in             | `@react-oauth/google`, GitHub OAuth                         |
| Notifications       | react-hot-toast                                             |
| Images              | `next/image` with a Cloudinary loader                       |

---

## How it works

```text
 Browser / installed PWA                          Lingo-server (Express)
 ───────────────────────                          ──────────────────────
 ChatInput ── POST /api/chatService (SSE) ──────▶ Gemini streams the reply
            ◀── tokens, then "done" ──────────── and saves it to MongoDB
 speak.ts ── reads the reply aloud with a built-in device voice
```

**Chat streaming.** Messages are sent with `fetch` and the reply is read as server-sent events, so text shows up as it is generated. The finished message (with its grammar feedback) is then stored in the Zustand store and the TanStack Query cache.

**Voice.** `src/features/chat/speech/speak.ts` reads replies aloud with the browser's `speechSynthesis`, a few sentences at a time. The server sends a voice id with each reply, and `deviceVoices.ts` picks the closest voice on the device by gender (using an expanded list of common OS/browser male and female voice names), accent and quality. If the device has no male voice, a male character is spoken with a lower pitch. How natural it sounds depends on the device and browser.

**Business Coach avatars.** Each card in `public/Images/` uses a distinct outfit and matches its coach's persona gender (`business-coach.webp` for Jennifer and `client-presentation.webp` for Sophia use the female avatar; `mock-interview.webp` for Mr. George Wilson and `salary-negotiation.webp` for David use the male avatar from `roleplay.webp`).

**Natural voice.** Users can turn on Kokoro in the Voice settings (`naturalVoice.ts`, `kokoro.worker.ts`). The model is downloaded from Hugging Face, kept in the browser's cache, and run on the GPU in a Web Worker. Lingo uses the device voice until it is ready, and goes back to it if the model fails or can't keep up with playback. It is not offered on phones or on browsers without WebGPU. It uses the `fp32` model on purpose: on an M1, `q8` on the CPU ran at 0.6× real time and `fp16` sounded distorted, while `fp32` ran at about 2.4×.

**Authentication.** The server sets an `HttpOnly` cookie named `Lingo`. The app also sets a small `lingo_logged_in` cookie that `src/proxy.ts` reads to decide whether to show the login page or the app. All API requests use `credentials: "include"`.

**Images.** Card images are stored on Cloudinary at full size (5–10 MB). `src/lib/cloudinary.ts` asks Cloudinary for a resized, compressed copy (about 100 KB) for each screen size.

**PWA.** `public/sw.js` caches the app shell and serves `public/offline.html` when there is no connection. `src/components/layout/InstallAppPrompt.tsx` shows the install prompt.

---

## Getting started

### Prerequisites

- **Node.js 20 or newer** and npm
- A running **Lingo-server** (it needs MongoDB, Redis and a Gemini API key; see its README)

### Setup

```bash
git clone git@github.com:aman123k/Lingo.git
cd Lingo
npm install
```

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-oauth-client-id
NEXT_PUBLIC_GITHUB_CLIENT_ID=your-github-oauth-client-id
```

Start the app:

```bash
npm run dev
```

Open http://localhost:3000. Make sure the server's `REQUEST_URL` is `http://localhost:3000`, or the browser will block requests (CORS) and the login cookie won't be sent.

**Voice input** needs Chrome, Edge or Safari, and it only works on `localhost` or over HTTPS.

---

## Environment variables

| Variable                       |      Required      | Description                                                                      |
| ------------------------------ | :----------------: | -------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`          |        Yes         | Base URL of Lingo-server, without a trailing slash, e.g. `http://localhost:8080` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google sign-in | OAuth client ID; it must be the same one the server uses                         |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` | For GitHub sign-in | GitHub OAuth app client ID                                                       |

All three are built into the browser bundle, so never put secrets in `NEXT_PUBLIC_` variables.

---

## Scripts

| Command                   | What it does                                                           |
| ------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`             | Start the development server on port 3000                              |
| `npm run build`           | Make a production build                                                |
| `npm start`               | Run the production build                                               |
| `npm run lint`            | Run ESLint                                                             |
| `npm run formatter`       | Format every file with Prettier                                        |
| `npm run formatter:check` | Check formatting without changing files                                |
| `npm run icons`           | Regenerate PWA icons and splash screens (`scripts/generate-icons.mjs`) |

---

## Project structure

```text
Lingo/
├── docs/
│   ├── STRUCTURE.md            # Naming rules and where new code goes
│   └── screenshots/            # Images used in this README
├── public/                     # Images, PWA icons and splash screens, sw.js, offline.html
├── scripts/                    # generate-icons.mjs
└── src/
    ├── proxy.ts                # Sends signed-out users to /login and signed-in users away from it
    ├── app/
    │   ├── (auth)/             # login, get-started, survey, forgot-password, OAuth callback
    │   ├── account/            # Account settings, voice settings sheet
    │   ├── explore/            # Explore page
    │   ├── learning-modes/     # chat, characters, debates, roleplays, travels,
    │   │                       # business-coach, vocab-arena, co-write-story
    │   ├── progress/           # Progress and analytics
    │   ├── globals.css         # Design tokens and the mobile shell helpers
    │   └── page.tsx            # Dashboard
    ├── components/
    │   ├── guest/              # Guest banner and sign-up prompt
    │   ├── home/               # Dashboard cards (stats, hero, word of the day, modes)
    │   ├── layout/             # Sidebar, mobile top and bottom bars, AuthGuard, install prompt
    │   ├── subscription/       # Pricing and checkout modal
    │   └── ui/                 # Buttons, inputs, avatar, loader
    ├── constants/              # Static text and options
    ├── features/chat/          # The shared chat engine
    │   ├── components/         # ChatScreen, ChatInput, ChatHeader, CardGrid, PaidGuard…
    │   ├── hooks/              # Chat history, sending messages, feedback
    │   └── speech/             # speak.ts (voice playback), deviceVoices.ts (voice choice)
    ├── hooks/                  # useAuth, request helpers, useLockBodyScroll
    ├── lib/                    # cloudinary.ts, plan.ts, mobileBars.ts, cookies, validation
    ├── store/                  # Zustand store (appStore.ts)
    └── types/                  # Shared TypeScript types
```

See [docs/STRUCTURE.md](docs/STRUCTURE.md) for naming rules.

---

## Mobile layout

Below 950px wide the sidebar becomes a fixed top bar and a bottom tab bar (Home, Practice, Explore, Progress). Two CSS variables in `globals.css` keep page content clear of them:

| Variable or class    | Meaning                                                                      |
| -------------------- | ---------------------------------------------------------------------------- |
| `--app-top`          | Top bar height + safe area + guest banner height (when shown)                |
| `--app-bottom`       | Bottom tab bar height + safe area                                            |
| `.pt-app-top`        | Padding so content starts below the top bar                                  |
| `.pb-app-bottom`     | Padding so the last item ends above the tab bar                              |
| `.bottom-app-bottom` | Places floating elements (such as the install prompt) just above the tab bar |

Pages that show the bars are listed in `src/lib/mobileBars.ts`. Bottom sheets (voice settings, feedback panel) are fixed to the screen and lock page scrolling while open (`useLockBodyScroll`).

---

## Deployment

Any Node host that runs Next.js works, for example Vercel.

1. Set the three environment variables above. `NEXT_PUBLIC_API_URL` must point at the deployed server.
2. Set the server's `REQUEST_URL` to this app's URL.
3. Serve both over **HTTPS**. The login cookie is `Secure` in production, and voice input and the install prompt need HTTPS.
4. If the app and the API are on different domains, the browser treats the login cookie as third-party, and some browsers block it. Putting both under one domain (for example `app.example.com` and `api.example.com`) avoids this.

---

## Troubleshooting

| Problem                                           | Fix                                                                                                                                      |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Login works but the page sends you back to /login | `NEXT_PUBLIC_API_URL` or the server's `REQUEST_URL` is wrong, so the cookie is not sent                                                  |
| Microphone button does nothing                    | Use Chrome, Edge or Safari over HTTPS (or localhost) and allow microphone access                                                         |
| No voice on iPhone                                | Tap anywhere first: iOS only plays audio after the user has interacted with the page                                                     |
| Card images are grey                              | The image URL is not on Cloudinary, or it is missing from `next.config` image domains                                                    |
| A paid user still sees "Upgrade"                  | Check the plan's expiry date in the database. If you edited the plan in the database by hand, clear the user's Redis entry (`user:<id>`) |

---

## Related

- [Lingo-server](https://github.com/aman123k/Lingo-server): the Express API, AI prompts and payments.
