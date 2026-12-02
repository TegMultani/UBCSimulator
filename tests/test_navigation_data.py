import json
import unittest
from pathlib import Path
from shapely.geometry import box
from data.navigation import build_graph, project, unproject, build_destinations


class NavigationDataTests(unittest.TestCase):
    def test_coordinate_roundtrip(self):
        p = [-123.2549901348, 49.2667043954]
        self.assertLess(max(abs(a-b) for a,b in zip(p, unproject(project(p)))), 0.0000001)

    def test_disconnected_and_crossing_lines_are_not_joined(self):
        lines = [dict(id='a', points=[[0,0],[10,0]], elevation=None),
                 dict(id='b', points=[[5,-5],[5,5]], elevation=None),
                 dict(id='c', points=[[11,0],[20,0]], elevation=None)]
        graph = build_graph(lines, box(-50,-50,50,50), [])
        self.assertEqual(len(graph['nodes']), 6)
        self.assertEqual(len(graph['edges']), 3)

    def test_different_elevation_endpoints_do_not_join(self):
        graph = build_graph([dict(id='a', points=[[0,0],[10,0]], elevation='0'),
                             dict(id='b', points=[[10,0],[20,0]], elevation='1')], box(-50,-50,50,50), [])
        self.assertEqual(len(graph['nodes']), 4)

    def test_blocked_edge_is_excluded(self):
        graph = build_graph([dict(id='a', points=[[0,0],[10,0]], elevation=None)],
                            box(-50,-50,50,50), [box(4,-1,6,1)])
        self.assertEqual(graph['edges'], [])

    def test_missing_entrances_are_unavailable(self):
        destinations = build_destinations([], {'nodes': [], 'edges': []}, [])
        self.assertEqual(len(destinations), 4)
        self.assertTrue(all(d['status'] == 'unavailable' for d in destinations))

    def test_approach_across_obstacle_is_unavailable(self):
        entrances=[{'properties':{'BLDG_UID':'VBL10154','ENTRANCE_TYPE':'Main','STATUS':'Current','GLOBALID':'test'},
                    'geometry':{'coordinates':unproject([0,0])}}]
        graph={'nodes':[{'point':[5,-5]},{'point':[5,5]}],
               'edges':[{'from':0,'to':1}]}
        destination=build_destinations(entrances,graph,[box(2,-10,3,10)])[0]
        self.assertEqual(destination['status'],'unavailable')

    def test_recessed_door_allows_only_final_short_own_footprint_overlap(self):
        entrances=[{'properties':{'BLDG_UID':'VBL10154','ENTRANCE_TYPE':'Main','STATUS':'Current','GLOBALID':'test'},
                    'geometry':{'coordinates':unproject([0,0])}}]
        graph={'nodes':[{'point':[5,-5]},{'point':[5,5]}],'edges':[{'from':0,'to':1}]}
        own=box(-10,-10,1,10)
        self.assertEqual(build_destinations(entrances,graph,[own],{'VBL10154':[own]})[0]['status'],'available')
        deep=box(-10,-10,4,10)
        self.assertEqual(build_destinations(entrances,graph,[deep],{'VBL10154':[deep]})[0]['status'],'unavailable')

    def test_real_data_provenance_and_reachability(self):
        path = Path('dist/navigation.json')
        self.assertTrue(path.exists(), 'real navigation dataset has not been generated')
        data = json.loads(path.read_text())
        campus = json.loads(Path('dist/campus.json').read_text())
        self.assertNotIn('ULOT', {building['code'] for building in campus['buildings']})
        self.assertEqual(data['sourceRevision'], '885732d332a20a59143f655c83fb15e1367ebe4d')
        self.assertEqual({d['buildingId'] for d in data['destinations']}, {'VBL10154','VBL10080','VBL10376','VBL10407'})
        nest = next(d for d in data['destinations'] if d['id'] == 'NEST')
        self.assertEqual(nest['sourceEntranceId'], '{B59BA857-1F07-454F-8F76-636E402C5AA8}')
        self.assertEqual(nest['entranceType'], 'Secondary')
        for d in data['destinations']:
            self.assertEqual(d['status'], 'available', d['name'])
            self.assertTrue(d['sourceEntranceId'])
            self.assertLess(d['approachOffsetMetres'], 15)
        for e in data['edges']:
            self.assertTrue(e['sourceRouteId'])
            self.assertGreater(e['length'], 0)


if __name__ == '__main__':
    unittest.main()
