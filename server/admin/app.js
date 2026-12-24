"use strict";
/* Assisi Connect admin portal. Text that comes from the server is always inserted with textContent, never as HTML. */
const API = "/admin/api";
const $app = document.getElementById("app");
let token = sessionStorage.getItem("admintoken") || "";
let me = null;
let tab = "dashboard";

/* ---------- tiny helpers ---------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
const ICONS = { // static, trusted markup only
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', students: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  parents: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', circulars: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  staff: '<path d="M3 8l9-4 9 4-9 4z"/><path d="M7 10.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-5.5"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', log: '<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>', swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', plane: '<path d="M10 14L21 3M21 3l-6 18-4-8-8-4z"/>',
  wallet: '<path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-3v3M16 14h2"/>', bus: '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16M7 21v-3M17 21v-3M8 15h.01M16 15h.01"/>', image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
  school: '<path d="M3 10l9-6 9 6v2H3zM5 12v7M10 12v7M14 12v7M19 12v7M3 21h18"/>',
  check: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 12l3 3 5-6M8 2v4M16 2v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="M12 16V4M6 10l6-6 6 6M5 20h14"/>', out: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', pin: '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/>',
};
const icon = (n) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "i"); s.innerHTML = ICONS[n] || ""; return s; };
const toast = (msg) => {
  document.querySelectorAll(".toast").forEach((x) => x.remove());
  const t = h("div", { class: "toast", role: "status" }, msg); document.body.append(t);
  setTimeout(() => t.classList.add("out"), 2500); setTimeout(() => t.remove(), 2800);
};
const plural = (n, one, many = one + "s") => `${Number(n).toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const VERBS = { create: "added", update: "updated", delete: "deleted", import: "imported", publish: "published", approve: "approved", decline: "declined", override: "overridden", login: "signed in", reset: "reset" };
const humanAction = (a) => { const [what, verb] = String(a).split("."); if (!verb) return a; return what.charAt(0).toUpperCase() + what.slice(1).replace(/[-_]/g, " ") + " " + (VERBS[verb] || verb.replace(/[-_]/g, " ")); };
const avClass = (n) => "av c" + ([...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 5);
const initials = (n) => n.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "").split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const fmtDate = (d) => (d ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const ago = (d) => { const m = Math.round((Date.now() - new Date(d)) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : fmtDate(d); };
const GRADES = Array.from({ length: 12 }, (_, i) => String(i + 1));
const skeleton = () => h("div", { class: "skelbox" }, [1, 2, 3, 4].map(() => h("div", { class: "skel" })));
const panel = (toolbar, body) => h("div", { class: "card flush" }, toolbar && h("div", { class: "toolbar" }, toolbar), body);

async function api(method, path, body) {
  const res = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { /* not json */ }
  if (res.status === 401 && path !== "/login") { signOut(); throw new Error("Please sign in again."); }
  if (!res.ok) throw new Error((data && data.message) || "Something went wrong.");
  return data;
}
function signOut() { token = ""; me = null; sessionStorage.removeItem("admintoken"); render(); }

function dialog(title, content, { wide = false } = {}) {
  const overlay = h("div", { class: "modal" + (wide ? " wide" : ""), onmousedown: (e) => { if (e.target === overlay) close(); } }, h("div", { class: "card" }, h("h2", {}, title), content));
  overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true");
  const onKey = (e) => { if (e.key === "Escape" && overlay.isConnected && overlay === [...document.querySelectorAll(".modal")].pop()) close(); };
  const close = () => { document.removeEventListener("keydown", onKey); overlay.remove(); };
  document.addEventListener("keydown", onKey);
  document.body.append(overlay);
  const first = overlay.querySelector("input:not([type=hidden]):not([type=checkbox]), select, textarea"); if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
  return close;
}
const ask = (title, message, okLabel = "Delete") => new Promise((resolve) => {
  const close = dialog(title, h("div", {}, h("p", { class: "mute" }, message), h("div", { class: "tools", style: "margin-top:16px;justify-content:flex-end" },
    h("button", { class: "btn ghost", onclick: () => { close(); resolve(false); } }, "Cancel"), h("button", { class: "btn", onclick: () => { close(); resolve(true); } }, okLabel))));
});
const guarded = async (fn) => { try { await fn(); } catch (x) { toast(x.message); } };

/** A simple form dialog. fields: {key,label,type,options,full,hint,max,disabled}; onSave gets {key:value}. */
function formDialog(title, fields, onSave, initial = {}, saveLabel = "Save") {
  const err = h("div", { class: "err" }), inputs = {}, form = h("form", { class: "form" });
  for (const f of fields) {
    const input = f.type === "select" ? h("select", {}, f.options.map((o) => h("option", { value: o }, o)))
      : f.type === "textarea" ? h("textarea", {}) : f.type === "check" ? h("input", { type: "checkbox" })
      : h("input", { type: f.type || "text", inputmode: f.inputmode, maxlength: f.max, autocomplete: "off" });
    if (f.type === "check") input.checked = !!initial[f.key]; else if (initial[f.key] != null) input.value = initial[f.key];
    input.disabled = !!f.disabled; inputs[f.key] = input;
    form.append(h("div", { class: f.full ? "full" : "" }, f.type === "check" ? h("label", { class: "check" }, input, f.label) : [h("label", {}, f.label), input], f.hint && h("div", { class: "hint" }, f.hint)));
  }
  const save = h("button", { class: "btn" }, saveLabel);
  form.append(h("div", { class: "full tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), h("div", { class: "full" }, err));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); err.textContent = ""; save.disabled = true;
    const out = {}; for (const f of fields) out[f.key] = f.type === "check" ? inputs[f.key].checked : inputs[f.key].value;
    try { await onSave(out); close(); } catch (x) { err.textContent = x.message; save.disabled = false; }
  });
  const close = dialog(title, form);
}
function secretDialog(title, email, password) {
  const close = dialog(title, h("div", { class: "grid" }, h("p", { class: "mute" }, "Give this to the person now. It is shown only once, and they must choose their own password the first time they sign in."),
    h("div", {}, h("label", {}, "Email"), h("div", { class: "secret", style: "font-size:16px" }, email)), h("div", {}, h("label", {}, "Temporary password"), h("div", { class: "secret" }, password)),
    h("div", { class: "tools" }, h("button", { class: "btn", onclick: () => { navigator.clipboard?.writeText(`Email: ${email}\nTemporary password: ${password}`); toast("Copied"); } }, "Copy both"), h("button", { class: "btn ghost", onclick: () => close() }, "Done"))));
}
/* ---------- file uploads ---------- */
const MIME = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
async function uploadFile(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error("That file is over 8 MB.");
  const type = MIME[(file.name.split(".").pop() || "").toLowerCase()] || file.type;
  const res = await fetch(API + "/files", { method: "POST", headers: { "Content-Type": type, "x-file-name": encodeURIComponent(file.name), Authorization: "Bearer " + token }, body: file });
  const text = await res.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { /* not json */ }
  if (!res.ok) throw new Error((data && data.message) || "The upload did not work. Try again.");
  return data;
}
/** A small "attach a file" control. get() returns {name, url, size} or null. */
function filePicker(initial, onChange) {
  let value = initial || null;
  const box = h("div", { class: "filebox" }), status = h("div", { class: "hint" });
  const input = h("input", { type: "file", accept: ".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.pptx", hidden: true });
  const paint = () => box.replaceChildren(value
    ? h("div", { class: "filechip" }, h("a", { href: value.url, target: "_blank", rel: "noopener" }, value.name), h("span", { class: "mute" }, value.size), h("button", { type: "button", class: "btn ghost sm", onclick: () => { value = null; paint(); onChange && onChange(null); } }, "Remove"))
    : h("button", { type: "button", class: "btn ghost sm", onclick: () => input.click() }, "Attach a file"), status);
  input.addEventListener("change", async () => {
    const f = input.files[0]; input.value = ""; if (!f) return;
    status.textContent = "Uploading..."; box.querySelectorAll("button").forEach((b) => (b.disabled = true));
    try { const r = await uploadFile(f); value = { name: r.name, url: r.url, size: r.size }; status.textContent = ""; paint(); onChange && onChange(value); }
    catch (x) { status.textContent = x.message; box.querySelectorAll("button").forEach((b) => (b.disabled = false)); }
  });
  paint();
  return { el: h("div", {}, box, input), get: () => value };
}

const pageHead = (title, sub, ...tools) => h("div", { class: "top" }, h("div", {}, h("h1", {}, title), sub && h("p", {}, sub)), h("div", { class: "tools" }, tools));
const searchBox = (ph, onInput) => { let t; const i = h("input", { placeholder: ph, oninput: (e) => { clearTimeout(t); t = setTimeout(() => onInput(e.target.value), 250); } }); return h("div", { class: "search" }, icon("search"), i); };
// On phones each row becomes a card, so every cell carries its column name (see .cards in style.css).
const tableOf = (heads, bodyRows, empty) => {
  if (!bodyRows.length) return h("div", { class: "empty" }, icon("inbox"), h("p", {}, empty));
  for (const tr of bodyRows) [...tr.children].forEach((td, i) => { if (i && heads[i]) td.dataset.label = heads[i]; });
  return h("div", { class: "wrap cards" }, h("table", { class: "table" }, h("thead", {}, h("tr", {}, heads.map((x) => h("th", {}, x)))), h("tbody", {}, bodyRows)));
};

/* ---------- sign in and first password ---------- */
function brand() { return h("div", { class: "brand" }, h("img", { class: "mark", src: "/admin/logo.png", alt: "" }), h("div", {}, h("b", {}, "Assisi Connect"), h("span", {}, "School office"))); }
function loginSide() { return h("div", { class: "login-side" }, brand(), h("div", {}, h("h2", {}, "Everything for the school office, in one place."), h("p", {}, "Students, parents, circulars and the calendar. What you publish here is what parents see in the Assisi Connect app.")), h("p", { style: "font-size:13px" }, "Assisi Vidyaniketan Public School")); }
function loginView() {
  const err = h("div", { class: "err" }), email = h("input", { type: "email", autocomplete: "username", required: true }), pass = h("input", { type: "password", autocomplete: "current-password", required: true });
  const btn = h("button", { class: "btn" }, "Sign in");
  return h("div", { class: "login-wrap" }, loginSide(), h("div", { class: "login-main" }, h("form", { class: "login", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ""; btn.disabled = true;
    try { const r = await api("POST", "/login", { email: email.value, password: pass.value }); token = r.token; me = r.admin; sessionStorage.setItem("admintoken", token); render(); }
    catch (x) { err.textContent = x.message; btn.disabled = false; }
  } }, h("h2", {}, "Sign in"), h("p", { class: "sub" }, "Use the email and password the school office gave you."), h("div", {}, h("label", {}, "Email"), email), h("div", {}, h("label", {}, "Password"), pass), btn, err)));
}
function passwordView(forced) {
  const err = h("div", { class: "err" }), cur = h("input", { type: "password", autocomplete: "current-password" }), nw = h("input", { type: "password", autocomplete: "new-password" }), nw2 = h("input", { type: "password", autocomplete: "new-password" });
  return h("div", { class: "login-wrap" }, loginSide(), h("div", { class: "login-main" }, h("form", { class: "login", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = "";
    if (nw.value !== nw2.value) { err.textContent = "The two new passwords don’t match."; return; }
    try { await api("POST", "/password", { current: cur.value, next: nw.value }); me.mustChange = false; toast("Password changed"); render(); } catch (x) { err.textContent = x.message; }
  } }, h("h2", {}, forced ? "Choose your password" : "Change password"), forced && h("p", { class: "mute", style: "margin:0" }, "Replace the temporary password with one only you know."),
    h("div", {}, h("label", {}, forced ? "Temporary password" : "Current password"), cur), h("div", {}, h("label", {}, "New password"), nw, h("div", { class: "hint" }, "At least 10 characters")), h("div", {}, h("label", {}, "New password again"), nw2),
    h("div", { class: "tools" }, h("button", { class: "btn" }, "Save password"), !forced && h("button", { type: "button", class: "btn ghost", onclick: () => { tab = "dashboard"; render(); } }, "Cancel")), err)));
}

/* ---------- pages ---------- */
const pages = {
  async dashboard() {
    const d = await api("GET", "/dashboard");
    const max = Math.max(1, ...d.perClass.map((c) => c.n));
    const go = (t, then) => () => { tab = t; render().then(then); };
    const kpi = (label, n, note, ic, tone) => h("div", { class: "kpi" }, h("span", {}, label), h("div", { class: "ico " + (tone || "") }, icon(ic)), h("b", {}, n), h("small", {}, note));
    const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return h("div", {}, h("div", { class: "hero" }, h("div", {}, h("h2", {}, "Welcome to Assisi Connect"), h("p", {}, today + ". Manage students, staff, circulars and the school calendar for the parent app.")), h("button", { class: "btn", onclick: go("circulars", () => composer()) }, icon("plus"), "New circular")),
      h("div", { class: "kpis" }, kpi("Students", d.students, "on the school record", "students", ""), kpi("Parents", d.parents, "with a sign-in", "parents", "sage"), kpi("Staff", d.staff, "teachers and leaders", "staff", "sky"), kpi("Circulars", d.circulars, "published", "circulars", "gold"), kpi("Staff logins", d.accounts, "active accounts", "key", "sage")),
      h("div", { class: "grid two" },
        h("div", { class: "card" }, h("h3", {}, "Students by class"), h("p", { class: "sub" }, "Number of students enrolled in each class"),
          h("div", { class: "hbars" }, GRADES.map((g) => { const c = d.perClass.find((x) => x.grade === g); const n = c ? c.n : 0; return h("div", { class: "hbar" }, h("span", {}, "Class " + g), h("div", { class: "track" }, h("div", { class: "fill", style: `width:${(n / max) * 100}%` })), h("b", {}, n)); }))),
        h("div", { class: "grid", style: "align-content:start" },
          h("div", { class: "card" }, h("h3", {}, "Coming up"), h("div", { style: "height:14px" }), d.upcoming.length ? h("div", { class: "list" }, d.upcoming.map((e) => h("div", {}, h("div", {}, e.title, h("small", {}, fmtDate(e.date))), h("span", { class: "pill" }, e.type)))) : h("div", { class: "mute" }, "No upcoming events.")),
          h("div", { class: "card" }, h("h3", {}, "Shortcuts"), h("div", { style: "height:10px" }),
            [["Add a student", go("students", () => {})], ["Add a calendar event", go("calendar", () => {})], ["Create a staff login", go("staff", () => {})]].map(([l, fn]) => h("button", { class: "linkrow", onclick: fn }, l, icon("plus")))))),
      h("div", { class: "card flush", style: "margin-top:20px" }, h("div", { class: "toolbar" }, h("h3", {}, "Recent activity"), h("div", { class: "sp" }), h("button", { class: "btn ghost sm", onclick: go("activity", () => {}) }, "View all")),
        tableOf(["When", "Who", "Action"], d.recent.map((a) => h("tr", {}, h("td", { class: "mute" }, ago(a.at)), h("td", {}, a.admin), h("td", {}, h("span", { class: "pill" }, humanAction(a.action))))), "No activity yet.")));
  },

  async students() {
    let q = "", grade = "", page = 1;
    const box = h("div", {}, skeleton());
    const fields = (edit) => [
      { key: "admissionNo", label: "Admission number", hint: "4 digits, optionally a letter: 7089 or 7089P", disabled: edit, max: 5 }, { key: "name", label: "Student name" },
      { key: "grade", label: "Class", type: "select", options: GRADES }, { key: "section", label: "Section", type: "select", options: ["A", "B", "C", "D", "E", "F"] },
      { key: "rollNo", label: "Roll number", type: "number" }, { key: "house", label: "House", type: "select", options: ["Blue", "Red", "Green", "Yellow"] }, { key: "dob", label: "Date of birth", type: "date", full: true },
      ...(edit ? [] : [{ key: "parentName", label: "Parent name" }, { key: "relation", label: "Relation", type: "select", options: ["Father", "Mother", "Guardian"] },
        { key: "parentPhone", label: "Parent mobile number", hint: "This is what the parent signs in with (with the admission number)", inputmode: "numeric", max: 14, full: true }]),
    ];
    const HOUSE = { Blue: "sky", Red: "red", Green: "sage", Yellow: "gold" };
    async function load() {
      const d = await api("GET", `/students?q=${encodeURIComponent(q)}&grade=${grade}&page=${page}`);
      box.replaceChildren(tableOf(["Student", "Class", "House", "Parent", ""], d.rows.map((s) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: avClass(s.name) }, initials(s.name)), h("div", {}, s.name, h("small", {}, "Adm. " + s.admissionNo)))),
        h("td", {}, `${s.grade}-${s.section}`), h("td", {}, s.house),
        h("td", {}, s.parent ? h("div", {}, s.parent.name, h("div", { class: "mute" }, s.parent.phone)) : h("span", { class: "status bad" }, "No parent")),
        h("td", {}, h("div", { class: "acts" },
          h("button", { class: "btn ghost sm", onclick: () => formDialog("Change attendance for " + s.name, [
            { key: "date", label: "Date", type: "date", full: true }, { key: "status", label: "Status", type: "select", options: ["present", "absent", "half_day"], full: true },
            { key: "reason", label: "Reason", full: true, hint: "Saved in the activity log with your name" }],
            async (v) => { await api("PATCH", "/attendance", { studentId: s.id, date: v.date, status: v.status, reason: v.reason }); toast("Attendance changed"); }, { date: new Date().toLocaleDateString("en-CA") }, "Change") }, "Attendance"),
          h("button", { class: "btn ghost sm", onclick: () => formDialog("Edit " + s.name, fields(true), async (v) => { await api("PATCH", "/students/" + s.id, { name: v.name, grade: v.grade, section: v.section, rollNo: v.rollNo, house: v.house, dob: v.dob }); toast("Saved"); load(); }, s) }, "Edit"),
          h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Delete " + s.name + "?", "Their data is removed and the parent loses access to this child. This can’t be undone.")) { await api("DELETE", "/students/" + s.id); toast("Deleted"); load(); } }) }, "Delete"))))), "No students match."),
        h("div", { class: "foot" }, plural(d.total, "student"), h("div", { class: "tools" },
          h("button", { class: "btn ghost sm", disabled: page <= 1, onclick: () => { page--; load(); } }, "Previous"), `Page ${page} of ${Math.max(1, Math.ceil(d.total / 50))}`, h("button", { class: "btn ghost sm", disabled: page * 50 >= d.total, onclick: () => { page++; load(); } }, "Next"))));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    const gsel = h("select", { onchange: (e) => { grade = e.target.value; page = 1; load(); } }, h("option", { value: "" }, "All classes"), GRADES.map((g) => h("option", { value: g }, "Class " + g)));
    return h("div", {}, pageHead("Students", "The school record. Each student is linked to a parent’s mobile number.",
      h("button", { class: "btn ghost", onclick: importDialog }, icon("up"), "Import CSV"), h("button", { class: "btn", onclick: () => formDialog("Add a student", fields(false), async (v) => { await api("POST", "/students", v); toast("Student added"); load(); }) }, icon("plus"), "Add student")),
      panel([searchBox("Search name or admission number", (v) => { q = v; page = 1; load(); }), gsel], box));
  },

  async parents() {
    let q = "";
    const box = h("div", {}, skeleton());
    async function load() {
      const list = await api("GET", "/parents?q=" + encodeURIComponent(q));
      box.replaceChildren(tableOf(["Parent", "Mobile (sign-in)", "Children", ""], list.map((p) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: avClass(p.name) }, initials(p.name)), h("div", {}, p.name, h("small", {}, p.relation)))), h("td", {}, p.phone),
        h("td", {}, p.children.map((c) => h("div", {}, `${c.name} `, h("span", { class: "mute" }, `${c.admissionNo} · ${c.grade}-${c.section}`)))),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => formDialog("Edit parent", [{ key: "name", label: "Name" }, { key: "relation", label: "Relation", type: "select", options: ["Father", "Mother", "Guardian"] },
          { key: "phone", label: "Mobile number", hint: "Changing it changes who can sign in for these children", full: true, max: 14 }], async (v) => { await api("PATCH", "/parents/" + p.id, v); toast("Saved"); load(); }, p) }, "Edit"))))), "No parents match."));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Parents", "A parent signs in with an admission number plus the mobile number saved here."), panel(searchBox("Search name or mobile number", (v) => { q = v; load(); }), box));
  },

  async circulars() {
    const box = h("div", {}, skeleton());
    async function load() {
      const list = await api("GET", "/circulars");
      box.replaceChildren(tableOf(["Circular", "Sent to", "Date", ""], list.map((c) => h("tr", {},
        h("td", {}, h("div", {}, c.title), h("div", { class: "mute" }, c.summary), h("div", { class: "tools", style: "margin-top:6px" }, h("span", { class: "pill" }, c.category), c.important && h("span", { class: "pill red" }, "Important"), c.pinned && h("span", { class: "pill gold" }, "Pinned"))),
        h("td", {}, c.grades && c.grades.length ? h("span", { class: "pill sky" }, "Class " + c.grades.slice().sort((a, b) => a - b).join(", ")) : h("span", { class: "pill sage" }, "Whole school")), h("td", {}, fmtDate(c.date)),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => composer(c, load) }, "Edit"),
          h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { await api("PATCH", "/circulars/" + c.id, { pinned: !c.pinned }); load(); }) }, c.pinned ? "Unpin" : "Pin"),
          h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Delete this circular?", "“" + c.title + "” is removed from every parent’s app.")) { await api("DELETE", "/circulars/" + c.id); toast("Deleted"); load(); } }) }, "Delete"))))), "No circulars yet. Publish your first one."));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    window.__reloadCirculars = load;
    return h("div", {}, pageHead("Circulars", "Publish notices to parents. They appear in the app right away, and a notification is created.", h("button", { class: "btn", onclick: () => composer(null, load) }, icon("plus"), "New circular")), panel(null, box));
  },

  async alerts() {
    const box = h("div", {}, skeleton());
    const left = (until) => { const m = Math.max(0, Math.round((new Date(until) - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) + " min" : ""} left` : `${m} min left`; };
    async function load() {
      const list = await api("GET", "/alerts");
      box.replaceChildren(tableOf(["Sent", "Alert", "Status", ""], list.map((a) => h("tr", {},
        h("td", {}, new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })),
        h("td", {}, h("b", {}, a.title), h("div", { class: "mute" }, a.body)),
        h("td", {}, a.live ? h("span", { class: "pill " + (a.level === "urgent" ? "red" : "sky") }, (a.level === "urgent" ? "Urgent, " : "Notice, ") + left(a.until)) : h("span", { class: "pill" }, "Ended")),
        h("td", {}, a.live && h("div", { class: "acts" }, h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("End this alert now?", "Parents stop seeing the banner straight away.", "End alert")) { await api("DELETE", "/alerts/" + a.id); toast("Alert ended"); load(); } }) }, "End now"))))), "No alerts have been sent."));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Emergency alerts", "A short banner shown at the top of every parent’s app until it expires. Use it for closures, early dismissal and urgent notices.", h("button", { class: "btn", onclick: () => formDialog("Send an alert", [
      { key: "level", label: "Type", type: "select", options: ["urgent", "info"] }, { key: "hours", label: "Show for (hours)", type: "number", inputmode: "numeric", hint: "Between 1 and 72. You can end it earlier." },
      { key: "title", label: "Headline", full: true, max: 80, hint: "For example: School closed tomorrow" }, { key: "body", label: "Message", type: "textarea", full: true, max: 300 }],
      async (v) => { v.hours = Number(v.hours) || 12; await api("POST", "/alerts", v); toast("Alert sent to parents"); load(); }, { level: "urgent", hours: 12 }, "Send to all parents") }, icon("plus"), "New alert")), panel(null, box));
  },

  async exams() {
    const box = h("div", {}, skeleton());
    const day = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    const cls = (x) => "Class " + x.grade + (x.section ? "-" + x.section : " (all)");
    let last = {};
    async function load() {
      const list = await api("GET", "/exams");
      box.replaceChildren(tableOf(["Date", "Class", "Paper", "Time and room", ""], list.map((x) => h("tr", {},
        h("td", {}, day(x.date)), h("td", {}, cls(x)),
        h("td", {}, h("b", {}, x.subject), h("div", { class: "mute" }, x.title + (x.syllabus ? ": " + x.syllabus : ""))),
        h("td", {}, x.time + (x.room ? ", " + x.room : "")),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Remove this paper?", `${x.subject} on ${day(x.date)} will no longer show in the parent app.`, "Remove")) { await api("DELETE", "/exams/" + x.id); toast("Paper removed"); load(); } }) }, "Remove"))))), "No upcoming exams. Add each paper and it appears in the parent app."));
    }
    const add = () => formDialog("Add an exam paper", [
      { key: "title", label: "Exam", max: 40, hint: "For example: PA-1 or Term 2" }, { key: "subject", label: "Subject", max: 40 },
      { key: "grade", label: "Class", type: "select", options: GRADES }, { key: "section", label: "Section", type: "select", options: ["All", "A", "B", "C", "D", "E", "F"] },
      { key: "date", label: "Date (Monday to Friday)", type: "date" }, { key: "time", label: "Time", max: 30, hint: "For example: 9:00 to 10:30" },
      { key: "room", label: "Room (optional)", max: 30 }, { key: "syllabus", label: "Syllabus (optional)", type: "textarea", full: true, max: 400 }],
      async (v) => { await api("POST", "/exams", { ...v, section: v.section === "All" ? "" : v.section }); last = { title: v.title, grade: v.grade, section: v.section, time: v.time, room: v.room }; toast("Paper added"); load(); }, last, "Add paper");
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Exam schedule", "Upcoming papers for each class. Parents see them on the Exams screen. Results come from the marks teachers enter.", h("button", { class: "btn", onclick: add }, icon("plus"), "Add paper")), panel(null, box));
  },

  async gatepasses() {
    let date = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
    const box = h("div", { class: "stack" }, skeleton());
    const PILL = { pending: ["gold", "Waiting for class teacher"], approved: ["sage", "Approved"], declined: ["red", "Declined"], collected: ["brand", "Collected"] };
    async function load() {
      const list = await api("GET", "/gatepasses?date=" + date);
      box.replaceChildren(tableOf(["Time", "Student", "Collected by", "Status", ""], list.map((p) => h("tr", {},
        h("td", {}, p.time),
        h("td", {}, h("b", {}, p.student ? p.student.name : "Unknown"), h("div", { class: "mute" }, p.student ? "Class " + p.student.classKey + ", Adm. " + p.student.admissionNo : "")),
        h("td", {}, p.pickupBy, h("div", { class: "mute" }, p.relation + ". " + p.reason)),
        h("td", {}, h("span", { class: "pill " + PILL[p.status][0] }, PILL[p.status][1])),
        h("td", {}, p.status === "approved" && h("div", { class: "acts" }, h("button", { class: "btn sm", onclick: () => formDialog("Release " + (p.student ? p.student.name : "student"), [{ key: "code", label: "Code shown by the person collecting", full: true, max: 6, inputmode: "numeric", hint: "Ask to see the 6 digit code in the parent’s app." }], async (v) => { await api("POST", `/gatepasses/${p.id}/collect`, { code: v.code }); toast("Marked as collected"); load(); }, {}, "Check and release") }, "Check code"))))), "No gate passes for this day."));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    const pick = h("input", { type: "date", value: date, style: "width:auto", onchange: (e) => { if (e.target.value) { date = e.target.value; load().catch((x) => toast(x.message)); } } });
    return h("div", {}, pageHead("Gate passes", "Early pickups approved by class teachers. Release a child only after the code matches.", pick), panel(null, box));
  },

  async consents() {
    const box = h("div", { class: "stack" }, skeleton());
    async function replies(c) {
      const list = await api("GET", `/consents/${c.id}/replies`);
      const close = dialog(c.title, h("div", {}, tableOf(["Student", "Class", "Reply"], list.map((r) => h("tr", {}, h("td", {}, r.name), h("td", {}, r.classKey),
        h("td", {}, h("span", { class: "pill " + (r.answer === "yes" ? "sage" : r.answer === "no" ? "red" : "gold") }, r.answer === "yes" ? "Yes" : r.answer === "no" ? "No" : "No reply")))), "No students in these classes."),
        h("div", { class: "tools", style: "margin-top:14px" }, h("button", { class: "btn ghost", onclick: () => close() }, "Close"))));
    }
    async function load() {
      const list = await api("GET", "/consents");
      box.replaceChildren(tableOf(["Slip", "Classes", "Reply by", "Replies", ""], list.map((c) => h("tr", {},
        h("td", {}, h("b", {}, c.title), c.eventDate && h("div", { class: "mute" }, "On " + fmtDate(c.eventDate))),
        h("td", {}, c.grades.join(", ")), h("td", {}, fmtDate(c.deadline)),
        h("td", {}, h("span", { class: "pill sage" }, c.yes + " yes"), " ", h("span", { class: "pill red" }, c.no + " no"), h("div", { class: "mute" }, Math.max(0, c.total - c.yes - c.no) + " waiting")),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => guarded(() => replies(c)) }, "Replies"),
          h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Delete this consent slip?", "Parents no longer see it and their replies are removed.")) { await api("DELETE", "/consents/" + c.id); toast("Deleted"); load(); } }) }, "Delete"))))), "No consent slips yet."));
    }
    const create = () => {
      const title = h("input", { maxlength: 100, placeholder: "e.g. Field trip to the science centre" }), body = h("textarea", { maxlength: 1500, placeholder: "What, where, when, cost and what the child should bring." });
      const eventDate = h("input", { type: "date" }), deadline = h("input", { type: "date" });
      const boxes = Array.from({ length: 12 }, (_, i) => h("input", { type: "checkbox", value: String(i + 1) }));
      const err = h("div", { class: "err" });
      const close = dialog("New consent slip", h("form", { class: "grid", onsubmit: async (e) => {
        e.preventDefault(); err.textContent = "";
        try {
          await api("POST", "/consents", { title: title.value, body: body.value, eventDate: eventDate.value || undefined, deadline: deadline.value, grades: boxes.filter((b) => b.checked).map((b) => b.value) });
          toast("Sent to parents"); close(); load();
        } catch (x) { err.textContent = x.message; }
      } }, h("div", {}, h("label", {}, "Title"), title), h("div", {}, h("label", {}, "Details"), body), h("div", {}, h("label", {}, "Event date (optional)"), eventDate), h("div", {}, h("label", {}, "Parents must reply by"), deadline),
        h("div", {}, h("label", {}, "Classes"), h("div", { class: "gradepick" }, boxes.map((b, i) => h("label", { class: "check" }, b, "Class " + (i + 1))))),
        h("div", { class: "tools" }, h("button", { class: "btn" }, "Send to parents"), h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err));
    };
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Consent slips", "Ask parents for a yes or no before trips and events.", h("button", { class: "btn", onclick: create }, icon("plus"), "New slip")), panel(null, box));
  },

  async calendar() {
    const box = h("div", {}, skeleton());
    const TONE = { holiday: "sage", exam: "red", event: "brand", ptm: "sky" };
    async function load() {
      const list = await api("GET", "/events");
      box.replaceChildren(tableOf(["Date", "Event", "Type", ""], list.map((e) => h("tr", {}, h("td", {}, fmtDate(e.date) + (e.endDate ? " to " + fmtDate(e.endDate) : "")), h("td", {}, e.title, e.note && h("div", { class: "mute" }, e.note)),
        h("td", {}, h("span", { class: "pill " + TONE[e.type] }, e.type)),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Delete this event?", "“" + e.title + "” is removed from the parents’ calendar.")) { await api("DELETE", "/events/" + e.id); toast("Deleted"); load(); } }) }, "Delete"))))), "No events yet."));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Calendar", "Holidays, exams, events and parent-teacher meetings.", h("button", { class: "btn", onclick: () => formDialog("New event", [
      { key: "title", label: "Title", full: true, max: 100 }, { key: "date", label: "Date", type: "date" }, { key: "endDate", label: "Last day (optional)", type: "date" },
      { key: "type", label: "Type", type: "select", options: ["event", "holiday", "exam", "ptm"] }, { key: "note", label: "Note (optional)", max: 200 }],
      async (v) => { if (!v.endDate) delete v.endDate; if (!v.note) delete v.note; await api("POST", "/events", v); toast("Added"); load(); }) }, icon("plus"), "Add event")), panel(null, box));
  },

  async staff() {
    let q = "", dept = "", all = [];
    const box = h("div", {}, skeleton());
    function paint() {
      const n = q.toLowerCase();
      const list = all.filter((s) => (!dept || s.department === dept) && (!n || `${s.name} ${s.subject} ${s.department} ${s.titles.join(" ")}`.toLowerCase().includes(n)));
      box.replaceChildren(tableOf(["Staff member", "Department", "Titles", "Login", ""], list.map((s) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: avClass(s.name) }, initials(s.name)), h("div", {}, s.name, h("small", {}, s.degree)))), h("td", {}, s.department, s.department !== s.subject && h("small", { class: "mute", style: "display:block" }, s.subject)),
        h("td", {}, h("div", { class: "tools" }, s.titles.map((t) => h("span", { class: "pill gold" }, t)), s.classTeacherOf && h("span", { class: "pill brand" }, "Class teacher " + s.classTeacherOf))),
        h("td", {}, s.account ? h("span", { class: "status " + (s.account.disabled ? "bad" : "ok") }, s.account.disabled ? "Turned off" : "Has login") : h("span", { class: "status" }, "No login")),
        h("td", {}, h("div", { class: "acts" }, !s.account && h("button", { class: "btn ghost sm", onclick: () => formDialog("Create login for " + s.name, [{ key: "email", label: "Email", full: true, type: "email" }, { key: "role", label: "Access", type: "select", options: ["teacher", "admin"], hint: "Teachers use /teacher. Admins use this portal." },
            { key: "password", label: "Password (optional)", full: true, hint: "Leave empty to generate one, or paste a passphrase of 10 or more characters. They will still choose their own on first sign-in." }],
          async (v) => { const r = await api("POST", "/accounts", { name: s.name, email: v.email, role: v.role, staffId: s.id, password: v.password || undefined }); secretDialog("Login created", r.email, r.tempPassword); load(); }) }, "Create login"))))), "No staff match."));
    }
    const dsel = h("select", { onchange: (e) => { dept = e.target.value; paint(); } }, h("option", { value: "" }, "All departments"));
    async function load() { all = await api("GET", "/staff"); [...new Set(all.map((x) => x.department))].forEach((d) => dsel.append(h("option", { value: d }, d))); paint(); }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Staff", "Everyone who teaches or leads at Assisi. Create a login so they can use the teacher portal."), panel([searchBox("Search name, subject or title", (v) => { q = v; paint(); }), dsel], box));
  },

  async attendance() {
    let date = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), onlyOpen = false;
    const box = h("div", {}, skeleton()), sum = h("div", { class: "summary" });
    const pill = (cls, t) => h("span", { class: "pill " + cls }, t);
    async function load() {
      const rows = await api("GET", "/attendance?date=" + date);
      const total = rows.reduce((a, r) => ({ s: a.s + r.students, m: a.m + r.marked, p: a.p + r.present, a: a.a + r.absent, h: a.h + r.halfDay, done: a.done + (r.marked ? 1 : 0) }), { s: 0, m: 0, p: 0, a: 0, h: 0, done: 0 });
      sum.replaceChildren(pill("brand", `${total.done} of ${rows.length} classes marked`), pill("sage", total.p + " present"), pill("red", total.a + " absent"), pill("gold", total.h + " half day"));
      const list = onlyOpen ? rows.filter((r) => !r.marked) : rows;
      box.replaceChildren(tableOf(["Class", "Class teacher", "Students", "Attendance", "Present", "Absent", "Half day"], list.map((r) => h("tr", {},
        h("td", {}, r.class), h("td", {}, r.classTeacher || h("span", { class: "mute" }, "Not set")), h("td", {}, r.students),
        h("td", {}, r.marked ? h("span", { class: "status ok" }, "Marked") : h("span", { class: "status warn" }, "Not marked")),
        h("td", {}, r.marked ? r.present : "-"), h("td", {}, r.marked ? r.absent : "-"), h("td", {}, r.marked ? r.halfDay : "-"))), "Nothing to show."));
    }
    const di = h("input", { type: "date", value: date, style: "width:auto", onchange: (e) => { date = e.target.value || date; load(); } });
    const only = h("label", { class: "check", style: "font-size:14px" }, h("input", { type: "checkbox", onchange: (e) => { onlyOpen = e.target.checked; load(); } }), "Only classes not marked");
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Attendance", "Marked by each class teacher. To change a student's day, use Students, then Attendance."), panel([di, only, h("div", { class: "sp" }), sum], box));
  },

  async library() {
    const list = await api("GET", "/resources");
    const SUBJECTS = ["General", "English", "Hindi", "Malayalam", "Mathematics", "Social Science", "Science", "Physics", "Chemistry", "Biology", "Computer Science", "Arts", "Crafts", "PE", "Music", "Dance", "Robotics", "Library"];
    const KIND = { pdf: "PDF", doc: "Document", link: "Link", video: "Video" };
    const add = () => {
      const err = h("div", { class: "err" }), title = h("input", { maxlength: 100, placeholder: "e.g. Class 9 Science worksheet 3" });
      const subject = h("select", {}, SUBJECTS.map((x) => h("option", { value: x }, x)));
      const type = h("select", {}, h("option", { value: "file" }, "A file I upload"), h("option", { value: "link" }, "A web link"), h("option", { value: "video" }, "A video link"));
      const pick = filePicker(null), url = h("input", { placeholder: "https://..." }), gp = gradePicker([], { allLabel: "Whole school" });
      const fileRow = h("div", {}, h("label", {}, "File"), pick.el, h("div", { class: "hint" }, "PDF, image, Word, Excel or PowerPoint, up to 8 MB")), urlRow = h("div", {}, h("label", {}, "Link"), url);
      const sync = () => { fileRow.hidden = type.value !== "file"; urlRow.hidden = type.value === "file"; }; type.addEventListener("change", sync); sync();
      const save = h("button", { class: "btn" }, "Add to library");
      const close = dialog("Add to the library", h("form", { class: "grid", onsubmit: async (e) => {
        e.preventDefault(); err.textContent = "";
        const f = pick.get(); const isFile = type.value === "file";
        if (isFile && !f) { err.textContent = "Attach a file first."; return; }
        if (!isFile && !/^https?:\/\//.test(url.value.trim())) { err.textContent = "Paste a full link starting with https://"; return; }
        save.disabled = true;
        try { await api("POST", "/resources", { title: title.value, subject: subject.value, kind: isFile ? (/\.pdf$/i.test(f.name) ? "pdf" : "doc") : type.value, url: isFile ? f.url : url.value.trim(), size: isFile ? f.size : undefined, grades: gp.get() }); toast("Added. Parents can see it in the app."); close(); render(); }
        catch (x) { err.textContent = x.message; save.disabled = false; }
      } }, h("div", {}, h("label", {}, "Title"), title), h("div", { class: "form" }, h("div", {}, h("label", {}, "Subject"), subject), h("div", {}, h("label", {}, "What is it?"), type)), h("div", {}, h("label", {}, "Who is it for?"), gp.el, h("div", { class: "hint" }, "Only parents with a child in the chosen classes see it in the app.")), fileRow, urlRow,
      h("div", { class: "tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err));
    };
    const del = (x) => guarded(async () => { if (!(await ask("Remove " + x.title + "?", "Parents will no longer see it in the app."))) return; await api("DELETE", "/resources/" + x.id); toast("Removed"); render(); });
    return h("div", {}, pageHead("Library", "Study material and documents parents see in the app under Resources", h("button", { class: "btn", onclick: add }, icon("plus"), "Add resource")),
      panel(null, tableOf(["Title", "Subject", "For", "Type", "Size", ""], list.map((x) => h("tr", {}, h("td", {}, h("a", { href: x.url, target: "_blank", rel: "noopener" }, x.title)), h("td", {}, x.subject), h("td", {}, x.grades && x.grades.length ? h("span", { class: "pill sky" }, "Class " + x.grades.join(", ")) : h("span", { class: "pill sage" }, "Whole school")), h("td", {}, h("span", { class: "pill" }, KIND[x.kind] || x.kind)), h("td", {}, x.size || ""),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn danger sm", onclick: () => del(x) }, "Remove"))))), "Nothing here yet. Add a worksheet, a syllabus or a useful link.")));
  },

  async school() {
    const d = await api("GET", "/school");
    const field = (key, label, extra = {}) => ({ key, label, input: h("input", { value: d[key] || "", maxlength: 300, ...extra }) });
    const fields = [field("name", "School name"), field("tagline", "Tagline"), field("address", "Address"), field("phone", "Phone"), field("email", "Email", { type: "email" }), field("website", "Website", { type: "url" }), field("timings", "School hours"), field("mapsUrl", "Google Maps link", { type: "url" })];
    const pairs = (items, [k1, l1], [k2, l2], max) => {
      const rowsBox = h("div", { class: "pairs" }), state = items.map((x) => ({ ...x }));
      const paint = () => rowsBox.replaceChildren(...state.map((row, i) => h("div", { class: "row" },
        h("input", { value: row[k1] || "", placeholder: l1, oninput: (e) => { row[k1] = e.target.value; } }), h("input", { value: row[k2] || "", placeholder: l2, oninput: (e) => { row[k2] = e.target.value; } }),
        h("button", { type: "button", class: "btn ghost sm", onclick: () => { state.splice(i, 1); paint(); } }, "Remove"))),
        state.length < max && h("div", {}, h("button", { type: "button", class: "btn ghost sm", onclick: () => { state.push({}); paint(); } }, "Add a row")));
      paint(); return { el: rowsBox, get: () => state.filter((x) => (x[k1] || "").trim() && (x[k2] || "").trim()) };
    };
    const leaders = pairs(d.leaders || [], ["name", "Name"], ["role", "Role"], 8), facts = pairs(d.facts || [], ["label", "Label, e.g. Board"], ["value", "Value, e.g. CBSE"], 10);
    const err = h("div", { class: "err" }), save = h("button", { class: "btn" }, "Save changes");
    const form = h("form", { class: "card", style: "display:grid;gap:18px;padding:24px;max-width:760px", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ""; save.disabled = true;
      const body = Object.fromEntries(fields.map((f) => [f.key, f.input.value])); body.leaders = leaders.get(); body.facts = facts.get();
      try { await api("PUT", "/school", body); toast("Saved. The app shows this on its School screen."); } catch (x) { err.textContent = x.message; }
      save.disabled = false;
    } }, h("div", { class: "form" }, fields.map((f) => h("div", {}, h("label", {}, f.label), f.input))),
      h("div", {}, h("label", {}, "Leadership shown in the app"), leaders.el), h("div", {}, h("label", {}, "Quick facts"), facts.el), h("div", { class: "tools" }, save), err);
    return h("div", {}, pageHead("School profile", "The details parents see on the School screen of the app"), form);
  },

  async logins() {
    const box = h("div", {}, skeleton());
    async function load() {
      const list = await api("GET", "/accounts");
      box.replaceChildren(tableOf(["Account", "Access", "Last sign-in", "Status", ""], list.map((a) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: avClass(a.name) }, initials(a.name)), h("div", {}, a.name, h("small", {}, a.email)))), h("td", {}, h("span", { class: "pill " + (a.role === "admin" ? "brand" : "sky") }, a.role)),
        h("td", { class: "mute" }, a.lastLogin ? ago(a.lastLogin) : "Never"), h("td", {}, h("span", { class: "status " + (a.disabled ? "bad" : a.mustChange ? "warn" : "ok") }, a.disabled ? "Turned off" : a.mustChange ? "Waiting for first sign-in" : "Active")),
        h("td", {}, a.email === me.email ? h("span", { class: "mute" }, "You") : h("div", { class: "acts" },
          h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { if (await ask("Reset password?", "A new temporary password is created for " + a.email + ". The old one stops working.", "Reset")) { const r = await api("POST", "/accounts/" + encodeURIComponent(a.email) + "/reset"); secretDialog("Password reset", r.email, r.tempPassword); load(); } }) }, "Reset password"),
          h("button", { class: "btn danger sm", onclick: () => guarded(async () => { await api("PATCH", "/accounts/" + encodeURIComponent(a.email), { disabled: !a.disabled }); load(); }) }, a.disabled ? "Turn on" : "Turn off"))))), "No accounts."));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Logins", "Who can sign in to the portals. Passwords are never visible; use Reset to issue a new one.", h("button", { class: "btn", onclick: () => formDialog("Add an account", [{ key: "name", label: "Name", full: true }, { key: "email", label: "Email", type: "email", full: true }, { key: "role", label: "Access", type: "select", options: ["admin", "teacher"] }],
      async (v) => { const r = await api("POST", "/accounts", v); secretDialog("Account created", r.email, r.tempPassword); load(); }) }, icon("plus"), "Add account")), panel(null, box));
  },

  async activity() {
    const list = await api("GET", "/audit");
    return h("div", {}, pageHead("Activity log", "The last 100 changes, and who made them."), h("div", { class: "card flush" }, tableOf(["When", "Who", "What", "Detail"], list.map((r) => h("tr", {},
      h("td", {}, new Date(r.at).toLocaleString("en-IN")), h("td", {}, r.admin), h("td", {}, h("span", { class: "pill" }, humanAction(r.action))), h("td", { class: "mute" }, r.target + (r.detail ? " " + JSON.stringify(r.detail) : "")))), "No activity yet.")));
  },

  /* ---------- fees ---------- */
  async fees() {
    let q = "", grade = "", page = 1;
    const box = h("div", {}, skeleton());
    const STATE = { none: ["", "Not set"], clear: ["sage", "Clear"], pending: ["gold", "Pending"], overdue: ["red", "Overdue"] };
    async function load() {
      const d = await api("GET", `/fees?q=${encodeURIComponent(q)}&grade=${grade}&page=${page}`);
      box.replaceChildren(tableOf(["Student", "Class", "Yearly fee", "Paid", "Balance", "Status", ""], d.rows.map((s) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: avClass(s.name) }, initials(s.name)), h("div", {}, s.name, h("small", {}, "Adm. " + s.admissionNo)))),
        h("td", {}, `${s.grade}-${s.section}`), h("td", {}, s.total ? inr(s.total) : ""), h("td", {}, s.total ? inr(s.paid) : ""), h("td", {}, s.total ? h("b", {}, inr(s.balance)) : ""),
        h("td", {}, h("span", { class: "pill " + STATE[s.state][0] }, STATE[s.state][1])),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => feeDialog(s.id, load) }, s.total ? "Open" : "Set up"))))), "No students match."),
        h("div", { class: "foot" }, plural(d.total, "student"), h("div", { class: "tools" },
          h("button", { class: "btn ghost sm", disabled: page <= 1, onclick: () => { page--; load(); } }, "Previous"), `Page ${page} of ${Math.max(1, Math.ceil(d.total / 50))}`, h("button", { class: "btn ghost sm", disabled: page * 50 >= d.total, onclick: () => { page++; load(); } }, "Next"))));
    }
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    const gsel = h("select", { onchange: (e) => { grade = e.target.value; page = 1; load(); } }, h("option", { value: "" }, "All classes"), GRADES.map((g) => h("option", { value: g }, "Class " + g)));
    return h("div", {}, pageHead("Fees", "Set each class’s fee schedule, then record payments as they come in. Parents see it in the app straight away.",
      h("button", { class: "btn", onclick: () => guarded(() => feeStructureDialog(load)) }, icon("wallet"), "Class fee structure")),
      panel([searchBox("Search name or admission number", (v) => { q = v; page = 1; load(); }), gsel], box));
  },

  /* ---------- bus routes ---------- */
  async transport() {
    const list = await api("GET", "/routes");
    const refresh = () => render();
    const TONE = { "On time": "sage", Delayed: "gold", "Not running": "red" };
    return h("div", {}, pageHead("Transport", "Bus routes, stops and the students who ride. Delay notices go straight to the parents on that route.", h("button", { class: "btn", onclick: () => routeDialog(null, refresh) }, icon("plus"), "Add route")),
      panel(null, tableOf(["Route", "Bus", "Attendant", "Status", "Riders", ""], list.map((x) => h("tr", {},
        h("td", {}, x.name, h("small", { class: "mute", style: "display:block" }, `${x.stops.length} stops`)), h("td", {}, x.busNo), h("td", {}, x.attendant && x.attendant.name ? x.attendant.name : ""),
        h("td", {}, h("span", { class: "pill " + (TONE[x.status] || "") }, x.status), x.notice ? h("small", { class: "mute", style: "display:block;max-width:240px" }, x.notice) : false),
        h("td", {}, x.riders),
        h("td", {}, h("div", { class: "acts" },
          h("button", { class: "btn ghost sm", onclick: () => statusDialog(x, refresh) }, "Update status"),
          h("button", { class: "btn ghost sm", onclick: () => ridersDialog(x, refresh) }, "Riders"),
          h("button", { class: "btn ghost sm", onclick: () => routeDialog(x, refresh) }, "Edit"),
          h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Delete " + x.name + "?", x.riders + " students will be taken off this route.")) { await api("DELETE", "/routes/" + x.id); toast("Route deleted"); refresh(); } }) }, "Delete"))))),
        "No routes yet. Add a route with its stops, then assign students.")));
  },

  /* ---------- gallery ---------- */
  async gallery() {
    const box = h("div", {});
    const photoUrl = (u) => u;
    async function showList() {
      const list = await api("GET", "/albums");
      box.replaceChildren(pageHead("Gallery", "Photo albums parents see in the app. Photos are resized before upload so they load fast.", h("button", { class: "btn", onclick: () => formDialog("New album", [{ key: "title", label: "Album name", full: true, max: 80 }, { key: "date", label: "Event date", type: "date", full: true }], async (v) => { const a = await api("POST", "/albums", v); toast("Album created"); showAlbum(a.id); }, { date: new Date().toLocaleDateString("en-CA") }, "Create") }, icon("plus"), "New album")),
        list.length ? h("div", { class: "albums" }, list.map((a) => h("button", { class: "album", onclick: () => showAlbum(a.id) },
          a.photos && a.photos.length ? h("img", { src: photoUrl(a.photos[0].url), alt: "", loading: "lazy" }) : h("div", { class: "ph", style: `background:linear-gradient(135deg,${(a.hue || ["#C9DDF1", "#5C8DC4"])[0]},${(a.hue || ["#C9DDF1", "#5C8DC4"])[1]})` }),
          h("b", {}, a.title), h("span", {}, `${a.count} photo${a.count === 1 ? "" : "s"} · ${fmtDate(a.date)}`)))) : h("div", { class: "card empty" }, "No albums yet. Create one for the next school event."));
    }
    async function showAlbum(id) {
      const a = (await api("GET", "/albums")).find((x) => x.id === id);
      if (!a) return showList();
      const photos = a.photos || [];
      const status = h("div", { class: "hint" });
      const input = h("input", { type: "file", accept: "image/png,image/jpeg", multiple: true, hidden: true, onchange: async () => {
        const files = [...input.files]; input.value = ""; if (!files.length) return;
        const done = []; let bad = 0;
        for (const [i, f] of files.entries()) {
          status.textContent = `Uploading ${i + 1} of ${files.length}...`;
          try { const r = await uploadFile(await shrink(f)); done.push({ url: r.url }); } catch { bad++; }
        }
        try { for (let i = 0; i < done.length; i += 20) await api("POST", `/albums/${id}/photos`, { photos: done.slice(i, i + 20) }); } catch (x) { toast(x.message); }
        toast(done.length ? `${done.length} photo${done.length > 1 ? "s" : ""} added${bad ? `, ${bad} skipped` : ""}` : "No photos could be added. Use JPG or PNG files.");
        showAlbum(id);
      } });
      box.replaceChildren(pageHead(a.title, `${photos.length} photo${photos.length === 1 ? "" : "s"} · ${fmtDate(a.date)}`,
        h("button", { class: "btn ghost", onclick: showList }, "All albums"),
        h("button", { class: "btn ghost", onclick: () => formDialog("Edit album", [{ key: "title", label: "Album name", full: true, max: 80 }, { key: "date", label: "Event date", type: "date", full: true }], async (v) => { await api("PATCH", "/albums/" + id, v); toast("Saved"); showAlbum(id); }, a) }, "Rename"),
        h("button", { class: "btn danger", onclick: () => guarded(async () => { if (await ask("Delete this album?", "All its photos disappear from the app. This can’t be undone.")) { await api("DELETE", "/albums/" + id); toast("Album deleted"); showList(); } }) }, "Delete"),
        h("button", { class: "btn", onclick: () => input.click() }, icon("up"), "Add photos")),
        input, status,
        photos.length ? h("div", { class: "pgrid" }, photos.map((p) => h("div", { class: "pic" }, h("a", { href: photoUrl(p.url), target: "_blank", rel: "noopener" }, h("img", { src: photoUrl(p.url), alt: "", loading: "lazy" })),
          h("button", { class: "x", title: "Remove photo", onclick: () => guarded(async () => { if (await ask("Remove this photo?", "It disappears from the app.", "Remove")) { await api("POST", `/albums/${id}/photos/remove`, { url: p.url }); showAlbum(id); } }) }, "×")))) : h("div", { class: "card empty" }, "No photos yet. Use Add photos to upload from your computer. You can pick many at once."));
    }
    await showList();
    return box;
  },

  /* ---------- timetable ---------- */
  async timetable() {
    const [cfg, staff] = await Promise.all([api("GET", "/timetable/config"), api("GET", "/staff")]);
    const byId = Object.fromEntries(staff.map((x) => [x.id, x]));
    let grade = "9", section = "A", staffView = "";
    const box = h("div", {});
    const short = (n) => (n || "").replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "");
    const clock = (t) => { const [hh, mm] = t.split(":").map(Number); return `${hh % 12 || 12}:${String(mm).padStart(2, "0")}`; };
    const BREAK_AFTER = { 2: "Break 9:35 to 9:45", 6: "Lunch 12:25 to 12:55", 8: "Break 2:15 to 2:20" };
    async function load() {
      box.replaceChildren(skeleton());
      const key = `${grade}-${section}`;
      const cells = staffView ? await api("GET", "/timetable/staff/" + staffView) : await api("GET", "/timetable/class/" + key);
      const top = staffView ? 10 : Number(grade) >= 9 ? cfg.special : cfg.periods;
      const rows = [];
      for (let p = 1; p <= top; p++) {
        const t = cfg.times[p - 1];
        rows.push(h("tr", {}, h("th", { class: "per" }, p === cfg.special ? "Special" : "P" + p, h("small", {}, t ? `${clock(t[0])} to ${clock(t[1])}` : "")), ...Array.from({ length: cfg.days }, (_, i) => {
          const d = i + 1, here = cells.filter((c) => c.day === d && c.period === p);
          return h("td", { class: "tt" }, h("button", { class: "ttcell" + (here.length ? " set" : ""), disabled: !!staffView, onclick: () => cellDialog(key, d, p, here) },
            here.length ? here.map((c) => h("div", {}, h("b", {}, c.subject), h("span", {}, staffView ? c.classKey : short(byId[c.staffId] && byId[c.staffId].name)))) : h("span", { class: "plus" }, staffView ? "" : "+")));
        })));
        if (BREAK_AFTER[p] && p < top) rows.push(h("tr", { class: "ttbreak" }, h("td", { colspan: cfg.days + 1 }, BREAK_AFTER[p])));
      }
      box.replaceChildren(h("div", { class: "card flush", style: "overflow:auto" }, h("table", { class: "table ttable" }, h("thead", {}, h("tr", {}, h("th", {}, ""), ...DAYS.slice(0, cfg.days).map((d) => h("th", {}, d)))), h("tbody", {}, rows))));
    }
    function cellDialog(key, d, p, here) {
      const subj = h("input", { maxlength: 40, list: "subjects", placeholder: "e.g. Mathematics" });
      const list = h("datalist", { id: "subjects" }, ["English", "Hindi", "Mathematics", "Malayalam", "Social Science", "Physics", "Chemistry", "Biology", "Science Practical", "Second Language", "Third Language", "Life Skills", "Work Experience", "Art Education", "Artificial Intelligence", "Artificial Intelligence (Lab)", "Library", "Yoga", "Games", "Music", "Dance", "Robotics", "Special class"].map((x) => h("option", { value: x })));
      const sel = h("select", {}, h("option", { value: "" }, "Choose a teacher"), staff.map((x) => h("option", { value: x.id }, `${x.name} (${x.department})`)));
      const dbl = h("input", { type: "checkbox" });
      const err = h("div", { class: "err" });
      const maxP = Number(key.split("-")[0]) >= 9 ? cfg.special : cfg.periods;
      const existing = here.map((c) => h("div", { class: "acts", style: "justify-content:space-between" }, h("span", {}, h("b", {}, c.subject), " ", h("span", { class: "mute" }, (byId[c.staffId] || {}).name || "")),
        h("button", { type: "button", class: "btn danger sm", onclick: () => guarded(async () => { await api("DELETE", `/timetable/class/${key}/${d}/${p}?subject=${encodeURIComponent(c.subject)}`); close(); load(); }) }, "Remove")));
      const close = dialog(`${key}, ${DAYS[d - 1]}, ${p === cfg.special ? "special class" : "period " + p}`, h("form", { class: "grid", onsubmit: async (e) => {
        e.preventDefault(); err.textContent = "";
        try {
          await api("PUT", `/timetable/class/${key}/${d}/${p}`, { subject: subj.value, staffId: sel.value });
          if (dbl.checked && p + 1 <= Math.min(cfg.periods, maxP)) await api("PUT", `/timetable/class/${key}/${d}/${p + 1}`, { subject: subj.value, staffId: sel.value });
          close(); load();
        } catch (x) { err.textContent = x.message; }
      } }, existing.length ? h("div", {}, h("label", {}, "In this period"), existing) : false, h("p", { class: "mute" }, existing.length ? "Add another subject, for example when a class splits into language groups." : "Nothing set yet."),
        h("div", {}, h("label", {}, "Subject"), subj, list), h("div", {}, h("label", {}, "Teacher"), sel),
        p < cfg.periods ? h("label", { class: "check" }, dbl, "Also put it in the next period (double period)") : false,
        h("div", { class: "tools" }, h("button", { class: "btn" }, "Add"), h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Close")), err));
    }
    const gsel = h("select", { onchange: (e) => { grade = e.target.value; load(); } }, GRADES.map((g) => h("option", { value: g, selected: g === grade }, "Class " + g)));
    const ssel = h("select", { onchange: (e) => { section = e.target.value; load(); } }, "ABCDEF".split("").map((x) => h("option", { value: x }, "Section " + x)));
    const tsel = h("select", { onchange: (e) => { staffView = e.target.value; gsel.disabled = ssel.disabled = !!staffView; load(); } }, h("option", { value: "" }, "View a teacher instead"), staff.map((x) => h("option", { value: x.id }, x.name)));
    const copyDay = () => {
      const from = h("select", {}, DAYS.slice(0, cfg.days).map((d, i) => h("option", { value: i + 1 }, d)));
      const to = DAYS.slice(0, cfg.days).map((d, i) => ({ d, i: i + 1, box: h("input", { type: "checkbox" }) }));
      const err = h("div", { class: "err" });
      const close = dialog("Copy a day", h("form", { class: "grid", onsubmit: async (e) => {
        e.preventDefault(); err.textContent = "";
        try { const r = await api("POST", `/timetable/class/${grade}-${section}/copy-day`, { from: Number(from.value), to: to.filter((x) => x.box.checked).map((x) => x.i) }); toast(`${r.done} periods copied` + (r.skipped.length ? `, ${r.skipped.length} skipped` : "")); close(); load(); } catch (x) { err.textContent = x.message; }
      } }, h("p", { class: "mute" }, "Copies every period of one day onto other days of this class. Periods where the teacher is already busy elsewhere are skipped."), h("div", {}, h("label", {}, "Copy from"), from),
        h("div", {}, h("label", {}, "Copy onto"), h("div", { class: "chips" }, to.map((x) => h("label", { class: "check" }, x.box, x.d)))), h("div", { class: "tools" }, h("button", { class: "btn" }, "Copy"), h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err));
    };
    const importCsv = () => {
      const file = h("input", { type: "file", accept: ".csv,text/csv" }), out = h("div", { class: "err", style: "white-space:pre-wrap" });
      const close = dialog("Import timetable from CSV", h("form", { class: "grid", onsubmit: async (e) => {
        e.preventDefault(); out.textContent = ""; const f = file.files[0]; if (!f) { out.textContent = "Choose a file first."; return; }
        const rows = csvRows(await f.text()); const head = (rows.shift() || []).map((x) => x.trim().toLowerCase());
        const col = (n) => head.indexOf(n); if (["class", "day", "period", "subject", "teacher"].some((n) => col(n) < 0)) { out.textContent = "The first row must be: class,day,period,subject,teacher"; return; }
        try { const r = await api("POST", "/timetable/import", { rows: rows.map((x) => ({ class: x[col("class")] || "", day: x[col("day")] || "", period: x[col("period")] || "", subject: x[col("subject")] || "", teacher: x[col("teacher")] || "" })) });
          toast(`${r.done} periods saved`); if (r.errors.length) out.textContent = r.errors.join("\n") + (r.moreErrors ? `\n...and ${r.moreErrors} more` : ""); else close(); load(); } catch (x) { out.textContent = x.message; }
      } }, h("p", { class: "mute" }, "One row per period. Columns: class (like 9-B), day (Mon to Fri), period (1 to 9, or 10 for the special class of classes 9 to 12), subject, teacher (the full name as in the Staff page). A class can have several subjects in one period (language groups): give each its own row. A row with the same class, day, period and subject is replaced."),
        file, h("div", { class: "tools" }, h("button", { class: "btn" }, "Import"), h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Close")), out), { wide: true });
    };
    await load();
    return h("div", {}, pageHead("Timetable", "Who teaches which class in each period. This is what lets the school find free teachers when someone is on leave.",
      h("button", { class: "btn ghost", onclick: importCsv }, icon("up"), "Import CSV"), h("button", { class: "btn", onclick: copyDay }, "Copy a day")),
      h("div", { class: "toolbar", style: "margin-bottom:14px" }, gsel, ssel, h("div", { class: "sp" }), tsel), box);
  },

  /* ---------- staff leave ---------- */
  async staffleave() {
    let status = "pending";
    const box = h("div", {});
    async function load() {
      box.replaceChildren(skeleton());
      const list = await api("GET", "/staff-leaves?status=" + status);
      box.replaceChildren(tableOf(["Teacher", "Dates", "Reason", "Goes to", ""], list.map((l) => h("tr", {},
        h("td", {}, l.staff.name, h("small", { class: "mute", style: "display:block" }, l.staff.department)),
        h("td", {}, fmtDate(l.from), l.to !== l.from ? " to " + fmtDate(l.to) : ""), h("td", {}, l.reason), h("td", {}, l.approver === "admin" ? "Vice Principal's office" : "HoD"),
        h("td", {}, l.status === "pending" ? h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => decide(l, "declined") }, "Decline"), h("button", { class: "btn sm", onclick: () => decide(l, "approved") }, "Approve")) : h("span", { class: "pill " + (l.status === "approved" ? "sage" : "red") }, l.status)))), "Nothing here."));
    }
    const decide = (l, s) => guarded(async () => { await api("PATCH", "/staff-leaves/" + l.id, { status: s }); toast(s === "approved" ? "Approved. Section heads were told." : "Declined"); load(); });
    await load();
    return h("div", {}, pageHead("Staff leave", "Leave asked for by teachers. HoDs decide for their department; requests from HoDs and departments without one wait here for the Vice Principal's office.",
      h("select", { style: "width:auto", onchange: (e) => { status = e.target.value; load(); } }, h("option", { value: "pending" }, "Waiting"), h("option", { value: "all" }, "Everything"))), h("div", { class: "card flush" }, box));
  },

  /* ---------- substitute cover ---------- */
  async cover() {
    let date = new Date().toLocaleDateString("en-CA");
    const box = h("div", {});
    async function load() {
      box.replaceChildren(skeleton());
      const b = await api("GET", "/cover?date=" + date);
      if (b.closed) return box.replaceChildren(h("div", { class: "card empty" }, "No classes on this day."));
      box.replaceChildren(b.slots.length ? h("div", { class: "card flush" }, tableOf(["Period", "Class", "Subject", "Absent teacher", "Covered by"], b.slots.map((s) => h("tr", {},
        h("td", {}, "P" + s.period), h("td", {}, s.classKey), h("td", {}, s.subject), h("td", {}, s.absent.name),
        h("td", {}, s.cover ? h("div", { class: "acts", style: "justify-content:flex-start" }, h("span", { class: "pill sage" }, s.cover.name), h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { await api("DELETE", "/cover/" + s.cover.id); load(); }) }, "Change"))
          : h("select", { onchange: (e) => guarded(async () => { if (!e.target.value) return; await api("POST", "/cover", { date, period: s.period, classKey: s.classKey, absentStaffId: s.absent.id, staffId: e.target.value }); toast("Substitute assigned"); load(); }) }, h("option", { value: "" }, `Choose (${(b.free[s.period] || []).length} free)`), (b.free[s.period] || []).map((f) => h("option", { value: f.id }, `${f.name} (${f.department})`)))))), "")) : h("div", { class: "card empty" }, "Nobody is on approved leave with classes on this day."));
    }
    await load();
    return h("div", {}, pageHead("Cover", "Substitutes for teachers on leave. Section heads do this from their own portal; the office can too. Robotics and Library periods are not covered.",
      h("input", { type: "date", value: date, style: "width:auto", onchange: (e) => { date = e.target.value; load(); } })), box);
  },
};
/* ---------- fees, routes and photo helpers ---------- */
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const MODES = ["Cash", "UPI", "Cheque", "Net Banking", "Card", "Bank transfer"];

/** Pick classes with chips. get() returns the selected class numbers as strings; empty means every class. */
function gradePicker(initial, { allLabel = "Whole school", onChange } = {}) {
  let sel = new Set(initial || []); const el = h("div", { class: "chips" });
  const paint = () => {
    const all = allLabel ? [h("button", { type: "button", class: "chip" + (sel.size === 0 ? " on" : ""), onclick: () => { sel = new Set(); paint(); onChange && onChange(); } }, allLabel)] : [];
    el.replaceChildren(...all, ...GRADES.map((g) => h("button", { type: "button", class: "chip" + (sel.has(g) ? " on" : ""), onclick: () => { sel.has(g) ? sel.delete(g) : sel.add(g); paint(); onChange && onChange(); } }, "Class " + g)));
  };
  paint();
  return { el, get: () => [...sel].sort((a, b) => a - b) };
}

/** Photos are shrunk in the browser (longest side 1600px, JPEG) so an album of 40 stays small and quick in the app. */
async function shrink(file) {
  if (!/^image\/(jpeg|png)$/.test(file.type)) throw new Error("Use JPG or PNG");
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

/** One student's fees: instalments, receipts, and a form to record a payment. */
async function feeDialog(studentId, onChange) {
  const d = await api("GET", "/fees/" + studentId).catch((x) => { toast(x.message); return null; });
  if (!d) return;
  const s = d.summary, bal = s.totalAnnual - s.paid;
  const err = h("div", { class: "err" });
  const amount = h("input", { type: "number", min: 1, max: bal || undefined, placeholder: "Amount received", value: bal || "" });
  const mode = h("select", {}, MODES.map((m) => h("option", { value: m }, m)));
  const ref = h("input", { maxlength: 40, placeholder: "Leave blank to generate one" });
  const date = h("input", { type: "date", value: new Date().toLocaleDateString("en-CA") });
  const save = h("button", { class: "btn" }, "Record payment");
  const reopen = () => { close(); onChange && onChange(); feeDialog(studentId, onChange); };
  const PILL = { paid: "sage", due: "gold", overdue: "red", upcoming: "sky" };
  const body = h("div", { class: "grid" },
    h("div", { class: "summary" }, h("span", { class: "pill" }, `Class ${d.student.grade}-${d.student.section}`), h("span", { class: "pill brand" }, "Yearly " + inr(s.totalAnnual)), h("span", { class: "pill sage" }, "Paid " + inr(s.paid)), h("span", { class: "pill " + (bal ? "gold" : "sage") }, "Balance " + inr(bal))),
    s.installments.length ? tableOf(["Instalment", "Due", "Amount", "Status"], s.installments.map((i) => h("tr", {}, h("td", {}, i.title), h("td", {}, fmtDate(i.dueDate)), h("td", {}, inr(i.amount)), h("td", {}, h("span", { class: "pill " + PILL[i.status] }, i.status)))), "") : h("div", { class: "empty" }, "No fee schedule yet. Use Class fee structure on the Fees page, or set one for this student below."),
    s.receipts.length ? h("div", {}, h("h3", { style: "margin-bottom:8px" }, "Receipts"), tableOf(["Reference", "Date", "Mode", "Amount", ""], s.receipts.map((r) => h("tr", {}, h("td", {}, r.ref), h("td", {}, fmtDate(r.date)), h("td", {}, r.mode), h("td", {}, inr(r.amount)),
      h("td", {}, h("button", { class: "btn danger sm", onclick: () => guarded(async () => { if (await ask("Remove receipt " + r.ref + "?", "Use this only for a mistaken entry. The parent will see the balance go back up.", "Remove")) { await api("DELETE", `/fees/${studentId}/payments/${r.id}`); toast("Receipt removed"); reopen(); } }) }, "Remove")))), "")) : false,
    bal > 0 ? h("form", { class: "grid", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ""; save.disabled = true;
      try { await api("POST", `/fees/${studentId}/payments`, { amount: Number(amount.value), mode: mode.value, ref: ref.value || undefined, date: date.value }); toast("Payment recorded"); reopen(); }
      catch (x) { err.textContent = x.message; save.disabled = false; }
    } }, h("h3", {}, "Record a payment"), h("div", { class: "form" }, h("div", {}, h("label", {}, "Amount"), amount), h("div", {}, h("label", {}, "Mode"), mode), h("div", {}, h("label", {}, "Reference (optional)"), ref), h("div", {}, h("label", {}, "Date"), date)), h("div", { class: "tools" }, save), err) : false,
    h("div", { class: "tools" }, h("button", { class: "btn ghost", onclick: () => { close(); planDialog(d, () => { onChange && onChange(); feeDialog(studentId, onChange); }); } }, "Change this student’s schedule"), h("button", { class: "btn ghost", onclick: () => close() }, "Close")));
  const close = dialog(d.student.name + " · Adm. " + d.student.admissionNo, body, { wide: true });
}

/** Edit instalment rows. Used for one student (planDialog) and for whole classes (feeStructureDialog). */
function planRows(initial) {
  const rows = (initial && initial.length ? initial : [1, 2, 3, 4].map((n) => ({ title: "Term " + n, amount: "", dueDate: "" }))).map((r) => ({ ...r }));
  const el = h("div", { class: "pairs" });
  const paint = () => el.replaceChildren(...rows.map((r, i) => h("div", { class: "row plan" },
    h("input", { value: r.title, placeholder: "Name", maxlength: 40, oninput: (e) => { r.title = e.target.value; } }),
    h("input", { type: "number", min: 1, value: r.amount, placeholder: "Amount (₹)", oninput: (e) => { r.amount = e.target.value; } }),
    h("input", { type: "date", value: r.dueDate, oninput: (e) => { r.dueDate = e.target.value; } }),
    h("button", { type: "button", class: "btn ghost sm", disabled: rows.length <= 1, onclick: () => { rows.splice(i, 1); paint(); } }, "Remove"))),
    h("div", {}, h("button", { type: "button", class: "btn ghost sm", disabled: rows.length >= 12, onclick: () => { rows.push({ title: "Term " + (rows.length + 1), amount: "", dueDate: "" }); paint(); } }, icon("plus"), "Add instalment")));
  paint();
  return { el, get: () => rows.map((r) => ({ title: r.title, amount: Number(r.amount), dueDate: r.dueDate })) };
}
function planDialog(d, after) {
  const pr = planRows(d.plan), err = h("div", { class: "err" }), save = h("button", { class: "btn" }, "Save schedule");
  const close = dialog("Fee schedule for " + d.student.name, h("form", { class: "grid", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ""; save.disabled = true;
    try { await api("PUT", `/fees/${d.student.id}/plan`, { plan: pr.get() }); toast("Schedule saved"); close(); after(); } catch (x) { err.textContent = x.message; save.disabled = false; }
  } }, h("p", { class: "mute" }, "This changes only this student, for example after a concession. Payments already recorded stay."), pr.el, h("div", { class: "tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err), { wide: true });
}
async function feeStructureDialog(after) {
  const st = await api("GET", "/fees/structure");
  const err = h("div", { class: "err" }), save = h("button", { class: "btn" }, "Apply to these classes");
  const holder = h("div", {});
  let pr = planRows(null);
  const swap = (plan) => { pr = planRows(plan); holder.replaceChildren(pr.el); };
  const picker = gradePicker([], { allLabel: null, onChange: () => { const g = picker.get()[0]; if (g && st[g]) swap(st[g].map((p) => ({ title: p.title, amount: p.amount, dueDate: p.dueDate }))); } });
  swap(null);
  const close = dialog("Class fee structure", h("form", { class: "grid", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ""; save.disabled = true;
    try { const r = await api("PUT", "/fees/structure", { grades: picker.get(), plan: pr.get() }); toast(`Applied to ${plural(r.students, "student")}`); close(); after(); } catch (x) { err.textContent = x.message; save.disabled = false; }
  } }, h("div", {}, h("label", {}, "Classes"), picker.el, h("div", { class: "hint" }, "Pick the classes that pay the same fees. Picking a class that already has a schedule loads it for editing.")),
  h("div", {}, h("label", {}, "Instalments"), holder), h("p", { class: "mute" }, "This replaces the schedule for every student in these classes. Payments already recorded are kept and counted against the new schedule."),
  h("div", { class: "tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err), { wide: true });
}

/** Add or edit a bus route with its stops. */
function routeDialog(route, after) {
  const x = route || { name: "", busNo: "", attendant: { name: "", phone: "" }, stops: [{ name: "", time: "" }, { name: "", time: "" }] };
  const name = h("input", { value: x.name, maxlength: 80, placeholder: "e.g. Route 12, Kakkanad to School" }), bus = h("input", { value: x.busNo, maxlength: 20, placeholder: "KL-07 AB 1234" });
  const an = h("input", { value: x.attendant?.name || "", maxlength: 60 }), ap = h("input", { value: x.attendant?.phone || "", maxlength: 15, inputmode: "tel", placeholder: "Attendant’s mobile" });
  const stops = x.stops.map((s) => ({ ...s })), list = h("div", { class: "pairs" });
  const paint = () => list.replaceChildren(...stops.map((s, i) => h("div", { class: "row stop" },
    h("input", { value: s.name, placeholder: "Stop " + (i + 1), maxlength: 60, oninput: (e) => { s.name = e.target.value; } }), h("input", { type: "time", value: s.time, oninput: (e) => { s.time = e.target.value; } }),
    h("button", { type: "button", class: "btn ghost sm", disabled: stops.length <= 2, onclick: () => { stops.splice(i, 1); paint(); } }, "Remove"))),
    h("div", {}, h("button", { type: "button", class: "btn ghost sm", onclick: () => { stops.push({ name: "", time: "" }); paint(); } }, icon("plus"), "Add stop")));
  paint();
  const err = h("div", { class: "err" }), save = h("button", { class: "btn" }, route ? "Save route" : "Add route");
  const close = dialog(route ? "Edit route" : "Add a route", h("form", { class: "grid", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ""; save.disabled = true;
    const body = { name: name.value, busNo: bus.value, attendant: { name: an.value, phone: ap.value }, stops };
    try { route ? await api("PUT", "/routes/" + route.id, body) : await api("POST", "/routes", body); toast("Saved"); close(); after(); } catch (y) { err.textContent = y.message; save.disabled = false; }
  } }, h("div", { class: "form" }, h("div", { class: "full" }, h("label", {}, "Route name"), name), h("div", {}, h("label", {}, "Bus number"), bus), h("div", {}, h("label", {}, "Attendant"), an), h("div", { class: "full" }, h("label", {}, "Attendant mobile"), ap)),
  h("div", {}, h("label", {}, "Stops, in the order the bus visits them"), list, h("div", { class: "hint" }, "Times are the morning pick-up times.")),
  h("div", { class: "tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err), { wide: true });
}
function statusDialog(route, after) {
  formDialog("Status of " + route.busNo, [{ key: "status", label: "Status", type: "select", options: ["On time", "Delayed", "Not running"], full: true }, { key: "notice", label: "Note for parents (optional)", full: true, max: 200, hint: "Parents of students on this route get a notification when this changes." }],
    async (v) => { await api("PATCH", `/routes/${route.id}/status`, v); toast("Updated. Parents on this route were notified."); after(); }, route, "Update");
}
async function ridersDialog(route, after) {
  const riders = await api("GET", `/routes/${route.id}/students`);
  const err = h("div", { class: "err" }), adm = h("input", { placeholder: "Admission number", maxlength: 5 }), stop = h("select", {}, route.stops.map((s) => h("option", { value: s.name }, s.name)));
  const reopen = () => { close(); after(); ridersDialog(route, after); };
  const close = dialog("Riders on " + route.busNo, h("div", { class: "grid" },
    h("form", { class: "grid", onsubmit: async (e) => {
      e.preventDefault(); err.textContent = "";
      try {
        const f = await api("GET", "/students?q=" + encodeURIComponent(adm.value.trim()));
        const st = f.rows.find((r) => r.admissionNo.toLowerCase() === adm.value.trim().toLowerCase());
        if (!st) throw new Error("No student has that admission number.");
        await api("PUT", `/students/${st.id}/transport`, { routeId: route.id, stop: stop.value }); toast(st.name + " added"); reopen();
      } catch (x) { err.textContent = x.message; }
    } }, h("div", { class: "form" }, h("div", {}, h("label", {}, "Add a student"), adm), h("div", {}, h("label", {}, "Boards at"), stop)), h("div", { class: "tools" }, h("button", { class: "btn" }, "Add to route")), err),
    tableOf(["Student", "Class", "Stop", ""], riders.map((s) => h("tr", {}, h("td", {}, s.name, h("small", { class: "mute", style: "display:block" }, "Adm. " + s.admissionNo)), h("td", {}, `${s.grade}-${s.section}`), h("td", {}, s.stop),
      h("td", {}, h("button", { class: "btn danger sm", onclick: () => guarded(async () => { await api("PUT", `/students/${s.id}/transport`, { routeId: null }); toast("Removed"); reopen(); }) }, "Remove")))), "No students on this route yet."),
    h("div", { class: "tools" }, h("button", { class: "btn ghost", onclick: () => close() }, "Close"))), { wide: true });
}

const NAV = [["Overview", [["dashboard", "Dashboard", "home"]]], ["School", [["students", "Students", "students"], ["parents", "Parents", "parents"], ["staff", "Staff", "staff"], ["attendance", "Attendance", "check"], ["library", "Library", "book"]]], ["Operations", [["timetable", "Timetable", "table"], ["exams", "Exams", "log"], ["cover", "Cover", "swap"], ["staffleave", "Staff leave", "plane"], ["gatepasses", "Gate passes", "key"], ["fees", "Fees", "wallet"], ["transport", "Transport", "bus"], ["gallery", "Gallery", "image"]]], ["Communication", [["circulars", "Circulars", "circulars"], ["calendar", "Calendar", "calendar"], ["alerts", "Alerts", "bell"], ["consents", "Consent slips", "check"]]], ["Administration", [["logins", "Logins", "key"], ["school", "School profile", "school"], ["activity", "Activity log", "log"]]]];

/* ---------- circular composer with live phone preview ---------- */
function composer(existing, after) {
  const c = existing || {};
  const title = h("input", { maxlength: 120, value: c.title || "", placeholder: "e.g. PA-1 timetable released" });
  const summary = h("input", { maxlength: 240, value: c.summary || "", placeholder: "One line shown in the list" });
  const body = h("textarea", { placeholder: "Write the full circular. Leave a blank line between paragraphs." }); body.value = (c.body || []).join("\n\n");
  const category = h("select", {}, ["General", "Academics", "Event", "Transport", "Fees", "Holiday"].map((o) => h("option", { value: o }, o))); category.value = c.category || "General";
  const imp = h("input", { type: "checkbox" }); imp.checked = !!c.important; const pin = h("input", { type: "checkbox" }); pin.checked = !!c.pinned;
  let grades = new Set(c.grades || []);
  const attach = filePicker(c.attachment, () => paint());
  const chips = h("div", { class: "chips" });
  const prev = h("div", { class: "pc" }), err = h("div", { class: "err" });
  const paintChips = () => chips.replaceChildren(h("button", { type: "button", class: "chip" + (grades.size === 0 ? " on" : ""), onclick: () => { grades = new Set(); paintChips(); paint(); } }, "Whole school"),
    ...GRADES.map((g) => h("button", { type: "button", class: "chip" + (grades.has(g) ? " on" : ""), onclick: () => { grades.has(g) ? grades.delete(g) : grades.add(g); paintChips(); paint(); } }, "Class " + g)));
  const paint = () => prev.replaceChildren(h("div", { class: "tools" }, h("span", { class: "pill" }, category.value), imp.checked && h("span", { class: "pill red" }, "Important"), pin.checked && h("span", { class: "pill gold" }, "Pinned")),
    h("h4", {}, title.value || "Your title appears here"), h("p", {}, summary.value || "The short summary appears here."),
    h("div", { class: "body" }, body.value.split(/\n\s*\n/).filter((x) => x.trim()).slice(0, 4).map((x) => h("p", {}, x.trim()))), attach.get() ? h("div", { class: "pill" }, "Attached: " + attach.get().name) : false,
    h("div", { class: "hint" }, grades.size ? "Sent to parents with a child in Class " + [...grades].sort((a, b) => a - b).join(", ") : "Sent to every parent"));
  for (const el of [title, summary, body, category, imp, pin]) el.addEventListener("input", paint), el.addEventListener("change", paint);
  paintChips(); paint();
  const publish = h("button", { class: "btn" }, existing ? "Save changes" : "Publish now");
  const form = h("form", { class: "composer", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ""; publish.disabled = true;
    const payload = { title: title.value, summary: summary.value, body: body.value, category: category.value, important: imp.checked, pinned: pin.checked, grades: [...grades], attachment: attach.get() };
    try { existing ? await api("PUT", "/circulars/" + existing.id, payload) : await api("POST", "/circulars", payload); toast(existing ? "Saved" : "Published to parents"); close(); (after || window.__reloadCirculars || (() => {}))(); }
    catch (x) { err.textContent = x.message; publish.disabled = false; }
  } },
    h("div", { class: "grid" }, h("div", {}, h("label", {}, "Title"), title), h("div", {}, h("label", {}, "Short summary"), summary), h("div", {}, h("label", {}, "Full text"), body), h("div", {}, h("label", {}, "Attachment (optional)"), attach.el, h("div", { class: "hint" }, "PDF, image, Word, Excel or PowerPoint, up to 8 MB. Parents open it from the circular.")),
      h("div", { class: "form" }, h("div", {}, h("label", {}, "Category"), category), h("div", { class: "grid", style: "gap:8px;align-content:end" }, h("label", { class: "check" }, imp, "Mark as important"), h("label", { class: "check" }, pin, "Pin to the top"))),
      h("div", {}, h("label", {}, "Who should receive it?"), chips), h("div", { class: "tools" }, publish, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err),
    h("div", { class: "phone" }, h("div", { class: "lbl" }, "How parents will see it"), prev));
  const close = dialog(existing ? "Edit circular" : "New circular", form, { wide: true });
}

/* ---------- CSV import ---------- */
const CSV_COLS = ["admissionNo", "name", "grade", "section", "rollNo", "house", "dob", "parentName", "relation", "parentPhone"];
function csvRows(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}
function parseCSV(text) {
  const rows = csvRows(text);
  const head = (rows.shift() || []).map((x) => x.trim().toLowerCase().replace(/[^a-z]/g, ""));
  const idx = CSV_COLS.map((c) => head.indexOf(c.toLowerCase()));
  return { missing: CSV_COLS.filter((_, i) => idx[i] < 0), data: rows.map((r) => Object.fromEntries(CSV_COLS.map((c, i) => [c, (r[idx[i]] || "").trim()]))) };
}
function importDialog() {
  const area = h("textarea", { placeholder: CSV_COLS.join(",") + "\n7101,Anu Mathew,9,B,14,Red,2011-03-02,Mathew Joseph,Father,9876512345", style: "min-height:150px;font-family:ui-monospace,Consolas,monospace;font-size:13px" });
  const file = h("input", { type: "file", accept: ".csv,text/csv", onchange: async (e) => { const f = e.target.files[0]; if (f) area.value = await f.text(); } });
  const out = h("div", {}), go = h("button", { class: "btn" }, "Import");
  const tpl = () => { const a = h("a", { href: URL.createObjectURL(new Blob([CSV_COLS.join(",") + "\n"], { type: "text/csv" })), download: "students-template.csv" }); a.click(); };
  const close = dialog("Import students from a spreadsheet", h("div", { class: "grid" },
    h("p", { class: "mute", style: "margin:0" }, "Save your sheet as CSV (in Excel: Save As, CSV) with these columns, then choose the file or paste the rows. Up to 500 students at a time. Rows that fail are listed so you can fix them and try again."),
    h("div", { class: "tools" }, file, h("button", { class: "btn ghost sm", onclick: tpl }, "Download template")), area, out,
    h("div", { class: "tools" }, go, h("button", { class: "btn ghost", onclick: () => { close(); if (tab === "students") render(); } }, "Close"))));
  go.addEventListener("click", async () => {
    out.replaceChildren(); const p = parseCSV(area.value);
    if (p.missing.length) { out.append(h("div", { class: "err" }, "Missing columns: " + p.missing.join(", "))); return; }
    if (!p.data.length) { out.append(h("div", { class: "err" }, "No rows found.")); return; }
    go.disabled = true;
    try {
      const r = await api("POST", "/students/import", { rows: p.data });
      out.append(h("div", { class: "pill sage" }, `${r.created} added`), r.errors.length && h("div", { style: "margin-top:8px" }, h("div", { class: "pill red" }, `${r.errors.length} failed`), h("ul", { class: "mute" }, r.errors.slice(0, 30).map((e) => h("li", {}, `Row ${e.row}: ${e.message}`)))));
    } catch (x) { out.append(h("div", { class: "err" }, x.message)); }
    go.disabled = false;
  });
}

/* ---------- shell ---------- */
async function render() {
  if (!token) { $app.replaceChildren(loginView()); return; }
  if (!me) { try { me = await api("GET", "/me"); } catch { return; } }
  if (me.mustChange) { $app.replaceChildren(passwordView(true)); return; }
  if (tab === "password") { $app.replaceChildren(passwordView(false)); return; }
  const main = h("main", {}, skeleton());
  $app.replaceChildren(h("div", { class: "shell" }, h("nav", {}, brand(), h("button", { class: "menu", "aria-label": "Menu", onclick: (e) => e.currentTarget.closest("nav").classList.toggle("open") }, icon("menu")),
    NAV.map(([group, items]) => [h("div", { class: "grp" }, group), items.map(([k, label, ic]) => h("button", { class: "link" + (k === tab ? " on" : ""), onclick: () => { tab = k; render(); } }, icon(ic), label))]), h("div", { class: "sp" }),
    h("div", { class: "who" }, h("b", {}, me.name), h("span", {}, me.email), h("div", { class: "tools" }, h("button", { class: "btn ghost sm", onclick: () => { tab = "password"; render(); } }, "Password"), h("button", { class: "btn ghost sm", onclick: signOut }, icon("out"), "Sign out")))), main));
  try { main.replaceChildren(await pages[tab]()); } catch (x) { if (token) main.replaceChildren(h("div", { class: "card err" }, x.message)); }
}
render();
