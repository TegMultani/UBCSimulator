# Terrain and Hennings verification

December 1, 2026. Based on navigation commit d1f6097.

- 26 JavaScript tests pass: `node --experimental-default-type=module --test tests/terrain.test.mjs tests/navigation.test.mjs`. Includes bilinear sampling, malformed terrain rejection, real coverage/provenance and all four destinations, sampled routes and every destination pair.
- 8 Python navigation source tests pass: `python -m unittest discover -s tests -p test_navigation_data.py` (Shapely required).
- Inspected desktop overview, close-up Hennings exterior, destination selection and Walk this route. Saved Hennings and desktop map screenshots here. No browser console errors observed.
- A narrow overview rendered successfully. The later phone viewport override did not apply to the intended map tab, so the four-destination phone map and large system text are not verified. No physical touch device verification.
- Missing/invalid terrain fails closed with Reload campus; sampler rejection is unit-tested. Browser network-failure/recovery was not re-exercised in this pass.
- Independent final reviewer was requested but failed due to a usage limit. Final review is author self-review, not an independent review.

Rulings: Hennings has no eligible forecourt centreline in the pinned source. Its route ends on Agricultural Road 20.20 m from the surveyed door; only this destination permits a 25 m approach search. No invented route segment was added. UI and arrival text disclose the road approach. Distances remain approximate horizontal mapped-path lengths.

Buildings use level entrance datums, with foundation strips closing gaps against terrain. Generic buildings use a footprint-centre datum. Trees/benches retain rigid assemblies at a sampled anchor. Water surfaces remain level. Outer scenery clamps beyond the sampled grid; the playable campus is fully covered. Ground and pedestrian surfaces use subdivided meshes; stair/ramp detail and facade dimensions are artistic approximations, not surveyed accessibility models.

Latest user authorization supersedes the initial local-only plan: push completed changes to branch `hennings`; do not merge main.
