"""Extract the browser's 2 m ground grid from a cached NRCan DTM GeoTIFF.

Usage: python data/terrain.py .source/main-mall-dtm.tif
Requires rasterio, numpy, pyproj. The input must be EPSG:3979, 1 m DTM.
"""
import hashlib
import json
import sys
from pathlib import Path
import numpy as np
import rasterio
from pyproj import Transformer
from navigation import ORIGIN, EAST, NORTH

def extract(path):
    bounds = [-350, -350, 350, 350]
    step = 2
    x, z = np.meshgrid(np.arange(-350, 351, step), np.arange(-350, 351, step))
    project = Transformer.from_crs('EPSG:4326', 'EPSG:3979', always_xy=True)
    east, north = project.transform(x/EAST+ORIGIN[0], ORIGIN[1]-z/NORTH)
    with rasterio.open(path) as ds:
        if ds.crs.to_epsg() != 3979 or ds.res != (1.0, 1.0):
            raise ValueError('Expected EPSG:3979 one-metre terrain raster')
        raster = ds.read(1, masked=True)
        # Raster transforms address pixel corners; interpolate pixel centres.
        col, row = ~ds.transform * (east, north)
        col, row = col-.5, row-.5
        ix, iz = np.floor(col).astype(int), np.floor(row).astype(int)
        if ix.min()<0 or iz.min()<0 or ix.max()+1>=ds.width or iz.max()+1>=ds.height:
            raise ValueError('Raster does not cover the complete grid')
        fx, fz = col-ix, row-iz
        values = (raster[iz,ix]*(1-fx)*(1-fz)+raster[iz,ix+1]*fx*(1-fz)
                  +raster[iz+1,ix]*(1-fx)*fz+raster[iz+1,ix+1]*fx*fz)
        if np.ma.getmaskarray(values).any() or not np.isfinite(values).all():
            raise ValueError('Missing elevation samples')
        values = np.round(values.filled(), 3)
        return dict(bounds=bounds,step=step,width=351,height=351,datum=float(values[175,175]),
                    elevations=values.ravel().tolist(),source=dict(
                        title='Natural Resources Canada HRDEM 1 m DTM mosaic',
                        url='https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_3-mosaic-1m-dtm.tif',
                        catalogue='https://nrcan.github.io/CanElevation/stac-dem-mosaics/',
                        crs='EPSG:3979',sourceResolutionMetres=1,
                        mosaicTimestamp='2023-08-13T12:00:00Z',
                        sampling='Bilinear source pixel-centre samples at 2 m spacing; elevations in metres. Mosaic timestamp is not acquisition date.',
                        sha256=hashlib.sha256(Path(path).read_bytes()).hexdigest()))

if __name__ == '__main__':
    data = extract(sys.argv[1])
    target = Path(__file__).resolve().parents[1]/'dist/terrain.json'
    target.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
    print(f"Saved {target.name}; datum {data['datum']} m; range {min(data['elevations'])}–{max(data['elevations'])} m")
