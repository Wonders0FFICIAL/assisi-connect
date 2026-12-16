"use strict";
/* Assisi Connect admin portal. All text from the server is inserted with textContent, never as HTML. */
const API = "/admin/api";
const $app = document.getElementById("app");
let token = sessionStorage.getItem("admintoken") || "";
let me = null;
let tab = "overview";

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
const toast = (msg) => { const t = h("div", { class: "toast" }, msg); document.body.append(t); setTimeout(() => t.remove(), 2600); };

async function api(method, path, body) {
  const res = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401 && path !== "/login") { signOut(); throw new Error("Please sign in again."); }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && data.message) || "Something went wrong.");
  return data;
}
function signOut() { token = ""; me = null; sessionStorage.removeItem("admintoken"); render(); }

/* ---------- login ---------- */
function loginView() {
  const err = h("div", { class: "err" });
  const email = h("input", { type: "email", autocomplete: "username", required: true });
  const pass = h("input", { type: "password", autocomplete: "current-password", required: true });
  const form = h("form", { class: "card", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = "";
    try {
      const r = await api("POST", "/login", { email: email.value, password: pass.value });
      token = r.token; me = r.admin; sessionStorage.setItem("admintoken", token); render();
    } catch (x) { err.textContent = x.message; }
  } }, h("h1", {}, "Assisi Connect"), h("div", { class: "mute" }, "School admin sign in"),
    h("div", {}, h("label", {}, "Email"), email), h("div", {}, h("label", {}, "Password"), pass), h("button", { class: "btn" }, "Sign in"), err);
  return h("div", { class: "login" }, form);
}

/* ---------- shared bits ---------- */
function modal(title, fields, onSave, initial = {}) {
  const err = h("div", { class: "err" });
  const inputs = {};
  const form = h("form", { class: "form" });
  for (const f of fields) {
    let input;
    if (f.type === "select") input = h("select", {}, f.options.map((o) => h("option", { value: o }, o)));
    else if (f.type === "textarea") input = h("textarea", { rows: 6 });
    else if (f.type === "check") input = h("input", { type: "checkbox", style: "width:auto" });
    else input = h("input", { type: f.type || "text", inputmode: f.inputmode, maxlength: f.max });
    if (f.type === "check") input.checked = !!initial[f.key]; else if (initial[f.key] != null) input.value = initial[f.key];
    if (f.disabled) input.disabled = true;
    inputs[f.key] = input;
    form.append(h("div", { class: f.full ? "full" : "" }, h("label", {}, f.label), input));
  }
  const close = () => overlay.remove();
  const save = h("button", { class: "btn" }, "Save");
  form.append(h("div", { class: "full row" }, save, h("button", { type: "button", class: "btn ghost", onclick: close }, "Cancel")), h("div", { class: "full" }, err));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); err.textContent = ""; save.disabled = true;
    const out = {};
    for (const f of fields) out[f.key] = f.type === "check" ? inputs[f.key].checked : inputs[f.key].value;
    try { await onSave(out); close(); } catch (x) { err.textContent = x.message; save.disabled = false; }
  });
  const overlay = h("div", { class: "modal" }, h("div", { class: "card" }, h("h2", {}, title), h("div", { style: "height:12px" }), form));
  document.body.append(overlay);
}
const confirmDo = async (msg, fn) => { if (confirm(msg)) { try { await fn(); } catch (x) { toast(x.message); } } };
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const GRADES = Array.from({ length: 12 }, (_, i) => String(i + 1));

/* ---------- pages ---------- */
const pages = {
  async overview() {
    const s = await api("GET", "/stats");
    return h("div", {}, h("div", { class: "grid" }, ...[["Students", s.students], ["Parents", s.parents], ["Staff", s.staff], ["Circulars", s.circulars], ["Events", s.events]].map(([l, n]) => h("div", { class: "card stat" }, h("b", {}, n), h("span", {}, l)))),
      h("div", { class: "card" }, h("h3", {}, "How it works"), h("p", { class: "mute" }, "A parent signs in with an admission number and the mobile number saved under that child here. Add students on the Students page; the parent’s mobile number is saved with them. Circulars you publish appear in the parent app straight away.")));
  },

  async students() {
    let q = "", grade = "", page = 1;
    const box = h("div", { class: "card wrap" });
    const search = h("input", { placeholder: "Search by name or admission number", oninput: (e) => { q = e.target.value; page = 1; load(); } });
    const gsel = h("select", { onchange: (e) => { grade = e.target.value; page = 1; load(); } }, h("option", { value: "" }, "All classes"), GRADES.map((g) => h("option", { value: g }, "Class " + g)));
    const fields = (edit) => [
      { key: "admissionNo", label: "Admission number (7089 or 7089P)", disabled: edit, max: 5 }, { key: "name", label: "Student name" },
      { key: "grade", label: "Class", type: "select", options: GRADES }, { key: "section", label: "Section", type: "select", options: ["A", "B", "C", "D", "E", "F"] },
      { key: "rollNo", label: "Roll number", type: "number" }, { key: "house", label: "House", type: "select", options: ["Blue", "Red", "Green", "Yellow"] },
      { key: "dob", label: "Date of birth", type: "date" },
      ...(edit ? [] : [{ key: "parentName", label: "Parent name" }, { key: "relation", label: "Relation", type: "select", options: ["Father", "Mother", "Guardian"] }, { key: "parentPhone", label: "Parent mobile number (their sign-in)", inputmode: "numeric", max: 14, full: true }]),
    ];
    async function load() {
      const d = await api("GET", `/students?q=${encodeURIComponent(q)}&grade=${grade}&page=${page}`);
      box.replaceChildren(h("table", {}, h("thead", {}, h("tr", {}, ["Adm. no.", "Name", "Class", "House", "Parent", ""].map((x) => h("th", {}, x)))),
        h("tbody", {}, d.rows.map((s) => h("tr", {}, h("td", {}, s.admissionNo), h("td", {}, s.name), h("td", {}, `${s.grade}-${s.section}`), h("td", {}, s.house),
          h("td", {}, s.parent ? h("span", {}, s.parent.name, h("div", { class: "mute" }, s.parent.phone)) : h("span", { class: "tag" }, "No parent")),
          h("td", {}, h("div", { class: "row" },
            h("button", { class: "btn ghost sm", onclick: () => modal("Edit " + s.name, fields(true), async (v) => { await api("PATCH", "/students/" + s.id, { name: v.name, grade: v.grade, section: v.section, rollNo: v.rollNo, house: v.house, dob: v.dob }); toast("Saved"); load(); }, s) }, "Edit"),
            h("button", { class: "btn danger sm", onclick: () => confirmDo(`Delete ${s.name}? Their data is removed and the parent loses access to this child.`, async () => { await api("DELETE", "/students/" + s.id); toast("Deleted"); load(); }) }, "Delete")))))) ),
        h("div", { class: "row mute", style: "margin-top:10px" }, `${d.total} students`, h("span", { class: "sp" }),
          h("button", { class: "btn ghost sm", disabled: page <= 1, onclick: () => { page--; load(); } }, "Previous"), `Page ${page}`, h("button", { class: "btn ghost sm", disabled: page * 50 >= d.total, onclick: () => { page++; load(); } }, "Next")));
    }
    await load();
    return h("div", {}, h("div", { class: "top" }, h("div", { class: "row" }, search, gsel), h("button", { class: "btn", onclick: () => modal("Add a student", fields(false), async (v) => { await api("POST", "/students", v); toast("Student added"); load(); }) }, "Add student")), box);
  },

  async parents() {
    let q = "";
    const box = h("div", { class: "card wrap" });
    async function load() {
      const rows = await api("GET", "/parents?q=" + encodeURIComponent(q));
      box.replaceChildren(h("table", {}, h("thead", {}, h("tr", {}, ["Parent", "Mobile (sign-in)", "Children", ""].map((x) => h("th", {}, x)))),
        h("tbody", {}, rows.map((p) => h("tr", {}, h("td", {}, p.name, h("div", { class: "mute" }, p.relation)), h("td", {}, p.phone),
          h("td", {}, p.children.map((c) => h("div", {}, `${c.name} (${c.admissionNo}, ${c.grade}-${c.section})`))),
          h("td", {}, h("button", { class: "btn ghost sm", onclick: () => modal("Edit parent", [{ key: "name", label: "Name" }, { key: "relation", label: "Relation", type: "select", options: ["Father", "Mother", "Guardian"] }, { key: "phone", label: "Mobile number (changing it changes who can sign in)", full: true, max: 14 }],
            async (v) => { await api("PATCH", "/parents/" + p.id, v); toast("Saved"); load(); }, p) }, "Edit")))))));
    }
    await load();
    return h("div", {}, h("div", { class: "top" }, h("input", { placeholder: "Search by name or mobile number", style: "max-width:340px", oninput: (e) => { q = e.target.value; load(); } })), box);
  },

  async circulars() {
    const box = h("div", { class: "card wrap" });
    async function load() {
      const rows = await api("GET", "/circulars");
      box.replaceChildren(h("table", {}, h("thead", {}, h("tr", {}, ["Date", "Title", "Category", ""].map((x) => h("th", {}, x)))),
        h("tbody", {}, rows.map((c) => h("tr", {}, h("td", {}, fmtDate(c.date)), h("td", {}, c.title, h("div", { class: "mute" }, c.summary)),
          h("td", {}, h("span", { class: "tag" }, c.category), " ", c.important && h("span", { class: "tag red" }, "Important"), " ", c.pinned && h("span", { class: "tag gold" }, "Pinned")),
          h("td", {}, h("div", { class: "row" },
            h("button", { class: "btn ghost sm", onclick: async () => { await api("PATCH", "/circulars/" + c.id, { pinned: !c.pinned }); load(); } }, c.pinned ? "Unpin" : "Pin"),
            h("button", { class: "btn danger sm", onclick: () => confirmDo(`Delete “${c.title}”?`, async () => { await api("DELETE", "/circulars/" + c.id); toast("Deleted"); load(); }) }, "Delete"))))))));
    }
    await load();
    return h("div", {}, h("div", { class: "top" }, h("span", { class: "mute" }, "Parents see new circulars in the app right away."), h("button", { class: "btn", onclick: () => modal("New circular", [
      { key: "title", label: "Title", full: true, max: 120 }, { key: "summary", label: "Short summary (shown in the list)", full: true, max: 240 },
      { key: "body", label: "Full text (leave a blank line between paragraphs)", type: "textarea", full: true },
      { key: "category", label: "Category", type: "select", options: ["General", "Academics", "Event", "Transport", "Fees", "Holiday"] },
      { key: "important", label: "Mark as important", type: "check" }, { key: "pinned", label: "Pin to the top", type: "check" }],
      async (v) => { await api("POST", "/circulars", v); toast("Published"); load(); }) }, "New circular")), box);
  },

  async calendar() {
    const box = h("div", { class: "card wrap" });
    async function load() {
      const rows = await api("GET", "/events");
      box.replaceChildren(h("table", {}, h("thead", {}, h("tr", {}, ["Date", "Event", "Type", ""].map((x) => h("th", {}, x)))),
        h("tbody", {}, rows.map((e) => h("tr", {}, h("td", {}, fmtDate(e.date) + (e.endDate ? " to " + fmtDate(e.endDate) : "")), h("td", {}, e.title, e.note && h("div", { class: "mute" }, e.note)), h("td", {}, h("span", { class: "tag" }, e.type)),
          h("td", {}, h("button", { class: "btn danger sm", onclick: () => confirmDo(`Delete “${e.title}”?`, async () => { await api("DELETE", "/events/" + e.id); toast("Deleted"); load(); }) }, "Delete")))))));
    }
    await load();
    return h("div", {}, h("div", { class: "top" }, h("span", {}), h("button", { class: "btn", onclick: () => modal("New event", [
      { key: "title", label: "Title", full: true, max: 100 }, { key: "date", label: "Date", type: "date" }, { key: "endDate", label: "Last day (optional)", type: "date" },
      { key: "type", label: "Type", type: "select", options: ["event", "holiday", "exam", "ptm"] }, { key: "note", label: "Note (optional)", max: 200 }],
      async (v) => { if (!v.endDate) delete v.endDate; if (!v.note) delete v.note; await api("POST", "/events", v); toast("Added"); load(); }) }, "Add event")), box);
  },

  async activity() {
    const rows = await api("GET", "/audit");
    return h("div", { class: "card wrap" }, h("table", {}, h("thead", {}, h("tr", {}, ["When", "Who", "What", "Detail"].map((x) => h("th", {}, x)))),
      h("tbody", {}, rows.map((r) => h("tr", {}, h("td", {}, new Date(r.at).toLocaleString("en-IN")), h("td", {}, r.admin), h("td", {}, r.action), h("td", { class: "mute" }, r.target + (r.detail ? " " + JSON.stringify(r.detail) : "")))))));
  },
};
const TITLES = { overview: "Overview", students: "Students", parents: "Parents", circulars: "Circulars", calendar: "Calendar", activity: "Activity log" };

async function render() {
  if (!token) { $app.replaceChildren(loginView()); return; }
  const main = h("main", {}, h("div", { class: "top" }, h("h1", {}, TITLES[tab])));
  $app.replaceChildren(h("div", { class: "shell" },
    h("nav", {}, h("h2", {}, "Assisi Connect"), Object.keys(TITLES).map((k) => h("button", { class: k === tab ? "on" : "", onclick: () => { tab = k; render(); } }, TITLES[k])), h("div", { class: "sp" }), h("button", { onclick: signOut }, "Sign out")), main));
  try { main.append(await pages[tab]()); } catch (x) { if (token) main.append(h("div", { class: "err" }, x.message)); }
}
render();
