"use strict";
// SAHAYA AI multilingual interface: English, Telugu, Hindi, Tamil, Kannada and Malayalam.
// Text and common form/accessibility attributes are translated, including dynamically rendered UI.
const I18N = (() => {
  const names = ["English", "Telugu", "Hindi", "Tamil", "Kannada", "Malayalam"];
  const labels = ["English", "తెలుగు", "हिन्दी", "தமிழ்", "ಕನ್ನಡ", "മലയാളം"];
  const codes = ["en", "te", "hi", "ta", "kn", "ml"];
  const attrs = ["placeholder", "aria-label", "aria-description", "title", "alt"];
  let i = 0, dict = new Map(), busy = false;
  const originals = new WeakMap(), lastOutput = new WeakMap();
  try { i = Math.max(0, names.indexOf(localStorage.getItem("sahaya_lang"))); } catch {}

  function translate(value) {
    if (typeof value !== "string") return value;
    const key = value.trim();
    const row = dict.get(key);
    if (row && row[i]) {
      const start = value.indexOf(key);
      return start < 0 ? value : value.slice(0, start) + row[i] + value.slice(start + key.length);
    }
    // Also translate known phrases inside dynamic strings such as counters, greetings and status lines.
    let out = value;
    const phrases = [...dict.entries()].filter(([k, r]) => k.length >= 4 && r[i]).sort((a, b) => b[0].length - a[0].length);
    for (const [phrase, translations] of phrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${escaped})(?=$|[^\\p{L}\\p{N}])`, "giu");
      out = out.replace(re, (_m, lead) => lead + translations[i]);
    }
    return out;
  }
  function textNode(n) {
    if (!n.parentElement || n.parentElement.closest("script,style,textarea,.leaflet-container,.lang-select")) return;
    const previousOutput = lastOutput.get(n);
    if (!originals.has(n) || (previousOutput !== undefined && n.nodeValue !== previousOutput)) originals.set(n, n.nodeValue);
    const original = originals.get(n);
    const out = translate(original);
    if (n.nodeValue !== out) n.nodeValue = out;
    lastOutput.set(n, out);
  }
  function element(el) {
    if (!(el instanceof Element)) return;
    if (el.matches(".lang-select,script,style")) return;
    for (const a of attrs) {
      if (!el.hasAttribute(a)) continue;
      let saved = originals.get(el);
      if (!saved) { saved = {}; originals.set(el, saved); }
      const current = el.getAttribute(a);
      if (!(a in saved) || (saved[a + "__out"] !== undefined && current !== saved[a + "__out"])) saved[a] = current;
      const out = translate(saved[a]);
      if (current !== out) el.setAttribute(a, out);
      saved[a + "__out"] = out;
    }
    if (el.tagName === "INPUT" && ["button", "submit", "reset"].includes((el.type || "").toLowerCase())) {
      let saved = originals.get(el);
      if (!saved) { saved = {}; originals.set(el, saved); }
      if (!("value" in saved) || (saved.value__out !== undefined && el.value !== saved.value__out)) saved.value = el.value;
      const out = translate(saved.value);
      if (el.value !== out) el.value = out;
      saved.value__out = out;
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { textNode(root); return; }
    if (root.nodeType === Node.ELEMENT_NODE) element(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) textNode(w.currentNode);
    if (root.querySelectorAll) root.querySelectorAll("*").forEach(element);
  }
  function set(name) {
    const next = names.indexOf(name);
    i = next < 0 ? 0 : next;
    document.documentElement.lang = codes[i] + "-IN";
    try { localStorage.setItem("sahaya_lang", names[i]); } catch {}
    document.querySelectorAll(".lang-select").forEach(s => s.value = names[i]);
    walk(document.body);
    document.dispatchEvent(new CustomEvent("sahaya:languagechange", { detail: { language: names[i], code: codes[i] } }));
  }
  function picker(parent, first) {
    if (!parent || parent.querySelector(":scope > .lang-select")) return;
    const s = document.createElement("select"); s.className = "lang-select"; s.setAttribute("aria-label", "Language");
    names.forEach((n, k) => s.add(new Option(labels[k], n)));
    s.onchange = () => { set(s.value); if (typeof applyLang === "function" && document.getElementById("requestForm")) applyLang(s.value); };
    first ? parent.prepend(s) : parent.append(s);
  }

  picker(document.querySelector(".login-card"), true);
  picker(document.querySelector(".top-actions"), true);
  const observer = new MutationObserver(list => {
    if (busy) return;
    busy = true;
    try {
      list.forEach(m => {
        if (m.type === "characterData") textNode(m.target);
        else if (m.type === "attributes") element(m.target);
        else m.addedNodes.forEach(walk);
      });
    } finally { busy = false; }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
    attributeFilter: ["placeholder", "aria-label", "aria-description", "title", "alt"] });
  set(names[i]);
  fetch("/static/locales.json", { cache: "no-cache" })
    .then(r => { if (!r.ok) throw new Error("Translation file unavailable"); return r.json(); })
    .then(d => { dict = new Map((d.rows || []).map(r => [r[0], r])); set(names[i]); })
    .catch(err => console.warn("SAHAYA translations could not be loaded:", err));
  return { set, get code() { return codes[i] + "-IN"; }, get language() { return names[i]; } };
})();
