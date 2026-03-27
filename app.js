const STORAGE_KEY = "taskmanager_tasks";
const STATUSES = ["nová", "rozpracovaná", "urobená"];
const STATUS_META = {
  nová: { label: "🆕 Nová", color: "#4f8ef7" },
  rozpracovaná: { label: "🔄 Rozpracovaná", color: "#f7c94f" },
  urobená: { label: "✅ Urobená", color: "#4fcf82" },
};
const PRIORITY_META = {
  nízka: { color: "#6ee7b7" },
  stredná: { color: "#fbbf24" },
  vysoká: { color: "#f87171" },
};

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let editId = null;
let filterStatus = "všetky";

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }

// --- FORM ---
function toggleForm() {
  const p = document.getElementById("formPanel");
  const open = p.classList.contains("open");
  if (open) { closeForm(); } else { editId = null; clearForm(); document.getElementById("formTitle").textContent = "➕ Nová úloha"; p.classList.add("open"); }
}
function closeForm() { document.getElementById("formPanel").classList.remove("open"); editId = null; }
function clearForm() {
  ["fTitle","fDesc","fDate","fFrom","fTo"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("fPriority").value = "stredná";
  document.getElementById("fStatus").value = "nová";
}
function fillForm(t) {
  document.getElementById("fTitle").value = t.title;
  document.getElementById("fDesc").value = t.desc;
  document.getElementById("fDate").value = t.date;
  document.getElementById("fFrom").value = t.timeFrom;
  document.getElementById("fTo").value = t.timeTo;
  document.getElementById("fPriority").value = t.priority;
  document.getElementById("fStatus").value = t.status;
}
function submitForm() {
  const title = document.getElementById("fTitle").value.trim();
  if (!title) return alert("Zadaj názov úlohy!");
  const data = {
    title, desc: document.getElementById("fDesc").value,
    date: document.getElementById("fDate").value,
    timeFrom: document.getElementById("fFrom").value,
    timeTo: document.getElementById("fTo").value,
    priority: document.getElementById("fPriority").value,
    status: document.getElementById("fStatus").value,
  };
  if (editId !== null) {
    tasks = tasks.map(t => t.id === editId ? { ...t, ...data } : t);
    editId = null;
  } else {
    tasks.push({ ...data, id: Date.now() });
  }
  save(); closeForm(); render();
}

// --- TABS ---
function switchTab(name, el) {
  document.getElementById("tasksTab").style.display = name === "tasks" ? "block" : "none";
  document.getElementById("statsTab").style.display = name === "stats" ? "block" : "none";
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  el.classList.add("active");
  if (name === "stats") renderStats();
}

// --- TASKS ---
function cycleStatus(id) {
  tasks = tasks.map(t => { if (t.id !== id) return t; const i = STATUSES.indexOf(t.status); return { ...t, status: STATUSES[(i+1) % STATUSES.length] }; });
  save(); render();
}
function removeTask(id) { if (confirm("Zmazať úlohu?")) { tasks = tasks.filter(t => t.id !== id); save(); render(); } }
function startEdit(id) {
  const t = tasks.find(t => t.id === id);
  editId = id; fillForm(t);
  document.getElementById("formTitle").textContent = "✏️ Upraviť úlohu";
  document.getElementById("formPanel").classList.add("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function badge(text, color) {
  return `<span class="badge" style="background:${color}22;color:${color};border:1px solid ${color}55">${text}</span>`;
}

function renderFilters() {
  const counts = { všetky: tasks.length };
  STATUSES.forEach(s => counts[s] = tasks.filter(t => t.status === s).length);
  const items = ["všetky", ...STATUSES];
  document.getElementById("filters").innerHTML = items.map(s => {
    const label = s === "všetky" ? "Všetky" : STATUS_META[s].label;
    return `<button class="filter-btn ${filterStatus === s ? 'active' : ''}" onclick="setFilter('${s}')">${label}<span class="badge-count">${counts[s]}</span></button>`;
  }).join("");
}

function setFilter(s) { filterStatus = s; render(); }

function renderTasks() {
  const filtered = (filterStatus === "všetky" ? tasks : tasks.filter(t => t.status === filterStatus))
    .slice().sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  if (!filtered.length) { document.getElementById("taskList").innerHTML = `<div class="empty">Žiadne úlohy 🎉</div>`; return; }
  document.getElementById("taskList").innerHTML = filtered.map(t => `
    <div class="card ${t.status === 'urobená' ? 'done' : ''}">
      <div class="card-row">
        <span class="card-title">${t.title}</span>
        ${badge(STATUS_META[t.status].label, STATUS_META[t.status].color)}
        ${badge(t.priority, PRIORITY_META[t.priority].color)}
      </div>
      ${t.desc ? `<div class="card-desc">${t.desc}</div>` : ""}
      <div class="card-meta">
        ${t.date ? `<span>📅 ${t.date}</span>` : ""}
        ${t.timeFrom ? `<span>⏰ ${t.timeFrom}${t.timeTo ? " – " + t.timeTo : ""}</span>` : ""}
      </div>
      <div class="card-actions">
        <button class="btn btn-ghost" onclick="cycleStatus(${t.id})">🔁 Zmeniť stav</button>
        <button class="btn btn-ghost" onclick="startEdit(${t.id})">✏️ Upraviť</button>
        <button class="btn btn-danger" onclick="removeTask(${t.id})">🗑 Zmazať</button>
      </div>
    </div>
  `).join("");
}

function render() { renderFilters(); renderTasks(); }

// --- STATS ---
function renderStats() {
  const total = tasks.length;
  const byStatus = { nová: 0, rozpracovaná: 0, urobená: 0 };
  const byPriority = { nízka: 0, stredná: 0, vysoká: 0 };
  tasks.forEach(t => { byStatus[t.status]++; byPriority[t.priority]++; });
  const pct = total ? Math.round((byStatus.urobená / total) * 100) : 0;

  const statusRows = STATUSES.map(s => `
    <div class="stat-row">
      <div class="stat-row-header"><span>${STATUS_META[s].label}</span><span style="color:${STATUS_META[s].color};font-weight:700">${byStatus[s]}</span></div>
      <div class="progress-bg"><div class="progress-bar" style="width:${total ? (byStatus[s]/total*100) : 0}%;background:${STATUS_META[s].color}"></div></div>
    </div>`).join("");

  const priorityRows = ["nízka","stredná","vysoká"].map(p => `
    <div class="stat-row">
      <div class="stat-row-header"><span>${p}</span><span style="color:${PRIORITY_META[p].color};font-weight:700">${byPriority[p]}</span></div>
      <div class="progress-bg"><div class="progress-bar" style="width:${total ? (byPriority[p]/total*100) : 0}%;background:${PRIORITY_META[p].color}"></div></div>
    </div>`).join("");

  document.getElementById("statsTab").innerHTML = `
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-num" style="color:#a78bfa">${total}</div><div class="stat-label">Celkom úloh</div></div>
      <div class="stat-card"><div class="stat-num" style="color:#4fcf82">${pct}%</div><div class="stat-label">Dokončených</div><div class="progress-bg"><div class="progress-bar" style="width:${pct}%;background:#4fcf82"></div></div></div>
    </div>
    <div class="stat-section"><div class="stat-section-title">Podľa stavu</div>${statusRows}</div>
    <div class="stat-section"><div class="stat-section-title">Podľa priority</div>${priorityRows}</div>
  `;
}

// --- SERVICE WORKER ---
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

render();
