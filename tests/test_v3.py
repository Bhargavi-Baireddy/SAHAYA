"""v3 tests: phone/IVR, tracking, handover code, auto-reassign, languages, AI parse, handoff, dedupe."""
import os, sys, tempfile, itertools
from pathlib import Path

_tmp = tempfile.mkdtemp()
os.environ.setdefault("SAHAYA_DB", str(Path(_tmp) / "test_v3.db"))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402
from app import main as m  # noqa: E402

client = TestClient(m.app)
_n = itertools.count(1)

def login(email):
    r = client.post("/api/login", json={"email": email, "password": "sahaya123"})
    assert r.status_code == 200, r.text
    return {"Authorization": "Bearer " + r.json()["token"]}

def free_all_volunteers():
    c = m.db(); c.execute("DELETE FROM assignments"); c.execute("DELETE FROM declined")
    c.execute("UPDATE volunteers SET active_tasks=0, availability='available'"); c.commit(); c.close()

def login_volunteer_id(vid):
    c=m.db(); row=c.execute("SELECT u.email FROM volunteers v JOIN users u ON u.id=v.user_id WHERE v.id=?",(vid,)).fetchone(); c.close()
    return login(row["email"])

def new_req(h, atype="Elderly escort", ghat=None, **extra):
    ghat = ghat or client.get("/api/ghats", headers=h).json()[0]["id"]
    body = {"pilgrim_name": f"Test Person {next(_n)}", "assistance_type": atype, "ghat_id": ghat, **extra}
    r = client.post("/api/requests", headers=h, json=body)
    assert r.status_code == 200, r.text
    return r.json()

def call(sid, frm, digits=None):
    body = {"sid": sid, "from": frm}
    if digits is not None: body["digits"] = digits
    r = client.post("/api/voice/ivr", json=body); assert r.status_code == 200, r.text
    return r.json()

# ---------------------------------------------------------------- phone / IVR
def test_ivr_full_call_in_telugu_creates_request_and_status_menu():
    admin = login("admin@sahaya.demo")
    r = call("SIM-t1", "+919800000001"); assert r["state"] == "lang" and r["gather"]
    r = call("SIM-t1", "+919800000001", "2"); assert r["state"] == "type" and "వీల్‌చైర్" in r["say"] and r["say_lang"] == "te-IN"
    assert call("SIM-t1", "+919800000001", "7")["state"] == "type"          # invalid digit repeats the menu
    r = call("SIM-t1", "+919800000001", "1"); assert r["state"] == "ghat"
    r = call("SIM-t1", "+919800000001", "1"); assert r["state"] == "confirm"
    r = call("SIM-t1", "+919800000001", "1")
    assert r["end"] and r["request_id"] and len(r["handover_code"]) == 4
    req = [x for x in client.get("/api/requests", headers=admin).json() if x["id"] == r["request_id"]][0]
    assert req["source"] == "call" and req["language"] == "Telugu" and req["priority"] == "HIGH" and req["contact"] == "+919800000001"
    # same caller phones again -> offered status of the active request
    r2 = call("SIM-t2", "+919800000001"); r2 = call("SIM-t2", "+919800000001", "2")
    assert r2["state"] == "menu" and "వాలంటీర్" in r2["say"]
    # duplicate (same number, same help, same ghat) is not created twice
    for d in ("2", "1", "1", "1"): last = call("SIM-t2", "+919800000001", d)
    assert last["request_id"] == r["request_id"]

def test_ivr_sos_by_phone_is_critical_and_mentions_108():
    admin = login("admin@sahaya.demo")
    call("SIM-s1", "+919800000002"); call("SIM-s1", "+919800000002", "1"); call("SIM-s1", "+919800000002", "9")
    r = call("SIM-s1", "+919800000002", "2")
    assert r["end"] and "108" in r["say"]
    req = [x for x in client.get("/api/requests", headers=admin).json() if x["id"] == r["request_id"]][0]
    assert req["priority"] == "CRITICAL" and req["assistance_type"] == "Emergency SOS"

def test_ivr_twilio_form_post_returns_twiml_and_validates_input():
    r = client.post("/api/voice/ivr", content="CallSid=CAtwilio1&From=%2B919800000003", headers={"content-type": "application/x-www-form-urlencoded"})
    assert r.status_code == 200 and "application/xml" in r.headers["content-type"] and "<Gather" in r.text and "<Say" in r.text
    assert client.post("/api/voice/ivr", json={"from": "+91980"}).status_code == 400          # missing sid
    assert client.post("/api/voice/ivr", json={"sid": "SIM-bad", "from": "abc;drop"}).status_code == 400

def test_ivr_webhook_secret_enforced_for_twilio_style(monkeypatch):
    monkeypatch.setenv("SAHAYA_VOICE_SECRET", "s3cret")
    body = "CallSid=CAsecret1&From=%2B919800000004"; h = {"content-type": "application/x-www-form-urlencoded"}
    assert client.post("/api/voice/ivr", content=body, headers=h).status_code == 401
    assert client.post("/api/voice/ivr?key=s3cret", content=body, headers=h).status_code == 200

def test_calls_log_is_staff_only_and_masks_numbers():
    call("SIM-log", "+919800000005")
    assert client.get("/api/calls", headers=login("pilgrim@sahaya.demo")).status_code == 403
    rows = client.get("/api/calls", headers=login("helpdesk@sahaya.demo")).json()
    assert rows and all("••••" in r["from_number"] for r in rows if len(r["from_number"] or "") > 7)

# ---------------------------------------------------------------- tracking + handover
def test_tracking_link_is_public_and_leaks_no_personal_data():
    p = login("pilgrim@sahaya.demo"); r = new_req(p)
    assert len(r["track_token"]) == 24 and len(r["handover_code"]) == 4
    t = client.get(f"/api/track/{r['track_token']}")          # no auth header
    assert t.status_code == 200
    body = t.json(); assert body["status"] in ("PENDING", "MATCHED", "UNASSIGNED") and "pilgrim_name" not in body and "handover_code" not in body and "contact" not in body
    assert client.get("/api/track/" + "0" * 24).status_code == 404
    assert client.get("/api/track/not-a-token").status_code == 404

def test_handover_code_is_hidden_from_volunteer_and_checked_on_start():
    free_all_volunteers()
    p, admin = login("pilgrim@sahaya.demo"), login("admin@sahaya.demo")
    r = new_req(p, "Wheelchair assistance"); rid = r["id"]
    best = client.get(f"/api/requests/{rid}/matches", headers=admin).json()[0]
    assert client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": best["volunteer_id"]}).status_code == 200
    vol = login_volunteer_id(best["volunteer_id"])
    row = [x for x in client.get("/api/requests", headers=vol).json() if x["id"] == rid][0]
    assert "handover_code" not in row and "handover_code" not in client.get(f"/api/requests/{rid}", headers=vol).json()
    assert client.get(f"/api/requests/{rid}", headers=p).json()["handover_code"] == r["handover_code"]
    aid = row["assignment_id"]
    assert client.post(f"/api/assignments/{aid}/accept", headers=vol).status_code == 200
    wrong = "0000" if r["handover_code"] != "0000" else "1111"
    assert client.patch(f"/api/assignments/{aid}/status", headers=vol, json={"status": "IN_PROGRESS", "code": wrong}).status_code == 400
    assert client.patch(f"/api/assignments/{aid}/status", headers=vol, json={"status": "IN_PROGRESS", "code": r["handover_code"]}).status_code == 200
    kinds = [(e["kind"], e["message"]) for e in client.get(f"/api/requests/{rid}", headers=p).json()["events"]]
    assert any("handover code verified" in msg for _, msg in kinds)
    client.patch(f"/api/assignments/{aid}/status", headers=vol, json={"status": "COMPLETED"})

def test_handover_code_can_be_made_mandatory(monkeypatch):
    free_all_volunteers(); monkeypatch.setenv("SAHAYA_REQUIRE_HANDOVER", "1")
    p, admin = login("pilgrim@sahaya.demo"), login("admin@sahaya.demo")
    rid = new_req(p, "Elderly escort")["id"]
    best = client.get(f"/api/requests/{rid}/matches", headers=admin).json()[0]
    client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": best["volunteer_id"]})
    vol = login_volunteer_id(best["volunteer_id"])
    aid = [x for x in client.get("/api/requests", headers=vol).json() if x["id"] == rid][0]["assignment_id"]
    assert client.patch(f"/api/assignments/{aid}/status", headers=vol, json={"status": "IN_PROGRESS"}).status_code == 400
    free_all_volunteers()

# ---------------------------------------------------------------- timeouts / decline / escalation
def test_no_response_auto_reassigns_then_escalates(monkeypatch):
    free_all_volunteers()
    p, admin = login("pilgrim@sahaya.demo"), login("admin@sahaya.demo")
    rid = new_req(p, "Wheelchair assistance")["id"]
    first = client.get(f"/api/requests/{rid}/matches", headers=admin).json()[0]
    client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": first["volunteer_id"]})
    monkeypatch.setenv("SAHAYA_ACCEPT_TIMEOUT_SECONDS", "-1")                  # everything assigned is now overdue
    assert client.post("/api/admin/sweep-timeouts", headers=admin).json()["released"] >= 1
    d = client.get(f"/api/requests/{rid}", headers=admin).json()
    assert d["status"] == "MATCHED" and d["volunteer_name"] and d["volunteer_name"] != first["name"]   # a different volunteer took over
    assert d["timeout_count"] == 1 and not d["escalated"]
    client.post("/api/admin/sweep-timeouts", headers=admin)                    # second no-response: second replacement is allowed
    d = client.get(f"/api/requests/{rid}", headers=admin).json()
    assert d["status"] == "MATCHED" and d["volunteer_name"] is not None and not d["escalated"]
    client.post("/api/admin/sweep-timeouts", headers=admin)                    # third no-response exhausts two reassignments
    d = client.get(f"/api/requests/{rid}", headers=admin).json()
    assert d["status"] == "PENDING" and d["escalated"] == 1 and d["volunteer_name"] is None
    kinds = [e["kind"] for e in d["events"]]
    assert kinds.count("TIMED_OUT") == 3 and kinds.count("REASSIGNED") >= 2 and "ESCALATED" in kinds
    assert client.get("/api/analytics", headers=admin).json()["escalated_open"] >= 1
    # the volunteers who ignored it were freed
    assert all(v["availability"] == "available" and v["active_tasks"] == 0 for v in client.get("/api/volunteers", headers=admin).json() if v["verified"])
    free_all_volunteers()

def test_volunteer_can_decline_and_next_best_is_assigned():
    free_all_volunteers()
    p, admin = login("pilgrim@sahaya.demo"), login("admin@sahaya.demo")
    rid = new_req(p, "Elderly escort")["id"]
    first = client.get(f"/api/requests/{rid}/matches", headers=admin).json()[0]
    client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": first["volunteer_id"]})
    vol = login_volunteer_id(first["volunteer_id"])
    aid = [x for x in client.get("/api/requests", headers=vol).json() if x["id"] == rid][0]["assignment_id"]
    assert client.post(f"/api/assignments/{aid}/decline", headers=p).status_code == 403
    assert client.post(f"/api/assignments/{aid}/decline", headers=vol).status_code == 200
    d = client.get(f"/api/requests/{rid}", headers=admin).json()
    assert d["volunteer_name"] and d["volunteer_name"] != first["name"]
    assert "DECLINED" in [e["kind"] for e in d["events"]]
    free_all_volunteers()

# ---------------------------------------------------------------- matching: language, gender, verification
def test_unverified_volunteers_are_never_suggested_or_assignable():
    free_all_volunteers()
    admin = login("admin@sahaya.demo"); rid = new_req(login("pilgrim@sahaya.demo"), "Wheelchair assistance")["id"]
    ms = client.get(f"/api/requests/{rid}/matches", headers=admin).json()
    assert "Volunteer Mohan" not in [x["name"] for x in ms]
    mohan = [v for v in client.get("/api/volunteers", headers=admin).json() if v["name"].endswith("Mohan")][0]
    assert mohan["verified"] is False
    assert client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": mohan["id"]}).status_code == 409
    assert client.patch(f"/api/volunteers/{mohan['id']}", headers=login("pilgrim@sahaya.demo"), json={"verified": True}).status_code == 403
    assert client.patch(f"/api/volunteers/{mohan['id']}", headers=admin, json={"verified": True}).status_code == 200
    assert "Volunteer Mohan" in [x["name"] for x in client.get(f"/api/requests/{rid}/matches", headers=admin).json()]
    client.patch(f"/api/volunteers/{mohan['id']}", headers=admin, json={"verified": False})

def test_gender_preference_is_a_hard_filter_for_bathing():
    free_all_volunteers(); admin = login("admin@sahaya.demo")
    rid = new_req(login("pilgrim@sahaya.demo"), "Assisted bathing", preferred_volunteer_gender="female")["id"]
    ms = client.get(f"/api/requests/{rid}/matches", headers=admin).json()
    vols = {v["name"]: v for v in client.get("/api/volunteers", headers=admin).json()}
    assert ms and all(vols[x["name"]]["gender"] == "female" for x in ms)
    assert any("female volunteer preference" in r for r in ms[0]["reasons"])

def test_language_fit_is_scored_and_explained():
    free_all_volunteers(); admin = login("admin@sahaya.demo")
    rid = new_req(login("pilgrim@sahaya.demo"), "Mobility support", language="Tamil")["id"]
    ms = client.get(f"/api/requests/{rid}/matches", headers=admin).json()
    by = {x["name"]: x for x in ms}
    assert by["Volunteer Kiran"]["language_score"] == 100
    if "Volunteer Ananya" in by: assert by["Volunteer Ananya"]["language_score"] == 30
    assert any("Speaks Tamil" in r for r in by["Volunteer Kiran"]["reasons"])
    assert {"proximity_score", "skill_score", "load_score", "language_score", "reasons"} <= set(ms[0])

# ---------------------------------------------------------------- AI understanding
def test_parse_telugu_hindi_and_urgent_notes_with_rules():
    p = login("pilgrim@sahaya.demo")
    te = client.post("/api/ai/parse", headers=p, json={"text": "నాకు వీల్‌చైర్ కావాలి"}).json()
    assert te["assistance_type"] == "Wheelchair assistance" and te["language"] == "Telugu" and te["engine"] == "rules"
    hi = client.post("/api/ai/parse", headers=p, json={"text": "मेरी दादी को सीने में दर्द है"}).json()
    assert hi["urgency"] == "CRITICAL" and hi["language"] == "Hindi" and hi["assistance_type"] == "Elderly escort"
    en = client.post("/api/ai/parse", headers=p, json={"text": "My father cannot climb the steps, knee pain"}).json()
    assert en["assistance_type"] == "Mobility support" and en["urgency"] == "HIGH"
    assert client.post("/api/ai/parse", json={"text": "hi"}).status_code == 401
    assert client.post("/api/ai/parse", headers=p, json={"text": ""}).status_code == 422

def test_llm_output_is_validated_and_urgent_rules_always_win(monkeypatch):
    p = login("pilgrim@sahaya.demo")
    monkeypatch.setattr(m, "_llm_call", lambda t: {"assistance_type": "Elderly escort", "urgency": "NORMAL", "language": "Telugu", "summary_en": "Needs escort"})
    out = client.post("/api/ai/parse", headers=p, json={"text": "chest pain, please help"}).json()
    assert out["engine"] == "llm" and out["urgency"] == "CRITICAL" and out["assistance_type"] == "Elderly escort"
    monkeypatch.setattr(m, "_llm_call", lambda t: {"assistance_type": "DROP TABLE", "urgency": "MAX"})      # garbage -> rules fallback
    assert client.post("/api/ai/parse", headers=p, json={"text": "need a wheelchair"}).json()["engine"] == "rules"
    def boom(t): raise RuntimeError("network down")
    monkeypatch.setattr(m, "_llm_call", boom)
    assert client.post("/api/ai/parse", headers=p, json={"text": "need a wheelchair"}).json()["assistance_type"] == "Wheelchair assistance"

def test_urgent_note_in_another_language_makes_request_critical():
    r = new_req(login("pilgrim@sahaya.demo"), "Elderly escort", notes="ఛాతీ నొప్పి ఉంది")
    assert r["priority"] == "CRITICAL"

# ---------------------------------------------------------------- handoff, dedupe, on-behalf
def test_medical_handoff_flow_and_metrics():
    free_all_volunteers()
    admin, helpdesk, p = login("admin@sahaya.demo"), login("helpdesk@sahaya.demo"), login("pilgrim@sahaya.demo")
    rid = new_req(p, "Mobility support")["id"]
    assert client.post(f"/api/requests/{rid}/handoff", headers=p, json={}).status_code == 403
    assert client.post(f"/api/requests/{rid}/handoff", headers=helpdesk, json={"target": "fire"}).status_code == 400
    ok = client.post(f"/api/requests/{rid}/handoff", headers=helpdesk, json={"target": "medical", "note": "Dizzy, sitting near steps"})
    assert ok.status_code == 200 and "108" in ok.json()["message"]
    assert client.post(f"/api/requests/{rid}/handoff", headers=helpdesk, json={"target": "medical"}).status_code == 409
    assert rid in [h["id"] for h in client.get("/api/handoffs", headers=admin).json()]
    an = client.get("/api/analytics", headers=admin).json(); assert an["handoffs_open"] >= 1
    assert client.post(f"/api/requests/{rid}/handoff/resolve", headers=helpdesk).status_code == 200
    assert rid not in [h["id"] for h in client.get("/api/handoffs", headers=admin).json()]
    assert {"by_source", "resolved_without_escalation_pct"} <= set(client.get("/api/analytics", headers=admin).json())

def test_volunteer_can_only_flag_handoff_on_own_assignment():
    free_all_volunteers()
    admin, p = login("admin@sahaya.demo"), login("pilgrim@sahaya.demo")
    rid = new_req(p, "Elderly escort")["id"]
    assert client.post(f"/api/requests/{rid}/handoff", headers=login("volunteer2@sahaya.demo"), json={}).status_code == 404

def test_duplicate_requests_are_caught_but_can_be_confirmed():
    p = login("pilgrim@sahaya.demo"); ghat = client.get("/api/ghats", headers=p).json()[0]["id"]
    body = {"pilgrim_name": "Dup Check Person", "assistance_type": "Facility guidance", "ghat_id": ghat}
    assert client.post("/api/requests", headers=p, json=body).status_code == 200
    again = client.post("/api/requests", headers=p, json=body); assert again.status_code == 409 and "already active" in again.json()["detail"]
    assert client.post("/api/requests", headers=p, json={**body, "confirm_duplicate": True}).status_code == 200

def test_booking_for_family_and_staff_source_are_recorded():
    p, hd = login("pilgrim@sahaya.demo"), login("helpdesk@sahaya.demo")
    r = new_req(p, "Elderly escort", on_behalf_of="Her son Ravi")
    d = client.get(f"/api/requests/{r['id']}", headers=p).json(); assert d["on_behalf_of"] == "Her son Ravi" and d["source"] == "app"
    r2 = new_req(hd, "Elderly escort", source="phone"); assert client.get(f"/api/requests/{r2['id']}", headers=hd).json()["source"] == "phone"
    r3 = new_req(p, "Elderly escort", source="phone")   # pilgrims cannot spoof a source
    assert client.get(f"/api/requests/{r3['id']}", headers=p).json()["source"] == "app"

def test_volunteer_location_update_drives_tracking_eta():
    free_all_volunteers()
    p, admin = login("pilgrim@sahaya.demo"), login("admin@sahaya.demo")
    r = new_req(p, "Wheelchair assistance"); rid = r["id"]
    best = client.get(f"/api/requests/{rid}/matches", headers=admin).json()[0]
    client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": best["volunteer_id"]})
    vol = login_volunteer_id(best["volunteer_id"])
    assert client.post("/api/volunteers/location", headers=vol, json={"latitude": 95, "longitude": 0}).status_code == 422
    req = client.get(f"/api/requests/{rid}", headers=admin).json()
    assert client.post("/api/volunteers/location", headers=vol, json={"latitude": req["latitude"] + 0.01, "longitude": req["longitude"]}).status_code == 200
    t = client.get(f"/api/track/{r['track_token']}").json()
    assert t["volunteer_first_name"] and 10 <= t["eta_minutes"] <= 20       # ~1.1 km at 4 km/h
    free_all_volunteers()

def test_static_pages_and_pwa_shell_are_served():
    assert client.get("/track/abc").status_code == 200
    assert client.get("/sw.js").headers["service-worker-allowed"] == "/"
    assert client.get("/manifest.webmanifest").status_code == 200
    assert client.get("/api/config").json()["ai_engine"] in ("rules", "llm")
