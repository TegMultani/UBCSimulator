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
