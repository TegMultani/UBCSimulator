# Ground elevation and Hennings

Ground data: [Natural Resources Canada CanElevation HRDEM mosaics](https://nrcan.github.io/CanElevation/stac-dem-mosaics/), item `2_3-mosaic-1m`, DTM asset:
https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_3-mosaic-1m-dtm.tif

This uses bare-earth DTM, not the roof/vegetation DSM. Source CRS EPSG:3979, 1 m resolution. The mosaic timestamp is 2023-08-13, not a claim about LiDAR acquisition date. NRCan open data is subject to the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). This independent derived visualization is not endorsed by NRCan.

`terrain.json` contains a 351×351 grid at 2 m spacing, bilinearly sampled at source pixel centres. The local coordinate frame matches campus.json. Stored elevations are in source metres; the renderer subtracts the centre sample (86.739 m), with no vertical exaggeration. Provenance includes the SHA-256 of the cached input crop. No-data or incomplete coverage causes extraction to fail.

To reproduce, install rasterio, numpy, pyproj and Shapely. Read a raster window covering WGS84 bounds `(-123.259,49.264,-123.248,49.271)` from the above GeoTIFF using `rasterio.warp.transform_bounds`, `rasterio.windows.from_bounds(...).round_offsets().round_lengths()`, and `ds.read(1,window=window)`. Save the crop preserving CRS, nodata and `ds.window_transform(window)`. Then run:

```sh
python data/terrain.py path/to/cropped-dtm.tif
```

Hennings footprint, four-floor metadata, 17.31 m height and north main entrance come from UBC open data revision `885732d332a20a59143f655c83fb15e1367ebe4d`. The stone lower facade, light upper facade, tall windows and recessed entrance follow [UBC's Physics program reference](https://you.ubc.ca/ubc_programs/physics-vancouver/) and [UBC Physics & Astronomy](https://phas.ubc.ca/graduate-program-overview). Procedural geometry/textures are original approximations; exact window spacing, stairs, roof details and facade dimensions are not surveyed. No reference photo is redistributed.
