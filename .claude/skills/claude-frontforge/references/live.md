# Live Iteration — Scope and Rationale

`/claude-frontforge:live` gives a screenshot → propose → edit-source → re-screenshot
loop, built entirely on the `claude-in-chrome` tools already available in Claude Code.
This file documents what it deliberately does *not* do, and why.

## What a full live-injection engine would look like

The more ambitious version of this feature (seen in some other design skills) runs a
small local server, injects a script into the running page, lets a user click an
element in the browser to select it, generates several candidate DOM patches, applies
them live in the page without touching source, and only commits the chosen one to a
file once confirmed. It typically needs:

- A persistent local server process and session/state store.
- Browser-side injection scripts and an event-validation layer.
- A "manual edit" buffer to reconcile hand-edits a user makes in devtools mid-session
  with the agent's own pending patch.
- Framework-specific adapters (e.g. one for Svelte/SvelteKit component boundaries)
  so a DOM patch can be mapped back to the source that produced it.

That's a legitimate architecture, but it's a multi-week subsystem, not something to
approximate in an afternoon without real testing infrastructure. Shipping a thin,
untested imitation of it would be worse than not having the feature — broken tooling
erodes trust faster than a narrower but reliable one.

## What Frontforge does instead

Skip the DOM-injection layer entirely and use the primitives Claude Code already has:

- **See the real state** — `navigate` + `computer` (screenshot) against the user's own
  dev server, exactly as a human would check their work.
- **Understand the real structure** — `read_page` / `get_page_text` /
  `javascript_tool` to inspect the live DOM/computed styles when needed.
- **Change the real thing** — every variant is a real Edit to the real source file.
  Nothing is "previewed" in a way that could vanish or diverge from source; what's on
  screen after a reload is exactly what's in the file.
- **Verify, don't assume** — reload and re-screenshot after every change instead of
  describing what should have happened.

The tradeoff: no live element-picking in the browser, no multi-variant DOM preview
before committing to source, no framework-source-mapping magic. In exchange: nothing
about the loop can silently drift from the actual codebase, and it works with zero
additional infrastructure — any project with a dev server and the browser tools
already has everything `/live` needs.

## When this isn't enough

If a project genuinely needs real-time collaborative browser-based design iteration
(multiple people, persistent sessions, non-technical stakeholders picking elements
themselves), that's a different, larger tool than this skill is scoped to provide.
Say so plainly rather than stretching `/live` to cover it.
