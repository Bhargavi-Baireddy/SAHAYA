"use strict";
(() => {
  const LANGS = ["English","Telugu","Hindi","Tamil","Kannada","Malayalam"];
  const opts = (list, val, blank) => (blank ? `<option value="">${blank}</option>` : "") + list.map(v => `<option value="${v}" ${v === val ? "selected" : ""}>${v}</option>`).join("");
  const input = (label, name, attrs = "", val = "") => `<div class="field"><label>${label}</label><input name="${name}" aria-label="${label}" value="${esc(val || "")}" ${attrs}></div>`;
  const fields = (p, name) => `${input("Full name", "name", 'required minlength="2" maxlength="100"', name)}
    <div class="field"><label>Age group</label><select name="age_group" required>${opts(["Under 18","18-39","40-59","60-74","75+"], p.age_group, "Select")}</select></div>
    <div class="field"><label>Gender (optional)</label><select name="gender">${opts(["Female","Male","Other"], p.gender, "Prefer not to say")}</select></div>
    <div class="field"><label>Preferred language</label><select name="language">${opts(LANGS, p.language || localStorage.getItem("sahaya_lang"))}</select></div>
    ${input("Emergency contact (optional)", "emergency_contact", 'inputmode="tel" maxlength="14"', p.emergency_contact)}
    <div class="field full-width"><label>Accessibility requirements (optional)</label><textarea name="accessibility" maxlength="300">${esc(p.accessibility || "")}</textarea></div>
    <label class="field full-width consent"><input type="checkbox" name="share_consent" ${p.share_consent ? "checked" : ""}> I agree to share my emergency contact and accessibility needs with the help desk and my assigned volunteer.</label>`;
  const values = f => ({ ...Object.fromEntries(new FormData(f)), share_consent: f.share_consent.checked });
  async function send(url, method, body) {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(Array.isArray(j.detail) ? j.detail.map(d => d.msg.replace("Value error, ", "")).join(". ") : j.detail);
    return j;
  }
  function submit(form, run) {
    form.onsubmit = async e => {
      e.preventDefault(); const err = form.querySelector(".error"), btn = form.querySelector("[type=submit]");
      err.textContent = ""; btn.disabled = true;
      try { await run(values(form)); } catch (x) { err.textContent = x.message; }
      btn.disabled = false;
    };
  }

  /* registration card, styled like the login card */
  const login = document.querySelector(".login-card");
  login.querySelector("#loginForm").insertAdjacentHTML("afterend", `<button type="button" class="btn ghost signup" id="toSignup">Sign Up as Pilgrim</button>`);
  login.insertAdjacentHTML("afterend", `<div class="login-card glass signup-card hidden"><h2>Create account</h2><form id="signupForm" class="form-grid">
    ${fields({}, "")}${input("Mobile number", "mobile", 'required inputmode="tel" maxlength="14" autocomplete="username"')}
    ${input("Password", "password", 'type="password" required minlength="8" autocomplete="new-password"')}
    ${input("Confirm password", "confirm_password", 'type="password" required autocomplete="new-password"')}
    <div class="field full-width"><button class="btn primary" type="submit">Create account</button><button type="button" class="btn ghost" id="toLogin">Back to sign in</button><div class="error" role="alert"></div></div></form></div>`);
  const card = document.querySelector(".signup-card");
  const fieldOf = n => card.querySelector(`[name="${n}"]`).closest(".field"); fieldOf("name").after(fieldOf("mobile"));
  const show = on => { login.classList.toggle("hidden", on); card.classList.toggle("hidden", !on); };
  $("toSignup").onclick = () => { card.querySelector('[name="language"]').value = localStorage.getItem("sahaya_lang") || "English"; show(true); };
  $("toLogin").onclick = () => show(false);
  submit($("signupForm"), async v => {
    token = (await send("/api/register", "POST", v)).token; store.set("sahaya_token", token);
    I18N.set(v.language); $("signupForm").reset(); show(false); currentPage = "dashboard"; await boot();
  });

  /* profile page */
  navItems.pilgrim.push(["profile", "user", "My profile"]);
  window.profilePage = async () => {
    const { name, profile: p } = await api("/api/profile");
    if (!p) return setContent(`<div class="panel">This is a shared demo account. Sign up as a pilgrim to get your own profile.</div>`);
    setContent(`<div class="panel"><h3>My profile</h3><div class="panel-sub">Mobile number: ${esc(p.mobile)}</div><form id="profileForm" class="form-grid">${fields(p, name)}
      <div class="field full-width"><button class="btn primary" type="submit">Save changes</button><div class="error" role="alert"></div></div></form></div>
      <div class="panel"><h3>Change password</h3><form id="passwordForm" class="form-grid">${input("Current password", "current_password", 'type="password" required')}${input("New password", "new_password", 'type="password" required minlength="8"')}
      <div class="field full-width"><button class="btn primary" type="submit">Change password</button><div class="error" role="alert"></div></div></form></div>`);
    submit($("profileForm"), async v => { await send("/api/profile", "PUT", v); me.name = v.name; $("userName").textContent = v.name; I18N.set(v.language); toast("Profile saved"); });
    const pw = $("passwordForm");
    pw.onsubmit = async e => {
      e.preventDefault(); const err = pw.querySelector(".error"); err.textContent = "";
      try { await send("/api/profile/password", "POST", Object.fromEntries(new FormData(pw))); pw.reset(); toast("Password changed"); } catch (x) { err.textContent = x.message; }
    };
  };

  /* wrap existing functions: preferred language, autofill, consented support details */
  const oldSignIn = signIn, oldNew = newRequest, oldOpen = openRequest;
  signIn = async (...a) => {
    await oldSignIn(...a);
    if (me?.role === "pilgrim") { const { profile } = await api("/api/profile"); if (profile) I18N.set(profile.language); }
  };
  newRequest = async () => {
    await oldNew();
    if (me.role !== "pilgrim") return;
    const { profile: p } = await api("/api/profile");
    if (p && $("requestForm")) { $("f_contact").value = p.mobile; applyLang(p.language); $("f_lang").value = p.language; }
  };
  openRequest = async id => {
    await oldOpen(id);
    if (!me || me.role === "pilgrim") return;
    const s = await api(`/api/requests/${id}/support`).catch(() => ({})), body = document.querySelector("#drawer .drawer-body");
    if (body && (s.emergency_contact || s.accessibility)) body.insertAdjacentHTML("afterbegin", `<div class="task-note">${s.emergency_contact ? `<b>Emergency contact</b>: ${esc(s.emergency_contact)}<br>` : ""}${s.accessibility ? `<b>Accessibility</b>: ${esc(s.accessibility)}` : ""}</div>`);
  };
})();
