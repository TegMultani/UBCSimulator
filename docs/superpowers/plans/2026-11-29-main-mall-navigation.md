# Main Mall Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Navigate to three existing Main Mall landmarks using traceable UBC geographic data.

**Architecture:** Extend the pinned Python extraction pipeline with entrance records and a validated outdoor route graph. A pure JavaScript router supplies shared navigation state to the existing Three.js loop and canvas maps; HTML buttons provide accessible destination selection.

**Tech Stack:** Existing vanilla JavaScript, Three.js, Python/Shapely; Node built-in test runner for routing tests.

**Spec:** `docs/superpowers/specs/2026-11-29-main-mall-navigation-design.md`

## Global Constraints

- Use UBC revision `885732d332a20a59143f655c83fb15e1367ebe4d`; preserve 430 by 450 metre bounds and offline behavior.
- Only KLIB, IBLC, and CLCK. Preserve free roaming and existing visual style.
- No invented paths, unverified public-entry claims, or accessibility claims.
- User review is required before implementation; this document is planning only.

## Review Focus

- Disconnected or vertically separated paths must not become shortcuts (Task 1).
- Missing, restricted, or inconsistent entrances must produce unavailable guidance (Task 1).
- Players off the network must not receive a connector through obstacles (Task 2).
- Near a destination across a wall must not trigger arrival (Task 2).
- Long names, large text, and modal input must not obscure controls or move the player (Task 3).

### Task 1: Traceable destinations and route graph

**Files:** Modify `data/extract.py`, `data/README.md`, `dist/campus.json`; create `data/navigation.py`, `tests/test_navigation_data.py`.

**Interfaces:** `build_navigation(source, bounds, transform)` returns `{sourceRevision, destinations, nodes, edges}`. Destinations contain `{id, buildingId, name, sourceEntranceId, surveyedPoint, approachPoint, status}`; points are `[x,z]` metres. Nodes contain `{id, point}`; edges contain `{from, to, length, sourceRouteId}`. Preserve approved pedestrian access and elevation metadata in extraction inputs; sanitize source records to geographic fields only.

- [ ] Inspect raw routes around all three mapped Main entrances; retain feature IDs, pedestrian access, stairs and endpoint elevations. Confirm any tolerance against measured source discrepancies and record it in data documentation.
- [ ] Write failing Python tests: stable building IDs match surveyed entrance coordinates; coordinate conversion round-trips within 0.1 m; inaccessible/indoor lines excluded; disconnected and grade-separated lines stay disconnected; missing entrances yield unavailable destinations; every edge traces to source geometry and avoids building interiors and water.
- [ ] Run `python -m unittest discover -s tests -p 'test_*.py'` and confirm failures before implementation.
- [ ] Implement deterministic extraction and topology. Use documented exterior approaches, preserving surveyed points separately. Stop for review if the source cannot support one of the three destinations.
- [ ] Regenerate `dist/campus.json` using the pinned source; rerun tests, verify deterministic output, and document provenance plus connectivity findings.
- [ ] Commit only this task's files after checks pass.

### Task 2: Route calculation and navigation state

**Files:** Create `dist/navigation.js`, `tests/navigation.test.mjs`; modify `dist/game.js` and, if needed to share collision geometry, `dist/landscape.js`.

**Interfaces:** `createNavigator(campus, segmentAllowed)` returns `select(destinationId, position)`, `update(position)`, `clear()`, and `getState()`. State is `{status, destinationId, points, remainingMetres}`; status is `idle`, `routing`, `arrived`, or `unavailable`. `segmentAllowed(a,b)` checks the entire segment against playable bounds and scene obstacles. `points` is an ordered array of `[x,z]`.

- [ ] Write failing tests for shortest mapped distance, disconnected graphs, unknown destination, safe off-network attachment, obstructed connectors, wall-separated proximity, deviation/recalculation, cancellation, and stable arrival behavior. Use tiny synthetic geometries plus the shipped dataset for all three real destinations.
- [ ] Run `node --experimental-default-type=module --test tests/navigation.test.mjs` and confirm expected failures.
- [ ] Implement shortest-path routing and obstacle-checked attachment without changing the surveyed network. Choose and document gameplay arrival/deviation tolerances separately from survey precision. Return unavailable rather than guessing a connector.
- [ ] Wire navigation updates into walking mode; pause movement while dialogs are open, clear held input reliably, and reset guidance when returning to overview.
- [ ] Run the routing tests and real-data spawn-to-destination and destination-pair checks; verify distance is route length, not direct distance.
- [ ] Commit the verified routing changes.

### Task 3: Destination map and walking guidance

**Files:** Modify `dist/index.html`, `dist/style.css`, `dist/map.js`, `dist/game.js`, and `README.md`; create screenshots under `docs/verification/main-mall-navigation/`.

**Interfaces:** Extend `drawMap(canvas,campus,player,yaw,full,navigationState)` with an optional final argument. Use the same map transform for rendering and marker selection; expose named HTML buttons over the full map with matching destination-list buttons so canvas hit testing is not the only access method.

- [ ] Read applicable Impeccable refinement guidance before editing. Preserve incumbent typography, palette and map layout; fit a compact three-destination list and guidance row without nested cards.
- [ ] Add marker/list selection, clear-route action, approximate distance, exterior-arrival status, and unavailable-route recovery. Keep route color legible against the basemap and provide non-color status text.
- [ ] Draw the same ordered route in the minimap and full map. Update distance during walking without excessive screen-reader announcements.
- [ ] Run all data/routing tests. Serve locally and walk all three routes; exercise destination switching, deviation, cancellation, map close/reopen, and unavailable-route recovery.
- [ ] Inspect desktop and phone layouts, long destination names, 200% text, keyboard-only navigation, touch controls and available themes. Save screenshots and report any native-device limitations.
- [ ] Update user-facing documentation with controls, data source/revision and approximation limits; review the final diff and commit scoped changes. Do not deploy or push unless authorized.

## Review status

Self-reviewed against the approved scope: all three destinations, map/list selection, distance, arrival, free roaming, real-data provenance and visual verification have owning tasks. Raw geometry connectivity remains a Task 1 feasibility check; exact approach coordinates are deliberately not fabricated in this plan.
