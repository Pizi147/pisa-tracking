# Anti-Patterns — The "Looks AI-Made" Catalog

Frontforge's scope is product UI: dashboards, admin panels, SaaS tools, settings, data
surfaces. This file is the negative space of `principles.md` — concrete, catalogued
tells that make an interface read as generated rather than crafted, so they can be
matched and refused on sight instead of rediscovered project by project.

---

## The product test

Not "would someone say AI made this" — familiarity is a feature in product UI, not a
flaw. The test is narrower: **would someone fluent in the category's best tools (Linear,
Notion, Raycast, Stripe, Figma) sit down and trust this screen, or pause at the first
control that behaves slightly wrong?**

Product UI's failure mode isn't blandness — it's strangeness without purpose:
over-decorated buttons, invented affordances for solved problems, motion that doesn't
track a state change, a settings page that's just an unstructured list. The bar is
earned familiarity. The interface should disappear into the task.

---

## Absolute bans

Match-and-refuse. If you're about to write one of these, stop and rebuild the element
with different structure — don't tone it down, remove it.

- **Side-stripe borders.** A colored `border-left`/`border-right` thicker than 1px used
  as an accent on cards, list rows, callouts, or alerts. Rewrite with a full border,
  a background tint, a leading icon, or nothing.
- **Gradient text.** `background-clip: text` with a gradient fill on headings or
  numbers. Decorative, never meaningful in product UI — use a solid color; carry
  emphasis with weight or size instead.
- **Glassmorphism as a default surface treatment.** Frosted blur on cards/panels
  applied because it looks premium, not because a surface genuinely floats over
  moving content. Rare and purposeful, or not at all.
- **The hero-metric stat card.** Big number + small label + trend arrow + a gradient
  icon badge in a rounded square, repeated for every KPI. It's the single most common
  "SaaS dashboard" cliché — differentiate metric cards by what the number actually
  needs (sparkline, comparison, threshold, nothing).
- **Identical card grids for dissimilar content.** Same-sized cards with icon + heading
  + one line of text, used for settings, features, and empty states alike. If the
  content differs in kind, the layout should too.
- **Spinner in the middle of content.** A centered spinner replacing a data area while
  it loads. Use a skeleton shaped like the content that's coming, not a generic loader.
- **Modal as the first idea.** Reaching for a modal before checking whether an inline
  panel, a drawer, or progressive disclosure solves it with less interruption. Modals
  are for things that must block the task; most things don't.
- **Reinvented standard affordances.** Custom scrollbars, non-native checkbox/radio
  shapes that don't read as checkbox/radio, or bespoke dropdown behavior that violates
  keyboard/click conventions users already know. Novelty here is a tax on the user, not
  a delight.
- **Text that overflows its container.** Long labels, badge text, or table headers that
  clip or wrap awkwardly at narrower breakpoints. The viewport is part of the design —
  test real content lengths, not lorem ipsum.

---

## Category-reflex check

Run this at two altitudes on any screen you're about to ship. The second altitude
catches what the first one misses.

- **First-order:** could someone guess the layout from the category alone ("admin
  dashboard" → sidebar, top stat-card row, table below, no other information)? If yes,
  you reached for the training-data default instead of designing for what this
  specific product's users actually need to see first.
- **Second-order:** having avoided the obvious layout, is the replacement still from a
  small, predictable set ("not stat cards → then it must be a big chart" / "not a
  sidebar → then it must be a command palette")? The first reflex was avoided; the
  second wasn't. Ground the decision in this product's actual primary task, not in
  "what dashboards that aren't boring tend to do."

---

## Product-specific tells

These are narrower and more diagnosable than the bans above — patterns to notice and
justify, not automatically forbidden, because occasionally they're the right call.

- **"Welcome back, {name}!" on an empty dashboard.** A greeting standing in for content
  the user actually needs. If the dashboard has nothing to show yet, design the empty
  state to teach the interface — don't paper over it with a greeting.
- **A badge on every status, including "neutral" or "default."** Badges should mark
  what needs attention. A badge on every row (including the boring ones) has the same
  effect as no badges at all.
- **A tooltip explaining every icon.** If an icon needs a tooltip to be understood, the
  icon isn't doing its job — add a label instead of a crutch.
- **Colored avatar-initial circles for every entity, including single-user contexts.**
  A pattern borrowed from multi-user collaboration tools, applied even when there's
  only ever one identity to show.
- **Notification bell with a static dot regardless of state.** Decorative rather than
  informational — the affordance should reflect real unread state or not exist.
- **Settings as one long undifferentiated list.** Twenty toggles in visual order of
  creation instead of grouped by what they affect. Group by mental model, not by
  implementation order.
- **Inconsistent component vocabulary across screens.** The "Save" button looks
  different on two different screens. One of them is wrong — audit for this
  specifically (see `/claude-frontforge:audit`).
- **Decorative motion that doesn't track a state change.** Page-load choreography,
  bouncing icons, idle pulsing — motion in product UI should mean something (loading,
  success, error, focus), not perform.

---

## Self-check before shipping a screen

- Would a Linear/Notion/Raycast/Stripe user trust this, or pause at something?
- Did I reach for the first-order reflex for this category? The second-order one?
- Is every stat card, badge, and icon earning its place, or is it scaffolding?
- Does every interactive element have hover, focus, active, disabled — and, where
  relevant, loading and error?
- If I removed the motion, would anything communicate less? If not, the motion was
  decoration.
