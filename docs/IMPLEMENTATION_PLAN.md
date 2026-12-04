# Implementation plan: Nosey Block v1

Full design: decisions from the /grill-me session. This file tracks the stages; delete it when every stage is complete.

## Stage 1: Scaffold, tooling and settings
**Goal**: Buildable, lintable plugin skeleton with a settings tab that saves (no hiding yet).
**Success Criteria**: `npm ci && npm run lint && npm run build` pass; plugin loads in a vault; an invalid delimiter shows a Notice and reverts.
**Tests**: Manual (no automated tests by decision).
**Status**: Complete (lint/build verified; in-app load check is part of the final manual run)

## Stage 2: Matcher, editor masking and CSS
**Goal**: Shared `||…||` matcher; CM6 extension masks spans in Live Preview/Source; masking styles.
**Success Criteria**: Live Preview hides delimiters, Source shows them; cursor/selection/Cmd+A reveal only while focused; code and math untouched; `||||` and cross-line spans ignored; method changes apply instantly; clicking masked text reveals it (decides whether the capture-phase fallback guard is needed).
**Tests**: Manual checklist.
**Status**: Complete (lint/build and matcher sanity-checked; in-app checks pending, including click-to-cursor)

## Stage 3: Reading view
**Goal**: Post-processor wraps spans (including across formatting/links) and click-to-toggle.
**Success Criteria**: Spans across bold/links hidden; hidden link reveals on first click, opens on second; middle-click and hover preview blocked while hidden; `<br>` cut; code/math/tables untouched; embeds, hover preview, Canvas, PDF export masked.
**Tests**: Manual checklist.
**Status**: Complete (lint/build and DOM wrapping sanity-checked in jsdom; in-app checks pending)

## Stage 4: Reveal-all, live settings, popouts, unload
**Goal**: Toggle reveal all (command + ribbon), settings apply to open views, popout windows, clean unload.
**Success Criteria**: Starts hidden after reload; ribbon icon tracks state; turning reveal-all off re-hides individual reveals; settings apply without reopening notes; popouts behave the same; disabling the plugin restores raw `||`.
**Tests**: Manual checklist.
**Status**: Complete (lint/build verified; in-app checks pending)

## Stage 5: Docs and submission readiness
**Goal**: README, CLAUDE.md (architecture, verified internals, manual checklist), lint clean.
**Success Criteria**: Lint clean with sentence case; README documents usage, settings and known gaps.
**Tests**: Manual checklist run end to end.
**Status**: Complete

## Remaining before deleting this file
Run the in-app manual checklist in CLAUDE.md ("Testing"). Stages 1–4 were verified with lint, build and scratch checks of the matcher and Reading-view DOM wrapping, but not inside Obsidian. Delete this file once that run passes.
