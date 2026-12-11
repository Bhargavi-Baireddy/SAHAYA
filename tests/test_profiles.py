from test_api import client, login

BODY = {"name": "Kamala Devi", "mobile": "9876543210", "age_group": "60-74", "language": "Tamil",
        "emergency_contact": "9123456780", "accessibility": "Wheelchair", "password": "yatra1234", "confirm_password": "yatra1234"}

def auth(mobile, password):
    r = client.post("/api/login", json={"email": mobile, "password": password})
    return {"Authorization": "Bearer " + r.json()["token"]} if r.status_code == 200 else None

def test_registration_profile_autofill_and_permissions():
    r = client.post("/api/register", json=BODY); assert r.status_code == 201, r.text
    assert client.post("/api/register", json={**BODY, "mobile": "+91 98765 43210"}).status_code == 409
    for bad in ({"role": "admin"}, {"mobile": "123"}, {"password": "short", "confirm_password": "short"}, {"confirm_password": "other1234"}):
        assert client.post("/api/register", json={**BODY, "mobile": "9000000001", **bad}).status_code == 422, bad
    me = auth("9876543210", "yatra1234"); assert client.get("/api/me", headers=me).json()["role"] == "pilgrim"
    assert client.get("/api/volunteers", headers=me).status_code == 403
    assert client.get("/api/analytics", headers=me).status_code == 403

    edit = {k: BODY[k] for k in ("name", "age_group", "language", "emergency_contact", "accessibility")}
    assert client.put("/api/profile", headers=me, json={**edit, "language": "Kannada"}).status_code == 200
    assert client.get("/api/profile", headers=me).json()["profile"]["language"] == "Kannada"

    ghat = client.get("/api/ghats", headers=me).json()[0]["id"]
    rid = client.post("/api/requests", headers=me, json={"pilgrim_name": "Kamala Devi", "assistance_type": "Elderly escort", "ghat_id": ghat}).json()["id"]
    assert client.get(f"/api/requests/{rid}", headers=me).json()["contact"] == "9876543210"

    admin, other = login("admin@sahaya.demo"), login("volunteer2@sahaya.demo")
    url = f"/api/requests/{rid}/support"
    assert client.get(url, headers=admin).json() == {}  # no consent yet
    client.put("/api/profile", headers=me, json={**edit, "share_consent": True})
    assert client.get(url, headers=admin).json()["emergency_contact"] == "9123456780"
    assert client.get(url, headers=other).status_code == 404  # not assigned
    assert client.get(url, headers=me).status_code == 403
    assert client.get("/api/profile", headers=admin).status_code == 403

    pw = {"current_password": "yatra1234", "new_password": "newpass123"}
    assert client.post("/api/profile/password", headers=me, json=pw).status_code == 200
    assert auth("9876543210", "yatra1234") is None and auth("9876543210", "newpass123")
    demo = login("pilgrim@sahaya.demo")
    assert client.post("/api/profile/password", headers=demo, json={**pw, "current_password": "sahaya123"}).status_code == 400
