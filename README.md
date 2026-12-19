# ראש ישראלי — Rosh Israeli

**כמה ישראלי הראש שלך?** A competitive social guessing game: players type what they think *most Israelis* would answer and uncover six ranked, hidden answers.

Status: **Phase 2 — official art + progression** (screens: splash, onboarding, home, opponent select, duel, round summary, results, daily challenge, daily reward, missions & achievements, shop (aids), profile, rankings, settings) (Expo SDK 58 · React Native 0.88 · TypeScript strict).

## Run it

```bash
npm install
npm test                    # 72 tests: matching (all 2,694 forms), duel rules, opponent, economy, calendar, missions, migration
npm run typecheck
npm run validate:questions  # content validator (exit code 1 on errors)

npm run web                 # browser preview (dev server)
npm run build:preview       # static web preview -> web-preview/ (relocatable, relative URLs)
```

### Native (iOS / Android)

The app uses only Expo modules that work in **Expo Go** today (no ads/IAP SDK linked yet), so `npx expo start` + Expo Go works for quick testing.
Phase 3 adds `react-native-google-mobile-ads` and a StoreKit/Play Billing library, which **require a development build**:

```bash
npm i -g eas-cli
eas build:configure
eas build --profile development --platform ios   # dev client
eas build --profile production --platform ios    # App Store build
```

Before the first native build: bundle id is `com.liavkobi.roshisraeli`; iOS builds run on Codemagic (`codemagic.yaml`, see `docs/APP_STORE_UPLOAD.md`). Test on physical devices via TestFlight.

RTL: native builds force RTL via the `expo-localization` plugin (`forcesRTL: true`); the web build sets `dir="rtl"` on the document. Layout code uses logical `row` direction, so the same components render right-to-left on every platform.

## Project structure

```
App.tsx                      root: fonts, providers, screen router, error boundary
src/
  config/gameConfig.ts       ALL balancing numbers (rounds, multipliers, timers, economy, XP, matching thresholds)
  core/                      pure TypeScript, no React — fully unit-tested
    matching/                normalization, Hebrew typo distance, database lexicon/synonyms, matcher
    content/                 questionBank (load, filter, history-aware selection, daily set, opponent decoys), validator, categories
    game/duelEngine.ts       rounds, scoring, multipliers, duplicates, power-ups, sudden death, question picking
    opponent/opponent.ts     seeded, pre-planned computer opponent (5 difficulties, never reads player state)
    progression/             XP → level → rank, match rewards
    profile/profile.ts       versioned profile schema, sanitize/migrate, idempotent rewards, non-negative coins
    content/validateQuestions.ts
    rng.ts                   seedable PRNG
  data/rosh_israeli_questions_v2.json    original 200 questions (ri_v2_001–200), byte-identical to the delivered file
  data/rosh_israeli_questions_201_400.json  expansion: 184 questions from ri_v2_201–400 (16 flagged ones removed)
  data/questionReview.ts                editorial review flags for the expansion (content left unchanged)
  data/legacyQuestionMap.ts  v1 → v2 id map used to migrate saved history
  data/questionBank.ts       loads it once; tutorial = ri_v2_002; pickMatchQuestions() for every mode
  services/                  storage, audio, haptics, analytics, ads (boundary), purchases (boundary), share
  state/GameContext.tsx      profile state, persistence, navigation
  hooks/useRoundClock.ts     wall-clock timer (Date.now based, pause/resume)
  components/                design-system components (GameButton, Mascot, Avatar, Icon, Panel, ProgressBar, …)
  components/game/           AnswerSlot, ScoreHeader, TimerBar, PowerUpButton
  screens/                   Splash, Onboarding, Home, Duel, Results, Settings, Profile, Rankings, ComingSoon
  i18n/he.ts, bidi.ts        all Hebrew copy; LTR isolates for numbers inside Hebrew
assets/branding|mascot|audio official art (from the supplied references) + synthesized placeholder SFX
docs/                        design references, asset manifest, release checklist
scripts/                     question validator, web-preview packager
tests/                       vitest suites
```

## Content honesty

All 384 questions are `surveyStatus: "estimated"` with `sampleSize: null`: rankings and points are editorial gameplay estimates, and the game says so (round summary, duel setup, About). Replace with real survey data (Phase 4) before claiming anything about what Israelis answer.

## Answer matching (offline, no AI calls)

1. exact text / database alias → 2. prefix variant (ה/ו/ב) → 3. synonyms the editors gave the same answer in *other* questions
→ 4. multi-word input with filler words ("הארנק שלי") → 5. object of a verb-phrase answer ("מים" → "שותים מים")
→ 6. Hebrew typo tolerance: silent letters, ט/ת-type confusions, swapped letters, adjacent keys (longer words only).

A word that is a valid answer anywhere in the database is never typo-corrected (so "פיצה" can't score as "פיתה"), and input that points at two answers is rejected rather than guessed. See `docs/CONTENT_REVIEW.md` for measured accuracy.

## Official assets
See `docs/ASSETS.md`. Rebuild with `python3 scripts/process-assets.py <unzipped package>`.
