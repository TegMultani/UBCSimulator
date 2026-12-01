"""Resample NRCan's 1 m BC Lower Mainland DTM onto the game's east/south grid."""

import argparse
import json
import math
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
DATUM = 85
SOURCE_URL = (
    "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/"
    "BC-Lower_Mainland_2016-1m-dtm.tif"
)


def extract(source):
    campus = json.loads((ROOT / "dist/campus.json").read_text(encoding="utf8"))
    lon, lat = campus["origin"]
    phi = math.radians(lat)
    east = 111412.84 * math.cos(phi) - 93.5 * math.cos(3 * phi)
    north = 111132.92 - 559.82 * math.cos(2 * phi) + 1.175 * math.cos(4 * phi)
    left, top, right, bottom = campus["bounds"]
    padding = 30
    xs, zs = np.meshgrid(
        np.arange(left - padding, right + padding + 1),
        np.arange(top - padding, bottom + padding + 1),
    )
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_TIMEOUT="40"):
        with rasterio.open(source) as raster:
            project = Transformer.from_crs("EPSG:4326", raster.crs, always_xy=True)
            e, n = project.transform(lon + xs / east, lat - zs / north)
            window = rasterio.windows.from_bounds(
                e.min() - 2, n.min() - 2, e.max() + 2, n.max() + 2, raster.transform
            ).round_offsets().round_lengths()
            elevations = raster.read(1, window=window, masked=True)
            col, row = ~raster.window_transform(window) * (e, n)
            col, row = col - .5, row - .5
            j, i = np.floor(col).astype(int), np.floor(row).astype(int)
            u, v = col - j, row - i
            samples = (
                elevations[i, j] * (1 - u) * (1 - v)
                + elevations[i, j + 1] * u * (1 - v)
                + elevations[i + 1, j] * (1 - u) * v
                + elevations[i + 1, j + 1] * u * v
            )
    if np.ma.getmaskarray(samples).any() or not np.isfinite(samples).all():
        raise ValueError("The DTM does not cover the padded campus bounds")
    out = ROOT / "dist"
    # Row-major signed centimetres relative to 85 m, little-endian.
    np.rint((np.asarray(samples) - DATUM) * 100).astype("<i2").tofile(out / "elevation.bin")
    meta = dict(x=int(xs[0, 0]), z=int(zs[0, 0]), cols=xs.shape[1], rows=xs.shape[0], datum=DATUM)
    (out / "elevation.json").write_text(json.dumps(meta) + "\n", encoding="utf8")
    print(f"{xs.shape[1]} x {xs.shape[0]} samples: {samples.min():.2f}–{samples.max():.2f} m")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", default="/vsicurl/" + SOURCE_URL)
    extract(parser.parse_args().source)
