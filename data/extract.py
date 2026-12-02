"""Extract the playable campus from a checkout of UBC's public geospatial data."""
import argparse
import json
import math
from pathlib import Path

from shapely import affinity
from shapely.geometry import box, shape

ORIGIN = [-123.25365647, 49.26735082]
BOUNDS = [-215, -225, 370, 225]
CLIP = box(*BOUNDS)
ROOT = Path(__file__).resolve().parents[1]
# Ellipsoidal metre-per-degree conversion, evaluated at the origin.
phi = math.radians(ORIGIN[1])
EAST = 111412.84 * math.cos(phi) - 93.5 * math.cos(3 * phi)
NORTH = 111132.92 - 559.82 * math.cos(2 * phi) + 1.175 * math.cos(4 * phi)
GEO_BOUNDS = box(ORIGIN[0]+BOUNDS[0]/EAST, ORIGIN[1]-BOUNDS[3]/NORTH,
                 ORIGIN[0]+BOUNDS[2]/EAST, ORIGIN[1]-BOUNDS[1]/NORTH)


def parts(geom, target):
    if geom.is_empty:
        return
    if geom.geom_type == target:
        yield geom
    elif hasattr(geom, 'geoms'):
        for piece in geom.geoms:
            yield from parts(piece, target)


def points(line):
    return [[round(x, 2), round(y, 2)] for x, y, *_ in line.coords]


def polygons(geom):
    return [[points(p.exterior), *[points(h) for h in p.interiors]]
            for p in parts(geom, 'Polygon') if p.area > 0.02]


def extract(source):
    result = dict(origin=ORIGIN, bounds=BOUNDS)
    layers = {
        'buildings': 'locations/geojson/ubcv_buildings',
        'hard': 'landscape/geojson/ubcv_landscape_hard',
        'soft': 'landscape/geojson/ubcv_landscape_soft',
        'water': 'landscape/geojson/ubcv_municipal_waterfeatures',
        'trees': 'landscape/geojson/ubcv_campus_trees',
        'routes': 'transportation/geojson/ubcv_routes',
    }
    for key, path in layers.items():
        result[key] = rows = []
        file = source / 'ubcv' / (path + '.geojson')
        for feature in json.loads(file.read_text(encoding='utf-8-sig'))['features']:
            props = feature['properties']
            if feature['geometry'] is None:
                continue
            # MacInnes Field's underground parkade is recorded as a building.
            if key == 'buildings' and props['BLDG_CODE'] == 'ULOT':
                continue
            g = shape(feature['geometry'])
            if not GEO_BOUNDS.intersects(g):
                continue
            g = affinity.affine_transform(g, [EAST, 0, 0, -NORTH, -EAST*ORIGIN[0], NORTH*ORIGIN[1]])
            if not g.is_valid:
                g = g.buffer(0)
            if key != 'buildings':
                g = g.intersection(CLIP)
            g = g.simplify(0.08, preserve_topology=True)
            if key == 'trees':
                if props.get('LIVE_TREE') == 'Dead' or props.get('TREE_STATUS') == 'Removed':
                    continue
                widths = [w for w in (props['CROWNWIDTH1'],props['CROWNWIDTH2']) if w and w > 0]
                rows.append(dict(x=round(g.x,2), z=round(g.y,2), type=props['TREE_TYPE'],
                                 name=props['COMMON_NAME'], height=props['THEIGHT'],
                                 crown=round(sum(widths)/len(widths),2) if widths else None))
            elif key == 'routes':
                if props.get('PEDESTRIAN_ACCESS') == 'N' or props['ROAD_TYPE'] == 'Bldg_Inside':
                    continue
                for line in parts(g, 'LineString'):
                    rows.append(dict(type=props['ROAD_TYPE'], name=props['NAME'], line=points(line)))
            else:
                poly = polygons(g)
                if not poly:
                    continue
                if key == 'buildings':
                    rows.append(dict(id=props['BLDG_UID'], code=props['BLDG_CODE'], name=props['NAME'],
                                     height=props['BLDG_HEIGHT'], floors=props['MAX_FLOORS'], polygons=poly))
                else:
                    field = {'hard':'LSHARD_TYPE','soft':'LSSOFT_TYPE','water':'SUB_TYPE'}[key]
                    rows.append(dict(type=props[field], name=props['NAME'], polygons=poly))
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    output = ROOT / 'dist' / 'campus.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(extract(args.source), separators=(',', ':')), encoding='utf-8')
