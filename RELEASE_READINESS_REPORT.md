# Rosh Israeli — Release Readiness Report

Audit date: 2026-12-16. Recovery point before changes: git tag `pre-qa-audit` (commit 6492b8a).
Environment: Linux cloud workspace, Node + Chromium (Playwright) running the **web build** of the Expo app.
No iOS/Android device, simulator, Xcode or EAS was available — nothing here was run natively.

## Final verdict: **NO-GO** (until the release-configuration items in §22 are done), then **CONDITIONAL GO**

Game logic, scoring, economy, answer engine, persistence and the web build pass every automated check.
Store release is blocked by configuration only the owner can supply (bundle identifier, privacy policy, store
records), and native-device testing has not been performed.

---

## 1. Application version
`app.json`: version **0.1.0**, iOS buildNumber **1**, Android versionCode **1**. Name "ראש ישראלי", portrait, RTL forced.

## 2–4. Content counts (measured from the loaded bank, not from the package)
| | Count |
|---|---|
| Active questions | **500** (200 original + 184 expansion + 116 v4) |
| Canonical answers | **3,000** (6 per question) |
| Explicit alternative phrases | **12,382** (12,313 supplied − 1 removed in review + 61 live audit + 9 required forms) |
| Deleted ids (208, 216, 225, 231, 243, 245, 249, 256, 265, 306, 310, 320, 335, 382, 399, 400) | none restored |

## 5. Audio assets
37 mascot voice + 8 music + 25 SFX = **70**, all bundled locally (no network). Status: **PARTIAL** (see §15).

## 6–8. Tests
| | |
|---|---|
| Automated test files | 21 (vitest) |
| Tests executed / passed / failed | **309 / 309 / 0** (final run) |
| Browser end-to-end scripts (web build) | UI audit 26 screens × 3 sizes; keyboard ×3 sizes; share e2e (duel + daily); daily-reward → chest → duel → results; audio event trace; production-bundle scan |
| Supplied reference suite (`node test_matcher.mjs`) | 18,416 checks, 0 failed |

## 9. Automated game sessions
**10,000 complete sessions** through the production engine (`tests/qa/gameplaySimulation.test.ts`, deterministic seeds
100000–109999): 33,343 rounds, 316,746 submissions, 11 sudden-death tie-breaks, 5,014 perfect boards, 16,342 power-ups.
10 player profiles × 5 opponents, 1 in 6 sessions daily. **0 invariant violations**: no negative / NaN / non-integer
score, multipliers exact (×1/×2/×3, daily ×1), no duplicate scoring, no points or bot activity after a round ended,
power-ups consumed exactly once and never when refused, every match finished. Status: **PASS**.

## 10. Answer recognition (production handler, generated — not taken from the alias lists)
19,980 one/two-letter mistakes and formatting variants of all 3,000 canonical answers:

| Variant | Accepted |
|---|---|
| Punctuation / extra spaces | 100% |
| Final letters | 100% |
| Definite article ה־ | 99.3% (was 97.5% — fixed) |
| Extra letter | 97.4% |
| Adjacent transposition | 94.7% |
| Repeated letter | 93.3% |
| Wrong neighbouring key | 85.4% |
| Missing letter | 82.0% |
| Two mistakes (8+ letters only) | 43.5% |
| **Overall** | **89.9% accepted · 10.1% rejected · 0.06% ambiguous (asks) · 0.015% other answer (3)** |

The 3 "other answer" cases are real words that do mean that answer (מורים, עוגות, רעים). Rejections are mostly short
words and slips that form other real words (e.g. "פלפל" ≠ "פלאפל") — rejected on purpose. Required examples (wedding
board, חניה, פותחים, מאפסים, צחצוח, מקלחת, שווארמה, כדורגל, שוקולד) all pass. Status: **PASS**.

## 11. False positives
| Negative set | Inputs | Awarded |
|---|---|---|
| Empty / spaces / numbers / emoji / 1–2 letters / generic words / 300-char input / Latin | 7,500 | **0** |
| Negations ("לא X", "בלי X") | 1,000 | **0** |
| Two answers in one input | 500 | **0** |
| Random answers of other boards | 1,992 | 2 (both reviewed: legitimate meanings on that board) |
Status: **PASS**.

## 12. Bots (`qa-results/bots.json`, 2,000 rounds each)
| Opponent | Difficulty | First guess (avg / min) | Correct per round | Accuracy | Base points / round |
|---|---|---|---|---|---|
| רובי | beginner | 5.5 s / 4.0 s | 1.36 | 42% | 32.8 |
| שולה | easy | 4.7 / 3.5 | 1.98 | 51% | 44.9 |
| דודו | medium | 3.9 / 2.8 | 3.30 | 60% | 65.3 |
| גבי | hard | 3.1 / 2.2 | 4.10 | 54% | 77.0 |
| המלך | expert | 2.5 / 1.8 | 4.94 | 48% | 87.6 |

Monotonic ladder, ≥0.9 s between guesses, no repeated or impossible answers, all 50 sampled plans distinct, nothing after
the deadline, separate histories/scores from the player, always labelled "יריב ממוחשב". Status: **PASS**.
**Balancing concern (not changed — needs product decision):** simulated win rates vs רובי: beginner-profile 24%,
slow typist 55%, average 87%. A real first-time player may lose most early matches against the easiest bot.

## 13. Economy integrity — **PASS**
Every claim (daily reward, missions, weekly chest, achievements, rank rewards, streak milestones) throws
`ALREADY_CLAIMED` on repeat; purchases refuse insufficient funds; transactions are pure and atomic.
Found + fixed: rapid taps in the same tick could validate against a stale state (second tap reported success → double
feedback; a consumable pack could be bought twice). Now `src/state/transact.ts` advances the state reference
immediately; tested: 5 taps in one tick → 1 grant, double-tap purchase → 1 purchase, failing transaction changes nothing.
No rewards are granted by animation or audio callbacks (audio/voice engines only receive committed events).

## 14. Persistence — **PASS** (logic) / native storage **NOT TESTED**
Round-trip keeps coins, XP, nickname, inventory, all six audio settings. 10 corrupted/missing/invalid save shapes
(null, strings, NaN, negative coins, negative/fractional inventory, out-of-range volumes, legacy v1 audio block) are
repaired without dropping valid values. Storage keeps a backup copy and falls back to it.

## 15. Audio — **PARTIAL**
Technical: all 70 files present and bundled; 33 new files decode (ffprobe), durations match manifests, music sha256 verified;
voice files identical to the supplied package. Runtime trace (web build, media hooks): home theme continuous across
menus, gameplay theme, countdown at 5 s, gameplay resumes (not restarted), time-up, answer reveal, single round
transition, correct/duplicate/wrong each heard once, mascot clips one at a time. Policy unit tests: ducking 35 %,
dedupe, max 2 SFX, no overlapping celebrations, background/foreground, settings persist.
**Not done: listening.** SFX mapping is by recording order and unverified; chest_reveal offset (2 s) provisional.
Use Settings → "בדיקת שמע ומיפוי אפקטים (פיתוח)" in a QA build.

## 16. Performance (web build, headless Chromium, cloud machine — not a phone)
Launch → home (including the intentional splash) 1.46–1.51 s (3 runs); DOMContentLoaded 148–179 ms; JS heap 19.3 MB,
unchanged after 30 tab switches (Chromium's coarse heap counter). Production JS bundle 2.7 MB (includes the
question bank). Largest assets: three 1.46 MB music loops. No frame-rate or native memory figures were measured.
Status: **PARTIAL**.

## 17. Security & privacy — **PASS** in project scope
No API keys, secrets or credentials in source/config. No external links or requests (0 external requests across 26
screens). Analytics is a local no-op outside dev; ads are disabled; purchases are "unavailable" (no SDKs that collect
data). QA screens and logs are absent from the production bundle (verified by building it).
Fixed: `expo-audio` added a microphone permission (iOS) and RECORD_AUDIO (Android) and iOS background audio — all
removed (the game never records and stops music in the background). Fixed: the QA share-link override string is now
compiled out of production. Remaining for review: Android media-library permissions (READ_MEDIA_IMAGES etc., from
"save image").

## 18. UI inspection (web, 360×640 / 390×844 / 430×932) — **PASS** with notes
26 screens per size: no horizontal overflow, nothing off-screen, no runtime errors. Fixed: screen titles truncated at
360 px (regression from the V4 title plate); opponent taglines truncated at 360 px. Remaining: very long nicknames
end with "…" (by design). Gameplay board, dialogs and duel-select still use the pre-V4 style (V4 redesign partial).
Home compared with the reference: structure, colours and materials match; art is original SVG, not identical.

## 19. Production build
`expo export --platform web` (production, QA off): **succeeded**. QA web preview: succeeded.
**Native iOS/Android builds: NOT PERFORMED** (no Xcode/EAS here).

## 20–21. Bugs found in this audit (all fixed and retested)
| # | Sev | Issue | Fix |
|---|---|---|---|
| 1 | P1 | Rapid taps validated against stale state (double feedback / possible double consumable purchase) | `src/state/transact.ts` + tests |
| 2 | P1 | Unneeded microphone + background-audio permissions from `expo-audio` | `app.json` plugin options |
| 3 | P2 | 2-letter input matched via plural ("אב" → "הורים") | matcher: <3 letters exact only |
| 4 | P2 | Generic "דבר" matched as a word of an answer | stopword |
| 5 | P2 | Definite form of a real word rejected ("האוכל") | matcher step 2b |
| 6 | P2 | Screen titles truncated at 360 px | title size fits width |
| 7 | P2 | "שחזור רכישות" shown with no store (dead button) | shown only when purchases exist |
| 8 | P3 | Opponent taglines truncated at 360 px | smaller font when narrow |
| 9 | P3 | QA share override string in production bundle | compiled out |
Also fixed earlier today (V4): wrong-answer SFX dropped under load; duplicated round-transition sound; mascot covering logo.

## 22. Remaining known issues
| Sev | Issue | Owner action |
|---|---|---|
| **P0 (release config)** | `bundleIdentifier` / Android `package` = `com.CHANGEME.roshisraeli` | Set the real identifier (must match App Store Connect) |
| **P0 (store)** | No privacy policy URL / App Store privacy declarations in the project | Publish a policy; fill App Privacy ("no data collected" fits the current build) |
| P1 | Native build + device test never run | EAS/Xcode build, TestFlight |
| P1 | SFX mapping and chest music timing not listened to | Audition in QA panel |
| P2 | Beginner win-rate vs easiest bot ~24% (simulated) | Product decision |
| P2 | 56 previously flagged editorial boards kept (typo-correction limited there) | Editorial review |
| P2 | Android media permissions broader than needed for "save image" | Review before Play submission |
| P3 | V4 visual redesign not applied to gameplay board / dialogs / duel-select | Design follow-up |
| — | Store links not configured → share cards carry no link/QR (by design) | Add real links after listing |

## 23. Files modified in this audit
`app.json`, `src/state/transact.ts` (new), `src/state/GameContext.tsx`, `src/core/matching/matcher.ts`,
`src/components/Panel.tsx`, `src/screens/OpponentSelectScreen.tsx`, `src/screens/SettingsScreen.tsx`,
`src/config/storeLinks.ts`, `tests/qa/*` (6 new suites), `qa-results/*.json` (evidence), this report.

## 24. Not performed
Native iOS/Android runs; real keyboard on a device (emulated only); native share/save sheets; real interruptions (calls,
Siri, AirPods); OS background/foreground on device; true offline device test (web build made 0 network requests);
audio listening; frame-rate / native memory profiling; App Store Connect / Play Console configuration; current Apple
policy verification; age-rating questionnaire.

## 25. Required manual iPhone / TestFlight checks
1. Install via TestFlight; first launch offline (airplane mode) → onboarding → duel → results.
2. Hebrew keyboard open/close ×10 in a duel on a small (SE) and large (Pro Max) iPhone.
3. Listen to every SFX / music cue (QA panel), chest reveal timing, ducking under the mascot.
4. Silent switch, incoming call, lock screen and app switch mid-round → music/countdown stop and resume.
5. Share: story/post/square to WhatsApp/Instagram; "save image" permission prompt text; cancel share.
6. Daily challenge across midnight; kill app mid-challenge → reopen (score finalized once).
7. Rapid-tap every claim button and shop confirm on device.
8. Verify Info.plist has no microphone/background-audio entries in the built IPA.
9. App icon, launch screen, safe areas (notch / Dynamic Island), VoiceOver labels on main buttons.

## Continuation
Run `npx tsc --noEmit && npx vitest run` (SIM_COUNT env controls simulation size). Evidence JSON: `qa-results/`.
