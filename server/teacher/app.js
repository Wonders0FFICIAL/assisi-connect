"use strict";
/* Assisi Connect teacher portal. Text that comes from the server is always inserted with textContent, never as HTML. */
const API = "/teacher/api";
const $app = document.getElementById("app");
let token = sessionStorage.getItem("teachertoken") || "";
let me = null;
let tab = "today";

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
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l3 3"/>',
  people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15.5 15.5A5 5 0 0 1 21 20"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', check: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 12l3 3 5-6M8 2v4M16 2v4"/>',
  mail: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>', book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>', swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', plane: '<path d="M10 14L21 3M21 3l-6 18-4-8-8-4z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', out: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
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
const initials = (n) => n.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "").split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const fmtDate = (d) => (d ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const todayStr = (off = 0) => new Date(Date.now() + off * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const skeleton = () => h("div", { class: "skelbox" }, [1, 2, 3, 4].map(() => h("div", { class: "skel" })));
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
// On phones each row becomes a card, so every cell carries its column name (see .cards in style.css).
const tableOf = (heads, bodyRows, empty) => {
  if (!bodyRows.length) return h("div", { class: "empty" }, icon("inbox"), h("p", {}, empty));
  for (const tr of bodyRows) [...tr.children].forEach((td, i) => { if (i && heads[i]) td.dataset.label = heads[i]; });
  return h("div", { class: "wrap cards" }, h("table", { class: "table" }, h("thead", {}, h("tr", {}, heads.map((x) => h("th", {}, x)))), h("tbody", {}, bodyRows)));
};
const guarded = async (fn) => { try { await fn(); } catch (x) { toast(x.message); } };
const go = (t) => { tab = t; render(); };

async function api(method, path, body) {
  const res = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { /* not json */ }
  if (res.status === 401 && path !== "/login") { signOut(); throw new Error("Please sign in again."); }
  if (!res.ok) throw new Error((data && data.message) || "Something went wrong.");
  return data;
}
function signOut() { token = ""; me = null; sessionStorage.removeItem("teachertoken"); render(); }

function dialog(title, content) {
  const overlay = h("div", { class: "modal", onmousedown: (e) => { if (e.target === overlay) close(); } }, h("div", { class: "card" }, h("h2", {}, title), content));
  overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true");
  const onKey = (e) => { if (e.key === "Escape" && overlay.isConnected && overlay === [...document.querySelectorAll(".modal")].pop()) close(); };
  const close = () => { document.removeEventListener("keydown", onKey); overlay.remove(); };
  document.addEventListener("keydown", onKey);
  document.body.append(overlay);
  const first = overlay.querySelector("input:not([type=hidden]):not([type=checkbox]), select, textarea"); if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
  return close;
}
function formDialog(title, fields, onSave, saveLabel = "Save") {
  const err = h("div", { class: "err" }), inputs = {}, form = h("form", { class: "form" });
  for (const f of fields) {
    if (f.type === "file") { const pick = filePicker(null); inputs[f.key] = { get value() { return pick.get(); } }; form.append(h("div", { class: "full" }, h("label", {}, f.label), pick.el, f.hint && h("div", { class: "hint" }, f.hint))); continue; }
    const input = f.type === "select" ? h("select", {}, f.options.map((o) => h("option", { value: o.value ?? o }, o.label ?? o)))
      : f.type === "textarea" ? h("textarea", { style: "min-height:90px" }) : h("input", { type: f.type || "text", maxlength: f.max, min: f.min, autocomplete: "off" });
    if (f.value != null) input.value = f.value;
    inputs[f.key] = input;
    form.append(h("div", { class: f.full ? "full" : "" }, h("label", {}, f.label), input, f.hint && h("div", { class: "hint" }, f.hint)));
  }
  const save = h("button", { class: "btn" }, saveLabel);
  form.append(h("div", { class: "full tools" }, save, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Cancel")), h("div", { class: "full" }, err));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); err.textContent = ""; save.disabled = true;
    const out = {}; for (const f of fields) out[f.key] = inputs[f.key].value;
    try { await onSave(out); close(); } catch (x) { err.textContent = x.message; save.disabled = false; }
  });
  const close = dialog(title, form);
}

/* ---------- sign in and first password ---------- */
function brand() { return h("div", { class: "brand" }, h("img", { class: "mark", src: "/admin/logo.png", alt: "" }), h("div", {}, h("b", {}, "Assisi Connect"), h("span", {}, "Teachers"))); }
function loginSide() { return h("div", { class: "login-side" }, brand(), h("div", {}, h("h2", {}, "Your classes, attendance and homework in one place."), h("p", {}, "What you record here reaches parents in the Assisi Connect app straight away.")), h("p", { style: "font-size:13px" }, "Assisi Vidyaniketan Public School")); }
function loginView() {
  const err = h("div", { class: "err" }), email = h("input", { type: "email", autocomplete: "username", required: true }), pass = h("input", { type: "password", autocomplete: "current-password", required: true });
  const btn = h("button", { class: "btn" }, "Sign in");
  return h("div", { class: "login-wrap" }, loginSide(), h("div", { class: "login-main" }, h("form", { class: "login", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ""; btn.disabled = true;
    try { const r = await api("POST", "/login", { email: email.value, password: pass.value }); token = r.token; me = r.teacher; sessionStorage.setItem("teachertoken", token); tab = "today"; render(); }
    catch (x) { err.textContent = x.message; btn.disabled = false; }
  } }, h("h2", {}, "Sign in"), h("p", { class: "sub" }, "Use the email and password the school office gave you."), h("div", {}, h("label", {}, "Email"), email), h("div", {}, h("label", {}, "Password"), pass), btn, err)));
}
function passwordView(forced) {
  const err = h("div", { class: "err" }), cur = h("input", { type: "password", autocomplete: "current-password" }), nw = h("input", { type: "password", autocomplete: "new-password" }), nw2 = h("input", { type: "password", autocomplete: "new-password" });
  return h("div", { class: "login-wrap" }, loginSide(), h("div", { class: "login-main" }, h("form", { class: "login", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = "";
    if (nw.value !== nw2.value) { err.textContent = "The two new passwords don’t match."; return; }
    try { const r = await api("POST", "/password", { current: cur.value, next: nw.value }); token = r.token; sessionStorage.setItem("teachertoken", token); me.mustChange = false; tab = "today"; toast("Password changed"); render(); } catch (x) { err.textContent = x.message; }
  } }, h("h2", {}, forced ? "Choose your password" : "Change password"), forced && h("p", { class: "mute", style: "margin:0" }, "Replace the temporary password with one only you know."),
    h("div", {}, h("label", {}, forced ? "Temporary password" : "Current password"), cur), h("div", {}, h("label", {}, "New password"), nw, h("div", { class: "hint" }, "At least 10 characters")), h("div", {}, h("label", {}, "New password again"), nw2),
    h("div", { class: "tools" }, h("button", { class: "btn" }, "Save password"), !forced && h("button", { type: "button", class: "btn ghost", onclick: () => go("today") }, "Cancel")), err)));
}

/* ---------- pages ---------- */
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const STATUS = [["present", "Present"], ["absent", "Absent"], ["half_day", "Half day"]];
const pages = {
  async today() {
    const [notices, duties, tt] = await Promise.all([api("GET", "/notices"), api("GET", "/duties"), api("GET", "/timetable")]);
    const [classes, leaves, att] = await Promise.all([api("GET", "/classes"), me.classTeacherOf ? api("GET", "/leaves?status=pending") : [], me.classTeacherOf ? api("GET", "/attendance?class=" + me.classTeacherOf) : null]);
    const day = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const task = (title, note, label, tabKey, done) => h("div", { class: "task" }, h("div", {}, h("b", {}, title), h("span", {}, note)), done ? h("span", { class: "pill sage" }, "Done") : h("button", { class: "btn", onclick: () => go(tabKey) }, label));
    return h("div", {}, pageHead("Hello, " + me.name.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "").split(" ")[0], day),
      duties.length ? h("div", { class: "card", style: "margin-bottom:16px" }, h("h3", { style: "margin-bottom:8px" }, "Cover duty"), duties.map((c) => h("div", { class: "task" }, h("div", {}, h("b", {}, `${fmtDate(c.date)}, period ${c.period}, class ${c.classKey}`), h("span", {}, "Covering for " + (c.absentName || "a colleague")))))) : false,
      tt.cells.some((c) => c.day === ((new Date().getDay() + 6) % 7) + 1) ? h("div", { class: "card", style: "margin-bottom:16px" }, h("h3", { style: "margin-bottom:8px" }, "Today's periods"), h("div", { class: "chips" }, tt.cells.filter((c) => c.day === ((new Date().getDay() + 6) % 7) + 1).sort((a, b) => a.period - b.period).map((c) => h("span", { class: "pill brand" }, `P${c.period} ${c.classKey} ${c.subject}`)))) : false,
      notices.some((n) => !n.read) ? h("div", { class: "card", style: "margin-bottom:16px" }, h("div", { class: "toolbar" }, h("h3", {}, "Notices"), h("div", { class: "sp" }), h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { await api("POST", "/notices/read"); render(); }) }, "Mark as read")), notices.filter((n) => !n.read).map((n) => h("div", { class: "task" }, h("div", {}, h("b", {}, n.title), h("span", {}, n.body))))) : false,
      h("div", { class: "tasks" },
        me.classTeacherOf && task("Attendance for " + me.classTeacherOf, att.marked ? "Today’s attendance is saved." : "Not marked yet today.", "Mark attendance", "attendance", att.marked),
        me.classTeacherOf && task("Leave requests", leaves.length ? leaves.length + " waiting for your decision" : "Nothing waiting.", "Review", "leaves", !leaves.length),
        task("Homework", "Post homework or a note for your classes.", "Post homework", "homework", false)),
      h("div", { class: "card flush", style: "margin-top:20px" }, h("div", { class: "toolbar" }, h("h3", {}, "Your classes"), h("div", { class: "sp" }), me.subject && h("span", { class: "pill brand" }, me.subject), ...(me.titles || []).map((t) => h("span", { class: "pill" }, t))),
        tableOf(["Class", "Students", "Role"], classes.map((c) => h("tr", {}, h("td", {}, c.class), h("td", {}, c.students), h("td", {}, c.classTeacher ? h("span", { class: "pill sage" }, "Class teacher") : h("span", { class: "mute" }, "Subject teacher")))), "No classes have been assigned to you yet. Ask the school office.")));
  },

  async attendance() {
    if (!me.classTeacherOf) return h("div", {}, pageHead("Attendance"), h("div", { class: "card empty" }, "Attendance is taken by each class teacher."));
    let date = todayStr();
    const body = h("div", {}), dateInput = h("input", { type: "date", value: date, max: todayStr(), min: todayStr(-2), style: "width:auto", onchange: (e) => { date = e.target.value || todayStr(); load(); } });
    async function load() {
      body.replaceChildren(skeleton());
      const d = await api("GET", `/attendance?class=${encodeURIComponent(me.classTeacherOf)}&date=${date}`);
      const state = new Map(d.rows.map((r) => [r.id, r.status || "present"]));
      const dirty = () => d.rows.some((r) => r.status !== state.get(r.id));
      const counts = h("div", { class: "summary" }), saveBtn = h("button", { class: "btn" }, d.marked ? "Save changes" : "Save attendance");
      const refresh = () => {
        const n = (s) => [...state.values()].filter((v) => v === s).length;
        counts.replaceChildren(h("span", { class: "pill sage" }, n("present") + " present"), h("span", { class: "pill red" }, n("absent") + " absent"), h("span", { class: "pill gold" }, n("half_day") + " half day"));
        saveBtn.disabled = d.marked && !dirty();
      };
      const rows = d.rows.map((r) => {
        const seg = h("div", { class: "seg" });
        const draw = () => seg.replaceChildren(...STATUS.map(([k, label]) => h("button", { class: (state.get(r.id) === k ? "on " : "") + k, disabled: r.locked, onclick: () => { state.set(r.id, k); draw(); refresh(); } }, label)));
        draw();
        return h("tr", {}, h("td", {}, r.rollNo), h("td", {}, h("div", { class: "person" }, h("div", { class: "av" }, initials(r.name)), r.name)), h("td", {}, seg, r.locked && h("div", { class: "hint" }, "Locked. The school office can change this.")));
      });
      saveBtn.addEventListener("click", () => guarded(async () => {
        saveBtn.disabled = true;
        try { const r = await api("POST", "/attendance", { class: d.class, date, records: d.rows.map((x) => ({ studentId: x.id, status: state.get(x.id) })) }); toast(`Saved for ${plural(r.saved, "student")}`); await load(); }
        catch (x) { saveBtn.disabled = false; throw x; }
      }));
      body.replaceChildren(h("div", { class: "card flush" },
        h("div", { class: "toolbar" }, counts, h("div", { class: "sp" }), h("button", { class: "btn ghost sm", onclick: () => { d.rows.forEach((r) => { if (!r.locked) state.set(r.id, "present"); }); load2(); } }, "Mark all present")),
        h("div", { class: "att" }, tableOf(["Roll", "Student", "Status"], rows, "There are no students in this class.")),
        h("div", { class: "savebar" }, h("span", { class: "mute" }, d.marked ? "Attendance saved for this day. You can change it for 48 hours." : "Everyone starts as present. Change only the students who are absent or half day."), saveBtn)));
      function load2() { load(); }
      refresh();
    }
    await load();
    return h("div", {}, pageHead("Attendance", "Class " + me.classTeacherOf, h("div", {}, dateInput)), body);
  },

  async meetings() {
    if (!me.classTeacherOf) return h("div", {}, pageHead("Parent meetings"), h("div", { class: "card empty" }, "Parents book meetings with the class teacher."));
    const box = h("div", { class: "stack" }, skeleton());
    const clock = (t) => { const [hh, mm] = t.split(":").map(Number); return `${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "am" : "pm"}`; };
    async function load() {
      const list = await api("GET", "/meetings");
      box.replaceChildren(tableOf(["Date", "Time", "Booked by", ""], list.map((m) => h("tr", {},
        h("td", {}, fmtDate(m.date)), h("td", {}, `${clock(m.start)} to ${clock(m.end)}`),
        h("td", {}, m.student ? h("div", {}, h("b", {}, m.student.name), m.note && h("div", { class: "mute" }, m.note)) : h("span", { class: "pill" }, "Open")),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { if (m.student && !confirm(`${m.student.name}'s family booked this time. Remove it anyway? Please tell them yourself.`)) return; await api("DELETE", "/meetings/" + m.id); toast("Removed"); await load(); }) }, "Remove"))))), "No meeting times yet. Add the times you are free and parents can book them."));
    }
    const date = h("input", { type: "date", required: true }), from = h("input", { type: "time", value: "14:00", required: true }), to = h("input", { type: "time", value: "15:00", required: true });
    const minutes = h("select", {}, ["10", "15", "20", "30"].map((x) => h("option", { value: x }, x + " minutes"))); minutes.value = "15";
    const err = h("div", { class: "err" });
    const form = h("form", { class: "card", onsubmit: async (e) => { e.preventDefault(); err.textContent = ""; try { const r = await api("POST", "/meetings", { date: date.value, from: from.value, to: to.value, minutes: Number(minutes.value) }); toast(`Added ${r.added} meeting ${r.added === 1 ? "time" : "times"}`); await load(); } catch (x) { err.textContent = x.message; } } },
      h("h3", {}, "Add meeting times"), h("div", { class: "slotform" }, ...[["Date", date], ["From", from], ["To", to], ["Each meeting", minutes]].map(([l, el]) => h("div", {}, h("label", {}, l), el)), h("button", { class: "btn" }, "Add")), err);
    load().catch((x) => box.replaceChildren(h("div", { class: "err" }, x.message)));
    return h("div", {}, pageHead("Parent meetings", "Times parents of class " + me.classTeacherOf + " can book with you"), form, h("div", { class: "card flush", style: "margin-top:20px" }, box));
  },

  async gatepasses() {
    if (!me.classTeacherOf) return h("div", {}, pageHead("Gate passes"), h("div", { class: "card empty" }, "Gate pass requests go to each class teacher."));
    let status = "pending";
    const box = h("div", { class: "stack" });
    const PILL = { pending: ["gold", "Waiting"], approved: ["sage", "Approved"], declined: ["red", "Declined"], cancelled: ["", "Cancelled"], collected: ["brand", "Collected"] };
    async function load() {
      box.replaceChildren(skeleton());
      const list = await api("GET", "/gatepasses?status=" + status);
      box.replaceChildren(tableOf(["Student", "When", "Collected by", ""], list.map((p) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: "av" }, initials(p.student ? p.student.name : "?")), h("div", {}, p.student ? p.student.name : "Unknown", h("small", {}, p.reason)))),
        h("td", {}, fmtDate(p.date), h("div", { class: "mute" }, p.time)),
        h("td", {}, p.pickupBy, h("div", { class: "mute" }, p.relation)),
        h("td", {}, p.status === "pending"
          ? h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => decide(p, "declined") }, "Decline"), h("button", { class: "btn sm", onclick: () => decide(p, "approved") }, "Approve"))
          : h("span", { class: "pill " + PILL[p.status][0] }, PILL[p.status][1])))), status === "pending" ? "No gate pass requests are waiting." : "No gate passes yet."));
    }
    const decide = (p, s) => guarded(async () => { await api("PATCH", "/gatepasses/" + p.id, { status: s }); toast(s === "approved" ? "Approved" : "Declined"); await load(); });
    const filter = h("select", { style: "width:auto", onchange: (e) => { status = e.target.value; load(); } }, h("option", { value: "pending" }, "Waiting for me"), h("option", { value: "all" }, "All requests"));
    await load();
    return h("div", {}, pageHead("Gate passes", "Early pickup requests for class " + me.classTeacherOf, filter), h("div", { class: "card flush" }, box));
  },

  async leaves() {
    if (!me.classTeacherOf) return h("div", {}, pageHead("Leave requests"), h("div", { class: "card empty" }, "Leave requests go to each class teacher."));
    let status = "pending";
    const box = h("div", {});
    async function load() {
      box.replaceChildren(skeleton());
      const list = await api("GET", "/leaves?status=" + status);
      box.replaceChildren(tableOf(["Student", "Dates", "Reason", status === "pending" ? "" : "Decision"], list.map((l) => h("tr", {},
        h("td", {}, h("div", { class: "person" }, h("div", { class: "av" }, initials(l.student.name)), h("div", {}, l.student.name, h("small", {}, "Adm. " + l.student.admissionNo)))),
        h("td", {}, fmtDate(l.from), l.to && l.to !== l.from ? " to " + fmtDate(l.to) : ""),
        h("td", {}, l.reason, l.note && h("div", { class: "mute" }, l.note)),
        h("td", {}, l.status === "pending"
          ? h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => decide(l, "declined") }, "Decline"), h("button", { class: "btn sm", onclick: () => decide(l, "approved") }, "Approve"))
          : h("span", { class: "pill " + (l.status === "approved" ? "sage" : "red") }, l.status === "approved" ? "Approved" : "Declined")))), status === "pending" ? "No leave requests are waiting." : "No leave requests yet."));
    }
    const decide = (l, s) => guarded(async () => { await api("PATCH", "/leaves/" + l.id, { status: s }); toast(s === "approved" ? "Approved" : "Declined"); await load(); });
    const filter = h("select", { style: "width:auto", onchange: (e) => { status = e.target.value; load(); } }, h("option", { value: "pending" }, "Waiting for me"), h("option", { value: "all" }, "All requests"));
    await load();
    return h("div", {}, pageHead("Leave requests", "Requests from parents of class " + me.classTeacherOf, filter), h("div", { class: "card flush" }, box));
  },

  async timetable() {
    const d = await api("GET", "/timetable");
    const clock = (t) => { const [hh, mm] = t.split(":").map(Number); return `${hh % 12 || 12}:${String(mm).padStart(2, "0")}`; };
    const BREAK_AFTER = { 2: "Break 9:35 to 9:45", 6: "Lunch 12:25 to 12:55", 8: "Break 2:15 to 2:20" };
    const top = d.cells.some((c) => c.period === d.config.special) ? d.config.special : d.config.periods;
    const rows = [];
    for (let p = 1; p <= top; p++) {
      const t = d.config.times && d.config.times[p - 1];
      rows.push(h("tr", {}, h("th", { class: "per" }, p === d.config.special ? "Special" : "P" + p, h("small", {}, t ? `${clock(t[0])} to ${clock(t[1])}` : "")), ...Array.from({ length: d.config.days }, (_, i) => {
        const here = d.cells.filter((c) => c.day === i + 1 && c.period === p);
        return h("td", { class: "tt" }, h("div", { class: "ttcell" + (here.length ? " set" : "") }, here.length ? here.map((c) => h("div", {}, h("b", {}, c.classKey), h("span", {}, c.subject))) : h("span", { class: "plus" }, "")));
      })));
      if (BREAK_AFTER[p] && p < top) rows.push(h("tr", { class: "ttbreak" }, h("td", { colspan: d.config.days + 1 }, BREAK_AFTER[p])));
    }
    return h("div", {}, pageHead("My timetable", d.cells.length ? d.cells.length + " periods a week" : "The office has not entered your timetable yet."),
      h("div", { class: "card flush", style: "overflow:auto" }, h("table", { class: "table ttable" }, h("thead", {}, h("tr", {}, h("th", {}, ""), ...DAYS.slice(0, d.config.days).map((x) => h("th", {}, x)))), h("tbody", {}, rows))));
  },

  async myleave() {
    const box = h("div", {});
    async function load() {
      const [mine, inbox] = await Promise.all([api("GET", "/my-leaves"), me.hod ? api("GET", "/staff-leaves?status=pending") : []]);
      const pill = { pending: "gold", approved: "sage", declined: "red" };
      const decide = (l, s) => guarded(async () => { await api("PATCH", "/staff-leaves/" + l.id, { status: s }); toast(s === "approved" ? "Approved. Section heads were told." : "Declined"); load(); });
      box.replaceChildren(
        inbox.length || me.hod ? h("div", { class: "card flush", style: "margin-bottom:20px" }, h("div", { class: "toolbar" }, h("h3", {}, "Waiting for your decision")),
          tableOf(["Teacher", "Dates", "Reason", ""], inbox.map((l) => h("tr", {}, h("td", {}, l.staff.name, h("small", { class: "mute", style: "display:block" }, l.staff.department)), h("td", {}, fmtDate(l.from), l.to !== l.from ? " to " + fmtDate(l.to) : ""), h("td", {}, l.reason),
            h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn ghost sm", onclick: () => decide(l, "declined") }, "Decline"), h("button", { class: "btn sm", onclick: () => decide(l, "approved") }, "Approve"))))), "No requests are waiting.")) : false,
        h("div", { class: "card flush" }, h("div", { class: "toolbar" }, h("h3", {}, "My leave")),
          tableOf(["Dates", "Reason", "Status", ""], mine.map((l) => h("tr", {}, h("td", {}, fmtDate(l.from), l.to !== l.from ? " to " + fmtDate(l.to) : ""), h("td", {}, l.reason), h("td", {}, h("span", { class: "pill " + pill[l.status] }, l.status), l.decidedBy ? h("small", { class: "mute", style: "display:block" }, l.decidedBy) : false),
            h("td", {}, l.status === "pending" ? h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { await api("DELETE", "/my-leaves/" + l.id); toast("Withdrawn"); load(); }) }, "Withdraw") : false))), "You have not asked for leave.")));
    }
    const apply = () => formDialog("Ask for leave", [{ key: "from", label: "First day", type: "date", min: todayStr(), value: todayStr(1), full: true }, { key: "to", label: "Last day", type: "date", min: todayStr(), value: todayStr(1), full: true }, { key: "reason", label: "Reason", full: true, max: 200 }],
      async (v) => { const r = await api("POST", "/my-leaves", v); toast(r.approver === "admin" ? "Sent to the Vice Principal's office" : "Sent to your HoD"); load(); }, "Send request");
    await load();
    return h("div", {}, pageHead("Leave", "Your leave goes to your Head of Department. If you are the HoD, or your department has none, it goes to the Vice Principal's office.", h("button", { class: "btn", onclick: apply }, icon("plus"), "Ask for leave")), box);
  },

  async cover() {
    let date = todayStr();
    const box = h("div", {});
    async function load() {
      box.replaceChildren(skeleton());
      const b = await api("GET", "/cover?date=" + date);
      if (b.closed) return box.replaceChildren(h("div", { class: "card empty" }, "No classes on this day."));
      box.replaceChildren(b.slots.length ? h("div", { class: "card flush" }, tableOf(["Period", "Class", "Subject", "Absent teacher", "Covered by"], b.slots.map((s) => h("tr", {},
        h("td", {}, "P" + s.period), h("td", {}, s.classKey), h("td", {}, s.subject), h("td", {}, s.absent.name),
        h("td", {}, s.cover ? h("div", { class: "acts", style: "justify-content:flex-start" }, h("span", { class: "pill sage" }, s.cover.name), h("button", { class: "btn ghost sm", onclick: () => guarded(async () => { await api("DELETE", "/cover/" + s.cover.id); load(); }) }, "Change"))
          : h("select", { onchange: (e) => guarded(async () => { if (!e.target.value) return; await api("POST", "/cover", { date, period: s.period, classKey: s.classKey, absentStaffId: s.absent.id, staffId: e.target.value }); toast("Substitute assigned and told"); load(); }) }, h("option", { value: "" }, `Choose (${(b.free[s.period] || []).length} free)`), (b.free[s.period] || []).map((f) => h("option", { value: f.id }, `${f.name} (${f.department})`)))))), "")) : h("div", { class: "card empty" }, "No teacher in your section is on approved leave with classes on this day."));
    }
    await load();
    return h("div", {}, pageHead("Cover", "Periods of teachers on leave in your classes. Pick a free teacher for each period; they are told straight away. Robotics and Library are not covered.",
      h("input", { type: "date", value: date, style: "width:auto", onchange: (e) => { date = e.target.value; load(); } })), box);
  },

  async homework() {
    const [list, classes] = await Promise.all([api("GET", "/homework"), api("GET", "/classes")]);
    const add = () => formDialog("Post homework", [
      { key: "class", label: "Class", type: "select", options: classes.map((c) => c.class) }, { key: "kind", label: "Type", type: "select", options: [{ value: "homework", label: "Homework" }, { value: "project", label: "Project" }, { value: "note", label: "Note" }] },
      { key: "title", label: "Title", full: true, max: 100 }, { key: "details", label: "Details (optional)", type: "textarea", full: true, max: 500 },
      { key: "attachment", label: "Attach a worksheet (optional)", type: "file", hint: "PDF, image, Word, Excel or PowerPoint, up to 8 MB" },
      { key: "due", label: "Due date", type: "date", value: todayStr(1), min: todayStr(), full: true },
    ], async (v) => { await api("POST", "/homework", v); toast("Posted. Parents can see it now."); render(); });
    const del = (hw) => guarded(async () => { await api("DELETE", "/homework/" + hw.id); toast("Deleted"); render(); });
    return h("div", {}, pageHead("Homework", me.subject ? "Posted as " + me.subject : null, h("button", { class: "btn", disabled: !classes.length, onclick: add }, icon("plus"), "Post homework")),
      h("div", { class: "card flush" }, tableOf(["Class", "Title", "Type", "Due", ""], list.map((x) => h("tr", {},
        h("td", {}, x.class), h("td", {}, x.title, x.details && h("div", { class: "mute" }, x.details), x.attachment && h("div", {}, h("a", { href: x.attachment.url, target: "_blank", rel: "noopener" }, x.attachment.name))), h("td", {}, h("span", { class: "pill" }, x.kind || "homework")), h("td", {}, fmtDate(x.due)),
        h("td", {}, h("div", { class: "acts" }, h("button", { class: "btn danger sm", onclick: () => del(x) }, "Delete"))))), "You haven’t posted anything yet.")));
  },

  async marks() {
    if (!me.subject || !me.classes.length) return h("div", {}, pageHead("Marks"), h("div", { class: "card empty" }, "Marks are entered by subject teachers for the classes they teach. No classes have been assigned to you yet."));
    let cls = me.classes[0];
    const box = h("div", {}), dl = h("datalist", { id: "exams" }), exam = h("input", { list: "exams", placeholder: "Exam, e.g. PA-1", maxlength: 30, style: "width:190px" }), maxIn = h("input", { type: "number", min: 1, max: 1000, placeholder: "Out of", style: "width:110px" });
    const sel = h("select", { style: "width:auto", onchange: (e) => { cls = e.target.value; maxIn.value = ""; load(); } }, me.classes.map((c) => h("option", { value: c }, "Class " + c)));
    async function load() {
      const term = exam.value.trim();
      box.replaceChildren(skeleton());
      const d = await api("GET", `/marks?class=${encodeURIComponent(cls)}&term=${encodeURIComponent(term)}`);
      dl.replaceChildren(...[...new Set(["PA-1", "PA-2", "Half Yearly", "PA-3", "Annual", ...d.terms])].map((x) => h("option", { value: x })));
      if (d.max && !maxIn.value) maxIn.value = d.max;
      if (!term) { box.replaceChildren(h("div", { class: "card empty" }, "Choose or type the exam name above to enter marks.")); return; }
      const vals = new Map(d.rows.map((r) => [r.id, r.marks == null ? "" : String(r.marks)]));
      const count = h("span", { class: "mute" }), saveBtn = h("button", { class: "btn" }, "Save marks");
      const upd = () => { count.textContent = [...vals.values()].filter((v) => v !== "").length + " of " + vals.size + " entered. Leave a box empty for absent or not taken."; };
      const inputs = d.rows.map((r) => h("input", { class: "mk", type: "number", min: 0, step: "0.5", inputmode: "decimal", value: vals.get(r.id), "aria-label": "Marks for " + r.name, oninput: (e) => { vals.set(r.id, e.target.value); upd(); },
        onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); const n = inputs[inputs.indexOf(e.target) + 1]; if (n) n.focus(); } } }));
      saveBtn.addEventListener("click", () => guarded(async () => {
        const max = Number(maxIn.value);
        if (!max) throw new Error("Enter the maximum marks (Out of) first.");
        const records = d.rows.map((r) => ({ studentId: r.id, marks: vals.get(r.id) === "" ? null : Number(vals.get(r.id)) }));
        const over = d.rows.find((r, i) => records[i].marks != null && records[i].marks > max); if (over) throw new Error(over.name + ": marks can’t be more than " + max + ".");
        saveBtn.disabled = true;
        try { const r = await api("POST", "/marks", { class: cls, term, max, records }); toast(`Saved ${r.saved} marks. Parents can see them now.`); } finally { saveBtn.disabled = false; }
      }));
      box.replaceChildren(h("div", { class: "card flush" }, h("div", { class: "toolbar" }, h("span", { class: "pill brand" }, d.subject), count),
        tableOf(["Roll", "Student", "Marks"], d.rows.map((r, i) => h("tr", {}, h("td", {}, r.rollNo), h("td", {}, h("div", { class: "person" }, h("div", { class: "av" }, initials(r.name)), r.name)), h("td", {}, inputs[i]))), "No students in this class."),
        h("div", { class: "savebar" }, h("span", { class: "mute" }, "Marks go straight to parents. You can change them any time."), saveBtn)));
      upd();
    }
    exam.addEventListener("change", load);
    maxIn.addEventListener("change", () => {});
    await load();
    return h("div", {}, pageHead("Marks", "You enter marks for " + me.subject, sel, exam, maxIn, dl), box);
  },

  async classes() {
    const classes = await api("GET", "/classes");
    let cls = classes[0]?.class;
    const box = h("div", {});
    async function load() {
      box.replaceChildren(skeleton());
      const list = await api("GET", `/classes/${encodeURIComponent(cls)}/students`);
      box.replaceChildren(tableOf(["Roll", "Student", "Parent", "Mobile"], list.map((s) => h("tr", {}, h("td", {}, s.rollNo),
        h("td", {}, h("div", { class: "person" }, h("div", { class: "av" }, initials(s.name)), h("div", {}, s.name, h("small", {}, "Adm. " + s.admissionNo)))),
        h("td", {}, s.parent ? s.parent.name + " (" + s.parent.relation + ")" : h("span", { class: "mute" }, "None")), h("td", {}, s.parent ? h("a", { href: "tel:" + s.parent.phone }, s.parent.phone) : ""))), "No students in this class."));
    }
    if (!cls) return h("div", {}, pageHead("My classes"), h("div", { class: "card empty" }, "No classes have been assigned to you yet. Ask the school office."));
    const sel = h("select", { style: "width:auto", onchange: (e) => { cls = e.target.value; load(); } }, classes.map((c) => h("option", { value: c.class }, "Class " + c.class + (c.classTeacher ? " (class teacher)" : ""))));
    await load();
    return h("div", {}, pageHead("My classes", "Students and parent contacts", sel), h("div", { class: "card flush" }, box));
  },
};

/* ---------- shell ---------- */
async function render() {
  if (!token) { $app.replaceChildren(loginView()); return; }
  if (!me) { try { me = await api("GET", "/me"); } catch { return; } }
  if (me.mustChange) { $app.replaceChildren(passwordView(true)); return; }
  if (tab === "password") { $app.replaceChildren(passwordView(false)); return; }
  const items = [["today", "Today", "home"], ...(me.classTeacherOf ? [["attendance", "Attendance", "check"], ["leaves", "Leave requests", "mail"], ["gatepasses", "Gate passes", "key"], ["meetings", "Parent meetings", "people"]] : []), ["timetable", "Timetable", "table"], ["myleave", "Leave", "plane"], ...(me.sectionHead ? [["cover", "Cover", "swap"]] : []), ["homework", "Homework", "book"], ["marks", "Marks", "chart"], ["classes", "My classes", "users"]];
  const main = h("main", {}, skeleton());
  $app.replaceChildren(h("div", { class: "shell" }, h("nav", {}, brand(), h("button", { class: "menu", "aria-label": "Menu", onclick: (e) => e.currentTarget.closest("nav").classList.toggle("open") }, icon("menu")),
    h("div", { class: "grp" }, "Menu"), items.map(([k, label, ic]) => h("button", { class: "link" + (k === tab ? " on" : ""), onclick: () => go(k) }, icon(ic), label)), h("div", { class: "sp" }),
    h("div", { class: "who" }, h("b", {}, me.name), h("span", {}, me.email), h("div", { class: "tools" }, h("button", { class: "btn ghost sm", onclick: () => go("password") }, "Password"), h("button", { class: "btn ghost sm", onclick: signOut }, icon("out"), "Sign out")))), main));
  try { main.replaceChildren(await pages[tab]()); } catch (x) { if (token) main.replaceChildren(h("div", { class: "card err" }, x.message)); }
}
render();
