"""Tests for the additive v4.2 ghat resource inventory module."""
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def auth(email):
    r = client.post('/api/login', json={'email': email, 'password': 'sahaya123'})
    assert r.status_code == 200, r.text
    return {'Authorization': 'Bearer ' + r.json()['token']}

def test_inventory_read_and_admin_write_permissions():
    admin = auth('admin@sahaya.demo')
    helpdesk = auth('helpdesk@sahaya.demo')
    pilgrim = auth('pilgrim@sahaya.demo')
    ghats = client.get('/api/ghats', headers=admin).json()
    assert ghats
    listed = client.get('/api/resources', headers=helpdesk)
    assert listed.status_code == 200
    assert listed.json()['items']
    assert client.get('/api/resources', headers=pilgrim).status_code == 403
    payload = {'ghat_id': ghats[0]['id'], 'resource_type': 'Test wheelchair',
               'total_quantity': 5, 'available_quantity': 4, 'status_note': 'Checked by test'}
    assert client.post('/api/resources', headers=helpdesk, json=payload).status_code == 403
    created = client.post('/api/resources', headers=admin, json=payload)
    assert created.status_code == 200, created.text
    rid = created.json()['id']
    updated = client.patch(f'/api/resources/{rid}', headers=admin,
                           json={'available_quantity': 2, 'status_note': 'Two ready'})
    assert updated.status_code == 200
    assert updated.json()['available_quantity'] == 2
    assert updated.json()['status_note'] == 'Two ready'
    assert client.patch(f'/api/resources/{rid}', headers=admin,
                        json={'total_quantity': 1, 'available_quantity': 2}).status_code == 400

def test_inventory_lifecycle_filters_history_and_quantity_invariants():
    admin = auth('admin@sahaya.demo')
    helpdesk = auth('helpdesk@sahaya.demo')
    ghat = client.get('/api/ghats', headers=admin).json()[0]['id']
    payload = {'ghat_id': ghat, 'resource_type': 'Wheelchair lifecycle test',
               'total_quantity': 10, 'available_quantity': 6,
               'assigned_quantity': 2, 'maintenance_quantity': 2,
               'condition': 'Fair', 'status_note': 'Audit test'}
    created = client.post('/api/resources', headers=admin, json=payload)
    assert created.status_code == 200, created.text
    rid = created.json()['id']
    assert created.json()['assigned_quantity'] == 2
    assert created.json()['maintenance_quantity'] == 2
    assert created.json()['condition'] == 'Fair'
    # Ghat move + status/condition changes are persisted and auditable.
    other_ghat = client.get('/api/ghats', headers=admin).json()[1]['id']
    updated = client.patch(f'/api/resources/{rid}', headers=admin, json={
        'ghat_id': other_ghat, 'available_quantity': 5,
        'assigned_quantity': 3, 'maintenance_quantity': 2,
        'condition': 'Needs inspection'})
    assert updated.status_code == 200
    assert updated.json()['ghat_id'] == other_ghat
    assert updated.json()['assigned_quantity'] == 3
    assert updated.json()['condition'] == 'Needs inspection'
    assert client.patch(f'/api/resources/{rid}', headers=admin,
                        json={'available_quantity': 6}).status_code == 400
    assert client.patch(f'/api/resources/{rid}', headers=admin,
                        json={'total_quantity': 1}).status_code == 400
    history = client.get(f'/api/resources/{rid}/history', headers=helpdesk)
    assert history.status_code == 200
    assert [x['action'] for x in history.json()['items']][:2] == ['UPDATED', 'CREATED']
    filtered = client.get('/api/resources?q=lifecycle&status=maintenance', headers=helpdesk)
    assert filtered.status_code == 200
    assert any(x['id'] == rid for x in filtered.json()['items'])
    assert client.get(f'/api/resources/{rid}/history', headers=auth('pilgrim@sahaya.demo')).status_code == 403

def test_inventory_summary_is_global_when_table_is_filtered():
    admin = auth('admin@sahaya.demo')
    baseline = client.get('/api/resources', headers=admin).json()['summary']
    assert baseline['wheelchairs'] > 0
    assert baseline['available_units'] > 0
    filtered = client.get('/api/resources?status=maintenance', headers=admin)
    assert filtered.status_code == 200
    # The table may be filtered, but dashboard KPI totals remain global.
    assert filtered.json()['summary'] == baseline

def test_zero_quantity_demo_inventory_is_repaired_on_startup(tmp_path, monkeypatch):
    import sqlite3
    from app import main as m
    db_path = tmp_path / 'legacy-zero-stock.db'
    c = sqlite3.connect(db_path)
    c.execute('CREATE TABLE ghats(id INTEGER PRIMARY KEY, name TEXT, district TEXT, latitude REAL, longitude REAL, note TEXT)')
    c.execute("INSERT INTO ghats VALUES(1,'Demo Ghat','Demo District',0,0,'demo')")
    c.execute('''CREATE TABLE ghat_resources(
        id INTEGER PRIMARY KEY, ghat_id INTEGER NOT NULL, resource_type TEXT NOT NULL,
        total_quantity INTEGER NOT NULL DEFAULT 0, available_quantity INTEGER NOT NULL DEFAULT 0,
        status_note TEXT NOT NULL DEFAULT '', is_demo INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)''')
    c.execute("INSERT INTO ghat_resources VALUES(1,1,'Wheelchair',0,0,'Illustrative demo stock',1,'old')")
    c.execute("INSERT INTO ghat_resources VALUES(2,1,'Stretcher',0,0,'Illustrative demo stock',1,'old')")
    c.commit(); c.close()
    monkeypatch.setattr(m, 'DB', db_path)
    m.initialize_resources()
    c = sqlite3.connect(db_path)
    wheelchair = c.execute("SELECT total_quantity,available_quantity,assigned_quantity FROM ghat_resources WHERE resource_type='Wheelchair'").fetchone()
    stretcher = c.execute("SELECT total_quantity,available_quantity FROM ghat_resources WHERE resource_type='Stretcher'").fetchone()
    c.close()
    assert wheelchair == (4, 3, 1)
    assert stretcher == (2, 2)

def test_legacy_database_with_users_but_no_ghats_gets_demo_locations_and_inventory(tmp_path, monkeypatch):
    """A legacy DB can have accounts but no locations; seed locations before inventory."""
    import sqlite3
    from app import main as m
    db_path = tmp_path / 'legacy-no-ghats.db'
    c = sqlite3.connect(db_path)
    c.execute('CREATE TABLE ghats(id INTEGER PRIMARY KEY, name TEXT, district TEXT, latitude REAL, longitude REAL, note TEXT)')
    c.commit(); c.close()
    monkeypatch.setattr(m, 'DB', db_path)
    m.initialize_resources()
    c = sqlite3.connect(db_path)
    ghat_count = c.execute('SELECT COUNT(*) FROM ghats').fetchone()[0]
    resource_count = c.execute('SELECT COUNT(*) FROM ghat_resources').fetchone()[0]
    demo_count = c.execute('SELECT COUNT(*) FROM ghat_resources WHERE is_demo=1').fetchone()[0]
    c.close()
    assert ghat_count == 3
    assert resource_count == 6
    assert demo_count == 6


def test_inventory_diagnostics_identifies_active_database():
    admin = auth('admin@sahaya.demo')
    result = client.get('/api/resources/diagnostics', headers=admin)
    assert result.status_code == 200
    payload = result.json()
    assert payload['app_version'] == '4.4.1'
    assert payload['database_exists'] is True
    assert payload['resource_record_count'] > 0
    assert payload['totals']['total'] > 0


def test_resources_dashboard_runs_shared_kpi_counter():
    from pathlib import Path
    app_js = Path(__file__).parents[1] / 'app' / 'static' / 'app.js'
    source = app_js.read_text(encoding='utf-8')
    start = source.index('async function resourcesPage(')
    end = source.index('function addResource()', start)
    page_source = source[start:end]
    assert 'animateCounters($("content"), !silent);' in page_source
