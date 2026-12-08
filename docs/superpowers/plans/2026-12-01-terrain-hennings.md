# Local terrain and Hennings

Approved scope: correct Main Mall elevation from real ground data; replace the existing generic Hennings volume with a recognizable exterior and add its mapped entrance to navigation. Build and preview locally. No push until the user approves the preview.

1. Extract an offline, attributed elevation grid from NRCan's 1 m DTM mosaic, retaining source URL, CRS, sampling method and checksum. Reject missing data. Test interpolation and coverage.
2. Use one terrain sampler for ground, paths, avatar and object foundations. Keep buildings and water level. Preserve route topology and horizontal distance estimates.
3. Model Hennings using UBC footprint/height and UBC facade references; add its surveyed entrance. Facade details are an interpretation, not a measured architectural reconstruction.
4. Run navigation and terrain regressions, inspect desktop/phone preview, save screenshots and obtain one independent final code review. Leave all work local.

Source ruling: Vancouver's LiDAR archive returned 403; use NRCan's publicly available ground DTM, not its surface DSM. A mosaic timestamp is not a survey acquisition date. Sample at 2 m for browser size, retaining real elevations without invented exaggeration.
