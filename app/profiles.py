"""Pilgrim registration and profiles. Adds one table; existing tables are not altered."""
import re, secrets, sqlite3
from typing import Literal, Optional
from fastapi import Depends, Header, HTTPException
from pydantic import BaseModel, ConfigDict, field_validator

def mobile_number(v):
    v = re.sub(r"[\s-]", "", v or "")
    v = re.sub(r"^(\+91|0)(?=\d{10}$)", "", v)
    if not re.fullmatch(r"[6-9]\d{9}", v):
        raise ValueError("Enter a valid 10-digit Indian mobile number")
    return v

def login_id(v):
    """Pilgrim accounts are stored under a synthetic address built from the mobile."""
    try: return f"{mobile_number(v)}@pilgrim.invalid"
    except ValueError: return v.strip()

def strong(v):
    if not (8 <= len(v) <= 72 and re.search(r"[A-Za-z]", v) and re.search(r"\d", v)):
        raise ValueError("Password needs 8 to 72 characters with a letter and a number")
    return v

class Profile(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # rejects "role"
    name: str
    age_group: Literal["Under 18", "18-39", "40-59", "60-74", "75+"]
    gender: Literal["", "Female", "Male", "Other"] = ""
    language: Literal["English", "Telugu", "Hindi", "Tamil", "Kannada", "Malayalam"]
    emergency_contact: str = ""
    accessibility: str = ""
    share_consent: bool = False

    @field_validator("name")
    def _name(cls, v):
        if not 2 <= len(v) <= 100: raise ValueError("Full name needs 2 to 100 characters")
        return v
    @field_validator("emergency_contact")
    def _emergency(cls, v): return mobile_number(v) if v else ""
    @field_validator("accessibility")
    def _access(cls, v):
        if len(v) > 300: raise ValueError("Keep accessibility requirements under 300 characters")
        return v

class Register(Profile):
    mobile: str
    password: str
    confirm_password: str
    _mobile = field_validator("mobile")(lambda cls, v: mobile_number(v))
    _password = field_validator("password")(lambda cls, v: strong(v))

class PasswordIn(BaseModel):
    current_password: str
    new_password: str
    _new = field_validator("new_password")(lambda cls, v: strong(v))

FIELDS = ("age_group", "gender", "language", "emergency_contact", "accessibility", "share_consent")

def register_routes(app, db, pw_hash, check_pw, stamp, current_user, require, can_view_request):
    c = db()
    c.execute("""CREATE TABLE IF NOT EXISTS pilgrim_profiles(
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        mobile TEXT UNIQUE NOT NULL, age_group TEXT NOT NULL, gender TEXT, language TEXT NOT NULL,
        emergency_contact TEXT, accessibility TEXT, share_consent INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL)""")
    c.commit(); c.close()

    def read(c, uid):
        return c.execute("SELECT * FROM pilgrim_profiles WHERE user_id=?", (uid,)).fetchone()

    @app.post("/api/register", status_code=201)
    def register(data: Register):
        if data.password != data.confirm_password:
            raise HTTPException(422, "Passwords do not match")
        c = db()
        try:
            uid = c.execute("INSERT INTO users(name,email,password_hash,role,created_at) VALUES(?,?,?,'pilgrim',?)",
                            (data.name, login_id(data.mobile), pw_hash(data.password), stamp())).lastrowid
            c.execute(f"INSERT INTO pilgrim_profiles(user_id,mobile,{','.join(FIELDS)},updated_at) VALUES(?,?,?,?,?,?,?,?,?)",
                      (uid, data.mobile, *[getattr(data, f) for f in FIELDS], stamp()))
            token = secrets.token_urlsafe(32)
            c.execute("INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,?)", (token, uid, stamp()))
            c.commit()
        except sqlite3.IntegrityError:
            raise HTTPException(409, "An account with this mobile number already exists")
        finally:
            c.close()
        return {"token": token}

    @app.get("/api/profile")
    def get_profile(user=Depends(current_user)):
        require(user, "pilgrim")
        c = db(); row = read(c, user["id"]); c.close()
        return {"name": user["name"], "profile": dict(row) if row else None}

    @app.put("/api/profile")
    def put_profile(data: Profile, user=Depends(current_user)):
        require(user, "pilgrim")
        c = db()
        if not read(c, user["id"]):
            c.close(); raise HTTPException(409, "Shared demo accounts have no editable profile")
        c.execute("UPDATE users SET name=? WHERE id=?", (data.name, user["id"]))
        c.execute(f"UPDATE pilgrim_profiles SET {','.join(f + '=?' for f in FIELDS)},updated_at=? WHERE user_id=?",
                  (*[getattr(data, f) for f in FIELDS], stamp(), user["id"]))
        c.commit(); c.close()
        return {"ok": True}

    @app.post("/api/profile/password")
    def change_password(data: PasswordIn, authorization: str = Header(default=""), user=Depends(current_user)):
        require(user, "pilgrim")
        c = db()
        stored = c.execute("SELECT password_hash FROM users WHERE id=?", (user["id"],)).fetchone()[0]
        if not read(c, user["id"]) or not check_pw(data.current_password, stored):
            c.close(); raise HTTPException(400, "Current password is incorrect, or this is a demo account")
        c.execute("UPDATE users SET password_hash=? WHERE id=?", (pw_hash(data.new_password), user["id"]))
        c.execute("DELETE FROM sessions WHERE user_id=? AND token<>?", (user["id"], authorization.split(" ", 1)[-1]))
        c.commit(); c.close()
        return {"ok": True}

    @app.get("/api/requests/{request_id}/support")
    def support_info(request_id: int, user=Depends(current_user)):
        """Sensitive details: only with consent, only for staff or the volunteer on an open task."""
        require(user, "admin", "helpdesk", "volunteer")
        c = db()
        req = c.execute("SELECT * FROM requests WHERE id=?", (request_id,)).fetchone()
        allowed = req and can_view_request(c, user, req) and not (user["role"] == "volunteer" and req["status"] == "COMPLETED")
        row = read(c, req["pilgrim_id"]) if allowed else None
        c.close()
        if not allowed: raise HTTPException(404, "Request not found")
        if not row or not row["share_consent"]: return {}
        return {"emergency_contact": row["emergency_contact"], "accessibility": row["accessibility"]}
