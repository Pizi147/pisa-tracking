# Critique Rubric

Ten heuristics, scored 0/1/2. This is the detail behind `/claude-frontforge:critique` —
what separates a 1 from a 2, with concrete examples, so scoring is repeatable instead of
vibes-based.

Adapted for product/app UI specifically (not marketing) from usability heuristics
(Nielsen) and the craft standard in `principles.md` and `anti-patterns.md`.

---

## 1. Visual hierarchy

- **0** — Everything is roughly the same weight; no clear entry point.
- **1** — One thing is bigger/bolder, but secondary and tertiary content compete at the
  same level (three things all trying to be "the second most important").
- **2** — A first-time viewer's eye lands on the right thing first, second, third,
  without being told. Size, weight, color, and position all agree on the ranking.

## 2. Cognitive load

- **0** — Everything relevant to every task is visible at once (settings pages that are
  20 unrelated toggles in one flat list; forms that ask for everything up front).
- **1** — Grouped, but the user still has to hold several unrelated things in mind to
  complete one task.
- **2** — Progressive disclosure: the user sees what the current step needs, nothing
  else. Advanced/rare options are one click away, not on the main surface.

## 3. Information architecture

- **0** — Grouping follows the database schema or the order features were built, not
  how a user thinks about the domain.
- **1** — Sensible top-level grouping, but items within a group are inconsistently
  categorized (e.g. "Notifications" contains both delivery preferences and an unrelated
  security toggle).
- **2** — A user could predict which section something lives in before opening the app.

## 4. Feedback & affordance

- **0** — Clickable things don't look clickable, or vice versa. Actions have no
  observable result (did that save? did anything happen?).
- **1** — Primary actions give feedback; secondary/destructive ones are silent, or
  feedback is present but easy to miss (a toast that appears and vanishes off-screen).
- **2** — Every interactive element signals interactivity (hover/focus states per
  `principles.md`), and every action confirms what happened — success, failure, or
  in-progress — without the user having to guess.

## 5. Error prevention & recovery

- **0** — Destructive actions execute immediately with no confirmation. Errors say
  "Something went wrong" with no path forward.
- **1** — Confirmations exist for the obviously dangerous actions, but errors are
  generic or don't explain what to do next.
- **2** — Destructive/irreversible actions are confirmed (or undoable, which is
  better than confirmed). Error messages state what happened, in the user's terms, and
  what to do about it.

## 6. Consistency

- **0** — The same action (e.g. "Save") looks or behaves differently in different
  places on the same surface.
- **1** — Mostly consistent, with a few components clearly built at different times by
  different logic (spacing, radius, or button height drift — cross-check
  `/claude-frontforge:audit` for the mechanical version of this check).
- **2** — One visual and interaction vocabulary throughout. A user who learns one
  control has learned all instances of it.

## 7. Accessibility posture

- **0** — Missing labels, unreachable by keyboard, focus not visible, contrast fails on
  body text.
- **1** — Technically passes automated checks (`/claude-frontforge:audit` a11y rules)
  but the experience is awkward — focus order jumps around, or a screen reader user
  would hit a wall on one specific flow.
- **2** — Passes automated checks AND the keyboard/screen-reader path through the
  actual task makes sense, not just each element in isolation.

## 8. Efficiency for repeat use

- **0** — Every use costs the same attention as the first use. No shortcuts, no
  memory of prior choices, no sensible defaults.
- **1** — Some concessions to repeat users (remembered filters, recent items) but the
  core flow is still full-length every time.
- **2** — The interface gets out of an expert's way: keyboard shortcuts for frequent
  actions, defaults set from prior behavior, bulk actions available where volume
  warrants it.

## 9. Empty / edge / error states

- **0** — Only the happy-path (populated, mid-range data) state was designed. Zero
  items, one item, and thousands of items are unhandled or broken.
- **1** — An empty state exists, but it's a generic "No data" — doesn't teach the user
  what to do next or why the space is empty.
- **2** — Zero/one/many are all designed. The empty state actively orients the user
  (what goes here, how to add the first one).

## 10. Anti-pattern check

Cross-reference `references/anti-patterns.md`. Any confirmed match is at minimum a P1;
matches from the **absolute bans** list are P0 regardless of how small they look,
because they're a rewrite, not a tweak.

- **0** — One or more absolute-ban matches present.
- **1** — No absolute-ban matches, but one or more product-specific tells present
  without a stated reason.
- **2** — Clean, or every flagged pattern has a deliberate justification.

---

## Scoring

Sum the ten heuristic scores (0–20), scale to /100 (`score = sum * 5`). The number is a
comparison tool across runs of the same surface, not an absolute quality certificate —
two 68s can have very different problem profiles. Lead with the P0/P1 list; the score
is the summary, not the finding.

## Severity mapping

- **P0** — Heuristic score of 0 on any axis, OR any absolute-ban anti-pattern match.
  Blocks shipping.
- **P1** — Heuristic score of 1 on Feedback, Error Prevention, Consistency, or
  Accessibility (the four heuristics most likely to actually break a user's task).
  Should fix before shipping, negotiable timing.
- **P2** — Heuristic score of 1 on the remaining axes, or minor deviations noted during
  review that don't map cleanly to a heuristic. Polish backlog.
