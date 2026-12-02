"""Build an offline navigation graph from pinned UBC route/entrance GeoJSON.

Usage: python data/navigation.py ROUTES.geojson ENTRANCES.geojson
Requires Shapely 2. Source feature indices identify records in the pinned file.
"""
import argparse
import json
import math
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely import affinity

REVISION = '885732d332a20a59143f655c83fb15e1367ebe4d'
ORIGIN = [-123.25365647, 49.26735082]
phi = math.radians(ORIGIN[1])
EAST = 111412.84*math.cos(phi)-93.5*math.cos(3*phi)
NORTH = 111132.92-559.82*math.cos(2*phi)+1.175*math.cos(4*phi)
LANDMARKS = [('KLIB','VBL10154','Koerner Library'),
             ('IBLC','VBL10080','Irving K. Barber Learning Centre'),
             ('CLCK','VBL10376','Ladner Clock Tower'),
             ('NEST','VBL10407','AMS Student Nest')]
# The Nest's mapped main entrance is inside its footprint. Use the plaza door.
PLAZA_ENTRANCE = {'NEST': '{B59BA857-1F07-454F-8F76-636E402C5AA8}'}


def project(p):
    return [(p[0]-ORIGIN[0])*EAST, -(p[1]-ORIGIN[1])*NORTH]


def unproject(p):
    return [p[0]/EAST+ORIGIN[0], ORIGIN[1]-p[1]/NORTH]


def build_graph(lines, bounds, obstacles):
    nodes, edges, lookup = [], [], {}
    def node(p, elevation):
        # One centimetre rounding matches the existing campus coordinate precision.
        key = (round(p[0],2), round(p[1],2), elevation)
        if key not in lookup:
            lookup[key] = len(nodes)
            nodes.append({'id': len(nodes), 'point': list(key[:2])})
        return lookup[key]
    for line in lines:
        for a,b in zip(line['points'], line['points'][1:]):
            segment = LineString([a,b])
            if segment.length < .02 or not bounds.covers(segment):
                continue
            if any(segment.intersects(o) for o in obstacles):
                continue
            u,v = node(a,line.get('elevation')), node(b,line.get('elevation'))
            if u == v:
                continue
            length = math.dist(nodes[u]['point'],nodes[v]['point'])
            edges.append({'from':u,'to':v,'length':round(length,4),'sourceRouteId':line['id']})
    return {'nodes':nodes, 'edges':edges}


def build_destinations(entrances, graph, obstacles, building_obstacles=None):
    result = []
    interiors = [o.buffer(-.10) for o in obstacles]
    building_obstacles = building_obstacles or {}
    for code,uid,name in LANDMARKS:
        d = dict(id=code, buildingId=uid, name=name, status='unavailable')
        plaza_entrance = PLAZA_ENTRANCE.get(code)
        candidates = [e for e in entrances if e['properties']['BLDG_UID']==uid
                      and e['properties']['STATUS']=='Current'
                      and (e['properties']['GLOBALID']==plaza_entrance if plaza_entrance
                           else e['properties']['ENTRANCE_TYPE']=='Main')]
        if candidates:
            entrance = candidates[0]
            entrance_type = entrance['properties']['ENTRANCE_TYPE']
            surveyed = project(entrance['geometry']['coordinates'])
            d.update(sourceEntranceId=entrance['properties']['GLOBALID'],
                     entranceType=entrance_type,
                     surveyedPoint=[round(v,2) for v in surveyed])
            options = []
            for i,edge in enumerate(graph['edges']):
                a,b = (graph['nodes'][edge[k]]['point'] for k in ['from','to'])
                segment = LineString([a,b])
                p = segment.interpolate(segment.project(Point(surveyed)))
                # Approach remains ON a mapped route, not a fabricated door connector.
                offset = p.distance(Point(surveyed))
                if offset > 15:
                    continue
                sightline = LineString([p.coords[0],surveyed])
                # A door may lie on its facade boundary. Permit only 5 cm of
                # survey/rounding overlap, never an intervening obstacle interior.
                clear = True
                for obstacle,interior in zip(obstacles,interiors):
                    if not sightline.intersects(interior):
                        continue
                    intersection=sightline.intersection(interior)
                    # UBC's IKB main entrance is recessed 1.235 m inside its
                    # exterior envelope. Only the final <=2 m in the destination's
                    # own footprint may overlap; the route still ends outside.
                    own=any(obstacle.equals(o) for o in building_obstacles.get(uid,[]))
                    recessed=(own and intersection.geom_type=='LineString'
                              and intersection.length<=2
                              and intersection.distance(Point(surveyed))<.1)
                    if not recessed:
                        clear=False
                        break
                if offset <= 15 and clear and not any(p.intersects(o) for o in obstacles):
                    options.append((offset,i,[round(p.x,2),round(p.y,2)]))
            if options:
                offset,i,p = min(options)
                d.update(status='available', approachPoint=p, approachEdge=i,
                         approachOffsetMetres=round(offset,2),
                         approachMethod=f'Nearest point on an eligible mapped outdoor route to the mapped {entrance_type.lower()} entrance; exterior arrival only')
        result.append(d)
    return result


def build_navigation(routes, entrances, campus):
    bounds = box(campus['bounds'][0]+7,campus['bounds'][1]+7,
                 campus['bounds'][2]-7,campus['bounds'][3]-7)
    obstacles = []
    building_obstacles = {}
    for item in campus['buildings'] + campus['water']:
        if item.get('code') == 'PARR':
            continue
        for polygon in item['polygons']:
            obstacle=Polygon(polygon[0],polygon[1:]).buffer(.05)
            obstacles.append(obstacle)
            if item.get('id'):
                building_obstacles.setdefault(item['id'],[]).append(obstacle)
    # Match physical trunk collision in the scene, including its player padding.
    for tree in campus['trees']:
        height = min(33,max(2,tree.get('height') or 14))
        obstacles.append(Point(tree['x'],tree['z']).buffer(max(.30,height*.024)+.25))
    lines, retained = [], []
    for index,feature in enumerate(routes['features']):
        props = feature['properties']
        if not feature['geometry'] or props.get('PEDESTRIAN_ACCESS') != 'Y' or props.get('ROAD_TYPE') == 'Bldg_Inside':
            continue
        geometry = affinity.affine_transform(shape(feature['geometry']),
                     [EAST,0,0,-NORTH,-EAST*ORIGIN[0],NORTH*ORIGIN[1]])
        if not geometry.intersects(bounds):
            continue
        parts = [geometry] if geometry.geom_type=='LineString' else list(geometry.geoms)
        # Preserve all attributes used for eligibility/topology, not editor identities.
        metadata = {k:props.get(k) for k in ['ROAD_TYPE','NAME','PEDESTRIAN_ACCESS','STAIRS','F_ELEV','T_ELEV','ACCESSIBLE']}
        retained.append(dict(id=f'route:{index}', **metadata))
        elevation = None
        if props.get('F_ELEV') is not None or props.get('T_ELEV') is not None:
            # Conservatively isolate explicit elevation records from unknown ground.
            elevation = f"{props.get('F_ELEV')}:{props.get('T_ELEV')}"
        for part in parts:
            lines.append(dict(id=f'route:{index}',points=list(part.coords),elevation=elevation))
    graph = build_graph(lines,bounds,obstacles)
    destinations = build_destinations(entrances['features'],graph,obstacles,building_obstacles)
    return dict(sourceRevision=REVISION,sourceRepository='UBCGeodata/ubc-geospatial-opendata',
                destinations=destinations, routes=retained, **graph)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('routes',type=Path)
    parser.add_argument('entrances',type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    data = build_navigation(json.loads(args.routes.read_text(encoding='utf-8-sig')),
            json.loads(args.entrances.read_text(encoding='utf-8-sig')),
            json.loads((root/'dist/campus.json').read_text()))
    (root/'dist/navigation.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
    print(json.dumps({'nodes':len(data['nodes']),'edges':len(data['edges']),
                      'destinations':data['destinations']},indent=2))
