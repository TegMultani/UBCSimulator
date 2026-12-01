# Main Mall map data

The playable scene uses UBC Campus & Community Planning’s [operational and wayfinding geospatial data](https://github.com/UBCGeodata/ubc-geospatial-opendata/tree/885732d332a20a59143f655c83fb15e1367ebe4d/ubcv), revision `885732d332a20a59143f655c83fb15e1367ebe4d`. The compact, reusable browser dataset is in `dist/campus.json`. It is self-contained and does not request tiles at runtime.

The extract covers 430 by 450 metres around the Ladner Clock Tower. Local x increases east and local z increases south. Distances, crown diameters and heights are in metres. The origin is WGS84 longitude −123.25365647, latitude 49.26735082. Local horizontal distances use metre-per-degree factors at the origin. The map retains campus building envelopes intersecting the area, including their complete outlines at the boundaries. Other layers are clipped. Boundaries are simplified to 8 cm and coordinates are rounded to 1 cm. Polygon arrays preserve separate parts and interior rings.

| Output | UBC layer | Attributes |
| --- | --- | --- |
| Buildings | ubcv_buildings | Identifiers, names, codes, reported heights and maximum floor counts |
| Hard surfaces | ubcv_landscape_hard | Paved footprints and surface classes |
| Soft surfaces | ubcv_landscape_soft | Lawns and planting-bed boundaries |
| Water | ubcv_municipal_waterfeatures | Water-feature footprints and names |
| Trees | ubcv_campus_trees | Positions, species names, types, measured heights and mean crown diameters where available |
| Routes | ubcv_routes | Mapped pedestrian-accessible centerlines and types, with explicitly indoor routes excluded |

Source records have different survey dates. Missing measurements are represented by JSON null. Building footprints and reported heights describe exterior envelopes. Roof shapes, façade details, terrain and materials are artistic model inputs.

## Rebuild

With Python 3 and Shapely 2 installed, run from the project directory.

```shell
git clone https://github.com/UBCGeodata/ubc-geospatial-opendata.git /path/to/ubc-geodata
git -C /path/to/ubc-geodata checkout 885732d332a20a59143f655c83fb15e1367ebe4d
python data/extract.py /path/to/ubc-geodata
```

## Main Mall navigation

The separate `dist/navigation.json` preserves the base campus extract unchanged. Rebuild it from the same pinned checkout with Shapely 2 installed:

```shell
python data/navigation.py /path/to/ubc-geodata/ubcv/transportation/geojson/ubcv_routes.geojson /path/to/ubc-geodata/ubcv/locations/geojson/ubcv_building_entraces.geojson
python -m unittest discover -s tests -p 'test_*.py'
node --experimental-default-type=module --test tests/navigation.test.mjs
```

The entrance filename intentionally retains UBC's `entraces` spelling. Destination records retain source entrance GLOBALIDs and building IDs; route IDs are zero-based feature indices in the pinned route file. Only pedestrian access explicitly marked Y is eligible; indoor routes are excluded. Raw stairs, elevation and accessibility attributes are retained as metadata, without claiming accessible routing. Source editor names and emails are not shipped.

The graph joins coincident vertices at the extract's 1 cm precision. It does not create junctions at arbitrary 2D crossings or bridge disconnected endpoints. Explicit elevation records are conservatively isolated from unknown ground; all F_ELEV values in this source snapshot are empty. Building interiors, water and scene tree-trunk obstacles remove conflicting edges. The character remains on the scene's existing flat ground; this release does not implement terrain elevation.

Destination markers show mapped Main entrances. Navigation ends at a derived outdoor approach on a mapped route within a 15 m search radius: Koerner 4.28 m from its mapped entrance, IKB 3.71 m, Clock Tower 4.29 m. These offsets are documented derived positions, not surveyed entrance coordinates. The line toward an entrance must avoid intervening obstacles. A final overlap of at most 2 m is allowed only in the destination's own building envelope to accommodate recessed doors: the IKB Main record is 1.235 m inside its recorded exterior footprint. No indoor connector is rendered or walked. This is an exterior visit and does not imply public access to the Clock Tower or unlocked library doors.

Player attachment is limited to 12 m and must remain on paving or within a 0.75 m gameplay tolerance of a mapped route centreline, with building/water/trunk checks retained. The tolerance resolves an observed 0.462 m mismatch between a source path centreline and the separate paving layer; it is not a surveyed path width. Runtime attachment retains the selected graph component through ambiguous crossings. Arrival requires at most 2.5 m of connected walking distance and an unobstructed final approach. Distances are approximate horizontal path lengths, displayed to the nearest 5 m. Data is a fixed snapshot, not live closure or construction information.
