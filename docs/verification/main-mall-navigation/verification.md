# Main Mall navigation verification

Local-only feature branch: `codex/main-mall-navigation`. No push or publication authorized.

- Python geometry/data suite: 8 passing tests, including source provenance, missing entrances, disconnected/grade-separated geometry, blocked edges and entrance approaches.
- Node routing suite: 16 passing tests, including continuous 2 m samples along all three spawn routes, all six landmark pairs, disconnected crossings, nearby disconnected arrival, route cancellation and recovery.
- Browser: map selection, keyboard Enter selection, Walk this route, Clear route, 1280x800 desktop layout, 390x844 phone layout and long IKB name checked. No horizontal overflow in phone map; dialog scrolls vertically to source information. Browser console check returned no warnings or errors at the time checked.
- Saved `desktop-map.jpg` and `phone-map.jpg` show the selected IKB route.
- Remaining verification: physical touch-device walking, large system text and browser-level navigation-data failure/retry have not been verified. Browser key-hold automation did not establish a reliable full-route manual walk; continuous-route progress and arrival were tested in the routing engine.

Independent read-only code review found runtime component switching/premature arrival and insufficient entrance-approach checks. Reproducing regression tests failed before fixes; all suites now pass. Reviewer's reproducibility documentation request is addressed in data/README.md. Terrain elevation and another detailed building were subsequently requested and are awaiting scope confirmation.

## Decisions and limits

- Preserve the dedicated cloned checkout and use a local feature branch so the unrelated Expo project remains untouched.
- Store navigation separately from campus.json to preserve its original extraction. Both datasets must use the documented pinned revision.
- Use a 0.75 m gameplay tolerance around surveyed centreline paths to handle a measured paving-layer mismatch; this is not a measured width.
- Accommodate a mapped recessed door only for a final <=2 m overlap in its own footprint; navigation still ends outdoors. This does not promise entry or a surveyed walkable threshold.
- Existing level ground, facade estimates and simplified surroundings remain unchanged.
