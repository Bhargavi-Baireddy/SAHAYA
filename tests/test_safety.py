"""Regression tests for additive v4.4 preventive pilgrim-safety workflows."""
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def auth(email):
    r = client.post('/api/login', json={'email': email, 'password': 'sahaya123'})
    assert r.status_code == 200, r.text
    return {'Authorization': 'Bearer ' + r.json()['token']}

def test_pilgrim_safety_report_and_staff_triage():
    admin = auth('admin@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    ghats = client.get('/api/ghats', headers=admin).json()
    gid = ghats[0]['id']
    report = client.post('/api/safety/incidents', headers=pilgrim, json={
        'category': 'Crowd build-up', 'description': 'Crowd gathering near the eastern entrance', 'ghat_id': gid
    })
    assert report.status_code == 200, report.text
    rid = report.json()['id']
    assert client.get('/api/safety/incidents', headers=pilgrim).status_code == 403
    listed = client.get('/api/safety/incidents', headers=admin)
    assert listed.status_code == 200
    assert any(x['id'] == rid for x in listed.json())
    updated = client.patch(f'/api/safety/incidents/{rid}?status=REVIEWING', headers=admin)
    assert updated.status_code == 200
    assert updated.json()['status'] == 'REVIEWING'
    assert client.patch(f'/api/safety/incidents/{rid}?status=INVALID', headers=admin).status_code == 400

def test_ghat_status_is_staff_managed_and_visible_to_pilgrims():
    admin = auth('admin@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    gid = client.get('/api/ghats', headers=admin).json()[0]['id']
    payload = {'status': 'HIGH_CONGESTION', 'note': 'Use only routes directed by event staff', 'source': 'On-site coordinator'}
    assert client.patch(f'/api/safety/ghats/{gid}', headers=pilgrim, json=payload).status_code == 403
    saved = client.patch(f'/api/safety/ghats/{gid}', headers=admin, json=payload)
    assert saved.status_code == 200, saved.text
    overview = client.get('/api/safety/overview', headers=pilgrim)
    assert overview.status_code == 200
    item = next(x for x in overview.json()['ghats'] if x['ghat_id'] == gid)
    assert item['safety_status'] == 'HIGH_CONGESTION'
    assert item['source'] == 'On-site coordinator'
    assert 'not sensor-derived' in overview.json()['data_notice'].lower()
    assert client.patch(f'/api/safety/ghats/{gid}', headers=admin, json={'status':'MADE_UP'}).status_code == 400

def test_only_admin_can_publish_verified_announcements():
    admin = auth('admin@sahaya.demo')
    helpdesk = auth('helpdesk@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    payload = {'title':'Follow verified ghat instructions', 'message':'Please follow event-control announcements and do not push.', 'language':'English'}
    assert client.post('/api/safety/announcements', headers=helpdesk, json=payload).status_code == 403
    created = client.post('/api/safety/announcements', headers=admin, json=payload)
    assert created.status_code == 200, created.text
    overview = client.get('/api/safety/overview', headers=pilgrim).json()
    assert any(x['title'] == payload['title'] for x in overview['announcements'])
