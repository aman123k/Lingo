# Lingo Frontend Project Structure

## 1. Folder Tree

```text
Lingo/
├── docs/                       # Architecture and structure documentation
├── public/                     # Static assets, PWA icons, manifest assets, sw.js, offline.html
├── scripts/                    # Utility scripts (e.g. icon generation)
└── src/
    ├── proxy.ts                # Next.js 16 request proxy (auth & public route guards)
    ├── app/                    # Next.js App Router pages, layouts, and route-private folders
    │   ├── (auth)/             # Auth routes (login, get-started, survey, forgot-password, callback)
    │   ├── account/            # Account settings route + _components/
    │   ├── explore/            # Explore modes route + _components/
    │   ├── learning-modes/     # Learning mode chat routes (chat, characters, debates, roleplays, travels, etc.)
    │   └── progress/           # Learning progress & analytics route + _components/
    ├── components/             # Shared UI and layout components
    │   ├── guest/              # Guest banner & upgrade modal
    │   ├── home/               # Home dashboard widgets
    │   ├── layout/             # App shell (Sidebar, DashboardHeader, AuthGuard, PWA)
    │   ├── subscription/       # Subscription & pricing modal
    │   └── ui/                 # Reusable UI primitives (AuthButton, Avatar, Input, Loader, etc.)
    ├── constants/              # Shared static constants and user-facing messages
    ├── features/               # Feature modules
    │   └── chat/               # Shared chat engine (components/, hooks/, speech/, data/)
    ├── hooks/                  # Global React hooks (auth, API request wrappers)
    ├── lib/                    # Client utilities, cookies, validation, OAuth helpers, queryKeys
    ├── store/                  # Zustand global store (appStore.ts)
    └── types/                  # Shared TypeScript interfaces and types
```

## 2. Naming Conventions

- **React components**: `PascalCase.tsx`, one component per file, filename matching the component name.
- **Hooks**: `useSomething.ts`.
- **Other TypeScript files**: `camelCase.ts`.
- **Type-only files**: `.ts` (never `.tsx`).
- **Folders**: lowercase `kebab-case` (except Next.js route groups `(auth)` and dynamic params `[character]`, and route-private `_components`, `_data`, `_hooks`).
- **Data / Lottie JSON files**: `kebab-case.json` (e.g. `chat-loading.json`).

## 3. Where do I put a new …?

- **Page / route**: `src/app/<route>/page.tsx` (keep route-only components in `src/app/<route>/_components/`).
- **Shared UI component**: `src/components/ui/<ComponentName>.tsx` (or `src/components/<domain>/` for domain-specific shared components).
- **Chat feature component / hook / speech helper**: `src/features/chat/{components,hooks,speech}/`.
- **Global hook**: `src/hooks/use<Name>.ts`.
- **Type / interface**: `src/types/<domain>.ts`.
- **Utility / library helper**: `src/lib/<name>.ts`.

## 4. Old Path → New Path Map

| Old Path                                                | New Path                                                 |
| ------------------------------------------------------- | -------------------------------------------------------- |
| `proxy.ts`                                              | `src/proxy.ts`                                           |
| `app/globals.css`                                       | `src/app/globals.css`                                    |
| `app/layout.tsx`                                        | `src/app/layout.tsx`                                     |
| `app/page.tsx`                                          | `src/app/page.tsx`                                       |
| `app/providers.tsx`                                     | `src/app/providers.tsx`                                  |
| `app/(auth)/callback/page.tsx`                          | `src/app/(auth)/callback/page.tsx`                       |
| `app/(auth)/forgot-password/page.tsx`                   | `src/app/(auth)/forgot-password/page.tsx`                |
| `app/(auth)/forgot-password/sent/page.tsx`              | `src/app/(auth)/forgot-password/sent/page.tsx`           |
| `app/(auth)/get-started/page.tsx`                       | `src/app/(auth)/get-started/page.tsx`                    |
| `app/(auth)/get-started/component/SwiperSlide.tsx`      | `src/app/(auth)/get-started/_components/SwiperSlide.tsx` |
| `app/(auth)/get-started/data/sliderData.ts`             | `src/app/(auth)/get-started/_data/slider-data.ts`        |
| `app/(auth)/login/page.tsx`                             | `src/app/(auth)/login/page.tsx`                          |
| `app/(auth)/survey/page.tsx`                            | `src/app/(auth)/survey/page.tsx`                         |
| `app/(auth)/survey/components/LoaderDialog.tsx`         | `src/app/(auth)/survey/_components/LoaderDialog.tsx`     |
| `app/(auth)/survey/components/PersonalizedPlan.tsx`     | `src/app/(auth)/survey/_components/PersonalizedPlan.tsx` |
| `app/(auth)/survey/components/SingUp.tsx`               | `src/app/(auth)/survey/_components/SignUpForm.tsx`       |
| `app/(auth)/survey/data/Success.json`                   | `src/app/(auth)/survey/_data/success-animation.json`     |
| `app/(auth)/survey/data/surveyData.ts`                  | `src/app/(auth)/survey/_data/survey-data.ts`             |
| `app/(auth)/survey/hooks/usePostSurvey.ts`              | `src/app/(auth)/survey/_hooks/usePostSurvey.ts`          |
| `app/account/page.tsx`                                  | `src/app/account/page.tsx`                               |
| `app/account/components/Container.tsx`                  | `src/app/account/_components/AccountContainer.tsx`       |
| `app/account/components/Header.tsx`                     | `src/app/account/_components/AccountHeader.tsx`          |
| `app/account/components/ProfileSidebar.tsx`             | `src/app/account/_components/ProfileSidebar.tsx`         |
| `app/explore/page.tsx`                                  | `src/app/explore/page.tsx`                               |
| `app/explore/components/CategoryChips.tsx`              | `src/app/explore/_components/CategoryChips.tsx`          |
| `app/explore/components/ExploreHeader.tsx`              | `src/app/explore/_components/ExploreHeader.tsx`          |
| `app/explore/components/ExploreHero.tsx`                | `src/app/explore/_components/ExploreHero.tsx`            |
| `app/progress/page.tsx`                                 | `src/app/progress/page.tsx`                              |
| `app/progress/components/AccuracyGauge.tsx`             | `src/app/progress/_components/AccuracyGauge.tsx`         |
| `app/progress/components/GrammarNotebook.tsx`           | `src/app/progress/_components/GrammarNotebook.tsx`       |
| `app/progress/components/HeroStats.tsx`                 | `src/app/progress/_components/HeroStats.tsx`             |
| `app/progress/components/ModesDistribution.tsx`         | `src/app/progress/_components/ModesDistribution.tsx`     |
| `app/progress/components/ShareProgressButton.tsx`       | `src/app/progress/_components/ShareProgressButton.tsx`   |
| `app/progress/components/StatsOverview.tsx`             | `src/app/progress/_components/StatsOverview.tsx`         |
| `app/progress/components/WeeklyActivityChart.tsx`       | `src/app/progress/_components/WeeklyActivityChart.tsx`   |
| `app/learning-modes/**`                                 | `src/app/learning-modes/**`                              |
| `app/components/GuestBanner.tsx`                        | `src/components/guest/GuestBanner.tsx`                   |
| `app/components/GuestUpgradeModal.tsx`                  | `src/components/guest/GuestUpgradeModal.tsx`             |
| `app/components/FeatureCard.tsx`                        | `src/components/home/FeatureCard.tsx`                    |
| `app/components/HomeHero.tsx`                           | `src/components/home/HomeHero.tsx`                       |
| `app/components/StatsCards.tsx`                         | `src/components/home/StatsCards.tsx`                     |
| `app/components/WordOfDayCard.tsx`                      | `src/components/home/WordOfDayCard.tsx`                  |
| `app/components/AuthGuard.tsx`                          | `src/components/layout/AuthGuard.tsx`                    |
| `app/components/DashboardHeader.tsx`                    | `src/components/layout/DashboardHeader.tsx`              |
| `app/components/Sidebar.tsx`                            | `src/components/layout/Sidebar.tsx`                      |
| `app/components/SubscriptionModal.tsx`                  | `src/components/subscription/SubscriptionModal.tsx`      |
| `app/UIKIT/AuthBtn.tsx`                                 | `src/components/ui/AuthButton.tsx`                       |
| `app/UIKIT/GeneralAvatar.tsx`                           | `src/components/ui/Avatar.tsx`                           |
| `app/UIKIT/Input.tsx`                                   | `src/components/ui/Input.tsx`                            |
| `app/UIKIT/Loader.tsx`                                  | `src/components/ui/Loader.tsx`                           |
| `app/UIKIT/PasswordInput.tsx`                           | `src/components/ui/PasswordInput.tsx`                    |
| `app/UIKIT/SelectField.tsx`                             | `src/components/ui/SelectField.tsx`                      |
| `app/constants/messages.ts`                             | `src/constants/messages.ts`                              |
| `app/learning-modes/components/CardGrid.tsx`            | `src/features/chat/components/CardGrid.tsx`              |
| `app/learning-modes/components/Header.tsx`              | `src/features/chat/components/ChatHeader.tsx`            |
| `app/learning-modes/components/Footer.tsx`              | `src/features/chat/components/ChatInput.tsx`             |
| `app/learning-modes/components/ChatScreen.tsx`          | `src/features/chat/components/ChatScreen.tsx`            |
| `app/learning-modes/components/MainContentSection.tsx`  | `src/features/chat/components/MainContentSection.tsx`    |
| `app/learning-modes/components/CommonSidebar.tsx`       | `src/features/chat/components/ModeSidebar.tsx`           |
| `app/learning-modes/components/CommonSidebarLayout.tsx` | `src/features/chat/components/ModeSidebarLayout.tsx`     |
| `app/learning-modes/components/PaidGuard.tsx`           | `src/features/chat/components/PaidGuard.tsx`             |
| `app/learning-modes/data/chatsLoading.json`             | `src/features/chat/data/chat-loading.json`               |
| `app/learning-modes/data/loading.json`                  | `src/features/chat/data/loading.json`                    |
| `app/learning-modes/data/voice_wave.json`               | `src/features/chat/data/voice-wave.json`                 |
| `app/learning-modes/hooks/useChatHistory.ts`            | `src/features/chat/hooks/useChatHistory.ts`              |
| `app/learning-modes/hooks/usePostMessage.ts`            | `src/features/chat/hooks/usePostMessage.ts`              |
| `app/learning-modes/voice/speak.ts`                     | `src/features/chat/speech/speak.ts`                      |
| `app/learning-modes/function/toggleTts.ts`              | `src/features/chat/speech/ttsToggle.ts`                  |
| `app/learning-modes/voice/voicePack.ts`                 | `src/features/chat/speech/voicePack.ts`                  |
| `app/hooks/useDeleteAPIRequest.ts`                      | `src/hooks/useApiDelete.ts`                              |
| `app/hooks/useGetAPIRequest.ts`                         | `src/hooks/useApiGet.ts`                                 |
| `app/hooks/usePostAPIRequest.ts`                        | `src/hooks/useApiPost.ts`                                |
| `app/hooks/useAuth.ts`                                  | `src/hooks/useAuth.ts`                                   |
| `app/hooks/useGoogleAuth.ts`                            | `src/hooks/useGoogleAuth.ts`                             |
| `app/hooks/useGuestLogin.ts`                            | `src/hooks/useGuestLogin.ts`                             |
| `app/utils/cookie.ts`                                   | `src/lib/cookie.ts`                                      |
| `app/utils/githubOAuth.ts`                              | `src/lib/githubOAuth.ts`                                 |
| `app/queryKeys/allQueryKeys.ts`                         | `src/lib/queryKeys.ts`                                   |
| `app/utils/validation.ts`                               | `src/lib/validation.ts`                                  |
| `app/store/store.ts`                                    | `src/store/appStore.ts`                                  |
| `app/interface/cardGridInterface.tsx`                   | `src/types/card.ts`                                      |
| `app/interface/messageInterface.tsx`                    | `src/types/message.ts`                                   |
| `app/interface/interface.tsx`                           | `src/types/user.ts`                                      |

## 5. PWA

- **Icons & Splash Screens**: Generated via `npm run icons` ([generate-icons.mjs](file:///Users/sudeeshkumar/Desktop/Lingo-folder/Lingo/scripts/generate-icons.mjs)) into `public/icons/`, `public/splash/`, `public/screenshots/`, `public/favicon.ico`, and `src/app/icon.png`.
- **Service Worker**: `public/sw.js` (`VERSION = "lingo-v2"`). Navigation requests use network-first and only cache `200` non-redirected `basic` responses without `Set-Cookie` (for empty query or `?source=pwa`). Same-origin static assets use cache-first with a 150-entry LRU limit. API calls (`/api/*`, cross-origin `NEXT_PUBLIC_API_URL`) and `/callback` are never cached.
- **Splash Screens**: All 12 portrait iPhone/iPad `apple-touch-startup-image` sizes (`1290x2796`, `1179x2556`, `1284x2778`, `1170x2532`, `1125x2436`, `1242x2688`, `828x1792`, `750x1334`, `2048x2732`, `1668x2388`, `1640x2360`, `1620x2160`) are generated and linked in `src/app/layout.tsx`.

### Known platform limits

- **Cross-site Auth Cookie on iOS (ITP)**:
  - Because `Lingo` (Vercel) and `Lingo-server` (Render) are currently deployed on different sites (`SameSite=None; Secure`), iOS Safari and installed iOS Home Screen PWAs with Intelligent Tracking Prevention (ITP) may block or purge third-party httpOnly cookies (`Lingo`).
  - **Recommended production fix**: Serve both under the same registrable domain (e.g. `app.<domain>` for Next.js and `api.<domain>` for Express). In `Lingo-server/src/modules/auth/authCookie.ts`, set `sameSite: "lax"` and `domain: process.env.COOKIE_DOMAIN` (e.g. `.<domain>`), and set `NEXT_PUBLIC_API_URL=https://api.<domain>` in `Lingo` and `CLIENT_URL=https://app.<domain>` in `Lingo-server`.
- **OAuth in Standalone Mode**:
  - Google OAuth (`@react-oauth/google` popup) and GitHub OAuth (`/callback` redirect) work inside standalone mode on Android Chrome and desktop Chrome/Edge.
  - On iOS standalone mode, external OAuth redirects (such as GitHub) can open in an in-app Safari view rather than returning directly to the standalone window; users can tap "Continue in the app" or re-open from the home screen once signed in (assuming same-site cookies are configured).
- **Microphone & Audio Playback**:
  - Speech recognition (`react-speech-recognition`) and Kokoro TTS playback (`HTMLAudioElement`) work in standalone mode on Android Chrome and desktop Chrome/Edge.
  - On iOS 16.4+ standalone PWAs, `SpeechRecognition` / `webkitSpeechRecognition` support varies by iOS version and Safari permissions, and audio autoplay requires an initial user gesture (handled by `speak.ts` unlock on first `pointerdown`/`keydown`).
