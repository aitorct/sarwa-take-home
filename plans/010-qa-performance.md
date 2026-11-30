# 010: QA and performance

| | |
|---|---|
| Status | Done |
| Date | 2026-11-29 |
| Scope | The four core journeys as committed Argent QA flows on both platforms; one pass against the performance goals on the final build; the fixes they turn up that a reviewer would see; Try again's first tap and visible logos ahead of the prefetch; three of plan 007's unwritten tests |
| Depends on | [000 Approach](000-approach.md), [006 Markets list](006-markets-list.md), [007 Stock detail](007-stock-detail.md), [008 Watchlist](008-watchlist.md), [009 Brand and platform polish](009-brand-platform-polish.md) |
| Branch | `plan/010-qa-performance` |

## Context

Plans 003 to 009 built the app and checked each change on the iPhone 18 Pro simulator and the Pixel_10_Pro emulator, by hand with Argent. Two parts of [plan 000](000-approach.md) still need their own pass before submission:

- **The core journeys as replayable flows** ([section 8](000-approach.md#8-quality-and-verification)): the [testing record](../docs/decisions/0008-testing.md) chose Argent QA flows for end-to-end tests, committed to the repository and run on both platforms. None exists yet.
- **The performance goals** ([section 8.1](000-approach.md#81-performance-goals)): plans 006 to 009 each profiled what they changed, so the baselines exist, but no pass has checked the finished app against every goal.

Plan 000 sizes this plan S, and it stays S: the flows cover the four journeys, the performance pass reuses the `perf-check` skill and the recorded baselines, fixes are limited to what a reviewer would see, and the two fixes and three tests Aitor added from earlier plans' leftovers are each one small commit. Plan 011 then writes the README from this plan's results.

This plan builds against:

- **The journeys** in plan 000, section 8, and the goals in section 8.1.
- **The records:** [0008](../docs/decisions/0008-testing.md) for the flows, [0001](../docs/decisions/0001-lists.md)'s Validation for the scroll baselines, and [0010](../docs/decisions/0010-market-api.md) with the mock server's [README](../apps/mock-server/README.md) for the switches the flows set.
- **The skills:** Argent's `argent-qa-e2e` and `argent-create-e2e` for the flows, the project's `perf-check` for the checks and `verify-on-device` for the setup.
- **The hand-offs addressed to this plan** by plans 004 to 009, each triaged in Design › Hand-offs received.
- **Aitor's decisions while this plan was drafted, 2026-11-29:**
  - the flows live in `.argent/e2e/`, run by `pnpm e2e` (Decision 1);
  - the flows reach server states through the switches on the server at 4000, and the release builds read a server on 4001 that this session owns, so neither Metro nor Aitor's server restarts (Decisions 4 and 7);
  - two small fixes from plan 009's leftovers join the plan: the ignored first tap on a newly shown Try again, and visible logos loading ahead of the prefetch (Decisions 9 and 10);
  - three of plan 007's unwritten tests are written, and the two that would measure motion frames stay out (Decision 11).

## Goal

Four committed flows, one per core journey, each passing twice in a row on the iOS simulator and the Android emulator from one command, and a dated table of the app's results against each performance goal, ready for plan 011's README. Try again answers its first tap, and the logos on screen no longer wait for the prefetch.

## Non-goals

- **The pass on physical phones** in [`motion.md`, section 6.2](../docs/design/motion.md#62-what-a-pass-on-phones-adds): haptics felt, a ProMotion display, a mid-range Android phone and VoiceOver.
- **Plan 000's nice-to-haves,** CI on pull requests included. Record 0008's "Revisit when" already names CI as the point to weigh the flows against Maestro.
- **Flows beyond the four journeys,** such as every state in `ux-foundations.md`. The earlier plans' device checks cover those states, and `verify-on-device` reaches each through the mock server's switches.
- **New performance work.** A goal that isn't met gets a fix only if a reviewer would see it; otherwise it's recorded with its reason.
- **Visual snapshots in the flows.** Every screen carries live prices, so the flows check structure and text, and the pull request's screenshots show the screens.

## Decisions

### 1. One standalone flow per journey, in Argent's default folder

**Decision:** four YAML flows in `.argent/e2e/`, each one journey, each starting with `launch:` and independent of the others:

| Flow | Journey |
|---|---|
| `qa-stocks-live` | Stocks loads with the Biggest moves card, and prices change within a few seconds |
| `qa-detail-ranges` | Open a stock, switch through every range, and scrub the chart |
| `qa-watchlist-star` | Star a stock from the list, see it on the detail screen and in the Watchlist, and unstar it there with the removal |
| `qa-market-reconnect` | Lose the market, see the capsule on iOS or the snackbar on Android, then bring it back and see prices resume |

- `.argent/e2e/` is where Argent's recorder writes and where `argent e2e run <name>` looks, so a flow runs by name with no path, and the whole folder runs as one batch.
- One YAML serves both platforms wherever the labels match, so a change to a journey is made once. A platform that needs its own steps gets its own file with a `requires:` block, never an acceptance check inside a `when:`.
- Each flow restores what it changed, so it passes the second time with no manual reset, as `argent-qa-e2e` requires.
- `pnpm e2e` runs the folder: `argent e2e run .argent/e2e`, with `--platform ios` or `--platform android`, and `--device` when more than one device of that platform is booted. A short `README.md` in the folder says how to run them.

**Considered:** one suite whose flows hand state to each other, which `argent-qa-e2e` rules out, since a failure early on would hide every later journey; a folder under `apps/mobile/`, which Argent's tools would reach only by path; and Maestro, which record 0008 set aside.

### 2. Flows select by label, in English

**Decision:** the flows find elements by the accessibility labels and visible text in the English catalogs, such as the row's "Apple Inc., AAPL" and "Past week", and by the few test IDs the app already has, such as `stale-mark` and `detail-title`. No test ID is added unless a target has no accessible handle, as the testing rule asks. They run in English, the devices' baseline.

- A flow that fails on a label also flags a change in what screen readers hear, so the flows double as an accessibility check, and plan 006 handed off rows found by label.
- A row's label is anchored to its start, such as `'^Apple Inc\.'`, since a Biggest moves tile for the same stock leads with "Biggest rise".

**Considered:** test IDs on every target, stable across languages, which would add code only the flows read and miss a label regression; and running the flows in Spanish too, which doubles every run for no new journey.

### 3. A price change is proven by the last digit's parity

**Decision:** "prices change" is checked on one large stock's row: its spoken value is awaited showing a price whose last digit is even, then one whose last digit is odd, each within 5 seconds. A price that never changes can satisfy only one of the two, so both passing proves at least one tick reached the screen. Journey 4 uses the same check for prices resuming.

- The largest stocks tick about every 0.4 seconds, and the last cent moves on almost every tick, so a live price passes in a second or two.
- If the runner's tree doesn't expose a row's value on a platform, the check reads the detail screen's header label, which carries the price, instead.

**Considered:** a screenshot diff, which live prices make nondeterministic; comparing two readings, which Argent's YAML can't do, since it has no variables; and tailing the socket, which proves the server sends prices, not that the screen shows them.

### 4. The flows reach server states through the mock server's control routes

**Decision:** small `script:` steps call the routes `pnpm market` uses, `PUT /dev/switches` and `POST /dev/disconnect`, on `http://localhost:4000`:

- every flow starts with `market-reset.mjs`, so a run that failed halfway can't leave a switch on for the next;
- journey 4 runs `market-down.mjs`, which sets `{"fail":["*"]}` and drops every socket, then `market-reset.mjs` to bring the market back.

The scripts live in `.argent/e2e/scripts/`, with no dependencies, and read `MARKET_URL` for another port.

- The server keeps running, so Metro and Aitor's own server stay untouched, and the states are the ones plan 009's review reached the same way: every row stale, "Reconnecting…", then "Can't reach the market" after 10 seconds.
- This answers plan 004's hand-off: flows set switches through the market's control routes and reset them at the end.

**Considered:** stopping and starting the server, which would stop a process Aitor started and drop every other session's sockets; and calling `pnpm market` from the script, which needs the repository's pinned Node on the tool-server's path.

### 5. Journey 3 starts from the stock unstarred

**Decision:** `qa-watchlist-star` uses one stock, Microsoft. Its setup opens the stock's detail screen and, only if the header star reads "Remove from Watchlist", taps it, then checks "Add to Watchlist" before the journey starts. The journey ends with the stock removed, which is also the baseline, so the next run starts clean. Other watched stocks are left as they are.

**Considered:** clearing the whole watchlist, which needs either many steps or a test-only reset in the app.

### 6. The scrub is checked while the finger holds

**Decision:** the scrub is a press, a 400 ms hold and a drag across the chart, with the release as a separate step. Between them, the flow checks that the context label shows the matched point's time instead of the period, then, after the release, that the period is back. If Argent can't keep a touch down across two steps, the flow checks the label after the release only, and the plan records that the scrub's in-gesture behavior rests on plan 007's recorded checks.

### 7. The performance pass reuses the skill and the recorded baselines

**Decision:** one pass on the final build, with each check run as `perf-check` describes and compared with the result an earlier plan recorded, never re-derived. The release builds read a session-owned server on port 4001, built with `EXPO_PUBLIC_API_URL`, so the headroom run can restart it with `TICK_RATE=20` without touching Aitor's server on 4000. Afterward the development builds are installed again and reopened on Metro.

| Goal | Check | Build | Baseline |
|---|---|---|---|
| Live list | Ticks at rest, `perf-check` section 2: each tick renders only the changed rows, never `StockList` or `StocksScreen` | Development, both | Plan 006's profile |
| Animations | Ten flings through Stocks with the native profiler; on iOS, hangs | Release, both | Record 0001: 2 and 1 late frames with logos at `19585ca`; plan 006's no hangs on iOS |
| The detail screen | `perf-check`'s detail checks: ticks at rest on 1D, a scrub and range switches on development builds; six switches and a 5-second scrub on release builds | Both | Plan 007: no hangs on iOS; on Android no more late frames than Stocks' baseline |
| Startup | Three Android cold starts with `am start -W`; one launch with `DELAY=list:5000`, recorded, showing the skeletons with no wait on the splash | Release, Android | Plan 006: 131 to 148 ms; plan 008: 89 to 132 ms |
| Memory | 20 minutes of live prices on Stocks, `dumpsys meminfo` sampled each minute | Release, Android | The quote and chart bounds' unit tests |
| Headroom | The ten flings and 30 seconds at rest with `TICK_RATE=20` | Release, Android | The same build's flings at the normal rate |

- **Memory's goal:** after the first five minutes, total PSS and the Java and native heaps stay within 5% of their level at minute five, with no steady climb.
- **Headroom's goal:** late frames within the normal rate's count plus 2, plan 009's limit, and no blank rows in a recording.
- **The formatting cost** stands from plan 007: `chart/prepare.ts` is unchanged since, and plan 009 changed only the minus sign's character in `lib/format`.

**Considered:** re-deriving each baseline on today's build, which doubles the release runs for numbers the plans already hold; and restarting Aitor's server with the higher tick rate, which interrupts Aitor's session.

### 8. Fixes only for what a reviewer would see

**Decision:** a flow or a check that fails gets a fix in its own commit when a reviewer running the app would see the problem, followed by the same check again. Anything else is recorded in the Outcome with its reason and the plan it would belong to.

### 9. Try again answers its first tap

**Decision:** plan 009 reproduced the ignored first tap on a newly shown Try again with Argent's taps on the simulator, and left open whether a real tap shows it. A reviewer who opens the app before starting the server meets Try again first, so Aitor clicks it once on the simulator, on the detail screen's error and on Stocks' error with `FAIL=list` at launch. If the click is ignored, the agent finds the cause and fixes it, with a test where the cause can be reproduced in one. If the click works, the Outcome records the effect as Argent's alone.

### 10. Visible logos load ahead of the prefetch

**Decision:** the list's logo prefetch no longer delays the logos on screen. Plan 009 found that with `DELAY=logos:3000` and cleared caches, the visible logos were still gray 7.5 seconds after launch, behind the list's 40 prefetches. The fix starts from measuring why, on both platforms: the order of the requests, and the limits each platform's image library sets on concurrent downloads. The likely fix is that `useLogoPrefetch` waits until the rows and tiles on screen have loaded or failed their logos, so their own requests never queue behind it.

- **The goal:** with cleared caches and `DELAY=logos:3000`, the logos on screen are opaque no later than in the same launch with the prefetch turned off, a temporary edit that isn't committed, and rows below the fold still load from the cache once the prefetch has run.
- On the local server a logo arrives in milliseconds, so the effect shows on a slow network. The fix matters for a real one and costs one hook.

**Considered:** raising the prefetcher's concurrency, which expo-image doesn't expose; and prefetching only the rows below the fold, whose requests would still share the downloader with the visible ones.

### 11. Three of plan 007's unwritten tests are written

**Decision:** three tests that need no frame measurement:

- "Last updated" with a date when the price is from another day, in Spanish;
- `?fail=chart` leaving the chart in place outside development builds;
- the iOS preview's 1W change equal to the detail screen's on 1W, for the same history and live price, since both compute `changeRatio` from the week's first point, in `preview/weekLine.ts` and `header/rangeChange.ts`.

The frame test for `useChartMotion` and the Android star's scale peak stay out: Reanimated's Jest mock ends every timing at once, as the testing rule says, so they could check only outcomes the existing tests already cover. Plan 007's device recordings measured both.

## Design

### Files

```
.argent/e2e/
  README.md                 How to run the flows, what each covers, and what they expect: the server on 4000, development builds in English
  qa-stocks-live.yaml
  qa-detail-ranges.yaml
  qa-watchlist-star.yaml
  qa-market-reconnect.yaml
  scripts/
    market.mjs              Calls the control routes, with MARKET_URL
    market-reset.mjs        Every switch off
    market-down.mjs         fail: ["*"], then every socket dropped
package.json                "e2e": "argent e2e run .argent/e2e"
apps/mobile/src/features/markets/useLogoPrefetch.ts   Waits for the logos on screen (Decision 10)
apps/mobile/src/features/asset-detail/__tests__/      Plan 007's three tests (Decision 11)
```

Try again's fix, if one is needed, lands where the cause is.

### The flows' contracts

Each flow starts with `market-reset.mjs`, then `launch: com.aitorct.markets`. Every screen change is followed by the destination's identity check, then `await: { idle: true }`.

**`qa-stocks-live`**

| Row | Action | Evidence |
|---|---|---|
| Stocks loads | Launch | The title "Stocks", the heading "Biggest moves, past 24 hours", and a row's label visible |
| The card | Inspect | The "Biggest rise" and "Biggest fall" tiles visible |
| Logos | Inspect | The first row's `logo-<id>-image` visible |
| Prices change | Wait | The first row's value shows an even last digit, then an odd one, each within 5 seconds (Decision 3) |
| Live | Inspect | No `stale-mark` |

**`qa-detail-ranges`**

| Row | Action | Evidence |
|---|---|---|
| Opened | Tap Apple's row | `detail-title` and "Past 24 hours" visible, Stocks' title hidden |
| Each range | Tap 1W, 1M, 3M, 1Y, 5Y, then 1D | Each one's period visible, such as "Past week", and the previous one hidden |
| Scrub | Press, hold 400 ms, drag | While held, the period hidden and the context label showing a time (Decision 6) |
| Released | Release | The period visible again |
| Back | Back | Stocks' title visible |

**`qa-watchlist-star`**

| Row | Action | Evidence |
|---|---|---|
| Baseline | Open Microsoft; tap the star only if it reads "Remove from Watchlist" | "Add to Watchlist" visible |
| Star from the list | Back, then swipe Microsoft's row to watch | The row's value ends ", on your Watchlist" |
| On the detail screen | Open Microsoft | "Remove from Watchlist" visible |
| In the Watchlist | The Watchlist tab | Microsoft's row visible |
| Unstar there | Swipe the row to remove | The row hidden, in a scroll view that renders every row, so the absence covers the whole list |
| Back in Stocks | The Stocks tab | Microsoft's row value without ", on your Watchlist" |

**`qa-market-reconnect`**

| Row | Action | Evidence |
|---|---|---|
| Live | Launch | A row visible, no `stale-mark` |
| Market lost | `market-down.mjs` | "Reconnecting" visible, then "Can't reach the market" within 15 seconds; `stale-mark` visible |
| Market back | `market-reset.mjs` | "Can't reach the market" and `stale-mark` hidden within 15 seconds |
| Prices resume | Wait | The parity check of Decision 3 |

On iOS the messages show in the capsule and on Android in the snackbar, with the same strings from `common:capsule`, so one file serves both if their trees agree.

### Running them

```sh
pnpm market reset              # optional; each flow resets first anyway
pnpm e2e --platform ios        # every flow on the booted iOS simulator
pnpm e2e --platform android
./node_modules/.bin/argent e2e run qa-detail-ranges --platform ios   # one flow
```

They need the mock server on 4000, Metro, and a development build of this checkout on the device, in English. A run prints each failure and its screen, and exits non-zero.

### Hand-offs received

| From | Item | Where it lands |
|---|---|---|
| 004 | Flows set switches through the market's control routes and reset them at the end | Decision 4 |
| 005 | The time to parse and apply a frame with every asset held, as a baseline | Not measured on its own. The headroom run holds every asset at 20 times the tick rate, which answers the risk behind it: whether validating each frame leaves the JavaScript thread room |
| 005 | Journey 4 may read the gallery's Live data section | Not needed: the capsule and the snackbar carry the strings the flow checks |
| 006 | The cold start as the startup baseline; the flows find rows by label | Decisions 7 and 2 |
| 006 | The test fakes in the release bundle, unreachable there | Not done: they're unreachable, and bundle size is outside plan 000's goals |
| 007 | Journey 2 from its checks | `qa-detail-ranges` |
| 007 | The detail screen's profile as a baseline | Decision 7 |
| 007 | The preview's 1W change equaling the detail's | A unit test, Decision 11 |
| 007 | React Native Skia's "SurfaceTexture is not attached" log on Android | Counted in `logcat` during the pass; fixed only if the app causes it, otherwise recorded as the library's |
| 007, 009 | The tests plan 007 listed and didn't write | Three written, two left out, Decision 11. Plan 008 added the header to the same-commit test, and listed none of its own |
| 008 | Journey 3 with the removal | `qa-watchlist-star` |
| 008 | The frame-checking script for regression checks | Not done: the flow checks the removal's outcome, and the frames stay a check by hand with `removal-frames.py` |
| 008 | A force quit, a hidden starred stock, `FAIL=history:1W` | Not done: states outside the four journeys |
| 009 | The flows cover the card, the logos, the bar title and Android's app bar | `qa-stocks-live` and `qa-detail-ranges` check the card, a logo, `detail-title` and each screen's title |
| 009 | The card's menus | Not done: outside the four journeys; plan 009's review covered them |
| 009 | The logo scroll profile and the app bar's release frames as baselines | The flings in Decision 7 run with logos and the app bar, so their result is the new baseline |
| 009 | Haptic counts and the Android 12 fallback presets | Not done: no Android 12 image, and haptics belong with the phone pass |
| 009 | The logo dissolve's timing | Not done: a motion measurement for a quiet host, outside this pass |
| 009 | Visible logos queuing behind the prefetch | Decision 10 |
| 009 | The ignored first tap on a newly shown Try again | Decision 9 |
| 009 | Blank Skia canvases and stuck ripples, once on a loaded emulator | Watched for in the flows' runs; fixed if they reproduce |
| 009 | One black frame before the splash when started from the shell | Not done: starting from the icon shows none, as a reviewer's tap does |

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 011 | The README's QA and performance section from this plan's summary table, and how to run the flows; plan 009's README items, already in its hand-offs |

## Tasks

Each one conventional commit unless it says otherwise.

0. Save this plan as `plans/010-qa-performance.md` with status Accepted, and update its row in `plans/README.md`: `docs(plans): add 010-qa-performance`.
1. The market scripts and `qa-stocks-live`, recorded on iOS, replayed on Android, two passes on each: `test(e2e): add the Stocks flow`. **Checkpoint:** Aitor reviews the flow and both platforms' passes before the next three are written.
2. `qa-detail-ranges`: `test(e2e): add the stock detail flow`.
3. `qa-watchlist-star`: `test(e2e): add the Watchlist flow`.
4. `qa-market-reconnect`: `test(e2e): add the reconnect flow`.
5. `pnpm e2e` and the folder's README, then the whole folder twice on each platform: `chore(e2e): run the flows with pnpm e2e`.
6. Plan 007's three tests: `test(asset-detail): cover the date in Spanish, the chart's failure and the week's change`.
7. Try again's first tap. **Checkpoint:** Aitor clicks it once on the simulator in each state; then the fix, `fix(…): answer the first tap on Try again`, or the result recorded.
8. Visible logos ahead of the prefetch: the measurement on both platforms, then `fix(markets): load the visible logos before the prefetch`.
9. The performance pass, from development builds to release builds, with the development builds reinstalled at the end; the results in the Outcome and the flings in record 0001's Validation: `docs(plans): record the performance pass`. **Checkpoint:** Aitor reviews the summary table.
10. The fixes the flows and the pass turn up, each in its own commit, then the affected check again.
11. `CLAUDE.md`'s commands and the flows, the testing rule's end-to-end line, and the `verify-on-device` and `perf-check` skills: `docs: update the guide for plan 010`.
12. The screenshots in `docs/screenshots/010-qa-performance/`, `/code-review` and the `standards-reviewer` subagent in parallel, then the Outcome and AI notes: `docs(plans): close 010-qa-performance`.

## Acceptance criteria

- `pnpm e2e --platform ios` and `pnpm e2e --platform android` each pass all four flows twice in a row, the first run with fresh Argent services for that device, with no manual reset between them.
- Each flow's first step after its reset script is `launch:`; every screen change has an identity check and an idle wait; no target uses coordinates unless it has no label, and each such exception is listed in the Outcome.
- After a run, passing or failing at any step, the next run starts from every switch off, and the server's switches are off at the end of a passing run.
- Each contract row in Design maps to an executed check in its flow.
- The performance table has a row per goal, each with its date, commit, build, device and OS version, its result against the baseline, and whether the goal was met.
- Every fix has its own commit, and the check that found it passes afterward.
- Try again answers Aitor's first click on the simulator, on the detail screen and on Stocks, or the Outcome records that a real click already worked.
- With cleared caches and `DELAY=logos:3000`, the logos on screen are opaque no later than with the prefetch turned off, on both platforms, and a row scrolled into view afterward loads its logo from the cache.
- The three tests of Decision 11 pass, and each fails when the behavior it covers is broken.
- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
- Both devices end on development builds connected to Metro, in light, English and the default text size, with every switch off.

## Verification

| Criterion | How |
|---|---|
| Flows | `e2e-execute` for each flow's two passes while authoring; then `pnpm e2e` twice per platform, after `stop-all-simulator-servers` scoped to that device |
| Baseline restore | A run stopped halfway through `qa-market-reconnect`, then a full run of the folder |
| Performance | The `perf-check` skill's steps, with Decision 7's goals |
| Try again | Aitor's click on the simulator, on a cold deep link with `fail: ["*"]` and on Stocks with `FAIL=list` at launch, each after the switches reset; then the same with Argent's tap on both platforms |
| Logos | The gallery's Logo section clears the caches; `DELAY=logos:3000`; recordings of the launch with and without the prefetch, timed from the list's arrival to the last visible logo's dissolve; development logs of each load's cache type for a row scrolled into view |
| Tests | Each new test run once against the behavior broken by hand, a temporary edit that isn't committed |
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root |
| Logs | `debugger-log-registry` after the flows' runs on development builds: nothing from the app at `warn` or `error` |

## Risks

| Risk | Mitigation |
|---|---|
| Argent's runner reads a different tree from `describe`, so a label found live may not resolve on replay | Each flow is replayed in full twice per platform before it's committed; on iOS, selectors use labels and IDs, never roles copied from `describe` |
| Live prices make text checks timing-dependent | The parity check allows 5 seconds for what takes about one; no check reads an exact price |
| The emulator runs slower under load, so a timing that passes on iOS fails on Android | Each flow passes twice on each platform, the first with fresh services; waits use explicit timeouts, not fixed sleeps |
| A failed run leaves the server failing every request, and Aitor's own session with it | Every flow resets the switches first, and the task ends with `pnpm market reset` |
| The release builds replace the development builds Aitor uses | The development builds are reinstalled and reopened on Metro at the end, as `perf-check` section 1 describes, and both devices are checked before the plan closes |
| Emulator frame times reflect the Mac's load | Each release comparison runs in one session, with the spare devices stopped, as plan 009 did |
| A later prefetch could leave rows below the fold loading from the network as they scroll in | The prefetch waits only for the logos on screen, with a time limit, and the criterion checks a row scrolled into view afterward |

## Outcome

The four core journeys are committed Argent flows in `.argent/e2e/`, and `pnpm e2e` runs them. On release builds of both platforms, the whole folder passed twice in a row on each device, the first run on fresh Argent services. The performance pass checked the release builds against plan 000's goals, reusing the baselines the earlier plans recorded. Aitor wrapped the plan up after the flows and the release checks, so part of the planned scope is left for later, as listed below. The checks ran on the iPhone 18 Pro simulator (iOS 27.2) and the Pixel_10_Pro emulator (Android 17, API 37).

- **The flows:** `qa-stocks-live`, `qa-detail-ranges`, `qa-watchlist-star` and `qa-market-reconnect`, each standalone, with the folder's [README](../.argent/e2e/README.md).
- **The market scripts:** `market.mjs`, `market-reset.mjs` and `market-down.mjs` in `.argent/e2e/scripts/`, calling the control routes `pnpm market` uses.
- **`pnpm e2e`** in the root `package.json`, with its row in `CLAUDE.md`'s commands and the testing rule's end-to-end line.

The differences from the plan, and why:

- **The flows run on release builds.** Aitor asked for the flows to check the production app rather than the development build. The release builds read the default server on port 4000, as a reviewer's release run does, so Decision 7's session-owned server on 4001 isn't used: the flows' scripts can only reach the server through the tool-server's environment, which the command line doesn't set. The flows were written on development builds and pass there too.
- **A price change is read from what each platform's runner sees.** On iOS the runner reads the native view tree, where a row's text is its label and its rendered price, with no spoken value. On Android a row is one element whose description joins the label and the spoken value. So each parity check matches the price followed by a space or a comma, under a selector anchored to the row's label, `^Apple Inc\., AAPL`. Argent's live recorder has no regular expressions, so these checks were recorded as plain text waits and converted afterward, then proved by the two-pass gate. With the market stalled, the check failed after 5 seconds, so it catches a frozen price.
- **Journey 1 drops "no `stale-mark`".** A `hidden` check with no `visible` first passes for a typo too; journey 4 checks the stale mark appearing and clearing.
- **Each range is matched by one pattern per range,** such as `^(1W|1 week)$`: the iOS runner reads the segment's text, Android its spoken label.
- **The scrub's check runs while the finger holds,** as Decision 6 planned: a press, a hold and a drag with no release keeps the finger down on both platforms, and the header's label then starts with the matched time. Journey 2 ends there, since the back control differs between the platforms.
- **Journey 3 starts on Microsoft's detail screen,** where the star's "Add Microsoft Corp. to Watchlist" is a positive baseline, and taps the selected Stocks tab to return to the list. Two Argent behaviors shaped it:
  - a `swipe:` anchored on the row's label didn't commit, while one anchored on the row's logo, `logo-MSFT-image` within the row, did;
  - on iOS, the first swipe after Argent's services restart didn't commit, so the flow's first touch is a tap.
- **The Watchlist is identified by its content:** Microsoft's row with its star, which the detail screen lacks, and no Biggest moves card, which rules out Stocks. Android leaves empty views such as `watchlist-top` out of its tree. Design's claim that the removal's `hidden` check covers the whole list was wrong: Argent's `hidden` means no match on screen, and the check proves that the row which was on screen left.
- **The screens never hold still,** with ticking prices, so each flow's idle waits report that they didn't settle. An echo before each says so, and every later step waits on a label.
- **Try again needed no fix (Decision 9).** With the list failing at launch and then restored, Aitor's first click on the iOS simulator's Try again loaded the list. Argent's near-instant tap is what gets lost: on a development build, a tap on a row right after launch was missed 2 times in 20 with Argent's tap and a 10 ms press, and never with a 90 ms press or on the release build, 0 in 12. Plan 009's finding also came from Argent's taps.
- **Left out when Aitor wrapped the plan up:**
  - plan 007's three tests (Decision 11);
  - visible logos ahead of the prefetch (Decision 10);
  - the `TICK_RATE=20` headroom run, and with it the answer to plan 005's frame cost;
  - the development builds' React-commit checks: ticks at rest on Stocks and the detail screen's commits;
  - the launch with the list delayed;
  - React Native Skia's "SurfaceTexture is not attached" count;
  - the logs check on development builds, which the release builds don't support;
  - `/code-review` and the `standards-reviewer` subagent, which Aitor judged unnecessary for a plan that adds flows already proven on both platforms, and the screenshots for the pull request.

  The README's performance section can cite the table below as it stands; the items above are for a later pass if one is planned.

### QA flows

Each cell is the whole folder, run with `pnpm e2e` on the release builds from `23b24ca`, on 2026-11-29.

| Device | Pass 1, fresh Argent services | Pass 2 |
|---|---|---|
| iPhone 18 Pro, iOS 27.2 | 4 of 4, 2 min 12 s | 4 of 4, 2 min 4 s |
| Pixel_10_Pro, API 37 | 4 of 4, 3 min 15 s | 4 of 4, 2 min 46 s |

Every warning in those runs was an idle wait on a live screen. Each flow also passed twice on each platform's development build while it was written. `qa-watchlist-star` passed once more on each platform with Microsoft already starred, to run its setup branch.

### Performance

On 2026-11-29, on the release builds from `23b24ca`, with the Mac's load average between 5 and 9 while another session ran.

| Goal | Check | Result | Baseline | Met |
|---|---|---|---|---|
| Startup | Three Android cold starts, `am start -W` | 112, 129 and 122 ms | 131 to 148 ms (plan 006), 89 to 132 ms (plan 008) | Yes |
| Animations, Android | Ten flings through Stocks, native profiler | 1 late frame, 25 ms, the main thread waiting | 2 and 1 late frames with logos (record 0001, plan 009) | Yes |
| Animations, iOS | The same flings, Instruments | No hangs during the flings | No hangs (plan 006) | Yes |
| The detail screen, Android | Open Apple, six range switches, a 5-second scrub | 2 late frames, 19 and 37 ms | No more than Stocks' 2 (plan 007) | Yes |
| The detail screen, iOS | The same, in the trace after the flings | One "severe hang" reported from the scrub to the trace's end, 20 s, while the app answered a range switch at once afterward | No hangs (plan 007) | Not settled |
| Memory, Android | Live prices on Stocks, `dumpsys meminfo` each minute, stopped after 4 minutes when Aitor wrapped up | Total PSS 310 MB at launch, then 325, 326, 330 and 325 MB; Java heap 23 to 31 MB; native heap 131 to 139 MB: level after the first minute, with no climb | The quote and chart bounds' unit tests | Stable over 4 minutes; the planned 20-minute session wasn't run |
| Live list, headroom | Ticks at rest; `TICK_RATE=20` | Not run | Plans 006 and 009 | Not run |

The formatting cost stands from plan 007, since `chart/prepare.ts` is unchanged.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` pass: 825 app tests, 133 mock server tests and 71 `contracts` tests, unchanged, since this plan adds no app code |
| Flows | The two-pass gate on release builds of both platforms, above |
| Baseline restore | Every flow resets the switches first; after the runs, the server's switches were all off |
| Try again | Aitor's first click on the iOS release build loaded the list |
| Devices | Development builds reinstalled on both, reconnected to Metro, in light, English and the default text size, with every switch off |
| Not checked | The items left out above, and physical phones, as `motion.md` section 6.2 lists |

### AI notes

- **How the plan ran:**
  - **The kickoff.** An agent wrote the kickoff from Aitor's direction to keep plan 010 to the basics and start wrapping the project up. The kickoff set the scope, the triage of the hand-offs, the open questions and the checkpoints.
  - **The draft.** The agent drafted the plan in plan mode and brought Aitor four questions, each with a recommendation. Aitor accepted three recommendations: the flows in `.argent/e2e/` with `pnpm e2e`; the server's switches for journey 4 with a session-owned server for the release builds; and three of plan 007's tests. For the small fixes, the agent recommended only Try again's first tap and leaving the logo prefetch out, since a local server hides the queue; Aitor chose both.
  - **The checkpoint.** Aitor reviewed the first flow on both platforms and asked for the other three in the same style.
  - **The flows on release builds.** Aitor asked for the flows to run on the production app rather than the development build. The agent agreed, rebuilt both devices in release, and changed the plan's 4001 server to the default 4000, since the flows' scripts can't reach another port.
  - **Speed and the wrap-up.** After about an hour, Aitor asked to speed things up; the agent proposed release-only checks, a shorter memory session and one reinstall at the end. Aitor confirmed the Try again click, said the review round wasn't needed for a plan that adds proven flows, and then asked to wrap the plan up, so the items listed above were left out.
- **Agents and tools:** the `write-plan` skill for the plan; Argent's `argent-qa-e2e` and `argent-create-e2e` for the flows, with its recorder, runner, native view search and profilers; the `perf-check` and `verify-on-device` skills for the checks. No subagent reviewed the plan or the diff, as the kickoff and Aitor decided.
- **What the agent proposed that held:** the parity check for prices, which a stalled market showed fails when prices freeze; the scripts calling the control routes directly; one cross-platform file per journey, with patterns where the platforms' trees differ; and measuring the dropped taps by press length before attributing them to the app.
- **AI mistakes caught:**
  - The plan assumed the release builds could read a separate server, which the flows' scripts can't reach; the move to release builds showed it.
  - The plan's Watchlist claim that a `hidden` check covers rows off screen was wrong, as Argent's selectors only judge what's on screen.
  - An echo first said the detail screen's idle wait would warn, which the first replay contradicted; the echo was corrected.
  - The first Watchlist setup swiped Microsoft's row to clear a star, which failed as the first gesture after Argent's services restarted; the agent reproduced it in isolation and moved the setup to the detail screen's star.
