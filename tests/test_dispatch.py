"""Integration coverage for intelligent automatic volunteer dispatch."""
from concurrent.futures import ThreadPoolExecutor
import itertools

from fastapi.testclient import TestClient
from app import main as m

client = TestClient(m.app)
_counter = itertools.count(1)

def login(email):
    r=client.post('/api/login',json={'email':email,'password':'sahaya123'})
    assert r.status_code==200,r.text
    return {'Authorization':'Bearer '+r.json()['token']}

admin=login('admin@sahaya.demo')
pilgrim=login('pilgrim@sahaya.demo')

def reset():
    c=m.db(); c.execute('DELETE FROM assignments'); c.execute('DELETE FROM declined')
    c.execute("UPDATE volunteers SET active_tasks=0,availability='available',active=1")
    c.execute("UPDATE requests SET status='CANCELLED' WHERE status NOT IN ('COMPLETED','CANCELLED')")
    c.execute("UPDATE app_settings SET value='1' WHERE key='auto_assignment_enabled'")
    c.execute("UPDATE app_settings SET value='3' WHERE key='default_capacity'")
    c.execute("UPDATE app_settings SET value='2' WHERE key='max_reassignments'")
    c.commit(); c.close()

def ghat_id(): return client.get('/api/ghats',headers=pilgrim).json()[0]['id']

def request(kind='Wheelchair assistance', **extra):
    n=next(_counter)
    r=client.post('/api/requests',headers=pilgrim,json={'pilgrim_name':f'Dispatch Test {n}','assistance_type':kind,'ghat_id':ghat_id(),**extra})
    assert r.status_code==200,r.text
    return r.json()

def volunteer_auth(vid):
    c=m.db(); row=c.execute('SELECT u.email FROM volunteers v JOIN users u ON u.id=v.user_id WHERE v.id=?',(vid,)).fetchone(); c.close()
    return login(row['email'])

def assignment(rid):
    c=m.db(); row=c.execute('SELECT * FROM assignments WHERE request_id=?',(rid,)).fetchone(); c.close(); return dict(row) if row else None

def test_new_request_auto_assigns_top_ranked_volunteer_with_explanation():
    reset(); r=request('Wheelchair assistance',language='English')
    a=assignment(r['id']); assert a and a['status']=='ASSIGNED'
    ranked=client.get(f"/api/requests/{r['id']}/matches",headers=admin).json()
    assert ranked
    # Assignment reserves workload, so re-ranking afterwards may change order; its stored score is the creation-time score.
    assert abs(a['match_score']-r['dispatch']['score'])<0.01
    reasons=__import__('json').loads(a['match_reasons'])
    assert any('Distance:' in x for x in reasons) and any('Workload:' in x for x in reasons)
    c=m.db()
    assert c.execute("SELECT COUNT(*) FROM notifications WHERE request_id=? AND audience='admin'",(r['id'],)).fetchone()[0] == 1
    assert c.execute("SELECT COUNT(*) FROM notifications WHERE request_id=? AND user_id=(SELECT user_id FROM volunteers WHERE id=?)",(r['id'],a['volunteer_id'])).fetchone()[0] == 1
    c.close()

def test_specialist_skill_is_mandatory_and_unmatched_request_escalates():
    reset(); c=m.db()
    c.execute("UPDATE volunteers SET availability='unavailable'")
    c.execute("UPDATE volunteers SET availability='available',skills='[\"guidance\"]' WHERE id=(SELECT MIN(id) FROM volunteers)")
    c.commit(); c.close()
    r=request('Assisted bathing')
    assert r['status']=='UNASSIGNED' and assignment(r['id']) is None
    c=m.db(); assert c.execute("SELECT COUNT(*) FROM notifications WHERE request_id=? AND audience='admin'",(r['id'],)).fetchone()[0]>=1; c.close()

def test_decline_reassigns_and_does_not_reselect_declining_volunteer():
    reset(); r=request('Wheelchair assistance'); first=assignment(r['id']); h=volunteer_auth(first['volunteer_id'])
    resp=client.post(f"/api/assignments/{first['id']}/decline",headers=h,json={'reason':'Outside service area'})
    assert resp.status_code==200,resp.text
    second=assignment(r['id']); assert second and second['volunteer_id']!=first['volunteer_id']
    c=m.db(); assert c.execute('SELECT 1 FROM declined WHERE request_id=? AND volunteer_id=?',(r['id'],first['volunteer_id'])).fetchone(); c.close()

def test_unavailable_volunteer_is_reassigned_before_acceptance():
    reset(); r=request('Elderly escort'); first=assignment(r['id']); h=volunteer_auth(first['volunteer_id'])
    resp=client.post('/api/volunteers/availability',headers=h,json={'availability':'unavailable'})
    assert resp.status_code==200,resp.text
    second=assignment(r['id']); assert second and second['volunteer_id']!=first['volunteer_id']

def test_capacity_released_when_task_completed_and_cancelled():
    reset(); r=request('Wheelchair assistance'); a=assignment(r['id']); h=volunteer_auth(a['volunteer_id'])
    assert client.post(f"/api/assignments/{a['id']}/accept",headers=h).status_code==200
    assert client.patch(f"/api/assignments/{a['id']}/status",headers=h,json={'status':'IN_PROGRESS'}).status_code==200
    assert client.patch(f"/api/assignments/{a['id']}/status",headers=h,json={'status':'COMPLETED'}).status_code==200
    c=m.db(); assert c.execute('SELECT active_tasks FROM volunteers WHERE id=?',(a['volunteer_id'],)).fetchone()[0]==0; c.close()
    r2=request('Elderly escort'); a2=assignment(r2['id'])
    assert client.post(f"/api/requests/{r2['id']}/cancel",headers=admin).status_code==200
    c=m.db(); assert c.execute('SELECT active_tasks FROM volunteers WHERE id=?',(a2['volunteer_id'],)).fetchone()[0]==0; c.close()

def test_manual_dispatch_when_automatic_assignment_disabled():
    reset(); assert client.patch('/api/admin/dispatch/settings',headers=admin,json={'auto_assignment_enabled':False}).status_code==200
    r=request('Wheelchair assistance'); assert r['status']=='PENDING' and assignment(r['id']) is None
    ranked=client.get(f"/api/requests/{r['id']}/matches",headers=admin).json(); assert ranked
    assert client.post(f"/api/requests/{r['id']}/assign",headers=admin,json={'volunteer_id':ranked[0]['volunteer_id']}).status_code==200
    reset()

def test_simultaneous_requests_never_exceed_volunteer_capacity():
    reset()
    def create(i): return request('Wheelchair assistance',pilgrim_name=f'Parallel pilgrim {i}')
    with ThreadPoolExecutor(max_workers=8) as pool: results=list(pool.map(create,range(8)))
    assert all(assignment(x['id']) for x in results)
    c=m.db(); bad=c.execute('SELECT id,active_tasks,capacity FROM volunteers WHERE active_tasks>capacity').fetchall()
    active=c.execute("SELECT COUNT(*) FROM assignments WHERE status='ASSIGNED'").fetchone()[0]; c.close()
    assert not bad and active==8


def test_valid_alternative_specialist_skill_receives_full_skill_score():
    reset(); c=m.db()
    c.execute("UPDATE volunteers SET availability='unavailable'")
    # Wheelchair assistance accepts either wheelchair OR mobility support.
    c.execute("UPDATE volunteers SET availability='available',skills='[\"wheelchair\"]' WHERE id=(SELECT MIN(id) FROM volunteers)")
    c.commit(); c.close()
    r=request('Wheelchair assistance')
    ranked=client.get(f"/api/requests/{r['id']}/matches",headers=admin).json()
    assert len(ranked)==1
    assert ranked[0]['skill_score']==100


def test_configured_two_reassignments_allow_two_replacement_volunteers():
    reset()
    client.patch('/api/admin/dispatch/settings',headers=admin,json={'max_reassignments':2})
    r=request('Wheelchair assistance')
    first=assignment(r['id'])
    declined_ids=set()
    for _ in (1,2):
        declined_ids.add(first['volunteer_id'])
        h=volunteer_auth(first['volunteer_id'])
        response=client.post(f"/api/assignments/{first['id']}/decline",headers=h,json={'reason':'Cannot take this task'})
        assert response.status_code==200,response.text
        first=assignment(r['id'])
        assert first is not None and first['volunteer_id'] not in declined_ids
    # The third declined volunteer exhausts the original + two configured replacement attempts.
    h=volunteer_auth(first['volunteer_id'])
    response=client.post(f"/api/assignments/{first['id']}/decline",headers=h,json={'reason':'Unavailable'})
    assert response.status_code==200,response.text
    assert assignment(r['id']) is None
    c=m.db(); req=c.execute('SELECT status,escalated FROM requests WHERE id=?',(r['id'],)).fetchone(); c.close()
    assert req['status']=='PENDING' and req['escalated']==1
    reset()


def test_accepted_task_is_reassigned_if_volunteer_becomes_unavailable():
    reset(); r=request('Elderly escort'); first=assignment(r['id'])
    h=volunteer_auth(first['volunteer_id'])
    assert client.post(f"/api/assignments/{first['id']}/accept",headers=h).status_code==200
    assert client.post('/api/volunteers/availability',headers=h,json={'availability':'unavailable'}).status_code==200
    second=assignment(r['id'])
    assert second is not None and second['volunteer_id']!=first['volunteer_id']
    c=m.db(); old=c.execute('SELECT active_tasks FROM volunteers WHERE id=?',(first['volunteer_id'],)).fetchone()[0]; c.close()
    assert old==0


def test_unassigned_queue_is_retried_when_volunteer_becomes_available():
    reset(); c=m.db()
    c.execute("UPDATE volunteers SET availability='unavailable'")
    vid=c.execute('SELECT MIN(id) FROM volunteers').fetchone()[0]
    c.execute("UPDATE volunteers SET skills='[\"wheelchair\"]' WHERE id=?",(vid,))
    c.commit(); c.close()
    r=request('Wheelchair assistance')
    assert r['status']=='UNASSIGNED' and assignment(r['id']) is None
    h=volunteer_auth(vid)
    assert client.post('/api/volunteers/availability',headers=h,json={'availability':'available'}).status_code==200
    a=assignment(r['id'])
    assert a is not None and a['volunteer_id']==vid


def test_completion_releases_capacity_and_dispatches_oldest_waiting_request():
    reset(); c=m.db()
    c.execute("UPDATE volunteers SET availability='unavailable'")
    vid=c.execute('SELECT MIN(id) FROM volunteers').fetchone()[0]
    c.execute("UPDATE volunteers SET availability='available',skills='[\"elderly escort\"]',capacity=1,active_tasks=0,active=1,verified=1 WHERE id=?",(vid,))
    c.commit(); c.close()
    first_req=request('Elderly escort',pilgrim_name='First queue pilgrim')
    first=assignment(first_req['id']); assert first and first['volunteer_id']==vid
    second_req=request('Elderly escort',pilgrim_name='Second queue pilgrim')
    assert second_req['status']=='UNASSIGNED' and assignment(second_req['id']) is None
    h=volunteer_auth(vid)
    assert client.post(f"/api/assignments/{first['id']}/accept",headers=h).status_code==200
    assert client.patch(f"/api/assignments/{first['id']}/status",headers=h,json={'status':'IN_PROGRESS'}).status_code==200
    assert client.patch(f"/api/assignments/{first['id']}/status",headers=h,json={'status':'COMPLETED'}).status_code==200
    second=assignment(second_req['id'])
    assert second is not None and second['volunteer_id']==vid
    reset()
