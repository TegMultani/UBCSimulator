# Main Mall destination navigation

## Approved scope

The user approved selectable map markers and a destination list for Walter C. Koerner Library (KLIB), Irving K. Barber Learning Centre (IBLC), and Ladner Clock Tower (CLCK); outdoor walking routes, remaining distance, and arrival indication; preservation of free roaming and the current visual style. The user requires real-world data and approval before building. Implementation has not started.

## Data and fidelity

Use UBC Campus & Community Planning's geospatial open data at the same pinned revision as the existing scene: `885732d332a20a59143f655c83fb15e1367ebe4d`. Keep the current 430 by 450 metre extent and metre-based coordinate transform.

Primary sources:
- Buildings: `ubcv/locations/geojson/ubcv_buildings.geojson`.
- Entrances: `ubcv/locations/geojson/ubcv_building_entraces.geojson` (source spelling).
- Routes: `ubcv/transportation/geojson/ubcv_routes.geojson`.
- Route metadata: `ubcv/transportation/metadata/ubcv_routes.csv`.

Source base: https://github.com/UBCGeodata/ubc-geospatial-opendata/tree/885732d332a20a59143f655c83fb15e1367ebe4d

Verified building IDs: KLIB = VBL10154; IBLC = VBL10080; CLCK = VBL10376. All three have entrance records marked Main and Current. The existing extract includes building polygons and outdoor route lines, but omits entrances, route access/elevation attributes, and route identifiers. Entrance availability does not prove a public or unlocked door. Clock Tower arrival is an exterior visit, not entry.

Destination markers use source coordinates. Route endpoints are reachable outdoor approach points associated with these entrances. Preserve both surveyed coordinates and any derived approach point with its derivation. Never label a derived point as a surveyed entrance. Do not invent connections through buildings, water, lawns, or disconnected paths. Do not infer junctions from 2D crossings without checking elevation and source geometry. Unknown access is not verified access.

Distances are approximate horizontal route lengths in metres, not straight-line distances or accessibility guarantees. Source data is a pinned snapshot, not live construction/closure information. Existing facade details and level ground remain artistic approximations.

## Approach

Extend the existing offline data pipeline and browser application. Build a small validated graph from mapped pedestrian routes and find the shortest connected outdoor route. Straight-line guidance was rejected because it cuts through obstacles. A live routing service adds a dependency and would not preserve offline behavior.

Show three selectable markers with equivalent keyboard-accessible list buttons in the map dialog. A selected destination shows its name, approximate remaining distance, and Clear route action. Draw the same route in the full map and minimap. Arrival is evaluated at the reachable approach point, with obstacle checks; proximity through a wall must not trigger arrival. Recalculate after deviation, show an explicit unavailable-route state when a valid connection cannot be established, and preserve free roaming. No search field is needed for three destinations.

## Verification and boundaries

Verify each landmark from spawn and from the other landmarks. Check source provenance, graph connectivity, obstacles, disconnected paths, arrival, cancellation, keyboard focus, touch targets, long names, phone layout, large text, and failure/recovery. Save screenshots of changed surfaces. No campus expansion, multiplayer, new landmark modeling, or public deployment is included.

## Pending implementation decision

Connectivity and entrance approach feasibility must be audited against raw geometry before finalizing coordinates or tolerances. If evidence does not support a connection, report it and request a scope decision rather than silently drawing a fabricated route.
