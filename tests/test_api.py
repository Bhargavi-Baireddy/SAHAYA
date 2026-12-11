"""End-to-end API tests (run with: pip install -r requirements-dev.txt && pytest)."""
import os, sys, tempfile
from pathlib import Path

_tmp = tempfile.mkdtemp()
os.environ["SAHAYA_DB"] = str(Path(_tmp) / "test.db")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402
from app import main as m  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app)

def login(email):
    r = client.post("/api/login", json={"email": email, "password": "sahaya123"})
    assert r.status_code == 200, r.text
    return {"Authorization": "Bearer " + r.json()["token"]}

def test_full_original_flow_still_works():
    pilgrim, admin = login("pilgrim@sahaya.demo"), login("admin@sahaya.demo")
    ghat = client.get("/api/ghats", headers=pilgrim).json()[0]["id"]
    r = client.post("/api/requests", headers=pilgrim, json={"pilgrim_name": "Test Pilgrim", "assistance_type": "Wheelchair assistance", "ghat_id": ghat})
    assert r.status_code == 200 and r.json()["priority"] == "HIGH"
    rid = r.json()["id"]
    matches = client.get(f"/api/requests/{rid}/matches", headers=admin).json()
    assert matches and {"proximity_score", "load_score", "reasons"} <= set(matches[0])
    vid = matches[0]["volunteer_id"]
    assert client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": vid}).status_code == 200
    assert client.post(f"/api/requests/{rid}/assign", headers=admin, json={"volunteer_id": vid}).status_code == 409
    c = m.db(); vemail = c.execute("SELECT u.email FROM volunteers v JOIN users u ON u.id=v.user_id WHERE v.id=?", (vid,)).fetchone()["email"]; c.close()
    vol = login(vemail)
    row = [x for x in client.get("/api/requests", headers=vol).json() if x["id"] == rid][0]
    aid = row["assignment_id"]
    assert client.post(f"/api/assignments/{aid}/accept", headers=vol).status_code == 200
    assert client.patch(f"/api/assignments/{aid}/status", headers=vol, json={"status": "IN_PROGRESS"}).status_code == 200
    assert client.patch(f"/api/assignments/{aid}/status", headers=vol, json={"status": "COMPLETED"}).status_code == 200
    detail = client.get(f"/api/requests/{rid}", headers=pilgrim).json()
    kinds = [e["kind"] for e in detail["events"]]
    assert [kind for kind in kinds if kind != "MANUAL_OVERRIDE"] == ["CREATED", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "COMPLETED"]
    # feedback: only once, only by the owner
    assert client.post(f"/api/requests/{rid}/feedback", headers=admin, json={"rating": 5}).status_code == 403
    assert client.post(f"/api/requests/{rid}/feedback", headers=pilgrim, json={"rating": 5, "feedback": "Kind"}).status_code == 200
    assert client.post(f"/api/requests/{rid}/feedback", headers=pilgrim, json={"rating": 4}).status_code == 409
    assert client.post(f"/api/requests/{rid}/feedback", headers=pilgrim, json={"rating": 9}).status_code == 422

def test_sos_is_critical_and_rate_limited():
    p = login("pilgrim@sahaya.demo")
    r = client.post("/api/sos", headers=p, json={"latitude": 16.96, "longitude": 81.78})
    assert r.status_code == 200 and r.json()["priority"] == "CRITICAL"
    assert "108" in r.json()["message"]
    assert client.post("/api/sos", headers=p, json={}).status_code == 409
    assert client.post("/api/sos", headers=login("volunteer1@sahaya.demo"), json={}).status_code == 403

def test_request_visibility_is_role_scoped():
    admin = login("admin@sahaya.demo")
    other = client.post("/api/login", json={"email": "volunteer2@sahaya.demo", "password": "sahaya123"}).json()["token"]
    rid = client.get("/api/requests", headers=admin).json()[0]["id"]
    assert client.get(f"/api/requests/{rid}", headers={"Authorization": "Bearer " + other}).status_code == 404

def test_demo_data_and_analytics():
    admin = login("admin@sahaya.demo")
    assert client.post("/api/admin/seed-demo", headers=login("pilgrim@sahaya.demo")).status_code == 403
    r = client.post("/api/admin/seed-demo", headers=admin); assert r.status_code == 200
    assert client.post("/api/admin/seed-demo", headers=admin).status_code == 409
    an = client.get("/api/analytics", headers=admin).json()
    assert len(an["trend"]) == 7 and an["avg_rating"] and an["avg_resolution_minutes"] and an["completion_rate"] > 0
    assert client.get("/api/volunteers", headers=admin).json()[0]["completed"] >= 1
    assert client.get("/api/ghats/status", headers=admin).json()[0]["demand"] in ("LOW", "MODERATE", "HIGH")
    assert client.get("/api/events?limit=5", headers=admin).json()
    assert client.post("/api/admin/clear-demo", headers=admin).json()["removed"] == 30
    assert not any(x.get("is_demo") for x in client.get("/api/requests", headers=admin).json())

def test_logout_invalidates_session():
    h = login("helpdesk@sahaya.demo")
    assert client.get("/api/me", headers=h).status_code == 200
    client.post("/api/logout", headers=h)
    assert client.get("/api/me", headers=h).status_code == 401


def test_voice_companion_requires_auth_and_returns_multilingual_fallback(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    assert client.post("/api/voice/chat", json={"message":"I need a wheelchair","language":"English"}).status_code == 401
    pilgrim = login("pilgrim@sahaya.demo")
    for language in ["English", "Telugu", "Hindi", "Tamil", "Kannada", "Malayalam"]:
        response = client.post("/api/voice/chat", headers=pilgrim,
            json={"message":"I need a wheelchair","language":language,"history":[]})
        assert response.status_code == 200, response.text
        payload = response.json()
        assert payload["engine"] == "local"
        assert payload["language"] == language
        assert payload["reply"]

def test_voice_companion_emergency_fallback_does_not_claim_sos(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    pilgrim = login("pilgrim@sahaya.demo")
    response = client.post("/api/voice/chat", headers=pilgrim,
        json={"message":"This is an emergency, help now","language":"English"})
    assert response.status_code == 200
    assert "112" in response.json()["reply"] and "108" in response.json()["reply"]
    assert "has not contacted emergency services" in response.json()["reply"]


def test_voice_tts_requires_auth_and_never_uses_wrong_locale(monkeypatch):
    assert client.post("/api/voice/tts", json={"text": "hello", "language": "en-IN"}).status_code == 401
    pilgrim = login("pilgrim@sahaya.demo")
    monkeypatch.setenv("AZURE_SPEECH_KEY", "test-secret")
    monkeypatch.setenv("AZURE_SPEECH_REGION", "eastus")

    class FakeResponse:
        def __enter__(self): return self
        def __exit__(self, *args): return False
        def read(self, _limit=-1): return b"ID3-test-audio"

    seen = []
    def fake_urlopen(request, timeout=0):
        seen.append((request.full_url, request.data.decode("utf-8"), request.headers, timeout))
        return FakeResponse()
    monkeypatch.setattr(m.urllib.request, "urlopen", fake_urlopen)

    samples = {
        "en-IN": ("en-IN-NeerjaNeural", "Welcome to SAHAYA AI. How can I help you?"),
        "te-IN": ("te-IN-ShrutiNeural", "సహాయ ఏఐకి స్వాగతం. నేను మీకు ఎలా సహాయం చేయగలను?"),
        "hi-IN": ("hi-IN-SwaraNeural", "सहाय एआई में आपका स्वागत है। मैं आपकी कैसे मदद कर सकता हूँ?"),
        "ta-IN": ("ta-IN-PallaviNeural", "சஹாயா ஏஐக்கு வரவேற்கிறோம். நான் உங்களுக்கு எப்படி உதவ முடியும்?"),
        "kn-IN": ("kn-IN-SapnaNeural", "ಸಹಾಯ ಏಐಗೆ ಸ್ವಾಗತ. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?"),
        "ml-IN": ("ml-IN-SobhanaNeural", "സഹായ എഐയിലേക്ക് സ്വാഗതം. എനിക്ക് നിങ്ങളെ എങ്ങനെ സഹായിക്കാനാകും?"),
    }
    for locale, (voice, sample) in samples.items():
        response = client.post("/api/voice/tts", headers=pilgrim,
            json={"text": sample + " & SAHAYA", "language": locale})
        assert response.status_code == 200, response.text
        assert response.headers["content-type"].startswith("audio/mpeg")
        assert response.content == b"ID3-test-audio"
        assert voice in seen[-1][1]
        assert f'xml:lang="{locale}"' in seen[-1][1]
        assert "&amp; SAHAYA" in seen[-1][1]


def test_voice_tts_reports_unconfigured_provider(monkeypatch):
    monkeypatch.delenv("AZURE_SPEECH_KEY", raising=False)
    monkeypatch.delenv("AZURE_SPEECH_REGION", raising=False)
    response = client.post("/api/voice/tts", headers=login("pilgrim@sahaya.demo"),
        json={"text": "hello", "language": "te-IN"})
    assert response.status_code == 503
    assert "not configured" in response.json()["detail"]
