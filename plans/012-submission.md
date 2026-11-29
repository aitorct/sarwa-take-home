# 012: Submission

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-29 |
| Scope | The project's front page and delivery: a short README with an animated brand banner, three composed demo videos (iOS in English, iOS in Arabic, Android), the spec next to the app, how to run it and what to try, the decisions, the AI workflow and the quality evidence; `docs/ai-workflow.md`; the recording flows; prebuilt binaries on a `v1.0.0` release; and a final review from a fresh clone |
| Depends on | [000 Approach](000-approach.md) to [011 Arabic and right-to-left](011-arabic-rtl.md), and [pull request #13](https://github.com/aitorct/sarwa-take-home/pull/13) |
| Branch | `plan/012-submission` |

## Context

The app is complete: three features on iOS and Android, three languages, the mock market, 15 decision records and 12 closed plans. But the repository has no README, so GitHub opens on a file list, and a reviewer has no front door. [Plan 000, section 2](000-approach.md#2-deliverables) promises a README that covers how to run the app, the decisions, the workflow and a map of the AI setup; the design spec shown next to the finished app; and one demo recording per platform. [Section 9](000-approach.md#9-ai-setup-committed) adds `docs/ai-workflow.md`, summarized from every plan's AI notes and from those of pull requests made without a plan.

Aitor's direction for this plan, 2026-11-29:

- **The README is what the reviewer reads first,** so it has to stay short: concise text that shows the highlights at a glance, with emojis on the bullets, and never a wall of text.
- **A walkthrough video comes first,** about a minute long, showing the screens, their states, the status capsule, the long-press preview and the switch to dark mode. The iOS videos go at the top, in English and in Arabic, as **separate videos**. Android gets its own video further down.
- **Each video starts on the iPhone's home screen** and taps the app icon, so the icon and the splash screen are part of the tour.
- **The skeletons are part of the tour,** so the mock server delays some responses on cue.
- **The English video starts in light mode and switches to dark partway through,** showing both screens in each theme.
- **The iOS videos show off the native Liquid Glass controls.** A tab or a range changes by pressing the current selection until its glass lifts, then dragging it slowly to the next one.
- **A brand banner tops the README,** like the cover of the design system.
- **The highlights carry the project's seniority:** the refinements, the library choices, such as the libraries on Nitro Modules, and the design and UX choices, as a very strong summary of the project.
- **Reviewers get prompts for their own agent,** so they can question the project's plans, records and AI notes, and use its committed AI setup, rather than only read about it.

The agent proposed the composed video frame, the storyboards, and four extras: a "Things to try" box, prebuilt binaries, a reviewer's tour and an animated banner. Aitor chose all four, the composed portrait frame, a light-only Arabic video and committed recording flows.

**Size:** medium. Plan 000 sized Submission small. The three composed videos, the animated banner and the release binaries make it medium, and task 0 updates plan 000's table.

## Goal

A reviewer who opens the repository sees the brand, watches the app working on iOS in English and in Arabic, and grasps its highlights in under two minutes. They can then run it from a fresh clone, or from prebuilt binaries, in a few commands, and find every decision, plan and AI note one click away.

## Non-goals

- **New features.** Fixes are limited to what the final review finds a reviewer would see, each in its own small commit.
- **Plan 010's remaining performance work,** such as the `TICK_RATE=20` headroom run, except the one iOS detail trace it left unsettled (Decision 11).
- **Recordings on physical phones,** and store releases: the app exists only for the take-home.
- **A Spanish video.** Spanish appears in the highlights, the screenshots and the language steps.
- **Rewriting plans or records.** The README and `docs/ai-workflow.md` link them and summarize them.

## Decisions

### 1. The README is a front page, and its depth lives one click away

**Decision:** each section shows at most about six lines or one table. The Highlights section is the one exception (Decision 13). Longer material sits in `<details>` blocks or in the documents it links: plans, records, the design spec and `docs/ai-workflow.md`.

- A reviewer scans first and reads deep only where something catches their eye, so the front page sells and the linked documents prove.
- Emojis mark each highlight and section heading, which gives a scannable rhythm without extra words.
- The brief asks for how to run the app, the decisions and the workflow, and each of these is a section of its own.

**Considered:** one long README holding everything. Set aside because it buries the highlights; the repository already holds the long form.

### 2. Three videos: iOS in English, iOS in Arabic, and Android

**Decision:**

- **At the top:** the English iOS video (about 70 seconds), with the Arabic iOS video (about 35 seconds) right below it, or beside it if GitHub can render two players in a row (task 1).
- **In the Screens section:** the Android video (about 40 seconds).

- Aitor's choice. Separate videos keep each one short, and the Arabic video shows what's new without repeating the tour.
- Plan 000 promised one recording per platform. This keeps that promise and adds Arabic.

**Considered:** one video with English and Arabic side by side on the same tick. The agent proposed it. Aitor chose separate videos, which are easier to follow and to show on their own.

### 3. Each video starts on the home screen, and staged delays show the skeletons

**Decision:**

- **The opening:** each video opens on a home screen page that shows only the Markets icon, with the dock below it. The finger taps the icon, the app zooms open through the splash screen into the skeletons, and the content arrives.
- **The staging:** the app is reinstalled before each take, so its logo cache and watchlist start empty. The flows then set the mock server's `delay` switches at runtime (its [README](../apps/mock-server/README.md#changing-the-switches-while-it-runs) lists them) at moments that keep each skeleton visible: the list and logos on launch, the chart on a range switch, the week preview, and the detail's stats.

- Aitor's direction: the icon, the splash screen and the loading states are part of the product, and a warm-cache recording would skip all three.

### 4. The English video goes from light to dark, through both screens

**Decision:** the English video plays its first half in light mode. On the detail screen, the theme switches to dark live, through `xcrun simctl ui <udid> appearance dark`. The rest of the tour then shows the detail screen, Stocks and the Watchlist in dark. The Arabic video stays light, and the Android video switches too, with `cmd uimode night yes`.

- Aitor's direction: the main video shows both screens in both themes.
- Switching live, with no reload, shows that the theme follows the system as the app runs.

### 5. On iOS, tabs and ranges change by dragging their glass

**Decision:** in both iOS videos, every tab switch and range switch is a drag, not a tap. The finger presses the current tab or range and holds until the selection lifts into its glass lens. It then drags slowly to the next tab or range and lets go there. No scene is added for this: the drag replaces the taps the storyboards already have. Android keeps its taps.

- Aitor's direction. A tap barely shows the glass. Dragging lifts it and makes it visible, which shows that the tab bar and the range selector are the system's own Liquid Glass components, not imitations.
- The flows send each drag as one raw `gesture-custom` step: a press, a hold, then a slow move. The hold and the speed are tuned on the simulator until the lens lifts every time.

**Considered:** a dedicated Liquid Glass scene. Set aside by Aitor; the glass shows within the actions the tour already has.

### 6. A composed portrait frame with captions

**Decision:** each video is a portrait canvas, built as follows:

- **The phone:** the recording sits in a device frame, with the Dynamic Island and rounded corners drawn over it.
- **The caption:** a short band in the brand's type sits above the phone, one caption per scene.
- **The background:** cobalt day's tinted neutral, which cross-fades to cobalt night's navy when the app switches to dark.
- **The cards:** a title card comes first, and GitHub shows the first frame as the poster. An end card closes each video. It lists the platforms and languages and says that prices are simulated and that logos identify the companies and belong to their owners, as [plan 009's hand-off](009-brand-platform-polish.md#hand-offs-to-later-plans) asks.

- Aitor's choice among the agent's options.
- GitHub plays videos silently and never autoplays them, so the captions narrate and the poster invites the click.
- A portrait canvas keeps the phone large at the README's width, and it fills a phone's screen when played fullscreen.
- The captions say which moments play a haptic, since a video can't show one.

**Considered:** the raw recording with only title and end cards. Simpler, and the UI shows a little larger, but nothing explains the gestures or the states.

### 7. Committed flows drive the recordings, and the compositing stays outside the repository

**Decision:**

- **The flows:** one Argent flow per video in `.argent/demo/`, with a short README. Each flow resets the market, reinstalls the app, records, taps through the storyboard with paced waits, sets the switches and the theme through scripts, and stops the recording.
- **Outside the repository:** the compositing (captions, frame, cards and encoding) runs on ffmpeg in the agent's scratchpad, and the plan's Outcome describes it.

- Aitor's choice. A reviewer can see that the videos are reproducible, and retakes cost one command.
- The flows reuse plan 010's market scripts. They live outside `.argent/e2e/`, so `pnpm e2e` is unchanged.
- The takes run on **release builds**, as plan 010's flows do, so the videos show the app as it ships, with no development overlays.
- The status bar is fixed at 9:41 with full signal and battery, through `xcrun simctl status_bar` and Android's demo mode.
- Argent's `showTouches` draws the touch markers, and its watermark is turned off for the takes.

**Considered:**

- **Driving the takes with ad hoc Argent calls:** set aside because the pacing would change from take to take.
- **Committing the compositing tool too:** set aside because it's one-off media tooling, outside what the team maintains.

### 8. The videos are GitHub attachments

**Decision:** the finished videos are uploaded with `gh pr comment <n> --attach`, which gives `user-attachments` URLs. The README embeds those URLs, and GitHub renders each as an inline player. Each video is H.264, encoded in two passes to stay under GitHub's video limit: 10 MB on a free plan, 100 MB on a paid one ([GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files)).

- Only an attachment renders as a player in a README. An MP4 committed to the repository shows as a link.
- In a private repository, attachments are visible to everyone with access, which includes the reviewers.

**Considered:** GIFs. Set aside because a minute of GIF is too large and too low in quality.

### 9. An animated banner, made in the design system

**Decision:**

- **The design:** a new Banner card in the [Markets design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU). It is a wide take on the cover card: the mark, "Markets", one line about the app, and three live rows whose prices roll their digits, in light and dark.
- **The exports:** static PNGs and looping animated PNGs, in `docs/design/exports/brand/`.
- **On GitHub:** a `<picture>` element shows the banner in GitHub's theme, and the still banner is served where the viewer prefers reduced motion, if GitHub honors that query (task 1).

- Aitor's choice. The rows ticking at the top say "live" before a word is read.
- The design system stays the source of every visual, as plan 002 set. With the submission, the design reaches its v1, as [plan 000, section 4.2](000-approach.md#42-from-spec-to-code) defines.

**Considered:** a still banner only. Simpler, and it stays as the reduced-motion fallback.

### 10. Prebuilt binaries on a `v1.0.0` release

**Decision:** after the merge, and on Aitor's word, release builds from `main` are attached to a GitHub release `v1.0.0`:

- an iOS simulator build, zipped from `expo run:ios --configuration Release`;
- an Android APK, from `expo run:android --variant release`.

The README's "Run it" section offers them as the quick path: start `pnpm server`, then `xcrun simctl install booted Markets.app` or `adb install markets.apk`.

- A reviewer can try the app in minutes, without a native build. Release builds already read the mock server on port 4000, which plan 010 confirmed.
- The tag marks the delivered version of the app and of the design, which is v1.

**Considered:** an EAS build or TestFlight. Set aside because the app is never distributed, and both need accounts the reviewers don't have.

### 11. The final review runs as a reviewer would

**Decision:**

- **Fresh clone:** the quick start is followed word for word from a fresh clone, on both platforms.
- **Links:** every relative link and anchor in the Markdown files is checked by a script.
- **Performance:** plan 010's one open row, the iOS detail trace, is re-run, and its result goes into the table, whatever it is.
- **Reviews:** before anything is recorded, three subagents review in parallel. The `product-manager` and `product-designer` subagents take the README draft, `docs/ai-workflow.md`, the storyboards and a composed test frame. The `staff-engineer` subagent checks the technical claims. `/code-review` and the `standards-reviewer` subagent review the final diff.
- **For Aitor:** the repository's description and topics are suggested for Aitor to set, and the design artifacts are shared before reviewers open their links.

### 12. Prompts a reviewer can give their own agent

**Decision:** the README's "Working with AI" section ends with a short box of copy-paste prompts, five to seven of them. A reviewer runs them in Claude Code, or any agent, in their clone. `docs/ai-workflow.md` keeps a longer list. The prompts come in two kinds:

- **Question the project,** using only what's committed:
  - "Read the AI notes in each plan's Outcome. Where was the AI wrong, and how was each mistake caught?"
  - "Which decisions did Aitor challenge or overrule, and what changed? Cite the plans."
  - "Trace one live price from `apps/mock-server` to a Stocks row: which files does it pass through, and where is it validated?"
  - "Check the README's highlights against the code and the records. Is anything overstated?"
- **Use the setup:**
  - "Use the `staff-engineer` subagent to challenge record 0002 against current sources."
  - "Use the `standards-reviewer` subagent on pull request #9's diff." This needs `gh`.
  - "With the server and the app running, use the `verify-on-device` skill to check the detail screen in Arabic on the iOS simulator." This needs Argent and a simulator.

Why this works:

- Aitor's idea. The brief wants to see how the work was done with AI, and the strongest proof is a setup that answers a stranger's questions from a fresh clone.
- Each prompt names its own evidence, so the answers stay checkable.
- Inviting scrutiny shows confidence in the work.
- Each prompt says what it needs. Most need nothing beyond the clone; two need `gh`, or Argent and a simulator.

**Considered:** a `/tour` project skill that walks a reviewer through the repository. Set aside: prompts show the existing setup at work, and a tour skill would be one more thing to maintain.

### 13. The highlights are a strong summary of the project, and every claim is checkable

**Decision:** the Highlights section is the README's core, so it runs longer than the other sections. It has four groups, each a few one-line bullets:

- **Product and design:** native chrome, UX choices, the connection, the languages and accessibility.
- **Engineering:** render isolation, exact money, charts, the library choices with their reasons, boundaries, and the mock market.
- **Refined on evidence:** decisions that changed during the build, and why.
- **Proof:** tests, flows, performance and the process.

Each bullet links to the record or plan behind it. The draft is in Design › README.

- Aitor's direction: the summary should show seniority, through the refinements, the library choices and the design and UX choices, not only the feature list.
- Each bullet names a mechanism and its reason, such as "a tick re-renders one row" or "the leaders change only past a margin and a hold". That signals judgment, where adjectives would not.
- Before the README is approved, the `staff-engineer` subagent checks every technical claim against the code, the records and the measured numbers, so nothing is overstated.

**Considered:** eight flat bullets, one per feature area, which was the agent's first outline. Set aside because they list what the app does but hide how it was built and why.

## Design

### README

The README's sections, top to bottom:

````
<picture> animated banner, light and dark; still under reduced motion
One line: Live stocks, a chart for every range, and a watchlist. Native on iOS and Android.
Badges: Expo SDK 58 · React Native 0.88 · TypeScript strict · iOS 26+ · Android · EN · ES · AR
[iOS · English video]   [iOS · Arabic video]
By the numbers: 13 plans · 15 decision records · 13 pull requests · N tests · 4 end-to-end flows · 3 languages

## ✨ Highlights            four groups of one-line bullets: product and design, engineering, refined on evidence, proof (below)
## 📱 Screens               table: design spec / app / Arabic × 4 screens, then the Android video
## 🚀 Run it                prerequisites · 3 commands · prebuilt binaries · 🎛 Things to try
                            <details> Spanish and Arabic · more commands · troubleshooting
## 🧭 Decisions             one table: decision · why · record, about 10 rows
## 🏗 How it fits            a Mermaid diagram: mock server → MarketStream → QuoteStore → rows; Query, Zustand + MMKV
## 🤖 Working with AI        the loop in one line · a map of the AI setup · 💬 prompts to try · link to docs/ai-workflow.md
## ✅ Quality                tests, lint boundaries, 4 flows on release builds · <details> performance table
## 🗺 Where to look          2 minutes · 10 minutes · deep dive
<details> 📁 Repository layout
````

**Highlights,** in four groups of one-line bullets. Each claim links to its record or plan and is checked against the code and the measured numbers (Decision 13). This is the draft that task 2 starts from:

**🎨 Product and design**

- 🧭 **Native on each platform:** the system's Liquid Glass tabs and segmented control on iOS 26, and Material 3's large flexible app bar and connected button group on Android, through two local Jetpack Compose modules.
- 🌊 **A calm list and an expressive detail screen:** rows update in place without flashing, and the detail screen carries the motion, with rolling digits, a range morph, and a scrub with haptics.
- 📶 **Honest about the connection:** one quiet status capsule, driven by the stream's health; stale prices are marked; and the app never asks the user to retry.
- 🌍 **English, Español, العربية:** Arabic right to left with Western digits, a layout that follows the app's language, and descriptions the server sends in that language.
- ♿ **Accessible by default:** a sign and an arrow beside every color, AA contrast in both themes, 44-point targets, and the chart as one adjustable element for screen readers.

**⚙️ Engineering**

- ⚡ **A tick re-renders one row:** quotes live in a store outside React, split per asset into slices and read through `useSyncExternalStore`, and only the rows on screen subscribe.
- 🧮 **Money stays exact:** prices travel as decimal strings and are computed with big.js, negatives get a true minus sign, and FormatJS supplies the `Intl` features Hermes lacks on iOS.
- 📈 **Charts on Skia:** Victory Native 43; every range resampled to 240 points that keep the high and the low; the morph and the scrub run on the UI thread.
- 🧩 **A current stack on the New Architecture:** Expo SDK 58, React Native 0.88, React 19 with the React Compiler, Reanimated 4 and worklets, MMKV and Unistyles 3 on Nitro Modules, Pulsar haptics fired from worklets, and Legend List v3.
- 🧱 **Boundaries that hold:** Zod contracts shared by the app and the server, strict TypeScript, typed translation keys, and module boundaries and right-to-left rules enforced by lint.
- 🛰 **A mock that behaves like a market:** a seeded, deterministic market with irregular ticks, a versioned socket protocol, and switches for every failure.

**🔁 Refined on evidence**

- **The chart stays still, and ticks move the header,** as finance apps do.
- **Rows stopped flashing on ticks,** so the list reads calmly.
- **Watching moved from a star on each row to a swipe,** which leaves dense rows with fewer targets.
- **Connection banners became one capsule,** so the connection is explained in one place.
- **The Biggest moves leaders change only past a margin and a hold,** so the tiles never flicker.

**✅ Proof**

- About 1,100 tests, four Argent flows that pass twice in a row on release builds of both platforms, and performance measured against plan 000's goals.
- The design spec came before the code; 13 plans and 15 records; and every pull request was reviewed by subagents and checked on device.

**Things to try,** while the app runs: `pnpm market disconnect`; a stall and its recovery; `pnpm market switches '{"fail":["history:1W"]}'`; a delayed list with a pull to refresh; `TICK_RATE=5 pnpm server`; and `markets://gallery` on a development build.

**Where to look:**

- **2 minutes:** the videos and the highlights.
- **10 minutes:** [plan 000](000-approach.md), one plan end to end, such as [007](007-stock-detail.md) with [pull request #8](https://github.com/aitorct/sarwa-take-home/pull/8), and `docs/ai-workflow.md`.
- **Deep dive:** the records, the design spec, `CLAUDE.md` and `.claude/`.

**Hand-offs received:**

| From | What | Where it lands |
|---|---|---|
| 001 | The README and `docs/ai-workflow.md` from the AI notes | README, `docs/ai-workflow.md` |
| 002 | The README links the design artifacts | Screens and Where to look |
| 004 | The run path: `pnpm server`, then `pnpm ios` or `pnpm android`; `pnpm dev` later | Run it |
| 006 | The profiles summarized | Quality › performance |
| 009 | The spec next to the app; v1 as the design delivered; prices simulated and logos owned by their companies, in the README and each video's caption; which checks ran on the simulator and the emulator, and what phones would add | Screens, end cards, Quality |
| 010 | The QA and performance table, and how to run the flows | Quality |
| 011 | "Try it in Arabic" steps; Arabic screenshots beside the English ones; the Arabic copy written and reviewed by the agent | Run it › details, Screens, Highlights' link |
| #13 | Its AI notes in `docs/ai-workflow.md` | `docs/ai-workflow.md` |

### Videos

All three run on release builds, with a fixed status bar and no watermark. Each starts from a fresh install with the market reset. The devices are the spare ones, so the main devices keep their development builds:

- "iPhone 18 Pro (A)" for English;
- "iPhone 18 Pro (B)", with Arabic as its system language, for Arabic, so its home screen mirrors too;
- Pixel_10_Pro_A for Android.

On iOS, every tab and range switch is a drag of the glass, as Decision 5 sets. The storyboards mark each one with "drag".

**iOS, English, about 70 seconds:**

| # | Scene | Theme | Caption |
|---|---|---|---|
| 0 | Title card, the poster | Light | Markets |
| 1 | Home screen, tap the icon; the splash screen; skeletons on Stocks; rows and the Biggest moves card arrive, logos fade in, prices tick | Light | Live prices, streamed over a WebSocket |
| 2 | Scroll: the large title folds into the glass bar | Light | Native iOS 26 chrome |
| 3 | Drag the tab bar's glass from Stocks to the Watchlist, which is empty; drag it back | Light | Every state designed |
| 4 | Swipe Microsoft; the star pops | Light | Swipe to watch, with a haptic |
| 5 | Long-press Nvidia; the menu's week preview loads | Light | Long-press to preview the week |
| 6 | Open Apple: the price rolls, the chart shimmers then draws; drag the range selector's glass from 1D to 1W, then to 1Y, and each morphs; scrub | Light | Every range morphs; scrub to any moment |
| 7 | Star Apple from the header | Light | Watch from anywhere |
| 8 | Switch to dark on the detail screen; scroll to the stats and About | Dark | Dark mode, following the system |
| 9 | Back to Stocks | Dark | |
| 10 | Drag the tab bar's glass to the Watchlist: Apple and Microsoft; unwatch Microsoft, and the rows close up | Dark | A watchlist saved on the device |
| 11 | The market goes down: the capsule, stale marks; then back to live | Dark | Honest about the connection |
| 12 | End card | Dark | Prices simulated · logos belong to their owners |

**iOS, Arabic, about 35 seconds, light,** from scene 0, the title card "Markets · بالعربية":

1. The Arabic home screen and the splash screen, then the right-to-left list with Western digits.
2. The swipe, mirrored.
3. The week preview.
4. The detail screen with Arabic labels: the chart keeps time flowing left to right, a drag of the range selector's glass, and a scrub with the time chip in Arabic.
5. About in Arabic, from the server.
6. A drag of the tab bar's glass to the Watchlist, in the mirrored direction, and the capsule in Arabic.
7. The end card.

**Android, English, about 40 seconds, from light to dark:**

1. The launcher and the splash screen, then the skeletons.
2. The large flexible app bar collapsing.
3. Swipe to watch, and the menu anchored to its row.
4. The connected button group, the morph and the scrub.
5. The switch to dark.
6. The Watchlist.
7. The connection message in a snackbar.
8. The end card.

**Production:**

1. Each take is recorded at the simulator's resolution with touch markers on.
2. One HTML template renders the cards, the caption bands, the device frame and the backgrounds to PNGs in headless Chrome. Chrome shapes the Arabic text, which Pillow here can't, since it lacks raqm.
3. ffmpeg composes the canvas, crossfades between scenes, trims dead time, and encodes in two passes.
4. Aitor reviews each cut before it's uploaded.

### Banner

1. Add a Banner card to the design system and read its files first, as plan 002 set.
2. Export the still PNGs in light and dark at 2x, as the other cards are.
3. Capture the animation's frames from the card in headless Chrome, and assemble them with ffmpeg into looping animated PNGs, kept under 2 MB each.
4. Add the banner to `docs/design/README.md`'s exports list, and say there that the design is now v1.

### `docs/ai-workflow.md`

About two screens long, in the AI notes' voice, which names Aitor and the agent in the third person and credits each challenge:

- **How the work ran:** the loop, with numbers: plans, subagent reviews, findings and pull requests.
- **What was delegated and what was decided:** the agent drafts and checks; Aitor decides, with the turning points.
- **Where the AI was wrong, and how it was caught:** eight to ten short stories drawn from the plans' AI notes and pull request #13, each with its link.
- **What the setup taught:** the rules, skills and hooks that came from those mistakes.
- **Prompts to try:** the README's prompts and more, each with what it needs.

## Tasks

0. Save this plan as `plans/012-submission.md` with status Accepted, update its row in `plans/README.md`, and change plan 000's size for 012 to M: `docs(plans): add 012-submission`.
1. Open a draft pull request. Upload a 5-second composed test clip and the banner's draft to it, then check on github.com, on desktop and phone widths and in both themes:
   - the bare attachment URL against a `<video>` tag;
   - whether two players can sit side by side;
   - the portrait player's size;
   - `<picture>` with the theme and reduced-motion queries;
   - the animated PNG.

   Record the results in the plan's Outcome. No commit.
2. Write the README draft with placeholders for its media, and `docs/ai-workflow.md`: `docs: add the README` and `docs: add the AI workflow summary`.
3. Reviews, in parallel:
   - `product-manager` on the README against the brief and the hand-offs;
   - `product-designer` on the README's hierarchy, the storyboards and a composed test frame;
   - `staff-engineer` on every technical claim in the highlights and the decisions table, against the code, the records and the measured numbers.

   Aitor decides on the findings, then the agent applies them in their own commits.
4. The banner card, its exports and the design README: `docs(design): add the banner`.
5. The demo devices, release builds and flows in `.argent/demo/`, with their scripts and README: `chore(demo): add the flows that record the demo videos`.
6. Record and compose the three videos. Aitor reviews each cut, then they're uploaded to the pull request.
7. The README's screenshots from the release builds, in `docs/screenshots/012-submission/`: `docs(screenshots): add the README's screens`.
8. Re-run plan 010's iOS detail trace, and add the result to the README's performance table.
9. Finish the README with the banner, the videos, the screenshots and the numbers: `docs: add the media to the README`.
10. The final review:
    - the fresh clone on both platforms;
    - the link check;
    - `CLAUDE.md`'s layout and commands, and the testing rule, for `.argent/demo/`;
    - each README prompt, run by a fresh general-purpose subagent with no prior context, whose answer must cite the right files; prompts that miss are reworded;
    - `/code-review` and `standards-reviewer` side by side.

    Fixes go in their own commits.
11. Close the plan with its Outcome and AI notes, set its status to Done, and update `plans/README.md`. Then finish the pull request.
12. After the merge, on Aitor's word:
    - build the release binaries from `main` and publish the `v1.0.0` release;
    - Aitor sets the repository's description and topics, and shares the design artifacts.

## Acceptance criteria

- **The banner:** GitHub shows it in its current theme, light or dark. Its rows tick, and it holds still where reduced motion is preferred, if GitHub supports that query.
- **The videos:**
  - The English and Arabic iOS videos play inline at the top, and the Android video plays in Screens.
  - Each starts on the home screen, taps the icon, and shows the splash screen and the skeletons before the content.
  - Each ends on the end card, with the note on simulated prices and logos.
  - Each fits GitHub's limit for videos.
- **The glass:** in both iOS videos, every tab and range switch lifts the selection's glass lens and drags it slowly to the next item.
- **The English video** shows Stocks and the detail screen in light and in dark, with the switch made live, and includes the capsule, the week preview, swipe to watch, the range morph, scrubbing and the Watchlist's removal.
- **Highlights:** every claim links to its evidence, and the staff engineer finds none overstated.
- **Readability:** each README section other than Highlights shows at most about six lines or one table outside `<details>`. The product manager confirms that the README answers the brief's three asks: how to run, the decisions, and the workflow and tools.
- **Running it:** from a fresh clone, the quick start runs the app on the iOS simulator and the Android emulator. The `v1.0.0` binaries install and run against `pnpm server`.
- **Links:** every relative link and anchor in the repository's Markdown resolves.
- **The AI workflow summary:** `docs/ai-workflow.md` covers every plan's AI notes and pull request #13's, in the third person, crediting each challenge.
- **The flows:** each flow in `.argent/demo/` replays and produces its raw recording.
- **The prompts:** each README prompt that needs only the clone, given to a fresh agent, answers from the right plans, records or code, and cites them.
- **Performance:** the README's table has no open row.
- **Commands:** `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

## Verification

| Criterion | How |
|---|---|
| Banner, videos, layout | Viewed on github.com on the pull request's branch, at desktop and phone widths, in light and dark, with screenshots of each in the pull request |
| Video content | Each cut reviewed frame by frame by the agent against its storyboard, then by Aitor |
| Fresh clone | A new clone in the scratchpad: `nvm use`, `pnpm install`, `pnpm server`, then `pnpm ios` and `pnpm android` on the main devices |
| Binaries | Installed on a freshly erased simulator and a wiped emulator, then run against `pnpm server` |
| Links | A script that resolves every relative link and heading anchor in the Markdown files |
| Flows | `argent e2e run .argent/demo/<flow>.yaml` on each demo device |
| Prompts | Each one given to a fresh general-purpose subagent; its answer checked against the files it should cite |
| Reviews | The subagents' findings with Aitor's answers in the plan's Outcome; `/code-review` and `standards-reviewer` in the pull request |

## Risks

| Risk | Mitigation |
|---|---|
| GitHub strips a `<video>` tag or shows a portrait player too tall | Task 1 checks the rendering before anything is composed. If needed, the players stack, or the canvas changes aspect |
| A video goes over 10 MB | Two-pass encoding at a target bitrate; then 30 fps or 720 pixels wide; or 100 MB if the account is on a paid plan |
| An Argent flow can't start from the home screen or record through a raw `tool:` step | The home screen part runs as direct Argent calls, and the flow covers the app. The finding goes in the Outcome |
| A synthesized drag doesn't lift the glass lens | The hold and the speed are tuned on the simulator first. If the lens still doesn't lift, the agent stops and shows Aitor, who can drag in the simulator by hand while Argent records |
| Ticking prices make cuts visible | Each video is one continuous take where possible, with short crossfades where it isn't |
| Arabic as the system language changes the simulator | A dedicated simulator, "(B)", with its own home screen |
| An animated PNG is large or doesn't animate on GitHub | Task 1 checks it; the still banner is the fallback |
| The binaries need an Apple silicon Mac with an iOS 26 or later simulator, and an emulator with a matching ABI | The README says so beside the download, and building from source stays the main path |
| Logos are third-party marks | Each end card and the README carry plan 009's note |

## Outcome

To be filled in when the plan closes.

### AI notes

To be filled in when the plan closes.
