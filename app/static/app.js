"use strict";
/* ==========================================================================
   SAHAYA AI — frontend
   Existing workflows (login, requests, matching, assignment lifecycle, map,
   multilingual form, voice input) are preserved; v2 adds SOS, request
   tracking, explainable auto-assign, analytics, live feed, volunteer roster,
   feedback ratings, theming and more.
   ========================================================================== */
const store = {
  get(k, d = "") { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
let token = store.get("sahaya_token");
let me = null, ghats = [], currentPage = "dashboard", navSeq = 0;
let mapObj = null, tileLayer = null, routeMapObj = null, pollTimer = null, clockTimer = null, lastFocus = null;
let routeSegmentMode = false, routeSegmentPoints = [];
let reqCache = [], newPreset = null, uiLang = store.get("sahaya_lang", "English");
const filters = { q: "", status: "ALL", priority: "ALL", sort: "priority" };
const $ = id => document.getElementById(id);
const roleNames = { admin: "Administrator", pilgrim: "Pilgrim", volunteer: "Volunteer", helpdesk: "Helpdesk" };
const isStaff = () => me && ["admin", "helpdesk"].includes(me.role);

/* ---------- icons ---------- */
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>',
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.2.7 3.5 2.6 3.5 5.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  logout: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.4h.01"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.2 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  access: '<circle cx="12" cy="4.5" r="1.8"/><path d="M12 8v6l4 .5M12 11H8M9 14.5a4.5 4.5 0 1 0 6.5 5"/>',
  steps: '<path d="M4 20h4v-4h4v-4h4V8h4"/>',
  drop: '<path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z"/>',
  note: '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  database: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'
};
const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5c4.2 5 4.2 11.6 0 17-4.2-5.4-4.2-12 0-17z" fill="#1c1304"/><path d="M6.5 11.5c6.4-.2 9.6 4.8 9.5 10.5-6.4.2-10.4-4.2-9.5-10.5zM25.5 11.5c-6.4-.2-9.6 4.8-9.5 10.5 6.4.2 10.4-4.2 9.5-10.5z" fill="#1c1304" opacity=".72"/><path d="M8 25c5 2.4 11 2.4 16 0" stroke="#1c1304" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
function hydrate(root = document) {
  root.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  root.querySelectorAll("[data-logo]").forEach(el => { el.innerHTML = LOGO; });
}

/* ---------- helpers ---------- */
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({ detail: "Unexpected server response" }));
  if (!res.ok) {
    if (res.status === 401 && token && !path.includes("/api/login")) { forceLogout(); }
    const d = data.detail;
    throw new Error(Array.isArray(d) ? d.map(x => x.msg).join("; ") : (d || "Request failed"));
  }
  return data;
}
let toastTimer;
function toast(msg, isErr = false) {
  const t = $("toast"); t.textContent = msg; t.classList.toggle("err", isErr); t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}
async function copyPriestSafetyMessage() {
  const message = $("priestSafetyScript")?.innerText?.trim();
  if (!message) return;
  try { await navigator.clipboard.writeText(message); toast("Safety message copied"); }
  catch { const area=document.createElement("textarea"); area.value=message; document.body.appendChild(area); area.select(); document.execCommand("copy"); area.remove(); toast("Safety message copied"); }
}
function captureBrowserGPS() {
  return new Promise((resolve,reject)=>{
    if (!navigator.geolocation) return reject(new Error("GPS is not available in this browser."));
    navigator.geolocation.getCurrentPosition(pos=>resolve({latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy}),
      err=>reject(new Error(err.code===1?"Location permission was denied. Enable location access and try again.":"Could not get your GPS location. Move to an open area and retry.")),
      {enableHighAccuracy:true,timeout:15000,maximumAge:10000});
  });
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDT = iso => iso ? new Date(iso).toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return "just now"; if (s < 3600) return Math.round(s / 60) + "m ago";
  if (s < 86400) return Math.round(s / 3600) + "h ago"; return Math.round(s / 86400) + "d ago";
}
const waitMins = iso => (Date.now() - new Date(iso).getTime()) / 60000;
const fmtMins = m => m == null ? "—" : m < 60 ? Math.round(m) + "m" : (m / 60).toFixed(1) + "h";
const stars = n => `<span class="stars" aria-label="${n} of 5">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= Math.round(n) ? "" : "off"}">★</span>`).join("")}</span>`;
const pill = s => `<span class="pill ${esc(s)}">${esc((s || "").replaceAll("_", " "))}</span>`;
const typeIcon = t => ({ "Wheelchair assistance": "access", "Elderly escort": "users", "Mobility support": "steps", "Assisted bathing": "drop", "Facility guidance": "pin", "Emergency SOS": "alert" }[t] || "heart");
const PRI_W = { CRITICAL: 0, HIGH: 1, NORMAL: 2 };
const PRI_COLOR = { CRITICAL: "var(--red)", HIGH: "var(--accent)", NORMAL: "var(--teal)" };
const EV_ICON = { SOS: "alert", CREATED: "note", ASSIGNED: "users", ACCEPTED: "check", IN_PROGRESS: "zap", COMPLETED: "check", FEEDBACK: "star", TIMED_OUT: "clock", REASSIGNED: "refresh", ESCALATED: "alert", DECLINED: "x", UNASSIGNED: "inbox", HANDOFF: "shield", HANDOFF_RESOLVED: "check" };
const STEPS = [["PENDING", "Requested"], ["MATCHED", "Volunteer assigned"], ["ACCEPTED", "Accepted"], ["IN_PROGRESS", "In progress"], ["COMPLETED", "Completed"]];

function setContent(html, silent) {
  $("content").innerHTML = `<div class="page${silent ? " nofx" : ""}">${html}</div>`;
  hydrate($("content"));
}
function animateCounters(root, animate = true) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.querySelectorAll("[data-count]").forEach(el => {
    const end = Number(el.dataset.count) || 0;
    if (!animate || reduce || end === 0) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 900;
    const step = now => { const p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ---------- tiny charts (inline SVG, no external libs) ---------- */
let uid = 0;
function spark(values, color = "var(--accent)") {
  if (!values.length) return "";
  const w = 78, h = 28, max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i * w / Math.max(1, values.length - 1)).toFixed(1)},${(h - 3 - (h - 6) * v / max).toFixed(1)}`).join(" ");
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function areaChart(trend) {
  const W = 480, H = 190, p = { l: 10, r: 10, t: 16, b: 28 }, id = "ag" + (++uid);
  const max = Math.max(3, ...trend.map(t => t.count)), n = trend.length;
  const x = i => p.l + i * (W - p.l - p.r) / (n - 1), y = v => p.t + (H - p.t - p.b) * (1 - v / max);
  let d = `M${x(0)},${y(trend[0].count)}`;
  for (let i = 1; i < n; i++) { const cx = (x(i - 1) + x(i)) / 2; d += ` C${cx},${y(trend[i - 1].count)} ${cx},${y(trend[i].count)} ${x(i)},${y(trend[i].count)}`; }
  const area = `${d} L${x(n - 1)},${H - p.b} L${x(0)},${H - p.b}Z`;
  const grid = [0, .5, 1].map(f => { const yy = p.t + (H - p.t - p.b) * f; return `<line x1="${p.l}" x2="${W - p.r}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-dasharray="3 5"/>`; }).join("");
  const lbl = trend.map((t, i) => `<text x="${x(i)}" y="${H - 7}" text-anchor="middle">${new Date(t.date + "T00:00:00Z").toLocaleDateString([], { weekday: "short", timeZone: "UTC" })}</text>`).join("");
  const dots = trend.map((t, i) => `<circle cx="${x(i)}" cy="${y(t.count)}" r="4.5" fill="var(--bg)" stroke="var(--accent)" stroke-width="2.5"><title>${t.date}: ${t.count} request(s)</title></circle>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Requests over the last 7 days"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".45"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>${grid}<path d="${area}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>${dots}${lbl}</svg>`;
}
function donut(items) {
  const total = items.reduce((a, b) => a + b.value, 0), r = 58, C = 2 * Math.PI * r; let off = 0;
  const segs = total ? items.filter(i => i.value).map(i => { const len = C * i.value / total, s = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${i.color}" stroke-width="20" stroke-dasharray="${Math.max(0, len - 3)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"><title>${esc(i.label)}: ${i.value}</title></circle>`; off += len; return s; }).join("") : "";
  return `<div class="donut-wrap"><svg viewBox="0 0 160 160" role="img" aria-label="Priority breakdown"><circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--panel-hover)" stroke-width="20"/>${segs}<text x="80" y="82" text-anchor="middle" style="fill:var(--text);font:800 30px Sora">${total}</text><text x="80" y="102" text-anchor="middle" style="font-size:11px">REQUESTS</text></svg>
  <div class="legend">${items.map(i => `<div><i style="background:${i.color}"></i>${esc(i.label)}<b>${i.value}</b></div>`).join("")}</div></div>`;
}
function ghatBars(list) {
  if (!list.length) return `<div class="empty">No ghats configured.</div>`;
  const max = Math.max(1, ...list.map(g => g.total));
  return `<div class="hbar">${list.map(g => `<div class="hb-row"><div class="hb-top"><span>${esc(g.name.replace(" Demo Ghat", ""))}</span>${pill(g.demand)}</div>
    <div class="hb-track" title="${g.open} open of ${g.total} total"><u style="width:${100 * g.total / max}%"></u><u class="open" style="width:${100 * g.open / max}%"></u></div>
    <div class="hb-sub"><span>${g.open} open</span><span>${g.total} total</span></div></div>`).join("")}</div>`;
}

/* ---------- theme / clock ---------- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t; store.set("sahaya_theme", t);
  $("themeBtn").innerHTML = icon(t === "dark" ? "sun" : "moon");
  $("themeBtn").title = t === "dark" ? "Switch to Dawn (light) theme" : "Switch to Midnight (dark) theme";
  document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#070b17" : "#f3eee4";
  if (mapObj) setTiles();
}
function tick() { $("clock").textContent = new Date().toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }

/* ---------- auth ---------- */
function showLogin() { $("loginView").classList.remove("hidden"); $("appView").classList.add("hidden"); document.querySelector(".aurora").classList.remove("hidden"); }
function showApp() { $("loginView").classList.add("hidden"); $("appView").classList.remove("hidden"); window.SAHAYAVoice?.mount(); }
function forceLogout() { window.SAHAYAVoice?.close(); clearInterval(pollTimer); clearInterval(clockTimer); token = ""; me = null; store.del("sahaya_token"); closeDrawer(); closeModal(); showLogin(); }
async function logout() { try { await api("/api/logout", { method: "POST" }); } catch {} forceLogout(); }
async function signIn(email, password) {
  $("loginError").textContent = "";
  try {
    const r = await api("/api/login", { method: "POST", body: JSON.stringify({ email, password }) });
    token = r.token; store.set("sahaya_token", token); me = r.user; currentPage = "dashboard"; await boot();
  } catch (err) { $("loginError").textContent = err.message; }
}
$("demoAccount").addEventListener("change", e => $("email").value = e.target.value);
$("roleChips").addEventListener("click", e => {
  const b = e.target.closest("button[data-email]"); if (!b) return;
  $("email").value = b.dataset.email; $("demoAccount").value = b.dataset.email; $("password").value = "sahaya123"; signIn(b.dataset.email, "sahaya123");
});
$("loginForm").addEventListener("submit", e => { e.preventDefault(); signIn($("email").value, $("password").value); });
$("pwToggle").addEventListener("click", () => { const p = $("password"); p.type = p.type === "password" ? "text" : "password"; });
document.querySelectorAll(".sign-out").forEach(b => b.addEventListener("click", logout));
$("themeBtn").addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
$("bellBtn").addEventListener("click", e => { e.stopPropagation(); toggleBell(); });
document.addEventListener("click", e => { if (!e.target.closest(".bell-wrap")) closeBell(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDrawer(); closeModal(); closeBell(); } });
$("drawerMask").addEventListener("click", closeDrawer);
$("modalMask").addEventListener("click", e => { if (e.target === $("modalMask")) closeModal(); });

const navItems = {
  admin: [["dashboard", "grid", "Command centre"], ["requests", "list", "Requests"], ["volunteers", "users", "Volunteers"], ["resources", "access", "Ghat resources"], ["safety", "shield", "Safety desk"], ["phone", "phone", "Phone desk"], ["map", "map", "Ghat map"]],
  pilgrim: [["dashboard", "home", "My dashboard"], ["new", "plus", "Request help"], ["requests", "list", "My requests"], ["map", "map", "Facilities"]],
  volunteer: [["dashboard", "grid", "My dashboard"], ["requests", "list", "Assignments"], ["map", "map", "Ghat map"]],
  helpdesk: [["dashboard", "grid", "Overview"], ["new", "plus", "Register"], ["requests", "list", "Requests"], ["volunteers", "users", "Volunteers"], ["resources", "access", "Ghat resources"], ["safety", "shield", "Safety desk"], ["phone", "phone", "Phone desk"], ["map", "map", "Ghat map"]]
};
async function boot() {
  try {
    me = await api("/api/me"); ghats = await api("/api/ghats"); showApp();
    $("userName").textContent = me.name; $("userRole").textContent = roleNames[me.role]; $("avatar").textContent = me.name[0].toUpperCase();
    $("nav").innerHTML = navItems[me.role].map(([id, ic, label]) => `<button class="nav-item ${id === currentPage ? "active" : ""}" data-page="${id}">${`<span class="nav-icon">${icon(ic)}</span>`}<span class="nav-text">${label}</span></button>`).join("");
    document.querySelectorAll(".nav-item").forEach(b => b.onclick = () => navigate(b.dataset.page));
    applyTheme(store.get("sahaya_theme", "dark")); tick(); clearInterval(clockTimer); clockTimer = setInterval(tick, 30000);
    clearInterval(pollTimer); pollTimer = setInterval(poll, me.role === "volunteer" ? 8000 : 15000);
    await refreshBell(true); await navigate("dashboard");
  } catch (e) { forceLogout(); }
}
function pageTitle(page) {
  return { dashboard: isStaff() ? "Command centre" : "Overview", new: me.role === "helpdesk" ? "Register request" : "Request assistance",
    requests: me.role === "pilgrim" ? "My requests" : me.role === "volunteer" ? "My assignments" : "Assistance requests",
    map: "Ghat facilities", volunteers: "Volunteer roster", phone: "Phone helpline desk", resources: "Ghat resource inventory", safety: "Pilgrim safety desk", profile: "My profile" }[page] || "Overview";
}
async function navigate(page, silent = false) {
  currentPage = page; const seq = ++navSeq;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  $("pageTitle").textContent = pageTitle(page); $("roleLabel").textContent = roleNames[me.role];
  if (!silent) { $("content").innerHTML = `<div class="skeleton"></div><div class="skeleton"></div>`; window.scrollTo({ top: 0 }); }
  if (page !== "map" && mapObj) { mapObj.remove(); mapObj = null; tileLayer = null; }
  try {
    if (page === "dashboard") await dashboard(silent, seq);
    else if (page === "new") await newRequest();
    else if (page === "requests") await requestsPage();
    else if (page === "map") await mapPage();
    else if (page === "volunteers") await volunteersPage(silent);
    else if (page === "phone") await phonePage(silent);
    else if (page === "resources") await resourcesPage(silent);
    else if (page === "safety") await safetyDeskPage(silent);
    else if (page === "profile" && typeof window.profilePage === "function") await window.profilePage();
  } catch (e) { if (seq === navSeq) { $("content").innerHTML = `<div class="panel"><div class="empty"><div class="ei">${icon("alert")}</div>${esc(e.message)}</div></div>`; } }
  if (seq === navSeq && !silent) $("content").focus({ preventScroll: true });
}
async function poll() {
  if (document.hidden || !me) return;
  refreshBell();
  if ($("drawer").classList.contains("hidden") === false || $("modalMask").classList.contains("hidden") === false) return;
  const el = document.activeElement;
  if (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName) && $("content").contains(el)) return;
  try {
    if (currentPage === "dashboard") await dashboard(true, navSeq);
    else if (currentPage === "requests") await refreshRequests();
    else if (currentPage === "volunteers") await volunteersPage(true);
    else if (currentPage === "phone") await phonePage(true);
    else return;
    $("liveText").textContent = "Live · " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {}
}
const refreshCurrent = () => navigate(currentPage, true);

/* ---------- notifications ---------- */
let bellEvents = [], lastEventId = 0;
async function refreshBell(first = false) {
  try {
    const [events, notifications] = await Promise.all([api("/api/events?limit=12"), api("/api/notifications")]);
    lastEventId = Math.max(0, ...events.map(e => e.id));
    bellEvents = events.concat(notifications.map(n => ({id:100000000+n.id,request_id:n.request_id,kind:"ASSIGNED",message:`${n.title}: ${n.message}`,actor:"SAHAYA notification",created_at:n.created_at}))).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,20);
    const key = "sahaya_seen_" + me.id, maxId = lastEventId;
    if (first && store.get(key, "") === "") store.set(key, String(maxId));
    const seen = Number(store.get(key, "0")), unread = bellEvents.filter(e => e.id > seen).length;
    const b = $("bellBadge"); b.hidden = unread === 0; b.textContent = unread > 9 ? "9+" : unread;
    if (!$("bellPop").classList.contains("hidden")) renderBell();
  } catch {}
}
function feedHtml(list) {
  if (!list.length) return `<div class="empty"><div class="ei">${icon("inbox")}</div>No activity yet.</div>`;
  return `<div class="feed">${list.map(e => `<div class="feed-item" onclick="closeBell();openRequest(${e.request_id})"><span class="fdot k-${esc(e.kind)}">${icon(EV_ICON[e.kind] || "zap")}</span><div><b>#SA-${e.request_id} · ${esc(e.message)}</b><small>${timeAgo(e.created_at)}${e.actor ? " · " + esc(e.actor) : ""}</small></div></div>`).join("")}</div>`;
}
function renderBell() { $("bellPop").innerHTML = `<div class="pop-head">Recent activity<small>auto-updating</small></div>${feedHtml(bellEvents.slice(0, 8))}`; }
function toggleBell() {
  const pop = $("bellPop"), open = pop.classList.contains("hidden");
  if (open) { renderBell(); pop.classList.remove("hidden"); $("bellBtn").setAttribute("aria-expanded", "true"); store.set("sahaya_seen_" + me.id, String(lastEventId)); $("bellBadge").hidden = true; }
  else closeBell();
}
function closeBell() { $("bellPop").classList.add("hidden"); $("bellBtn").setAttribute("aria-expanded", "false"); }

/* ---------- shared UI pieces ---------- */
function hero(title, sub, actions = "") { return `<div class="hero"><div><h3>${title}</h3><p>${sub}</p></div><div class="hero-actions">${actions}</div></div>`; }
function stat(label, value, ic, foot = "Updated just now", o = {}) {
  const v = typeof value === "number" ? `<strong data-count="${value}">0</strong>` : `<strong>${value}</strong>`;
  return `<div class="stat ${o.tone ? "t-" + o.tone : ""} ${o.crit ? "crit" : ""}"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon(ic)}</span></div>${v}<small>${foot}</small>${o.spark ? spark(o.spark, o.sparkColor) : ""}</div>`;
}
function emptyState(ic, text) { return `<div class="empty"><div class="ei">${icon(ic)}</div>${text}</div>`; }
function miniTable(rows, withVol) {
  if (!rows.length) return emptyState("inbox", "No assistance requests yet.");
  return `<div class="table-wrap"><table><thead><tr><th>REQUEST</th><th>ASSISTANCE</th><th>LOCATION</th><th>PRIORITY</th><th>STATUS</th>${withVol ? "<th>VOLUNTEER</th>" : ""}</tr></thead><tbody>${rows.map(r => `<tr class="click" onclick="openRequest(${r.id})"><td><b>#SA-${r.id}</b><br><small>${esc((r.pilgrim_name || "").slice(0, 24))}</small></td><td>${esc(r.assistance_type)}</td><td>${esc((r.ghat_name || "—").replace(" Demo Ghat", ""))}</td><td>${pill(r.priority)}</td><td>${pill(r.status)}</td>${withVol ? `<td>${esc(r.volunteer_name || "Unassigned")}</td>` : ""}</tr>`).join("")}</tbody></table></div>`;
}
function stepper(status) {
  const idx = Math.max(0, STEPS.findIndex(s => s[0] === status));
  return `<div class="stepper" role="list" aria-label="Request progress">${STEPS.map((s, i) => `<div class="step ${i < idx || status === "COMPLETED" ? "done" : i === idx ? "now" : ""}" role="listitem"><i>${i < idx || status === "COMPLETED" ? icon("check") : i + 1}</i><span>${s[1]}</span></div>`).join("")}</div>`;
}
function leaderboard(vols) {
  const list = [...vols].sort((a, b) => b.completed - a.completed || (b.avg_rating || 0) - (a.avg_rating || 0));
  if (!list.length) return emptyState("users", "No volunteers registered.");
  return `<div class="lb">${list.map((v, i) => `<div class="lb-row"><span class="rank">${i + 1}</span><div class="grow"><b>${esc(v.name.replace("Volunteer ", ""))}</b><small>${v.completed} completed${v.avg_rating ? " · " + v.avg_rating.toFixed(1) + " ★" : ""}</small></div>${pill(v.availability)}</div>`).join("")}</div>`;
}
// Compact dashboard panels can be expanded on demand without removing their data.
function toggleDashboardPanel(id, button, showLabel, hideLabel) {
  const panel = $(id);
  if (!panel) return;
  const willOpen = panel.hidden;
  panel.hidden = !willOpen;
  button.setAttribute("aria-expanded", String(willOpen));
  button.textContent = willOpen ? hideLabel : showLabel;
}
function ghatStatusList(list) {
  return list.map(g => `<div class="ghat-card" onclick="navigate('map')"><div class="row"><b>${esc(g.name.replace(" Demo Ghat", ""))}</b>${pill(g.demand)}</div><small>${esc(g.district)} · ${g.open_requests} open · ${g.volunteers_nearby} volunteer(s) nearby</small></div>`).join("") || emptyState("map", "No ghats.");
}

/* ---------- dashboards ---------- */
async function dashboard(silent, seq) {
  const fx = !silent;
  if (me.role === "pilgrim") {
    const [rows, gs, evs, safety] = await Promise.all([api("/api/requests"), api("/api/ghats/status"), api("/api/events?limit=6"), api("/api/safety/overview")]);
    if (seq !== navSeq) return;
    const active = rows.find(r => r.status !== "COMPLETED");
    setContent(`
    ${hero(`Namaste, ${esc(me.name.split(" ")[0])} 🙏`, "Your pilgrimage, supported at every step. Ask for help in seconds — in English, తెలుగు or हिन्दी.", `<button class="btn primary" onclick="navigate('new')">${icon("plus")} Request help</button>`)}
    <div class="sos-card"><button class="sos-btn" onclick="sosFlow()" aria-label="Send SOS alert">SOS</button><div><h3>Need urgent help right now?</h3><p>One tap alerts the coordination desk with your location and marks the request critical.</p><span class="sub">Call 108 or 112 immediately. SAHAYA does not replace emergency services.</span><span class="sub"><a href="tel:108"><b>108</b></a> · <a href="tel:112"><b>112</b></a></span></div></div>
    <section class="pilgrim-safety panel" aria-labelledby="safetyTitle">
      <div class="safety-heading"><div><span class="safety-kicker">PILGRIM SAFETY AWARENESS</span><h3 id="safetyTitle">Remember 2015. Choose safety over a crowded ghat.</h3><p>Faith and safety can go together. Please do not rush, push or insist on one particular ghat.</p></div><span class="safety-mark" aria-hidden="true">♥</span></div>
      <div class="safety-story">
        <figure class="safety-photo"><img src="https://upload.wikimedia.org/wikipedia/commons/3/3f/Godavari_pushkaralu_2015_at_Rajamandry-2.jpg" alt="Archival photograph from the 2015 Godavari Pushkaralu at Rajahmundry" loading="lazy"><figcaption>Archival photograph of the 2015 Godavari Pushkaralu event; this is not a photograph of the stampede. Photo: B.K. Viswanadh, CC BY-SA 4.0, via Wikimedia Commons.</figcaption></figure>
        <div class="safety-facts"><div class="safety-number"><strong>29</strong><span>reported deaths in the 14 July 2015 Rajahmundry stampede</span></div><p>The Government of India's initial parliamentary reply recorded 27 deaths and 31 injured. Contemporary reporting and the later inquiry commonly referred to 29 deaths.</p><p>The tragedy highlighted the danger of heavy inflows converging at one ghat, congestion and crowd-control barriers being breached.</p><a href="https://www.mha.gov.in/MHA1/Par2017/pdfs/par2015-pdfs/rs-050815/1827.pdf" target="_blank" rel="noopener">Read the Government of India's parliamentary reply</a></div>
      </div>
      <div class="safety-guidance"><div class="safety-guidance-icon" aria-hidden="true">ॐ</div><div><span class="safety-kicker">A MESSAGE TO SHARE WITH PARTICIPATING PRIESTS &amp; SADHUS</span><h4>Let devotion guide us—not pressure or rumours.</h4><p>“Dear devotees, please do not crowd one ghat or rush for a particular time. Take your holy dip only at a ghat that event authorities have confirmed as open and safe. Follow official announcements, cooperate with volunteers and help elders move calmly. Your safety and the safety of every pilgrim come first.”</p><small>This is a SAHAYA safety message for participating spiritual leaders to review and share; it is not a quotation or endorsement attributed to any named priest.</small></div></div>
      <div class="safety-ghats"><div class="safety-ghats-head"><div><h4>Consider other ghats</h4><p>These locations currently have fewer assistance requests—not a verified live crowd count.</p></div><button class="btn ghost sm" onclick="navigate('map')">View ghat map</button></div>
        <div class="safety-ghat-list">${[...gs].sort((a,b)=>(Number(a.open_requests)||0)-(Number(b.open_requests)||0)).slice(0,3).map(g=>`<div class="safety-ghat"><b>${esc(g.name.replace(" Demo Ghat", ""))}</b><span>${Number(g.open_requests)||0} open assistance request(s)</span><button class="action-btn" onclick="navigate('map')">Check map</button></div>`).join("") || `<p>No ghat activity information is available right now. Please ask event staff for guidance.</p>`}</div>
        <small>Request volume is not crowd-density data. A lower number does not mean a ghat is open, uncrowded or safe. Confirm its current status with official ghat staff before travelling.</small>
      </div>
    </section>
    <section class="panel safety-live" aria-labelledby="liveSafetyTitle">
      <div class="panel-head"><div><h3 id="liveSafetyTitle">Ghat safety updates</h3><div class="panel-sub">Coordinator-reported information. Not an automatic crowd sensor.</div></div><span class="pill COMPLETED">Verified updates only</span></div>
      <div class="safety-status-grid">${safety.ghats.map(g=>`<article class="safety-status-card"><b>${esc(g.name.replace(" Demo Ghat",""))}</b><span class="safety-state state-${g.safety_status.toLowerCase()}">${g.safety_status.replaceAll("_"," ")}</span><small>${esc(g.note || (g.safety_status === "UNKNOWN" ? "No verified update yet" : "No additional note"))}</small><small>Source: ${esc(g.source || "Not verified")}${g.updated_at ? " · Updated " + esc(timeAgo(g.updated_at)) : ""}</small></article>`).join("")}</div>
      <p class="sub safety-disclaimer">${esc(safety.data_notice)} Always follow on-site police and event-control instructions. Do not travel to a different ghat based only on this dashboard.</p>
      ${safety.announcements.length ? `<div class="safety-announcements"><h4>Verified safety announcements</h4>${safety.announcements.map(a=>`<article><b>${esc(a.title)}</b><p>${esc(a.message)}</p><small>${esc(a.language)} · Approved by ${esc(a.author)} · ${esc(timeAgo(a.created_at))}</small></article>`).join("")}</div>` : `<p class="sub">No verified announcements have been published yet.</p>`}
      <div class="safety-report"><h4>Report a safety concern</h4><p class="sub">For blocked routes, dangerous crowd build-up, a missing person or an urgent medical concern. This report is not an emergency dispatch service.</p>
        <form onsubmit="submitSafetyIncident(event)"><div class="form-grid"><label>Concern type<select name="category" required><option value="Crowd build-up">Crowd build-up</option><option value="Blocked route or exit">Blocked route or exit</option><option value="Missing person">Missing person</option><option value="Medical concern">Medical concern</option><option value="Other safety concern">Other safety concern</option></select></label><label>Ghat<select name="ghat_id"><option value="">Select if known</option>${safety.ghats.map(g=>`<option value="${g.ghat_id}">${esc(g.name.replace(" Demo Ghat",""))}</option>`).join("")}</select></label></div><label>What happened?<textarea name="description" minlength="5" maxlength="700" required placeholder="Describe the concern and a nearby landmark"></textarea></label><button class="btn primary" type="submit">Submit safety report</button></form></div>
    </section>
    ${active ? `<div class="panel"><div class="panel-head"><div><h3>Live status · #SA-${active.id}</h3><div class="panel-sub">${esc(active.assistance_type)} at ${esc(active.ghat_name || "")}${active.volunteer_name ? " · volunteer " + esc(active.volunteer_name) : " · waiting for a volunteer"}</div></div><button class="btn ghost sm" onclick="openRequest(${active.id})">View details</button></div>${stepper(active.status)}</div>` : ""}
    <div class="stats">${stat("My requests", rows.length, "list", "All time")}${stat("In progress", rows.filter(x => ["PENDING", "MATCHED", "ACCEPTED", "IN_PROGRESS"].includes(x.status)).length, "clock", "Pending, matched or underway", { tone: "violet" })}${stat("Completed", rows.filter(x => x.status === "COMPLETED").length, "check", "Assistance delivered", { tone: "green" })}${stat("Languages", 3, "globe", "English · తెలుగు · हिन्दी", { tone: "teal" })}</div>
    <div class="panel"><div class="panel-head"><div><h3>Quick assistance</h3><div class="panel-sub">Pick what you need — we'll pre-fill the request.</div></div></div>
      <div class="quick-grid">${["Wheelchair assistance", "Elderly escort", "Mobility support", "Assisted bathing", "Facility guidance"].map(t => `<button class="quick" onclick="quickRequest('${t}')"><span class="qi">${icon(typeIcon(t))}</span>${t}</button>`).join("")}</div></div>
    <div class="grid-two"><div class="panel"><div class="panel-head"><h3>Recent requests</h3><button class="action-btn" onclick="navigate('requests')">View all</button></div>${miniTable(rows.slice(0, 5), false)}</div>
      <div><div class="panel"><div class="panel-head"><div><h3>Ghat demand now</h3><div class="panel-sub">Based on open requests</div></div></div>${ghatStatusList(gs)}</div>
      <div class="panel"><div class="panel-head"><h3>Helpful tips</h3></div><ul class="tip-list"><li>${icon("check")}Share a landmark so the volunteer can find you quickly.</li><li>${icon("check")}Keep your phone reachable after submitting a request.</li><li>${icon("check")}Carry water and stay in shaded waiting areas.</li></ul></div></div></div>`, silent);
  } else if (me.role === "volunteer") {
    const [rows, vme] = await Promise.all([api("/api/requests"), api("/api/volunteers/me")]);
    if (seq !== navSeq) return;
    const open = rows.filter(r => r.status !== "COMPLETED"), done = rows.filter(r => r.status === "COMPLETED");
    const busy = vme && vme.active_tasks > 0, on = vme && vme.availability === "available";
    setContent(`
    <div class="hero"><div><h3>Welcome back, ${esc(me.name.replace("Volunteer ", "").split(" ")[0])} 🙏</h3><p>Your support makes someone's pilgrimage easier. ${busy ? "You currently have an active assignment." : on ? "You're visible to coordinators and can be matched." : "You're paused — switch on to receive assignments."}</p></div>
      <div class="hero-actions" style="align-items:center"><span class="sub" style="color:var(--text-2);font-weight:600">${busy ? "On assignment" : on ? "Available" : "Unavailable"}</span><button class="switch ${on || busy ? "on" : ""}" id="availSwitch" role="switch" aria-checked="${on}" aria-label="Availability" ${busy ? "disabled title='Finish your active task to change availability'" : ""} onclick="toggleAvail(${on})"></button><button class="btn ghost sm" onclick="shareLocation()">${icon("pin")} Share my location</button></div></div>
    <div class="stats">${stat("My assignments", rows.length, "list", "All time")}${stat("Accepted", rows.filter(x => x.status === "ACCEPTED").length, "check", "Ready to start", { tone: "blue" })}${stat("In progress", rows.filter(x => x.status === "IN_PROGRESS").length, "clock", "Currently assisting", { tone: "violet" })}${stat("Completed", done.length, "star", vme && vme.avg_rating ? `Average rating ${vme.avg_rating.toFixed(1)} ★` : "Thank you for serving", { tone: "green" })}</div>
    <div class="panel"><div class="panel-head"><div><h3>Active assignments</h3><div class="panel-sub">Accept and update your assigned tasks.</div></div></div>${open.length ? `<div class="task-grid">${open.map(taskCard).join("")}</div>` : emptyState("inbox", "No active assignments. The coordinator will assign requests to you when you're available.")}</div>
    ${done.length ? `<div class="panel"><div class="panel-head"><h3>Completed</h3></div>${miniTable(done.slice(0, 6), false)}</div>` : ""}`, silent);
  } else {
    const [s, rows, an, feed, vols] = await Promise.all([api("/api/admin/stats"), api("/api/requests"), api("/api/analytics"), api("/api/events?limit=7"), api("/api/volunteers")]);
    if (seq !== navSeq) return;
    const queue = rows.filter(r => r.status === "PENDING").sort((a, b) => PRI_W[a.priority] - PRI_W[b.priority] || new Date(a.created_at) - new Date(b.created_at));
    const hasDemo = rows.some(r => r.is_demo), trend = an.trend.map(t => t.count);
    const demoBtn = me.role === "admin" ? (hasDemo ? `<button class="btn ghost" onclick="demoData('clear')">${icon("trash")} Clear sample data</button>` : `<button class="btn primary" onclick="demoData('seed')">${icon("database")} Load sample data</button>`) : "";
    setContent(`
    ${hero("Operations command centre", rows.length ? "Monitor requests, triage by priority and coordinate volunteer support in real time." : "No requests yet — load sample data to preview the full command centre, or submit a request as a pilgrim.", demoBtn)}
    <div class="panel dispatch-panel" id="dispatchMonitor"><div class="panel-head"><div><h3>Intelligent automatic dispatch</h3><div class="panel-sub">Loading live assignment performance…</div></div></div><div class="skeleton"></div></div>
    <div class="stats">${stat("Total requests", s.total_requests, "list", "Last 7 days trend", { spark: trend })}${stat("Awaiting support", s.pending_requests, "clock", "Pending or matched", { tone: "violet" })}${stat("Available volunteers", s.available_volunteers, "users", `${vols.length} registered`, { tone: "teal" })}${stat("Completed", s.completed_requests, "check", `${an.completion_rate}% completion rate`, { tone: "green" })}</div>
    <div class="stats">${stat("Critical open", an.critical_open, "alert", an.critical_open ? "Needs immediate attention" : "All clear", { tone: "red", crit: an.critical_open > 0 })}${stat("Avg. response", fmtMins(an.avg_response_minutes), "zap", "Request → volunteer assigned", { tone: "blue" })}${stat("Avg. resolution", fmtMins(an.avg_resolution_minutes), "clock", "Request → completed", { tone: "violet" })}${stat("Satisfaction", an.avg_rating ? `${an.avg_rating.toFixed(1)}<em>/5</em>` : "—", "star", `${an.rating_count} pilgrim rating(s)`)}</div>
    <div class="stats">${stat("Phone & walk-in", (an.by_source.call || 0) + (an.by_source.phone || 0) + (an["by_source"]["walk-in"] || 0), "phone", "Requests from people without the app", { tone: "teal" })}${stat("Medical handoffs open", an.handoffs_open, "shield", an.handoffs_total + " raised in total", { tone: "red", crit: an.handoffs_open > 0 })}${stat("Escalated", an.escalated_open, "clock", "Needs manual dispatch", { tone: "violet", crit: an.escalated_open > 0 })}${stat("Resolved by volunteers", an.resolved_without_escalation_pct == null ? "—" : an.resolved_without_escalation_pct + "<em>%</em>", "check", "No medical/police handoff", { tone: "green" })}</div>
    <div class="grid-two"><div class="panel"><div class="panel-head"><div><h3>${icon("zap")} Triage queue</h3><div class="panel-sub">Unassigned requests ranked by priority, then waiting time.</div></div><span class="pill ${queue.length ? "PENDING" : "COMPLETED"}">${queue.length} waiting</span></div>
      ${queue.length ? `<div class="triage">${queue.slice(0, 6).map(triageRow).join("")}</div>` : emptyState("check", "All caught up — no requests waiting for a volunteer.")}</div>
      <div class="panel"><div class="panel-head"><div><h3>Live activity</h3><div class="panel-sub">Latest updates across all requests</div></div><span class="live-dot"></span></div>${feedHtml(feed)}</div></div>
    <div class="grid-three"><div class="panel"><div class="panel-head"><div><h3>Requests · last 7 days</h3><div class="panel-sub">New requests per day (UTC)</div></div></div>${areaChart(an.trend)}</div>
      <div class="panel"><div class="panel-head"><h3>Priority overview</h3></div>${donut(["CRITICAL", "HIGH", "NORMAL"].map(p => ({ label: p[0] + p.slice(1).toLowerCase(), value: (s.priority_breakdown.find(x => x.priority === p) || { count: 0 }).count, color: PRI_COLOR[p] })))}</div>
      <div class="panel"><div class="panel-head"><div><h3>Demand by ghat</h3><div class="panel-sub">Open vs total requests</div></div><button class="action-btn" type="button" aria-expanded="false" aria-controls="adminGhatDemand" onclick="toggleDashboardPanel('adminGhatDemand',this,'View ghat demand','Hide ghat demand')">View ghat demand</button></div><div id="adminGhatDemand" hidden>${ghatBars(an.by_ghat)}</div></div></div>
    <div class="grid-two"><div class="panel"><div class="panel-head"><h3>Recent assistance requests</h3><button class="action-btn" onclick="navigate('requests')">Manage</button></div>${miniTable(rows.slice(0, 6), true)}</div>
      <div class="panel"><div class="panel-head"><div><h3>Volunteer leaderboard</h3><div class="panel-sub">By completed assistance</div></div><button class="action-btn" onclick="navigate('volunteers')">Roster</button><button class="action-btn" type="button" aria-expanded="false" aria-controls="adminVolunteerLeaderboard" onclick="toggleDashboardPanel('adminVolunteerLeaderboard',this,'View leaderboard','Hide leaderboard')">View leaderboard</button></div><div id="adminVolunteerLeaderboard" hidden>${leaderboard(vols)}</div></div></div>`, silent);
  }
  animateCounters($("content"), fx);
  if (isStaff()) loadDispatchMonitor();
}
async function loadDispatchMonitor() {
  const box=$("dispatchMonitor"); if(!box || !isStaff()) return;
  try {
    const d=await api("/api/admin/dispatch"), m=d.metrics, enabled=d.settings.auto_assignment_enabled==="1";
    box.innerHTML=`<div class="panel-head"><div><h3>Intelligent automatic dispatch</h3><div class="panel-sub">Matching weights: distance 35% · skill + language 30% · workload 25% · performance 10%</div></div><span class="pill ${enabled?"COMPLETED":"PENDING"}">${enabled?"AUTO DISPATCH ON":"MANUAL DISPATCH"}</span></div>
      <div class="stats dispatch-stats">${stat("Assigned",m.assigned,"check","Active assignments",{tone:"green"})}${stat("Pending",m.pending,"clock","Waiting for dispatch",{tone:"violet"})}${stat("Unassigned",m.unassigned,"alert","Needs coordinator",{tone:"red"})}${stat("Success rate",m.success_rate+"%","trend","Completed requests",{tone:"teal"})}${stat("Avg. assignment",m.average_assignment_minutes==null?"—":fmtMins(m.average_assignment_minutes),"zap","Request to assignment",{tone:"blue"})}</div>
      ${me.role === "admin" ? `<div class="dispatch-controls"><label class="dispatch-toggle"><input type="checkbox" ${enabled?"checked":""} onchange="setDispatchSetting('auto_assignment_enabled',this.checked)"> Enable automatic assignment</label>
      <label>Default workload capacity <input id="dispatchCapacity" type="number" min="1" max="20" value="${esc(d.settings.default_capacity||3)}"></label>
      <label>Accept timeout (seconds) <input id="dispatchTimeout" type="number" min="30" max="3600" value="${esc(d.settings.accept_timeout_seconds||180)}"></label>
      <label>Max reassignment attempts <input id="dispatchRetries" type="number" min="1" max="10" value="${esc(d.settings.max_reassignments||2)}"></label>
      <button class="btn primary sm" onclick="saveDispatchSettings()">Save dispatch settings</button></div>` : `<p class="panel-sub">Dispatch configuration is managed by an administrator. You can review requests and reassign pending tasks.</p>`}
      <div class="dispatch-columns"><div><div class="sec-title">Live request queue</div>${d.requests.length?d.requests.map(r=>`<div class="dispatch-row"><div><b>#SA-${r.id} · ${esc(r.assistance_type)}</b><small>${esc(r.priority)} · ${esc(r.status)} · ${esc(r.volunteer_name||"No volunteer")}</small>${r.match_score!=null?`<small>Match score ${Number(r.match_score).toFixed(1)} · ${(r.match_reasons||[]).map(esc).join(" · ")}</small>`:""}</div><div class="dispatch-actions"><button class="action-btn" onclick="openRequest(${r.id})">Details / override</button>${r.assignment_status==="ASSIGNED"?`<button class="action-btn teal" onclick="adminReassign(${r.id})">Reassign</button>`:""}</div></div>`).join(""):emptyState("check","No open dispatch requests.")}</div>
      <div><div class="sec-title">Volunteer workload</div>${d.volunteers.map(v=>`<div class="dispatch-vol"><div><b>${esc(v.name)}</b><small>${v.active_tasks}/${v.capacity} tasks · ${esc(v.availability)} · ${Number(v.performance_score).toFixed(0)} performance</small></div><div class="load-track"><i style="width:${Math.min(100,100*v.active_tasks/Math.max(1,v.capacity))}%"></i></div></div>`).join("")}</div></div>`;
  } catch(e){box.innerHTML=`<div class="error">Could not load dispatch monitor: ${esc(e.message)}</div>`;}
}
async function setDispatchSetting(key,value){try{await api("/api/admin/dispatch/settings",{method:"PATCH",body:JSON.stringify({[key]:value})});toast("Auto-dispatch setting updated");loadDispatchMonitor();}catch(e){toast(e.message,true);}}
async function saveDispatchSettings(){try{await api("/api/admin/dispatch/settings",{method:"PATCH",body:JSON.stringify({default_capacity:Number($("dispatchCapacity").value),accept_timeout_seconds:Number($("dispatchTimeout").value),max_reassignments:Number($("dispatchRetries").value)})});toast("Dispatch settings saved");loadDispatchMonitor();}catch(e){toast(e.message,true);}}
async function adminReassign(id){if(!confirm(`Find the next best eligible volunteer for request #SA-${id}?`))return;try{const r=await api(`/api/admin/dispatch/${id}/reassign`,{method:"POST"});toast(r.ok?`Reassigned to ${r.volunteer}`:r.message,!r.ok);await navigate("dashboard",true);}catch(e){toast(e.message,true);}}
function triageRow(r) {
  const w = waitMins(r.created_at), late = (r.priority === "CRITICAL" && w > 5) || w > 30;
  return `<div class="tri p-${esc(r.priority)}" onclick="openRequest(${r.id})"><span class="tri-id">#SA-${r.id}</span><div><b>${esc(r.assistance_type)} ${pill(r.priority)}</b><span class="sub">${esc(r.pilgrim_name)} · ${esc((r.ghat_name || "").replace(" Demo Ghat", ""))}</span></div>
  <div class="tri-act"><span class="wait ${late ? "late" : ""}">${icon("clock")} ${fmtMins(w)}</span><button class="action-btn" onclick="event.stopPropagation();openRequest(${r.id})" title="Review matching and override if needed">${icon("sparkles")} Review</button></div></div>`;
}
function taskCard(r) {
  return `<div class="task"><div class="task-head"><div><h4>${esc(r.assistance_type)}</h4><span class="sub">#SA-${r.id} · ${timeAgo(r.created_at)}</span></div><div>${pill(r.priority)} ${pill(r.status)}</div></div>
  <div class="task-meta"><div>${icon("user")}<span>${esc(r.pilgrim_name)}${r.contact ? " · " + esc(r.contact) : ""}</span></div><div>${icon("pin")}<span>${esc(r.ghat_name || "")}${r.location_note ? " — " + esc(r.location_note) : ""}</span></div><div>${icon("globe")}<span>Speaks ${esc(r.language || "English")}</span></div></div>
  ${r.notes ? `<div class="task-note">${esc(r.notes)}</div>` : ""}<div>${r.assignment_id ? volActions(r) : ""} <button class="action-btn teal" onclick="openRequest(${r.id})">Details</button></div></div>`;
}
function volActions(r) {
  if (r.status === "MATCHED" || r.assignment_status === "ASSIGNED") return `<button class="action-btn" onclick="event.stopPropagation();acceptTask(${r.assignment_id},${r.id})">${icon("check")} Accept</button>${me && me.role === "volunteer" ? ` <button class="action-btn teal" onclick="event.stopPropagation();declineTask(${r.assignment_id},${r.id})">${icon("x")} Decline</button>` : ""}`;
  if (r.status === "ACCEPTED") return `<button class="action-btn" onclick="event.stopPropagation();${me && me.role === "volunteer" ? `startTask(${r.assignment_id},${r.id})` : `taskStatus(${r.assignment_id},'IN_PROGRESS',${r.id})`}">${icon("zap")} Start</button>`;
  if (r.status === "IN_PROGRESS") return `<button class="action-btn" onclick="event.stopPropagation();taskStatus(${r.assignment_id},'COMPLETED',${r.id})">${icon("check")} Complete</button>`;
  return "—";
}
async function afterChange(id) { await refreshCurrent(); refreshBell(); if (id && !$("drawer").classList.contains("hidden")) openRequest(id); }
async function acceptTask(aid, rid) { try { await api(`/api/assignments/${aid}/accept`, { method: "POST" }); toast("Assignment accepted"); await afterChange(rid); } catch (e) { toast(e.message, true); } }
async function taskStatus(aid, status, rid, code) { try { await api(`/api/assignments/${aid}/status`, { method: "PATCH", body: JSON.stringify(code ? { status, code } : { status }) }); closeModal(); toast(status === "COMPLETED" ? "Task completed — thank you!" : "Task updated"); await afterChange(rid); } catch (e) { toast(e.message, true); } }
async function toggleAvail(currentlyOn) {
  try { await api("/api/volunteers/availability", { method: "POST", body: JSON.stringify({ availability: currentlyOn ? "unavailable" : "available" }) }); toast(currentlyOn ? "You are now unavailable" : "You are now available"); await refreshCurrent(); } catch (e) { toast(e.message, true); }
}
async function demoData(mode) {
  try {
    const r = await api(mode === "seed" ? "/api/admin/seed-demo" : "/api/admin/clear-demo", { method: "POST" });
    toast(mode === "seed" ? `Loaded ${r.created} sample requests` : `Removed ${r.removed} sample requests`); await navigate("dashboard");
  } catch (e) { toast(e.message, true); }
}

/* ---------- SOS ---------- */
function sosFlow() {
  openModal(`<h3 style="color:var(--red)">${icon("alert")} Send SOS alert?</h3><p>This alerts the SAHAYA coordination desk and shares your device location if you allow it. The request is marked <b>critical</b>.</p>
  <p class="sub" style="margin:0">It does <b>not</b> contact ambulance or police. For a medical emergency, call <b>108</b> or <b>112</b> now.</p>
  <div class="call-row" style="margin-top:16px"><a class="btn ghost" href="tel:108">${icon("phone")} Call 108</a><a class="btn ghost" href="tel:112">${icon("phone")} Call 112</a></div>
  <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn danger" id="sosGo" onclick="sendSos()">Send SOS</button></div>`);
}
async function sendSos() {
  const btn = $("sosGo"); btn.disabled = true; btn.textContent = "Locating…";
  const pos = await new Promise(res => { if (!navigator.geolocation) return res(null); navigator.geolocation.getCurrentPosition(p => res(p.coords), () => res(null), { timeout: 6000, maximumAge: 60000 }); });
  btn.textContent = "Sending…";
  try {
    const body = pos ? { latitude: pos.latitude, longitude: pos.longitude } : {};
    const r = await api("/api/sos", { method: "POST", body: JSON.stringify(body) });
    openModal(`<h3 style="color:var(--green)">${icon("check")} SOS sent · #SA-${r.id}</h3><p>The coordination desk near <b>${esc(r.ghat_name)}</b> has been alerted${pos ? " with your location" : " (location not shared — approximate ghat used)"}. Stay where you are if it is safe.</p>
    <div class="call-row"><a class="btn danger" href="tel:108">${icon("phone")} Call 108 now</a><a class="btn ghost" href="tel:112">${icon("phone")} Call 112</a></div>
    <div class="modal-actions"><button class="btn primary" onclick="closeModal();openRequest(${r.id})">Track my alert</button></div>`);
    refreshBell(); if (currentPage === "dashboard") dashboard(true, navSeq);
  } catch (e) { closeModal(); toast(e.message, true); }
}

/* ---------- modal / drawer ---------- */
function openModal(html) { $("modal").innerHTML = html; hydrate($("modal")); $("modalMask").classList.remove("hidden"); const f = $("modal").querySelector("button,a,input"); f && f.focus(); }
function closeModal() { $("modalMask").classList.add("hidden"); }
function closeDrawer() { if ($("drawer").classList.contains("hidden")) return; $("drawer").classList.add("hidden"); $("drawerMask").classList.add("hidden"); lastFocus && lastFocus.focus && lastFocus.focus(); }
let rateValue = 0;
async function openRequest(id) {
  if ($("drawer").classList.contains("hidden")) lastFocus = document.activeElement;
  let r; try { r = await api(`/api/requests/${id}`); } catch (e) { toast(e.message, true); return; }
  rateValue = 0;
  const staff = isStaff(), vol = me.role === "volunteer", mine = me.role === "pilgrim";
  const rating = r.rating != null ? `<div>${stars(r.rating)} <span class="sub">${r.feedback ? "“" + esc(r.feedback) + "”" : ""}</span></div>` : "";
  let actions = "";
  if (vol && r.assignment_id) actions = `<div><div class="sec-title">Your action</div>${volActions(r)}</div>`;
  const wheelchairTask = /wheelchair|mobility/i.test(r.assistance_type || "");
  const routeActions = wheelchairTask ? `<div class="panel route-task-panel"><div class="sec-title">Wheelchair-safe route guidance</div><p class="panel-sub">Uses GPS coordinates and staff-verified accessible path segments. Stairs and closed or unverified paths are excluded.</p>${vol ? `<button class="btn ghost sm" type="button" onclick="shareVolunteerGPS(${r.id})">${icon("map-pin")} Share my current GPS</button>` : ""}<button class="btn primary sm" type="button" onclick="calculateWheelchairRoute(${r.id})">${icon("route")} Calculate accessible route</button><div id="wheelchairRouteResult"></div></div>` : "";
  if (mine && r.status === "COMPLETED" && r.rating == null) actions = `<div><div class="sec-title">How was your experience?</div><div class="rate" id="rate">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-v="${i}" aria-label="${i} star${i > 1 ? "s" : ""}">★</button>`).join("")}</div><textarea id="fbText" placeholder="Optional comment (avoid personal details)" maxlength="300" style="min-height:70px"></textarea><div style="margin-top:12px"><button class="btn primary sm" onclick="submitFeedback(${r.id})">Submit feedback</button></div></div>`;
  $("drawer").innerHTML = `<div class="drawer-head"><div><span class="eyebrow">#SA-${r.id}</span><h3 style="margin:6px 0 10px">${icon(typeIcon(r.assistance_type))} ${esc(r.assistance_type)}</h3>${pill(r.priority)} ${pill(r.status)}</div><button class="icon-btn" onclick="closeDrawer()" aria-label="Close">${icon("x")}</button></div>
  <div class="drawer-body">
    ${r.assistance_type === "Emergency SOS" ? `<div class="task-note" style="border-color:var(--red)"><b>SOS alert.</b> For a medical emergency, call 108 / 112 directly.</div>` : ""}
    <div><div class="sec-title">Progress</div>${stepper(r.status)}</div>
    ${actions}
    ${routeActions}
    ${extraBlocks(r)}
    ${staff && (!r.assignment_id || r.assignment_status === "ASSIGNED") ? `<div><div class="sec-title">Recommended volunteers / manual override</div><div id="matchBox">${emptyState("sparkles", "Finding best matches…")}</div></div>` : ""}
    <div><div class="sec-title">Details</div><dl class="dl"><dt>Pilgrim</dt><dd>${esc(r.pilgrim_name)}</dd>${r.contact ? `<dt>Contact</dt><dd>${esc(r.contact)}</dd>` : ""}<dt>Ghat</dt><dd>${esc(r.ghat_name || "—")}</dd>${r.location_note ? `<dt>Landmark</dt><dd>${esc(r.location_note)}</dd>` : ""}<dt>Language</dt><dd>${esc(r.language || "—")}</dd>${r.source && r.source !== "app" ? `<dt>Received via</dt><dd>${esc({ call: "Phone call (IVR)", phone: "Helpdesk call log", "walk-in": "Walk-in" }[r.source] || r.source)}</dd>` : ""}${r.on_behalf_of ? `<dt>Booked by</dt><dd>${esc(r.on_behalf_of)}</dd>` : ""}${r.preferred_gender ? `<dt>Volunteer</dt><dd>${esc(r.preferred_gender)} volunteer preferred</dd>` : ""}${r.summary_en ? `<dt>Summary</dt><dd>${esc(r.summary_en)}</dd>` : ""}<dt>Volunteer</dt><dd>${esc(r.volunteer_name || "Not assigned yet")}</dd><dt>Submitted</dt><dd>${fmtDT(r.created_at)}</dd>${r.notes ? `<dt>Notes</dt><dd>${esc(r.notes)}</dd>` : ""}${rating ? `<dt>Rating</dt><dd>${rating}</dd>` : ""}</dl></div>
    <div><div class="sec-title">Timeline</div><div class="timeline">${r.events.map(e => `<div class="tl k-${esc(e.kind)}"><b>${esc(e.message)}</b><small>${fmtDT(e.created_at)}${e.actor ? " · " + esc(e.actor) : ""}</small></div>`).join("") || '<div class="sub">No events recorded.</div>'}</div></div>
  </div>`;
  hydrate($("drawer")); $("drawer").classList.remove("hidden"); $("drawerMask").classList.remove("hidden");
  const rate = $("rate"); if (rate) rate.onclick = e => { const b = e.target.closest("button"); if (!b) return; rateValue = Number(b.dataset.v); rate.querySelectorAll("button").forEach(x => x.classList.toggle("on", Number(x.dataset.v) <= rateValue)); };
  if (staff && !r.assignment_id) loadMatches(r.id);
  $("drawer").querySelector(".icon-btn").focus();
}
function pickWheelchairDestination(){
  openModal(`<h3>${icon("map-pin")} Choose wheelchair destination</h3><p class="panel-sub">Tap the map at the exact destination entrance or drop-off point. Confirm it with on-site staff.</p><div id="destinationPickerMap" class="map" style="height:360px"></div><div class="hint" id="destinationPickerStatus">Tap once to select a destination point.</div><div class="modal-actions"><button type="button" class="btn primary sm" id="destPickerDone">Use selected point</button></div>`);
  $("destPickerDone").onclick=closeModal;
  if(!window.L){$("destinationPickerStatus").textContent="Map library unavailable. Enter coordinates after checking with staff.";return;}
  setTimeout(()=>{const center=ghats[0]?[ghats[0].latitude,ghats[0].longitude]:[17.0005,81.804];const m=L.map("destinationPickerMap").setView(center,15);L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'© OpenStreetMap contributors'}).addTo(m);let marker=null;m.on("click",e=>{if(marker)m.removeLayer(marker);marker=L.marker(e.latlng).addTo(m);$("destinationLat").value=e.latlng.lat;$("destinationLon").value=e.latlng.lng;$("destinationStatus").textContent=`Selected: ${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;$("destinationPickerStatus").textContent="Destination selected. Close this window to continue.";if(!$("destinationNote").value)$("destinationNote").value="Selected map destination";});setTimeout(()=>m.invalidateSize(),100);},80);
}
async function shareVolunteerGPS(requestId){
  try{const p=await captureBrowserGPS();await api("/api/volunteers/location",{method:"POST",body:JSON.stringify({latitude:p.latitude,longitude:p.longitude})});toast(`GPS updated (±${Math.round(p.accuracy)} m).`);await calculateWheelchairRoute(requestId);}catch(e){toast(e.message,true);}
}
async function calculateWheelchairRoute(requestId){
  const box=$("wheelchairRouteResult");if(!box)return;box.innerHTML='<p class="hint">Calculating route from verified accessible paths…</p>';
  try{const r=await api(`/api/accessibility/requests/${requestId}/route`);const p=r.passenger_route;const a=r.approach;box.innerHTML=`${a?`<p><b>Volunteer approach:</b> ${a.distance_m} m · approx. ${a.estimated_minutes} min</p>`:`<p class="hint">Volunteer GPS has not been shared; showing the pilgrim route only.</p>`}<p><b>Wheelchair route:</b> ${(p.distance_m/1000).toFixed(2)} km · approx. ${p.estimated_minutes} min</p><div id="wheelchairRouteMap" class="map" style="height:250px;margin:10px 0"></div><ul class="route-step-list">${p.segments.map((x,i)=>`<li><b>Segment ${i+1}</b> · ${x.distance_m} m · ${esc(x.surface)} · congestion ${esc(x.congestion)}${x.note?` — ${esc(x.note)}`:""}</li>`).join("")}</ul><p class="hint">${esc(r.notice)}</p>`;if(window.L&&p.coordinates.length){if(routeMapObj){routeMapObj.remove();routeMapObj=null;}routeMapObj=L.map("wheelchairRouteMap").setView(p.coordinates[0],16);L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'© OpenStreetMap contributors'}).addTo(routeMapObj);const line=L.polyline(p.coordinates,{color:"#11b9a6",weight:6}).addTo(routeMapObj);routeMapObj.fitBounds(line.getBounds(),{padding:[20,20]});setTimeout(()=>routeMapObj&&routeMapObj.invalidateSize(),100);}}
  catch(e){box.innerHTML=`<div class="task-note" role="alert">${esc(e.message)}<p class="hint">If the route network has not been mapped, ask an administrator to add and verify accessible path segments in Ghat map.</p></div>`;}
}

async function submitFeedback(id) {
  if (!rateValue) { toast("Please choose a star rating", true); return; }
  try { await api(`/api/requests/${id}/feedback`, { method: "POST", body: JSON.stringify({ rating: rateValue, feedback: $("fbText").value }) }); toast("Thank you for your feedback"); await afterChange(id); } catch (e) { toast(e.message, true); }
}

/* ---------- matching ---------- */
async function loadMatches(id) {
  const box = $("matchBox"); if (!box) return;
  try {
    const list = await api(`/api/requests/${id}/matches`);
    if (!list.length) { box.innerHTML = emptyState("users", "No available volunteers. Keep this request pending or assign manually when support becomes available."); return; }
    box.innerHTML = `<p class="panel-sub" style="margin:0 0 12px">Ranked by distance (40%), skill fit (30%), language (15%) and workload (15%). Unverified volunteers are never suggested.</p>` + list.map((v, i) => `<div class="match-card ${i === 0 ? "best" : ""}"><div class="ring" style="--v:${v.score}"><span>${Math.round(v.score)}</span></div>
      <div style="flex:1;min-width:0"><b>${esc(v.name)} ${i === 0 ? '<span class="pill NORMAL">Best match</span>' : ""}</b><small>${esc(v.skills.join(", "))} · ${v.distance_km} km away</small>
      <div class="breakdown"><div class="bd"><span>Proximity</span><i><u style="width:${v.proximity_score ?? 0}%"></u></i><span>${Math.round(v.proximity_score ?? 0)}</span></div><div class="bd"><span>Skill fit</span><i><u style="width:${v.skill_score}%"></u></i><span>${v.skill_score}</span></div><div class="bd"><span>Workload</span><i><u style="width:${v.load_score ?? 0}%"></u></i><span>${v.load_score ?? 0}</span></div><div class="bd"><span>Language</span><i><u style="width:${v.language_score ?? 0}%"></u></i><span>${v.language_score ?? "—"}</span></div></div>
      ${v.reasons ? `<div class="why">${v.reasons.map(x => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}</div>
      <button class="action-btn" onclick="assignVolunteer(${id},${v.volunteer_id})">Assign</button></div>`).join("");
  } catch (e) { box.innerHTML = emptyState("alert", esc(e.message)); }
}
async function findMatches(id) { await openRequest(id); }
async function assignVolunteer(req, vol) {
  try { await api(`/api/requests/${req}/assign`, { method: "POST", body: JSON.stringify({ volunteer_id: vol }) }); toast("Volunteer assigned successfully"); await afterChange(req); } catch (e) { toast(e.message, true); }
}
async function autoAssign(id) {
  try {
    const list = await api(`/api/requests/${id}/matches`);
    if (!list.length) { toast("No available volunteers right now", true); return; }
    const best = list[0];
    await api(`/api/requests/${id}/assign`, { method: "POST", body: JSON.stringify({ volunteer_id: best.volunteer_id }) });
    toast(`Assigned ${best.name} · match score ${best.score}`); await afterChange(id);
  } catch (e) { toast(e.message, true); }
}

/* ---------- new request (with live EN / తె / हि translation) ---------- */
const T = {
  English: { title: "Request assistance", sub: "Share the support you need. Our coordinator will connect you with an available volunteer.", name: "Pilgrim name *", contact: "Contact number (optional)", type: "Assistance required *", ghat: "Ghat / location *", landmark: "Specific location / landmark", notes: "Additional notes", lang: "Preferred language", voice: "Speak notes", submit: "Submit assistance request", details: "Assistance details", req: "Fields marked * are required.", vh: "Requires browser speech recognition support." },
  Telugu: { title: "సహాయం కోరండి", sub: "మీకు అవసరమైన సహాయాన్ని తెలియజేయండి. సమన్వయకర్త అందుబాటులో ఉన్న వాలంటీర్‌తో మిమ్మల్ని కలుపుతారు.", name: "యాత్రికుని పేరు *", contact: "సంప్రదింపు నంబర్ (ఐచ్ఛికం)", type: "అవసరమైన సహాయం *", ghat: "ఘాట్ / ప్రదేశం *", landmark: "నిర్దిష్ట ప్రదేశం / గుర్తు", notes: "అదనపు వివరాలు", lang: "ఇష్టమైన భాష", voice: "మాట్లాడండి", submit: "సహాయ అభ్యర్థనను సమర్పించండి", details: "సహాయ వివరాలు", req: "* గుర్తు ఉన్న వివరాలు తప్పనిసరి.", vh: "బ్రౌజర్ వాయిస్ సపోర్ట్ అవసరం." },
  Hindi: { title: "सहायता का अनुरोध करें", sub: "आपको जो सहायता चाहिए बताइए। समन्वयक आपको उपलब्ध स्वयंसेवक से जोड़ देंगे।", name: "यात्री का नाम *", contact: "संपर्क नंबर (वैकल्पिक)", type: "आवश्यक सहायता *", ghat: "घाट / स्थान *", landmark: "विशिष्ट स्थान / पहचान", notes: "अतिरिक्त विवरण", lang: "पसंदीदा भाषा", voice: "बोलकर लिखें", submit: "सहायता अनुरोध जमा करें", details: "सहायता का विवरण", req: "* वाले विवरण आवश्यक हैं।", vh: "ब्राउज़र की वॉइस सुविधा आवश्यक है।" }
};
const TYPES = { "Wheelchair assistance": ["వీల్‌చైర్ సహాయం", "व्हीलचेयर सहायता"], "Elderly escort": ["వృద్ధులకు తోడు", "बुजुर्ग सहयात्री"], "Mobility support": ["నడక సహాయం", "चलने में सहायता"], "Assisted bathing": ["స్నానానికి సహాయం", "स्नान में सहायता"], "Facility guidance": ["సౌకర్యాల మార్గదర్శనం", "सुविधा मार्गदर्शन"] };
function applyLang(lang) {
  uiLang = lang; window.I18N?.set(lang); const t = T[lang] || T.English;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t[el.dataset.i18n]; });
  document.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  const li = lang === "Telugu" ? 0 : 1;
  document.querySelectorAll('[name="assistance_type"] option').forEach(o => { o.textContent = !["Telugu","Hindi"].includes(lang) ? o.value : `${o.value} · ${TYPES[o.value][li]}`; });
  const sel = document.querySelector('[name="language"]'); if (sel) sel.value = lang;
  document.documentElement.lang = lang === "Telugu" ? "te" : lang === "Hindi" ? "hi" : "en";
  $("pageTitle").textContent = t.title;
}
function quickRequest(type) { newPreset = type; navigate("new"); }
async function newRequest() {
  const options = ghats.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join("");
  setContent(`${hero(`<span data-i18n="title">Request assistance</span>`, `<span data-i18n="sub"></span>`)}
  <div class="panel"><div class="panel-head"><div><h3 data-i18n="details">Assistance details</h3><div class="panel-sub" data-i18n="req">Fields marked * are required.</div></div><div class="language-row" role="group" aria-label="Form language"><button type="button" data-lang="English">EN</button><button type="button" data-lang="Telugu">తె</button><button type="button" data-lang="Hindi">हि</button></div></div>
  <form id="requestForm" class="form-grid">
  <div class="field"><label for="f_name" data-i18n="name">Pilgrim name *</label><input id="f_name" name="pilgrim_name" required minlength="2" value="${me.role === "pilgrim" ? esc(me.name) : ""}"></div>
  <div class="field"><label for="f_contact" data-i18n="contact">Contact number (optional)</label><input id="f_contact" name="contact" placeholder="Mobile number" inputmode="tel" maxlength="20"></div>
  <div class="field"><label for="f_type" data-i18n="type">Assistance required *</label><select id="f_type" name="assistance_type">${Object.keys(TYPES).map(t => `<option value="${t}">${t}</option>`).join("")}</select></div>
  <div class="field"><label for="f_ghat" data-i18n="ghat">Ghat / location *</label><select id="f_ghat" name="ghat_id" required>${options}</select></div>
  <div class="field full-width"><label for="f_loc" data-i18n="landmark">Specific location / landmark</label><input id="f_loc" name="location_note" placeholder="Example: Near the main entrance" maxlength="250"></div>
  <div id="wheelchairLocationFields" class="field full-width route-location-box"><b>Wheelchair route locations (recommended)</b><p class="hint">Share the pickup GPS and choose the destination so the volunteer can receive a stair-avoiding route. You can still submit without GPS; route guidance will remain unavailable until locations are added.</p><div class="route-location-grid"><div><label>Pickup location</label><button type="button" class="btn ghost sm" id="pickupGpsBtn">${icon("crosshair")} Use my current GPS</button><input type="hidden" name="pickup_latitude" id="pickupLat"><input type="hidden" name="pickup_longitude" id="pickupLon"><small id="pickupGpsStatus" class="hint">Pickup coordinates not captured</small></div><div><label>Destination coordinates</label><button type="button" class="btn ghost sm" id="destinationMapBtn">${icon("map-pin")} Choose destination on map</button><input type="hidden" name="destination_latitude" id="destinationLat"><input type="hidden" name="destination_longitude" id="destinationLon"><input type="text" name="destination_note" id="destinationNote" maxlength="180" placeholder="Destination name / landmark"><small id="destinationStatus" class="hint">Destination not selected</small></div></div></div>
  <div class="field full-width"><label for="f_notes" data-i18n="notes">Additional notes</label><textarea id="f_notes" name="notes" maxlength="500" placeholder="Share any details that help us arrange suitable assistance. Avoid entering sensitive medical information."></textarea></div>
  <div class="field"><label for="f_lang" data-i18n="lang">Preferred language</label><select id="f_lang" name="language"><option>English</option><option>Telugu</option><option>Hindi</option><option>Tamil</option><option>Kannada</option><option>Malayalam</option></select></div>
  <div class="field"><label>Voice input (optional)</label><button type="button" class="btn ghost" id="voiceBtn">${icon("mic")} <span data-i18n="voice">Speak notes</span></button><span class="hint" data-i18n="vh">Requires browser speech recognition support.</span></div>
  <div class="field"><label for="f_gender">Volunteer preference</label><select id="f_gender" name="preferred_volunteer_gender"><option value="">No preference</option><option value="female">Female volunteer</option><option value="male">Male volunteer</option></select><span class="hint">Recommended for assisted bathing.</span></div>
  <div class="field"><label for="f_behalf">Booking for someone else? Your name</label><input id="f_behalf" name="on_behalf_of" maxlength="100" placeholder="e.g. son, daughter, neighbour"><span class="hint">Family gets a live tracking link after submitting.</span></div>
  ${isStaff() ? `<div class="field"><label for="f_source">How did this request reach us?</label><select id="f_source" name="source"><option value="app">Helpdesk entry</option><option value="phone">Phone call</option><option value="walk-in">Walk-in at a help point</option></select></div>` : ""}
  <div class="field full-width"><input type="hidden" name="summary_en" id="f_summary"><button type="button" class="btn ghost" id="aiBtn">${icon("sparkles")} Understand my note (AI)</button><span class="hint" id="aiOut">Reads a note written in any Indian language and suggests the help type and urgency.</span></div>
  <div class="field full-width"><button class="btn primary" type="submit" id="submitReq"><span data-i18n="submit">Submit assistance request</span> ${icon("arrow")}</button><div id="requestError" class="error" role="alert"></div></div>
  </form></div>`);
  if (newPreset) { $("f_type").value = newPreset; newPreset = null; }
  if (window._presetSource && $("f_source")) { $("f_source").value = window._presetSource; window._presetSource = null; }
  const updateRouteFields=()=>{ const show=/wheelchair|mobility/i.test($("f_type").value); $("wheelchairLocationFields").classList.toggle("hidden",!show); };
  $("f_type").addEventListener("change",updateRouteFields); updateRouteFields();
  $("pickupGpsBtn").onclick=async()=>{try{const p=await captureBrowserGPS();$("pickupLat").value=p.latitude;$("pickupLon").value=p.longitude;$("pickupGpsStatus").textContent=`GPS captured (±${Math.round(p.accuracy)} m)`;}catch(e){toast(e.message,true);}};
  $("destinationMapBtn").onclick=()=>pickWheelchairDestination();
  applyLang(uiLang);
  document.querySelectorAll("[data-lang]").forEach(b => b.onclick = () => applyLang(b.dataset.lang));
  $("f_lang").onchange = e => applyLang(e.target.value);
  $("voiceBtn").onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("Speech recognition is not supported in this browser.", true); return; }
    const rec = new SR(); rec.lang = I18N.code;
    const btn = $("voiceBtn"); btn.classList.add("primary"); toast("Listening…");
    rec.onresult = e => { const n = $("f_notes"); n.value = (n.value ? n.value + " " : "") + e.results[0][0].transcript; };
    rec.onerror = () => toast("Voice input could not be captured.", true); rec.onend = () => btn.classList.remove("primary"); rec.start();
  };
  $("aiBtn").onclick = async () => {
    const text = ($("f_notes").value || "").trim();
    if (text.length < 2) { toast("Type or speak a note first", true); return; }
    $("aiBtn").disabled = true;
    try {
      const r = await api("/api/ai/parse", { method: "POST", body: JSON.stringify({ text }) });
      if (r.assistance_type) $("f_type").value = r.assistance_type;
      if (r.language && r.language !== "Other") applyLang(r.language);
      $("f_summary").value = r.summary_en || "";
      $("aiOut").textContent = `Understood (${r.engine === "llm" ? "AI" : "rule-based"}): ${r.assistance_type || "type unchanged"} · urgency ${r.urgency}. ${r.summary_en || ""} — ${r.note}`;
    } catch (e) { toast(e.message, true); }
    $("aiBtn").disabled = false;
  };
  $("requestForm").onsubmit = async e => {
    e.preventDefault(); $("requestError").textContent = ""; const btn = $("submitReq"); btn.disabled = true;
    const data = Object.fromEntries(new FormData(e.target).entries()); data.ghat_id = Number(data.ghat_id);
    const send = async body => { const result = await api("/api/requests", { method: "POST", body: JSON.stringify(body) }); toast(`Request #SA-${result.id} submitted · priority ${result.priority}`); await navigate("requests"); refreshBell(); openRequest(result.id); };
    try { await send(data); }
    catch (err) {
      if (err instanceof TypeError || !navigator.onLine) { outbox.set([...outbox.get(), data]); toast("You are offline. The request is saved and will be sent automatically when you reconnect."); await navigate("requests"); return; }
      if (/already active/.test(err.message) && confirm(err.message)) { try { await send({ ...data, confirm_duplicate: true }); return; } catch (e2) { err = e2; } }
      $("requestError").textContent = err.message; btn.disabled = false;
    }
  };
}

/* ---------- requests list ---------- */
const GROUPS = { ALL: null, PENDING: ["PENDING"], ACTIVE: ["MATCHED", "ACCEPTED", "IN_PROGRESS"], COMPLETED: ["COMPLETED"] };
function filtered() {
  const q = filters.q.trim().toLowerCase().replace("#sa-", "");
  let rows = reqCache.filter(r => (!GROUPS[filters.status] || GROUPS[filters.status].includes(r.status)) && (filters.priority === "ALL" || r.priority === filters.priority) &&
    (!q || [String(r.id), r.pilgrim_name, r.assistance_type, r.ghat_name, r.volunteer_name].some(x => String(x || "").toLowerCase().includes(q))));
  const s = filters.sort;
  rows.sort(s === "oldest" ? (a, b) => new Date(a.created_at) - new Date(b.created_at) : s === "newest" ? (a, b) => new Date(b.created_at) - new Date(a.created_at)
    : (a, b) => (a.status === "COMPLETED") - (b.status === "COMPLETED") || PRI_W[a.priority] - PRI_W[b.priority] || new Date(a.created_at) - new Date(b.created_at));
  return rows;
}
function reqRow(r) {
  let act;
  if (isStaff()) act = r.assignment_id ? esc(r.volunteer_name || "Assigned") : `<button class="action-btn" onclick="event.stopPropagation();findMatches(${r.id})">${icon("sparkles")} Find matches</button>`;
  else if (me.role === "volunteer") act = r.assignment_id ? volActions(r) : "—";
  else act = r.status === "COMPLETED" && r.rating == null ? `<button class="action-btn" onclick="event.stopPropagation();openRequest(${r.id})">${icon("star")} Rate</button>` : `<button class="action-btn teal" onclick="event.stopPropagation();openRequest(${r.id})">Track</button>`;
  const pil = me.role === "volunteer" ? "" : `<td>${esc(r.pilgrim_name)}</td>`;
  return `<tr class="click" onclick="openRequest(${r.id})"><td><b>#SA-${r.id}</b><br><small>${fmtDT(r.created_at)}</small></td>${pil}<td>${icon(typeIcon(r.assistance_type))} ${esc(r.assistance_type)}</td><td>${esc(r.ghat_name || "—")}</td><td>${pill(r.priority)}</td><td>${pill(r.status)}</td><td>${act}</td></tr>`;
}
function renderRequestRows() {
  const rows = filtered(), cols = me.role === "volunteer" ? 6 : 7, box = $("reqTable"); if (!box) return;
  $("reqCount").textContent = `${rows.length} request${rows.length === 1 ? "" : "s"}` + (rows.length !== reqCache.length ? ` of ${reqCache.length}` : "");
  box.innerHTML = rows.length ? `<table><thead><tr><th>REQUEST</th>${me.role === "volunteer" ? "" : "<th>PILGRIM</th>"}<th>ASSISTANCE</th><th>GHAT</th><th>PRIORITY</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>${rows.map(reqRow).join("")}</tbody></table>` : emptyState("search", reqCache.length ? "No requests match your filters." : "No requests yet.");
  hydrate(box);
}
async function refreshRequests() { reqCache = await api("/api/requests"); renderRequestRows(); }
async function requestsPage() {
  reqCache = await api("/api/requests");
  const seg = (k, items) => `<div class="seg" data-seg="${k}">${items.map(([v, l]) => `<button data-v="${v}" class="${filters[k] === v ? "active" : ""}">${l}</button>`).join("")}</div>`;
  setContent(`${hero(me.role === "pilgrim" ? "Your requests" : me.role === "volunteer" ? "Your assignments" : "Assistance requests", me.role === "volunteer" ? "Accept and update your assigned tasks." : "Open any request to see its timeline" + (isStaff() ? " and get explainable volunteer recommendations." : "."),
    (isStaff() ? `<button class="btn ghost" onclick="exportCsv()">${icon("download")} Export CSV</button>` : "") + (me.role !== "volunteer" ? `<button class="btn primary" onclick="navigate('new')">${icon("plus")} ${me.role === "pilgrim" ? "Request help" : "Register request"}</button>` : ""))}
  <div class="panel"><div class="toolbar"><div class="search">${icon("search")}<input id="reqSearch" type="search" placeholder="Search by ID, name, ghat or volunteer…" value="${esc(filters.q)}" aria-label="Search requests"></div>
  ${seg("status", [["ALL", "All"], ["PENDING", "Pending"], ["ACTIVE", "Active"], ["COMPLETED", "Completed"]])}
  <select id="priSel" aria-label="Priority"><option value="ALL">All priorities</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="NORMAL">Normal</option></select>
  <select id="sortSel" aria-label="Sort"><option value="priority">Sort: priority</option><option value="newest">Sort: newest</option><option value="oldest">Sort: oldest</option></select></div>
  <div class="panel-sub" id="reqCount" style="margin:-4px 0 12px"></div><div class="table-wrap" id="reqTable"></div></div>`);
  $("priSel").value = filters.priority; $("sortSel").value = filters.sort;
  $("reqSearch").oninput = e => { filters.q = e.target.value; renderRequestRows(); };
  $("priSel").onchange = e => { filters.priority = e.target.value; renderRequestRows(); };
  $("sortSel").onchange = e => { filters.sort = e.target.value; renderRequestRows(); };
  document.querySelector('[data-seg="status"]').onclick = e => { const b = e.target.closest("button"); if (!b) return; filters.status = b.dataset.v; e.currentTarget.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === b)); renderRequestRows(); };
  renderRequestRows();
}
function exportCsv() {
  const rows = filtered(), head = ["id", "created_at", "pilgrim", "assistance", "ghat", "priority", "status", "volunteer", "rating"];
  const q = v => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = [head.join(",")].concat(rows.map(r => [r.id, r.created_at, r.pilgrim_name, r.assistance_type, r.ghat_name, r.priority, r.status, r.volunteer_name, r.rating].map(q).join(","))).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "sahaya-requests.csv"; a.click(); URL.revokeObjectURL(a.href);
  toast(`Exported ${rows.length} request(s)`);
}

/* ---------- volunteers ---------- */
async function volunteersPage(silent) {
  const vols = await api("/api/volunteers");
  const avail = vols.filter(v => v.availability === "available").length, rated = vols.filter(v => v.avg_rating);
  setContent(`${hero("Volunteer roster", "See who is available, their skills and their track record.")}
  <div class="stats">${stat("Registered", vols.length, "users", "Volunteers")}${stat("Available now", avail, "check", "Ready to be matched", { tone: "teal" })}${stat("On assignment", vols.filter(v => v.availability === "busy").length, "clock", "Currently busy", { tone: "violet" })}${stat("Avg. rating", rated.length ? (rated.reduce((a, v) => a + v.avg_rating, 0) / rated.length).toFixed(1) + "<em>/5</em>" : "—", "star", "From pilgrim feedback", { tone: "green" })}</div>
  <div class="vol-grid">${vols.map(v => `<div class="vol-card"><div class="vol-top"><span class="avatar">${esc(v.name.replace("Volunteer ", "")[0])}</span><div style="flex:1"><b>${esc(v.name.replace("Volunteer ", ""))}</b><small>${esc(v.email)}</small></div>${pill(v.availability)}</div>
  <div>${v.skills.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div>
  <div>${(v.languages || []).map(l => `<span class="chip">${icon("globe")} ${esc(l)}</span>`).join("")}${v.gender ? `<span class="chip">${esc(v.gender)}</span>` : ""} <span class="pill ${v.verified ? "COMPLETED" : "PENDING"}">${v.verified ? "Verified" : "Not verified"}</span>${me.role === "admin" ? ` <button class="action-btn" onclick="toggleVerify(${v.id},${v.verified ? 0 : 1})">${v.verified ? "Unverify" : "Verify"}</button>` : ""}</div>
  <div class="vol-meta"><div><strong>${v.completed}</strong><small>Completed</small></div><div><strong>${v.avg_rating ? v.avg_rating.toFixed(1) : "—"}</strong><small>Rating</small></div><div><strong>${v.active_tasks}</strong><small>Active</small></div></div></div>`).join("")}</div>`, silent);
  animateCounters($("content"), !silent);
}

/* ---------- map ---------- */
function setTiles() {
  if (!window.L || !mapObj) return; if (tileLayer) mapObj.removeLayer(tileLayer);
  // One OSM layer for both themes; the dark look is a CSS filter on the tile pane.
  tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors', maxZoom: 19 }).addTo(mapObj);
}
async function editAccessibleSegment(id){
  const segments=await api("/api/accessibility/segments");const seg=segments.find(x=>x.id===id);if(!seg)return;
  const congestion=(prompt("Update reported congestion: LOW, MODERATE, HIGH or UNKNOWN",seg.congestion)||seg.congestion).toUpperCase();
  const closed=confirm("Is this path segment currently closed or blocked? OK = Yes, Cancel = No");
  const stairs=confirm("Does this segment have stairs? OK = Yes, Cancel = No");
  const accessible=stairs?false:confirm("Is this segment still physically verified as wheelchair accessible?");
  const note=prompt("Update note / obstruction detail",seg.note||"");
  try{await api(`/api/accessibility/segments/${id}`,{method:"PATCH",body:JSON.stringify({congestion,closed,has_stairs:stairs,wheelchair_accessible:accessible,note:note??seg.note})});toast("Route segment updated");await mapPage();}catch(e){toast(e.message,true);}
}
async function mapPage() {
  routeSegmentMode=false; routeSegmentPoints=[];
  const [facilities, gs, reqs, vols, routeSegments] = await Promise.all([api("/api/facilities"), api("/api/ghats/status"), api("/api/requests"), isStaff() ? api("/api/volunteers") : Promise.resolve([]), api("/api/accessibility/segments")]);
  const open = reqs.filter(r => r.status !== "COMPLETED" && r.latitude != null);
  setContent(`${hero("Ghat facilities", "Explore illustrative ghat and support-point data. Verify facilities before relying on them.")}
  <div class="map-layout"><div class="panel"><div class="panel-head"><div><h3>Ghat &amp; facility map</h3><div class="panel-sub">Demo coordinates only — not verified accessibility information.</div></div></div>
  <div class="layer-row"><label><input type="checkbox" data-layer="ghats" checked>Ghats</label><label><input type="checkbox" data-layer="fac" checked>Facilities</label><label><input type="checkbox" data-layer="req" checked>Open requests (${open.length})</label>${isStaff() ? `<label><input type="checkbox" data-layer="vol" checked>Volunteers (${vols.length})</label>` : ""}</div>
  <div id="map" class="map"></div>
  <div class="legend-row"><span><i style="background:var(--accent)"></i>Ghat</span><span><i style="background:var(--teal)"></i>Facility</span><span><i style="background:var(--red)"></i>Critical</span><span><i style="background:var(--accent-2)"></i>High</span><span><i style="background:var(--green)"></i>Normal</span>${isStaff() ? '<span><i style="background:var(--blue)"></i>Volunteer</span>' : ""}</div>
  <div id="facilityList" class="panel-sub" style="margin-top:14px"></div>${me.role === "admin" ? `<div class="route-network-tools"><b>Wheelchair route network</b><p class="hint">Map the real walking path as short connected segments, placing points at bends. Verify stairs and accessibility on site; update congestion and closures when conditions change.</p><button class="btn ghost sm" id="routeSegmentDrawBtn" type="button">${icon("route")} Add accessible path segment</button><span id="routeSegmentDrawStatus" class="hint">${routeSegments.length} mapped segment(s)</span></div>` : ""}</div>
  <div class="panel map-side"><div class="panel-head"><div><h3>Ghat status</h3><div class="panel-sub">Tap to focus the map</div></div></div><div class="map-side-body"><div id="ghatCards">${gs.map(g => `<div class="ghat-card" data-g="${g.ghat_id}"><div class="row"><b>${esc(g.name.replace(" Demo Ghat", ""))}</b>${pill(g.demand)}</div><small>${esc(g.district)} · ${g.open_requests} open · ${g.volunteers_nearby} volunteer(s) nearby</small></div>`).join("")}</div></div></div></div>`);
  $("facilityList").textContent = facilities.map(f => `${f.name} (${f.facility_type}) — ${f.ghat_name}`).join("  •  ");
  if (!window.L) { $("map").innerHTML = `<div class="empty">Map library unavailable. Check internet connection.</div>`; return; }
  if (mapObj) { mapObj.remove(); mapObj = null; }
  mapObj = L.map("map", { zoomControl: true }).setView([17.0005, 81.804], 12); setTiles();
  // Start with every ghat in view, whatever the screen width.
  if (ghats.length) mapObj.fitBounds(ghats.map(g => [g.latitude, g.longitude]), { padding: [48, 48], maxZoom: 13 });
  const layers = { ghats: L.layerGroup(), fac: L.layerGroup(), req: L.layerGroup(), vol: L.layerGroup() }, markers = {};
  const pinIcon = L.divIcon({ className: "", html: '<div class="pin"></div>', iconSize: [30, 30], iconAnchor: [15, 36], popupAnchor: [0, -34] });
  ghats.forEach(g => { markers[g.id] = L.marker([g.latitude, g.longitude], { icon: pinIcon }).addTo(layers.ghats).bindPopup(`<b>${esc(g.name)}</b><br>Illustrative demo location`); });
  facilities.forEach(f => L.circleMarker([f.latitude, f.longitude], { radius: 8, color: "#fff", fillColor: "#0f9f8f", fillOpacity: 1, weight: 2.5 }).addTo(layers.fac).bindPopup(`${esc(f.name)} · ${esc(f.facility_type)}<br>Unverified demo point`));
  routeSegments.forEach(seg=>L.polyline([[seg.start_lat,seg.start_lon],[seg.end_lat,seg.end_lon]],{color:seg.closed?"#ef4444":seg.wheelchair_accessible&&!seg.has_stairs?"#11b9a6":"#d69b35",weight:5,dashArray:seg.closed?"6 6":null}).addTo(mapObj).bindPopup(`Accessible: ${seg.wheelchair_accessible?"Yes":"No"} · Stairs: ${seg.has_stairs?"Yes":"No"} · Congestion: ${esc(seg.congestion)}<br>${esc(seg.note||"")}<br>Verified by ${esc(seg.verified_by)}${me.role==="admin"?`<br><button onclick="editAccessibleSegment(${seg.id})">Update segment</button>`:""}`));
  const pc = { CRITICAL: "#ff5c70", HIGH: "#ff7a45", NORMAL: "#3ddc97" };
  open.forEach(r => L.circleMarker([r.latitude, r.longitude], { radius: 11, color: "#fff", fillColor: pc[r.priority], fillOpacity: .95, weight: 3 }).addTo(layers.req).bindPopup(`<b>#SA-${r.id} · ${esc(r.assistance_type)}</b><br>${esc(r.pilgrim_name)} · ${esc(r.priority)}<br><a href="#" onclick="openRequest(${r.id});return false">Open details</a>`));
  vols.forEach(v => L.circleMarker([v.latitude, v.longitude], { radius: 8, color: "#fff", fillColor: "#2f80ed", fillOpacity: 1, weight: 2.5 }).addTo(layers.vol).bindPopup(`<b>${esc(v.name)}</b><br>${esc(v.availability)} · ${esc(v.skills.join(", "))}`));
  Object.values(layers).forEach(l => l.addTo(mapObj));
  if(me.role==="admin" && $("routeSegmentDrawBtn")) $("routeSegmentDrawBtn").onclick=()=>{routeSegmentMode=true;routeSegmentPoints=[];$("routeSegmentDrawStatus").textContent="Tap the start point, then the end point on the map.";$("routeSegmentDrawBtn").disabled=true;};
  mapObj.on("click",async e=>{if(!routeSegmentMode)return;routeSegmentPoints.push([e.latlng.lat,e.latlng.lng]);L.circleMarker(e.latlng,{radius:7,color:"#fff",fillColor:"#ffad42",fillOpacity:1}).addTo(mapObj);if(routeSegmentPoints.length<2){$("routeSegmentDrawStatus").textContent="Start point saved. Now tap the end point.";return;}routeSegmentMode=false;const [a,b]=routeSegmentPoints;const stairs=confirm("Does this path segment contain stairs? OK = Yes, Cancel = No");const accessible=stairs?false:confirm("Has this path been physically verified as wheelchair accessible?");const congestion=(prompt("Current reported congestion: LOW, MODERATE, HIGH or UNKNOWN","UNKNOWN")||"UNKNOWN").toUpperCase();const surface=prompt("Surface type (e.g. paved, concrete, gravel)","UNKNOWN")||"UNKNOWN";const note=prompt("Optional note / landmark","")||"";try{await api("/api/accessibility/segments",{method:"POST",body:JSON.stringify({start_lat:a[0],start_lon:a[1],end_lat:b[0],end_lon:b[1],has_stairs:stairs,wheelchair_accessible:accessible,congestion,surface,note})});toast("Accessible path segment saved");await mapPage();}catch(err){toast(err.message,true);$("routeSegmentDrawStatus").textContent="Could not save segment. Try again.";}finally{if($("routeSegmentDrawBtn"))$("routeSegmentDrawBtn").disabled=false;}});
  document.querySelectorAll("[data-layer]").forEach(c => c.onchange = () => c.checked ? layers[c.dataset.layer].addTo(mapObj) : mapObj.removeLayer(layers[c.dataset.layer]));
  $("ghatCards").onclick = e => { const c = e.target.closest("[data-g]"); if (!c) return; const g = ghats.find(x => x.id === Number(c.dataset.g)); mapObj.flyTo([g.latitude, g.longitude], 15, { duration: 1 }); markers[g.id].openPopup(); $("map").scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  // Re-measure whenever the container changes size (window resize, rotation, layout breakpoints).
  if (window.ResizeObserver) {
    const map = mapObj, watcher = new ResizeObserver(() => map.invalidateSize());
    watcher.observe($("map")); map.on("unload", () => watcher.disconnect());
  }
  setTimeout(() => mapObj && mapObj.invalidateSize(), 150);
}


/* ==========================================================================
   v3 additions: phone helpline (simulated IVR), phone desk, family tracking,
   handover code, decline, handoff, location sharing, offline queue, A+ text
   ========================================================================== */
const outbox = {
  get() { try { return JSON.parse(store.get("sahaya_outbox", "[]")); } catch { return []; } },
  set(v) { store.set("sahaya_outbox", JSON.stringify(v)); }
};
async function flushOutbox() {
  if (!token || !navigator.onLine) return;
  const q = outbox.get(); if (!q.length) return;
  const rest = [];
  for (const item of q) {
    try { await api("/api/requests", { method: "POST", body: JSON.stringify({ ...item, confirm_duplicate: true }) }); }
    catch (e) { if (e instanceof TypeError) rest.push(item); }
  }
  outbox.set(rest);
  if (rest.length !== q.length) { toast(`${q.length - rest.length} saved request(s) sent`); refreshBell(); refreshCurrent(); }
}
window.addEventListener("online", flushOutbox);

function copyText(id) {
  const el = $(id); el.select();
  (navigator.clipboard ? navigator.clipboard.writeText(el.value) : Promise.reject()).then(() => toast("Copied"), () => { document.execCommand("copy"); toast("Copied"); });
}
function extraBlocks(r) {
  const vol = me.role === "volunteer"; let h = "";
  if (!vol && r.track_token) {
    const link = location.origin + "/track/" + r.track_token;
    h += `<div><div class="sec-title">Family tracking &amp; handover</div><div class="share-box"><input readonly id="trkLink" value="${esc(link)}" aria-label="Family tracking link"><button class="action-btn" onclick="copyText('trkLink')">Copy</button></div>
      ${r.handover_code ? `<div class="code-box"><span>Handover code</span><b>${esc(r.handover_code)}</b><small>Share it with the volunteer when they arrive so they can confirm they are meeting the right person.</small></div>` : ""}</div>`;
  }
  if (r.escalated && r.status === "PENDING") h += `<div class="task-note" style="border-color:var(--red)"><b>Escalated.</b> No volunteer responded after ${r.timeout_count} attempts${isStaff() ? " — please dispatch manually or call a volunteer." : ". The helpdesk has been alerted."}</div>`;
  else if (r.timeout_count) h += `<div class="task-note"><b>Auto-reassigned.</b> A previous volunteer did not respond in time, so the next best match was assigned.</div>`;
  if (r.handoff_status === "REQUESTED") h += `<div class="task-note" style="border-color:var(--red)"><b>${esc(r.handoff_target === "police" ? "Police" : "Medical")} team requested.</b> ${esc(r.handoff_note || "")}<div class="call-row" style="margin-top:10px"><a class="btn danger sm" href="tel:108">${icon("phone")} Call 108</a>${isStaff() ? `<button class="btn ghost sm" onclick="resolveHandoff(${r.id})">Mark handled</button>` : ""}</div></div>`;
  else if (r.status !== "COMPLETED" && (isStaff() || (vol && r.assignment_id))) h += `<div><div class="sec-title">Escalate</div><button class="btn ghost sm" onclick="handoffFlow(${r.id})">${icon("shield")} Request medical / police help</button></div>`;
  return h;
}
function handoffFlow(id) {
  openModal(`<h3>${icon("shield")} Request medical / police help</h3><p>This flags the case for the medical or police desk with its location and notes. It does <b>not</b> place a call. For a life-threatening emergency call <b>108</b> or <b>112</b> first.</p>
  <label for="hoTarget">Who is needed?</label><select id="hoTarget"><option value="medical">Medical team</option><option value="police">Police</option></select>
  <label for="hoNote" style="margin-top:12px">What is happening? (no sensitive medical details)</label><textarea id="hoNote" maxlength="300" style="min-height:80px"></textarea>
  <div class="call-row" style="margin-top:14px"><a class="btn ghost" href="tel:108">${icon("phone")} Call 108</a><a class="btn ghost" href="tel:112">${icon("phone")} Call 112</a></div>
  <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn danger" onclick="sendHandoff(${id})">Send to desk</button></div>`);
}
async function sendHandoff(id) {
  try { await api(`/api/requests/${id}/handoff`, { method: "POST", body: JSON.stringify({ target: $("hoTarget").value, note: $("hoNote").value }) }); closeModal(); toast("Handoff recorded"); await afterChange(id); }
  catch (e) { toast(e.message, true); }
}
async function resolveHandoff(id) { try { await api(`/api/requests/${id}/handoff/resolve`, { method: "POST" }); toast("Handoff marked handled"); await afterChange(id); } catch (e) { toast(e.message, true); } }
function startTask(aid, rid) {
  openModal(`<h3>${icon("zap")} Start assistance</h3><p>Ask the pilgrim or family for their 4-digit handover code. It confirms you are meeting the right person.</p>
  <label for="hoCode">Handover code</label><input id="hoCode" inputmode="numeric" maxlength="4" autocomplete="off" style="font-size:28px;letter-spacing:.4em;text-align:center">
  <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn ghost" onclick="taskStatus(${aid},'IN_PROGRESS',${rid})">Start without code</button><button class="btn primary" onclick="taskStatus(${aid},'IN_PROGRESS',${rid},$('hoCode').value.trim())">Verify &amp; start</button></div>`);
}
async function declineTask(aid, rid) {
  if (!confirm("Decline this task? The coordinator will assign the next best volunteer.")) return;
  const reason=prompt("Optional reason for declining:","")||"";
  try { await api(`/api/assignments/${aid}/decline`, { method: "POST", body: JSON.stringify({reason}) }); toast("Task declined"); await afterChange(rid); } catch (e) { toast(e.message, true); }
}
function shareLocation() {
  if (!navigator.geolocation) { toast("Location is not supported on this device", true); return; }
  navigator.geolocation.getCurrentPosition(async p => {
    try { await api("/api/volunteers/location", { method: "POST", body: JSON.stringify({ latitude: p.coords.latitude, longitude: p.coords.longitude }) }); toast("Location shared with coordinators"); } catch (e) { toast(e.message, true); }
  }, () => toast("Could not read your location. Check permissions.", true), { timeout: 8000, maximumAge: 30000 });
}
async function toggleVerify(id, v) { try { await api(`/api/volunteers/${id}`, { method: "PATCH", body: JSON.stringify({ verified: !!v }) }); toast(v ? "Volunteer verified" : "Verification removed"); await refreshCurrent(); } catch (e) { toast(e.message, true); } }

/* ---------- simulated phone (same endpoint a real Twilio number would call) ---------- */
let phone = null;
function openPhone() {
  phone = { sid: "SIM-" + Date.now().toString(36), live: false, tts: store.get("sahaya_tts", "1") === "1" };
  openModal(`<h3>${icon("phone")} SAHAYA phone helpline <span class="pill NORMAL">simulated</span></h3>
  <p class="sub" style="margin-bottom:12px">This behaves like a keypad-phone call, so people without smartphones can ask for help. Use the keys or your keyboard (0-9, *).</p>
  <div class="phone"><div class="phone-screen" id="phScreen" aria-live="polite"><div class="ph-hint">Enter a phone number and press Call.</div></div>
    <div class="phone-num"><input id="phNum" inputmode="tel" value="${esc(store.get("sahaya_simnum", "+919876543210"))}" aria-label="Caller phone number" maxlength="20"><button class="btn primary sm" id="phCall">${icon("phone")} Call</button></div>
    <div class="keypad" id="phKeys">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map(k => `<button class="key" data-k="${k}" disabled>${k}</button>`).join("")}</div>
    <label class="tts"><input type="checkbox" id="phTts" ${phone.tts ? "checked" : ""}> Speak the prompts aloud</label></div>
  <div class="modal-actions"><button class="btn ghost" onclick="phoneHangup();closeModal()">Close</button></div>`);
  $("phCall").onclick = () => phone.live ? phoneHangup() : phoneDial();
  $("phKeys").onclick = e => { const b = e.target.closest("button[data-k]"); if (b && phone.live) phoneStep(b.dataset.k); };
  $("phTts").onchange = e => { phone.tts = e.target.checked; store.set("sahaya_tts", phone.tts ? "1" : "0"); if (!phone.tts && window.speechSynthesis) speechSynthesis.cancel(); };
}
document.addEventListener("keydown", e => {
  if (!phone || !phone.live || $("modalMask").classList.contains("hidden") || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (/^[0-9*#]$/.test(e.key)) phoneStep(e.key);
});
function phLog(who, text) {
  const s = $("phScreen"); if (!s) return;
  s.querySelector(".ph-hint")?.remove();
  s.insertAdjacentHTML("beforeend", `<div class="ph-msg ${who}"><small>${who === "sys" ? "SAHAYA" : "You"}</small>${esc(text)}</div>`); s.scrollTop = s.scrollHeight;
}
function phSetLive(on) {
  phone.live = on; const b = $("phCall"); if (!b) return;
  b.innerHTML = on ? `${icon("x")} Hang up` : `${icon("phone")} Call`; b.classList.toggle("danger", on); b.classList.toggle("primary", !on);
  $("phNum").disabled = on; document.querySelectorAll("#phKeys .key").forEach(k => k.disabled = !on);
}
function phSpeak(text, lang) {
  if (!phone.tts || !window.speechSynthesis) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; speechSynthesis.speak(u);
}
async function phoneCall(digits) {
  const body = { sid: phone.sid, from: $("phNum").value.trim() };
  if (digits != null) body.digits = digits;
  const res = await fetch("/api/voice/ivr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data.detail) ? data.detail.map(x => x.msg).join("; ") : data.detail || "Call failed");
  return data;
}
async function phoneDial() {
  const num = $("phNum").value.trim();
  if (!/^\+?[0-9 ]{5,20}$/.test(num)) { toast("Enter a valid phone number", true); return; }
  store.set("sahaya_simnum", num); phone.sid = "SIM-" + Date.now().toString(36); $("phScreen").innerHTML = ""; phSetLive(true);
  try { phHandle(await phoneCall(null)); } catch (e) { phLog("sys", e.message); phSetLive(false); }
}
async function phoneStep(k) {
  phLog("you", "Pressed " + k);
  try { phHandle(await phoneCall(k)); } catch (e) { phLog("sys", e.message); }
}
function phoneHangup() { if (phone && phone.live) { phSetLive(false); phLog("sys", "Call ended."); } if (window.speechSynthesis) speechSynthesis.cancel(); }
function phHandle(r) {
  phLog("sys", r.say); phSpeak(r.say, r.say_lang);
  if (r.request_id && r.end) {
    phLog("sys", `Request #SA-${r.request_id} created${r.handover_code ? " · handover code " + r.handover_code : ""}.`);
    if (me) { refreshBell(); if (["dashboard", "phone", "requests"].includes(currentPage)) refreshCurrent(); }
  }
  if (r.end) phSetLive(false);
}
async function submitSafetyIncident(event) {
  event.preventDefault(); const form=event.currentTarget; const data=new FormData(form);
  try { const body={category:data.get("category"),description:data.get("description"),ghat_id:data.get("ghat_id")?Number(data.get("ghat_id")):null};
    const result=await api("/api/safety/incidents",{method:"POST",body:JSON.stringify(body)});
    toast(`Safety report #${result.id} received`); form.reset();
  } catch(e) { toast(e.message,true); }
}
async function safetyDeskPage(silent) {
  if (me.role !== "admin" && me.role !== "helpdesk") throw new Error("You do not have permission to access the safety desk");
  const [overview, incidents]=await Promise.all([api("/api/safety/overview"),api("/api/safety/incidents")]);
  const statusOptions=["UNKNOWN","OPEN","BUSY","HIGH_CONGESTION","RESTRICTED"];
  setContent(`${hero("Pilgrim safety desk","Review coordinator-reported ghat status, publish approved guidance and triage safety reports.")}
    <div class="panel"><div class="panel-head"><div><h3>Ghat operational status</h3><div class="panel-sub">Only update from verified on-site information. Changes are visible to pilgrims.</div></div></div>
    <div class="safety-admin-grid">${overview.ghats.map(g=>`<form class="safety-admin-card" onsubmit="saveGhatSafety(event,${g.ghat_id})"><b>${esc(g.name.replace(" Demo Ghat",""))}</b><label>Status<select name="status">${statusOptions.map(v=>`<option value="${v}" ${g.safety_status===v?"selected":""}>${v.replaceAll("_"," ")}</option>`).join("")}</select></label><label>Update note<input name="note" maxlength="500" value="${esc(g.note)}" placeholder="Verified on-site instruction"></label><label>Information source<input name="source" maxlength="120" value="${esc(g.source)}" required></label><small>Last update: ${g.updated_at?esc(timeAgo(g.updated_at)):"Never"}</small><button class="btn primary sm" type="submit">Save status</button></form>`).join("")}</div></div>
    <div class="panel"><div class="panel-head"><div><h3>Publish verified spiritual / safety announcement</h3><div class="panel-sub">Admin publication is labelled as verified. Confirm the speaker and wording offline before publishing.</div></div></div><form onsubmit="publishSafetyAnnouncement(event)" class="safety-publish"><label>Title<input name="title" required minlength="3" maxlength="120"></label><label>Language<select name="language"><option>English</option><option>Telugu</option><option>Hindi</option><option>Tamil</option><option>Kannada</option><option>Malayalam</option></select></label><label>Announcement<textarea name="message" required minlength="5" maxlength="1000"></textarea></label><button class="btn primary" type="submit">Publish verified announcement</button></form></div>
    <div class="panel"><div class="panel-head"><div><h3>Safety reports</h3><div class="panel-sub">${incidents.length} report(s) recorded</div></div></div>${incidents.length?`<div class="table-wrap"><table><thead><tr><th>Report</th><th>Concern</th><th>Ghat</th><th>Reporter</th><th>Status</th><th>Update</th></tr></thead><tbody>${incidents.map(i=>`<tr><td>#SR-${i.id}<br><small>${esc(timeAgo(i.created_at))}</small></td><td><b>${esc(i.category)}</b><br>${esc(i.description)}</td><td>${esc((i.ghat_name||"—").replace(" Demo Ghat",""))}</td><td>${esc(i.reporter||"—")}</td><td>${esc(i.status)}</td><td><select onchange="updateSafetyIncident(${i.id},this.value)">${["RECEIVED","REVIEWING","REFERRED","RESOLVED"].map(v=>`<option ${i.status===v?"selected":""}>${v}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`:emptyState("shield","No safety reports have been submitted.")}</div>`,silent);
}
async function saveGhatSafety(event,ghatId){event.preventDefault();const f=new FormData(event.currentTarget);try{await api(`/api/safety/ghats/${ghatId}`,{method:"PATCH",body:JSON.stringify({status:f.get("status"),note:f.get("note"),source:f.get("source")})});toast("Ghat safety status updated");await safetyDeskPage(true);}catch(e){toast(e.message,true);}}
async function publishSafetyAnnouncement(event){event.preventDefault();const f=new FormData(event.currentTarget);try{await api("/api/safety/announcements",{method:"POST",body:JSON.stringify({title:f.get("title"),message:f.get("message"),language:f.get("language")})});toast("Announcement published");await safetyDeskPage(true);}catch(e){toast(e.message,true);}}
async function updateSafetyIncident(id,status){try{await api(`/api/safety/incidents/${id}?status=${encodeURIComponent(status)}`,{method:"PATCH"});toast("Safety report updated");await safetyDeskPage(true);}catch(e){toast(e.message,true);}}

async function resourcesPage(silent, filters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.ghat_id) params.set("ghat_id", filters.ghat_id);
  if (filters.status) params.set("status", filters.status);
  const result = await api("/api/resources" + (params.size ? "?" + params.toString() : ""));
  const items = result.items || [];
  const ghatOptions = ghats.map(g => `<option value="${g.id}" ${String(filters.ghat_id)===String(g.id)?"selected":""}>${esc(g.name)}</option>`).join("");
  const admin = me.role === "admin";
  setContent(`${hero("Ghat Resources & Wheelchair Inventory", "Ghat-wise accessibility equipment register. Demo quantities are illustrative and must be verified by on-site coordinators.",
    admin ? `<button class="btn primary" onclick="addResource()">${icon("plus")} Add equipment</button>` : "")}
    <div class="stats">
      ${stat("Total wheelchairs", result.summary.wheelchairs, "access", "All listed ghats", {tone:"teal"})}
      ${stat("Available units", result.summary.available_units, "check", "Reported ready", {tone:"green"})}
      ${stat("Assigned units", result.summary.assigned_units, "users", "Currently allocated")}
      ${stat("Under maintenance", result.summary.maintenance_units, "tool", "Not available for dispatch")}
      ${stat("Stretchers", result.summary.stretchers, "heart-pulse", "Total registered")}
      ${stat("Low-stock alerts", result.summary.low_stock_items, "alert", "At or below threshold", {tone:result.summary.low_stock_items?"red":"green"})}
    </div>
    <div class="panel resource-filter"><div class="panel-head"><div><h3>Inventory by ghat</h3><div class="panel-sub">${admin ? "Administrators can manage equipment and stock." : "Read-only inventory visibility for Helpdesk."}</div></div><button class="btn ghost small" onclick="resourcesPage(false)">${icon("refresh")} Refresh</button></div>
      <form id="resourceFilters" class="dispatch-controls"><label>Search equipment or ghat<input name="q" value="${esc(filters.q||"")}" placeholder="Wheelchair, stretcher, ghat…"></label><label>Ghat<select name="ghat_id"><option value="">All ghats</option>${ghatOptions}</select></label><label>Status<select name="status"><option value="">All statuses</option><option value="available" ${filters.status==="available"?"selected":""}>Available</option><option value="assigned" ${filters.status==="assigned"?"selected":""}>Assigned</option><option value="maintenance" ${filters.status==="maintenance"?"selected":""}>Under maintenance</option><option value="low_stock" ${filters.status==="low_stock"?"selected":""}>Low stock</option></select></label><button class="btn primary" type="submit">Apply filters</button></form>
      ${items.length ? `<div class="table-wrap"><table><thead><tr><th>GHAT</th><th>EQUIPMENT</th><th>TOTAL</th><th>AVAILABLE</th><th>ASSIGNED</th><th>MAINTENANCE</th><th>CONDITION</th><th>STATUS / LAST UPDATED</th><th>ACTIONS</th></tr></thead><tbody>${items.map(r => `<tr><td><b>${esc(r.ghat_name)}</b><small class="muted">${esc(r.district||"")}</small></td><td><b>${esc(r.resource_type)}</b>${r.is_demo?'<span class="pill NORMAL">DEMO DATA</span>':""}</td><td>${r.total_quantity}</td><td><b>${r.available_quantity}</b></td><td>${r.assigned_quantity||0}</td><td>${r.maintenance_quantity||0}</td><td>${esc(r.condition||"Good")}</td><td>${r.low_stock?'<span class="pill CRITICAL">LOW STOCK</span>':`<span class="pill COMPLETED">${esc(r.status)}</span>`}<small class="muted">${fmtDT(r.updated_at)}</small><small class="muted">${esc(r.status_note||"")}</small></td><td class="resource-actions">${admin?`<button class="btn ghost small" onclick="editResource(${r.id})">Manage</button>`:""}<button class="btn ghost small" onclick="resourceHistory(${r.id})">History</button></td></tr>`).join("")}</tbody></table></div>`:emptyState("inbox","No equipment matches these filters. Clear filters or add an inventory record.")}
    </div>${result.summary.inventory_state !== "ready" ? `<div class="panel" style="border-color:var(--warning,#d99a35)"><div class="panel-head"><h3>${icon("alert")} Inventory needs attention</h3></div><p class="muted">${result.summary.inventory_state === "empty" ? "No equipment records are registered in the database yet. Use Add equipment to enter verified ghat stock." : "Equipment records exist, but every recorded quantity is zero. Check the selected database and update quantities from verified ghat stock. Demo records are repaired automatically when the server starts."}</p><small class="muted">API inventory state: ${esc(result.summary.inventory_state)} · Demo records: ${Number(result.summary.demo_records||0)}</small></div>` : ""}<div class="panel"><div class="panel-head"><h3>Inventory integrity & operational note</h3></div><p class="muted">Quantities are recorded reports, not sensor-confirmed stock. Assigned and maintenance units are excluded from available stock. The system prevents available + assigned + maintenance quantities from exceeding total stock. Confirm physical availability with the ghat coordinator before dispatch.</p></div>`, silent);
  // Render the numeric KPI values returned by the inventory API. Without this,
  // stat() leaves its initial zero placeholder visible on this page.
  animateCounters($("content"), !silent);
  const form = $("resourceFilters");
  form.onsubmit = e => { e.preventDefault(); const f=new FormData(form); resourcesPage(false,{q:String(f.get("q")||""),ghat_id:String(f.get("ghat_id")||""),status:String(f.get("status")||"")}); };
}
function addResource() {
  const opts = ghats.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join("");
  openModal(`<h3>${icon("plus")} Add ghat equipment</h3><form id="resourceForm" class="form-grid"><label>Ghat<select name="ghat_id" required>${opts}</select></label><label>Equipment type<input name="resource_type" required maxlength="60" placeholder="Wheelchair"></label><label>Total quantity<input name="total_quantity" type="number" min="0" max="10000" required value="1"></label><label>Available quantity<input name="available_quantity" type="number" min="0" max="10000" required value="1"></label><label>Assigned quantity<input name="assigned_quantity" type="number" min="0" max="10000" required value="0"></label><label>Under maintenance<input name="maintenance_quantity" type="number" min="0" max="10000" required value="0"></label><label>Condition<select name="condition"><option>Good</option><option>Fair</option><option>Damaged</option><option>Needs inspection</option></select></label><label class="wide">Status note<input name="status_note" maxlength="250" placeholder="Location or condition details"></label><div class="wide modal-actions"><button class="btn primary" type="submit">Save equipment</button></div></form>`);
  $("resourceForm").onsubmit = async e => { e.preventDefault(); const f=new FormData(e.target); const body=Object.fromEntries(f.entries()); ["ghat_id","total_quantity","available_quantity","assigned_quantity","maintenance_quantity"].forEach(k=>body[k]=Number(body[k])); if(body.available_quantity+body.assigned_quantity+body.maintenance_quantity>body.total_quantity){toast("Available, assigned and maintenance quantities cannot exceed total",true);return;} try{await api("/api/resources",{method:"POST",body:JSON.stringify(body)});closeModal();toast("Equipment added");await resourcesPage(false);}catch(err){toast(err.message,true);} };
}
async function editResource(id) {
  const result=await api("/api/resources"); const r=(result.items||[]).find(x=>x.id===id); if(!r){toast("Equipment record not found",true);return;}
  const opts=ghats.map(g=>`<option value="${g.id}" ${g.id===r.ghat_id?"selected":""}>${esc(g.name)}</option>`).join("");
  openModal(`<h3>${icon("settings")} Manage equipment</h3><form id="resourceEditForm" class="form-grid"><label>Assigned ghat<select name="ghat_id">${opts}</select></label><label>Equipment type<input name="resource_type" required maxlength="60" value="${esc(r.resource_type)}"></label><label>Total quantity<input name="total_quantity" type="number" min="0" max="10000" required value="${r.total_quantity}"></label><label>Available quantity<input name="available_quantity" type="number" min="0" max="10000" required value="${r.available_quantity}"></label><label>Assigned quantity<input name="assigned_quantity" type="number" min="0" max="10000" required value="${r.assigned_quantity||0}"></label><label>Under maintenance<input name="maintenance_quantity" type="number" min="0" max="10000" required value="${r.maintenance_quantity||0}"></label><label>Condition<select name="condition">${["Good","Fair","Damaged","Needs inspection"].map(v=>`<option ${r.condition===v?"selected":""}>${v}</option>`).join("")}</select></label><label class="wide">Status note<input name="status_note" maxlength="250" value="${esc(r.status_note||"")}"></label><div class="wide modal-actions"><button class="btn primary" type="submit">Save inventory</button></div></form>`);
  $("resourceEditForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const body=Object.fromEntries(f.entries());["ghat_id","total_quantity","available_quantity","assigned_quantity","maintenance_quantity"].forEach(k=>body[k]=Number(body[k]));if(body.available_quantity+body.assigned_quantity+body.maintenance_quantity>body.total_quantity){toast("Available, assigned and maintenance quantities cannot exceed total",true);return;}try{await api(`/api/resources/${id}`,{method:"PATCH",body:JSON.stringify(body)});closeModal();toast("Inventory updated");await resourcesPage(false);}catch(err){toast(err.message,true);}};
}
async function resourceHistory(id) {
  try { const result=await api(`/api/resources/${id}/history`); const rows=result.items||[]; openModal(`<h3>${icon("history")} Inventory history</h3>${rows.length?`<div class="table-wrap"><table><thead><tr><th>TIME</th><th>ACTION</th><th>DETAILS</th><th>UPDATED BY</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${fmtDT(x.created_at)}</td><td>${esc(x.action)}</td><td>${esc(x.details)}</td><td>${esc(x.actor||"—")}</td></tr>`).join("")}</tbody></table></div>`:`<p class="muted">No history recorded yet.</p>`}`); } catch(e){toast(e.message,true);}
}

async function phonePage(silent) {
  const [calls, rows] = await Promise.all([api("/api/calls"), api("/api/requests")]);
  const viaPhone = rows.filter(r => ["call", "phone", "walk-in"].includes(r.source));
  setContent(`${hero("Phone helpline desk", "Pilgrims without smartphones can call, press keys in their language, and get the same prioritised request. Operators can also log calls and walk-ins by hand.",
      `<button class="btn primary" onclick="openPhone()">${icon("phone")} Open simulated phone</button><button class="btn ghost" onclick="logCall()">${icon("plus")} Log a call</button>`)}
    <div class="stats">${stat("Calls logged", calls.length, "phone", "Most recent 30", { tone: "teal" })}${stat("Phone & walk-in requests", viaPhone.length, "list", "Source: phone, IVR or walk-in")}${stat("Still open", viaPhone.filter(r => r.status !== "COMPLETED").length, "clock", "Waiting or in progress", { tone: "violet" })}${stat("Completed", viaPhone.filter(r => r.status === "COMPLETED").length, "check", "Assistance delivered", { tone: "green" })}</div>
    <div class="grid-two"><div class="panel"><div class="panel-head"><div><h3>Recent calls</h3><div class="panel-sub">Caller numbers are partly hidden</div></div></div>
      ${calls.length ? `<div class="table-wrap"><table><thead><tr><th>WHEN</th><th>CALLER</th><th>LANGUAGE</th><th>STEP</th><th>REQUEST</th></tr></thead><tbody>${calls.slice(0, 10).map(c => `<tr class="${c.request_id ? "click" : ""}" ${c.request_id ? `onclick="openRequest(${c.request_id})"` : ""}><td>${timeAgo(c.created_at)}</td><td>${esc(c.from_number || "—")}${c.simulated ? ' <span class="pill NORMAL">sim</span>' : ""}</td><td>${esc(c.lang || "—")}</td><td>${pill(c.state === "done" ? "COMPLETED" : "PENDING")} ${esc(c.state)}</td><td>${c.request_id ? "#SA-" + c.request_id : "—"}</td></tr>`).join("")}</tbody></table></div>` : emptyState("phone", "No calls yet. Open the simulated phone to try one.")}</div>
      <div class="panel"><div class="panel-head"><h3>Connect a real number</h3></div><ul class="tip-list"><li>${icon("check")}<span>Point a Twilio (or Exotel) voice webhook at <b>${esc(location.origin)}/api/voice/ivr</b></span></li><li>${icon("check")}<span>Set <b>SAHAYA_VOICE_SECRET</b> and add <b>?key=…</b> to that URL.</span></li><li>${icon("check")}<span>Callers choose English, Telugu or Hindi, then help type and ghat. A request and handover code are created.</span></li><li>${icon("check")}<span>The phone line only alerts the coordination desk. For a medical emergency callers are told to dial 108.</span></li></ul></div></div>
    <div class="panel"><div class="panel-head"><h3>Phone &amp; walk-in requests</h3></div>${miniTable(viaPhone.slice(0, 10), true)}</div>`, silent);
  animateCounters($("content"), !silent);
}
function logCall() { window._presetSource = "phone"; navigate("new"); }

/* ---------- login-screen phone button, A+ text, PWA ---------- */
$("phoneDemoBtn")?.addEventListener("click", openPhone);
function applyBig(on) { document.body.classList.toggle("big", on); store.set("sahaya_big", on ? "1" : "0"); const b = $("textBtn"); if (b) b.setAttribute("aria-pressed", on ? "true" : "false"); }
$("textBtn")?.addEventListener("click", () => applyBig(!document.body.classList.contains("big")));
applyBig(store.get("sahaya_big", "0") === "1");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

/* ---------- start ---------- */
hydrate();
applyTheme(store.get("sahaya_theme", "dark"));
if (token) boot().then(flushOutbox); else showLogin();
