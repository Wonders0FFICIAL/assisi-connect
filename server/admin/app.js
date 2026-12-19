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
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', students: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  parents: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', circulars: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  staff: '<path d="M3 8l9-4 9 4-9 4z"/><path d="M7 10.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-5.5"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', log: '<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  school: '<path d="M3 10l9-6 9 6v2H3zM5 12v7M10 12v7M14 12v7M19 12v7M3 21h18"/>',
  check: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 12l3 3 5-6M8 2v4M16 2v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="M12 16V4M6 10l6-6 6 6M5 20h14"/>', out: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', pin: '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/>',
};
const icon = (n) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "i"); s.innerHTML = ICONS[n] || ""; return s; };
const toast = (msg) => { const t = h("div", { class: "toast" }, msg); document.body.append(t); setTimeout(() => t.remove(), 2800); };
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
  const close = () => overlay.remove();
  document.body.append(overlay);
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
const tableOf = (heads, bodyRows, empty) => bodyRows.length ? h("div", { class: "wrap" }, h("table", { class: "table" }, h("thead", {}, h("tr", {}, heads.map((x) => h("th", {}, x)))), h("tbody", {}, bodyRows))) : h("div", { class: "empty" }, empty);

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
        tableOf(["When", "Who", "Action"], d.recent.map((a) => h("tr", {}, h("td", { class: "mute" }, ago(a.at)), h("td", {}, a.admin), h("td", {}, h("span", { class: "pill" }, a.action)))), "No activity yet.")));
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
        h("div", { class: "foot" }, `${d.total} students`, h("div", { class: "tools" },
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
      const pick = filePicker(null), url = h("input", { placeholder: "https://..." });
      const fileRow = h("div", {}, h("label", {}, "File"), pick.el, h("div", { class: "hint" }, "PDF, image, Word, Excel or PowerPoint, up to 8 MB")), urlRow = h("div", {}, h("label", {}, "Link"), url);
      const sync = () => { fileRow.hidden = type.value !== "file"; urlRow.hidden = type.value === "file"; }; type.addEventListener("change", sync); sync();
      const save = h("button", { class: "btn" }, "Add to library");
      const close = dialog("Add to the library", h("form", { class: "grid", onsubmit: async (e) => {
        e.preventDefault(); err.textContent = "";
        const f = pick.get(); const isFile = type.value === "file";
        if (isFile && !f) { err.textContent = "Attach a file first."; return; }
        if (!isFile && !/^https?:\/\//.test(url.value.trim())) { err.textContent = "Paste a full link starting with https://"; return; }
        save.disabled = true;
        try { await api("POST", "/resources", { title: title.value, subject: subject.value, kind: isFile ? (/\.pdf$/i.test(f.name) ? "pdf" : "doc") : type.value, url: isFile ? f.url : url.value.trim(), size: isFile ? f.size : undefined }); toast("Added. Parents can see it in the app."); close(); render(); }
        catch (x) { err.textContent = x.message; save.disabled = false; }
      } }, h("div", {}, h("label", {}, "Title"), title), h("div", { class: "form" }, h("div", {}, h("label", {}, "Subject"), subject), h("div", {}, h("label", {}, "What is it?"), type)), fileRow, urlRow,
      h("div", { class: "tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), err));
    };
    const del = (x) => guarded(async () => { if (!(await ask("Remove " + x.title + "?", "Parents will no longer see it in the app."))) return; await api("DELETE", "/resources/" + x.id); toast("Removed"); render(); });
    return h("div", {}, pageHead("Library", "Study material and documents parents see in the app under Resources", h("button", { class: "btn", onclick: add }, icon("plus"), "Add resource")),
      panel(null, tableOf(["Title", "Subject", "Type", "Size", ""], list.map((x) => h("tr", {}, h("td", {}, h("a", { href: x.url, target: "_blank", rel: "noopener" }, x.title)), h("td", {}, x.subject), h("td", {}, h("span", { class: "pill" }, KIND[x.kind] || x.kind)), h("td", {}, x.size || ""),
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
      h("td", {}, new Date(r.at).toLocaleString("en-IN")), h("td", {}, r.admin), h("td", {}, h("span", { class: "pill" }, r.action)), h("td", { class: "mute" }, r.target + (r.detail ? " " + JSON.stringify(r.detail) : "")))), "No activity yet.")));
  },
};
const NAV = [["Overview", [["dashboard", "Dashboard", "home"]]], ["School", [["students", "Students", "students"], ["parents", "Parents", "parents"], ["staff", "Staff", "staff"], ["attendance", "Attendance", "check"], ["library", "Library", "book"]]], ["Communication", [["circulars", "Circulars", "circulars"], ["calendar", "Calendar", "calendar"]]], ["Administration", [["logins", "Logins", "key"], ["school", "School profile", "school"], ["activity", "Activity log", "log"]]]];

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
function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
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
  $app.replaceChildren(h("div", { class: "shell" }, h("nav", {}, brand(),
    NAV.map(([group, items]) => [h("div", { class: "grp" }, group), items.map(([k, label, ic]) => h("button", { class: "link" + (k === tab ? " on" : ""), onclick: () => { tab = k; render(); } }, icon(ic), label))]), h("div", { class: "sp" }),
    h("div", { class: "who" }, h("b", {}, me.name), h("span", {}, me.email), h("div", { class: "tools" }, h("button", { class: "btn ghost sm", onclick: () => { tab = "password"; render(); } }, "Password"), h("button", { class: "btn ghost sm", onclick: signOut }, icon("out"), "Sign out")))), main));
  try { main.replaceChildren(await pages[tab]()); } catch (x) { if (token) main.replaceChildren(h("div", { class: "card err" }, x.message)); }
}
render();
