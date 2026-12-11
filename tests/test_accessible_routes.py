"""Regression tests for additive v4.4.1 wheelchair-safe route planning."""
import os, sys, tempfile
from pathlib import Path
_tmp = tempfile.mkdtemp()
os.environ["SAHAYA_DB"] = str(Path(_tmp) / "accessible_test.db")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def auth(email):
    r = client.post('/api/login', json={'email': email, 'password': 'sahaya123'})
    assert r.status_code == 200, r.text
    return {'Authorization': 'Bearer ' + r.json()['token']}

def test_wheelchair_route_uses_only_verified_stair_free_segments():
    admin = auth('admin@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    ghats = client.get('/api/ghats', headers=admin).json()
    start = (17.120001, 81.210001)
    end = (17.120901, 81.210901)
    created = client.post('/api/requests', headers=pilgrim, json={
        'pilgrim_name': 'Accessible Route Test', 'assistance_type': 'Wheelchair assistance',
        'ghat_id': ghats[0]['id'], 'pickup_latitude': start[0], 'pickup_longitude': start[1],
        'destination_latitude': end[0], 'destination_longitude': end[1], 'destination_note': 'Medical camp entrance'
    })
    assert created.status_code == 200, created.text
    rid = created.json()['id']
    # A tempting but unsafe stair segment must never be selected.
    stair = client.post('/api/accessibility/segments', headers=admin, json={
        'start_lat': start[0], 'start_lon': start[1], 'end_lat': end[0], 'end_lon': end[1],
        'wheelchair_accessible': False, 'has_stairs': True, 'congestion': 'LOW'
    })
    assert stair.status_code == 200, stair.text
    # A direct, accessible but highly congested segment is available as an
    # alternative; the weighted planner should prefer the lower-delay route.
    direct = client.post('/api/accessibility/segments', headers=admin, json={
        'start_lat': start[0], 'start_lon': start[1], 'end_lat': end[0], 'end_lon': end[1],
        'wheelchair_accessible': True, 'has_stairs': False, 'congestion': 'HIGH'
    })
    assert direct.status_code == 200, direct.text
    # The verified accessible path is longer but less congested.
    mid = (17.120451, 81.210451)
    for a, b, congestion in ((start, mid, 'LOW'), (mid, end, 'MODERATE')):
        seg = client.post('/api/accessibility/segments', headers=admin, json={
            'start_lat': a[0], 'start_lon': a[1], 'end_lat': b[0], 'end_lon': b[1],
            'wheelchair_accessible': True, 'has_stairs': False, 'congestion': congestion,
            'surface': 'paved', 'note': 'Physically verified test path'
        })
        assert seg.status_code == 200, seg.text
    route = client.get(f'/api/accessibility/requests/{rid}/route', headers=pilgrim)
    assert route.status_code == 200, route.text
    result = route.json()['passenger_route']
    assert len(result['coordinates']) == 3
    assert all(x['congestion'] in ('LOW', 'MODERATE') for x in result['segments'])
    assert result['distance_m'] > 0
    assert 'not live traffic sensors' in route.json()['notice']

def test_accessible_route_requires_coordinates_and_never_guesses_a_path():
    admin = auth('admin@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    ghat = client.get('/api/ghats', headers=admin).json()[0]
    created = client.post('/api/requests', headers=pilgrim, json={
        'pilgrim_name': 'No GPS Route Test', 'assistance_type': 'Wheelchair assistance', 'ghat_id': ghat['id']
    })
    assert created.status_code == 200, created.text
    route = client.get(f"/api/accessibility/requests/{created.json()['id']}/route", headers=pilgrim)
    assert route.status_code == 409

def test_route_network_permissions_and_stair_accessibility_validation():
    admin = auth('admin@sahaya.demo')
    helpdesk = auth('helpdesk@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    payload = {'start_lat':17.2,'start_lon':81.2,'end_lat':17.201,'end_lon':81.201,
               'wheelchair_accessible':True,'has_stairs':True,'congestion':'LOW'}
    assert client.post('/api/accessibility/segments', headers=pilgrim, json=payload).status_code == 403
    assert client.post('/api/accessibility/segments', headers=helpdesk, json=payload).status_code == 403
    assert client.post('/api/accessibility/segments', headers=admin, json=payload).status_code == 400

def test_volunteer_can_update_gps_but_pilgrim_cannot():
    volunteer = auth('volunteer1@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    payload = {'latitude':17.0009,'longitude':81.8041}
    assert client.post('/api/volunteers/location', headers=volunteer, json=payload).status_code == 200
    assert client.post('/api/volunteers/location', headers=pilgrim, json=payload).status_code == 403


def test_no_mapped_accessible_path_returns_clear_error_instead_of_guessing():
    admin = auth('admin@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    ghat = client.get('/api/ghats', headers=admin).json()[0]
    created = client.post('/api/requests', headers=pilgrim, json={
        'pilgrim_name': 'Unmapped Route Test', 'assistance_type': 'Wheelchair assistance',
        'ghat_id': ghat['id'], 'pickup_latitude': 12.123001, 'pickup_longitude': 79.123001,
        'destination_latitude': 12.124001, 'destination_longitude': 79.124001
    })
    assert created.status_code == 200, created.text
    result = client.get(f"/api/accessibility/requests/{created.json()['id']}/route", headers=pilgrim)
    assert result.status_code == 409
    assert 'No verified wheelchair-accessible path' in result.json()['detail']
