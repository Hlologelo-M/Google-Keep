// ── CONSTANTS ──
const COLORS = [
  "",
  "yellow",
  "green",
  "blue",
  "pink",
  "purple",
  "orange",
  "teal",
];
const COLOR_HEX = {
  "": "#fff",
  yellow: "#fff9db",
  green: "#e6f4ea",
  blue: "#e3f0ff",
  pink: "#fce4ec",
  purple: "#f3e5f5",
  orange: "#fff0e6",
  teal: "#e0f7fa",
};
const STORAGE_KEY = "notekeep_notes_v1";

// ── STATE ──
let notes = [];
let currentFilter = "all";
let currentColorFilter = "";
let currentView = "grid";
let editingId = null;
let composeColor = "";
let searchQuery = "";

// ── STORAGE ──
function loadNotes() {
  try {
    notes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    notes = [];
  }
}
function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

// ── HELPERS ──
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.getElementById("toastContainer").appendChild(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 300);
  }, 2200);
}

// ── FILTERING ──
function getFilteredNotes() {
  return notes.filter((n) => {
    // Filter by main nav
    if (currentFilter === "all" && (n.archived || n.trash)) return false;
    if (currentFilter === "pinned" && (!n.pinned || n.archived || n.trash))
      return false;
    if (currentFilter === "archived" && (!n.archived || n.trash)) return false;
    if (currentFilter === "trash" && !n.trash) return false;
    // Color filter
    if (currentColorFilter && n.color !== currentColorFilter) return false;
    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        (n.title || "").toLowerCase().includes(q) ||
        (n.body || "").toLowerCase().includes(q)
      );
    }
    return true;
  });
}

// ── RENDER ──
function render() {
  updateCounts();
  const container = document.getElementById("notesContainer");
  const filtered = getFilteredNotes();

  // Group pinned vs rest
  let pinned = [],
    rest = [];
  if (currentFilter === "all" && !searchQuery) {
    pinned = filtered.filter((n) => n.pinned);
    rest = filtered.filter((n) => !n.pinned);
  } else {
    rest = filtered;
  }

  let html = "";

  if (pinned.length > 0) {
    html += `<div class="section-header"><span class="section-title">Pinned</span><div class="section-line"></div></div>`;
    html += `<div class="notes-grid ${currentView === "list" ? "list-view" : ""}">`;
    pinned.forEach((n) => {
      html += renderCard(n);
    });
    html += "</div>";
    if (rest.length > 0) {
      html += `<div class="section-header" style="margin-top:24px"><span class="section-title">Others</span><div class="section-line"></div></div>`;
    }
  }

  if (rest.length > 0) {
    html += `<div class="notes-grid ${currentView === "list" ? "list-view" : ""}">`;
    rest.forEach((n) => {
      html += renderCard(n);
    });
    html += "</div>";
  }

  if (filtered.length === 0) {
    const icons = {
      all: "lightbulb",
      pinned: "push_pin",
      archived: "archive",
      trash: "delete",
    };
    const msgs = {
      all: "Notes that you add appear here",
      pinned: "Your pinned notes appear here",
      archived: "Your archived notes appear here",
      trash: "No notes in Recycle Bin",
    };
    html = `<div class="empty-state">
      <span class="material-icons-round">${icons[currentFilter] || "search"}</span>
      <p>${searchQuery ? "No notes match your search." : msgs[currentFilter]}</p>
    </div>`;
  }

  container.innerHTML = html;

  // Show/hide compose
  const composeCard = document.getElementById("composeCard");
  composeCard.style.display =
    currentFilter === "all" && !searchQuery ? "" : "none";

  // Empty trash btn
  const trashNotes = notes.filter((n) => n.trash);
  document.getElementById("emptyTrashBtn").style.display =
    currentFilter === "trash" && trashNotes.length > 0 ? "flex" : "none";
}

function renderCard(n) {
  const hasOverflow = (n.body || "").length > 300;
  return `<div class="note-card${n.pinned ? " pinned" : ""}" data-id="${n.id}" data-color="${n.color || ""}" onclick="openEdit('${n.id}')">
    ${n.pinned ? `<span class="material-icons-round pin-indicator">push_pin</span>` : ""}
    ${n.title ? `<div class="note-title">${escHtml(n.title)}</div>` : ""}
    ${n.body ? `<div class="note-body${hasOverflow ? " overflow" : ""}">${escHtml(n.body)}</div>` : ""}
    <div class="note-footer">
      <span class="note-date">${formatDate(n.updatedAt || n.createdAt)}</span>
    </div>
    <div class="note-actions" onclick="event.stopPropagation()">
      ${
        !n.trash
          ? `
        <button class="note-action-btn pin-btn${n.pinned ? " pinned" : ""}" onclick="togglePin('${n.id}')" title="${n.pinned ? "Unpin" : "Pin"}">
          <span class="material-icons-round">push_pin</span>
        </button>
        <button class="note-action-btn" onclick="toggleArchive('${n.id}')" title="${n.archived ? "Unarchive" : "Archive"}">
          <span class="material-icons-round">${n.archived ? "unarchive" : "archive"}</span>
        </button>
      `
          : `
        <button class="note-action-btn" onclick="restoreNote('${n.id}')" title="Restore">
          <span class="material-icons-round">restore_from_trash</span>
        </button>
      `
      }
      <button class="note-action-btn danger" onclick="deleteNote('${n.id}')" title="${n.trash ? "Delete forever" : "Trash"}">
        <span class="material-icons-round">${n.trash ? "delete_forever" : "delete"}</span>
      </button>
    </div>
  </div>`;
}

function escHtml(str) {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateCounts() {
  document.getElementById("countAll").textContent = notes.filter(
    (n) => !n.archived && !n.trash,
  ).length;
  document.getElementById("countPinned").textContent = notes.filter(
    (n) => n.pinned && !n.archived && !n.trash,
  ).length;
  document.getElementById("countArchived").textContent = notes.filter(
    (n) => n.archived && !n.trash,
  ).length;
  document.getElementById("countTrash").textContent = notes.filter(
    (n) => n.trash,
  ).length;
}

// ── COLOR PICKER BUILDER ──
function buildPicker(containerId, onPick, selectedColor = "") {
  const el = document.getElementById(containerId);
  el.innerHTML = COLORS.map(
    (c) => `
    <div class="cp-dot${c === selectedColor ? " selected" : ""}"
      data-color="${c}"
      style="background:${c ? COLOR_HEX[c] : "#fff"}; border-color: ${c ? "transparent" : "#ccc"};"
      title="${c || "Default"}"
      onclick="handlePickerClick('${containerId}', '${c}')">
    </div>`,
  ).join("");
}

function handlePickerClick(containerId, color) {
  // Update visual
  document.querySelectorAll(`#${containerId} .cp-dot`).forEach((d) => {
    d.classList.toggle("selected", d.dataset.color === color);
  });
  if (containerId === "composePicker") {
    composeColor = color;
    document.getElementById("composeCard").style.background = color
      ? COLOR_HEX[color]
      : "";
  }
  if (containerId === "modalPicker" && editingId) {
    const note = notes.find((n) => n.id === editingId);
    if (note) {
      note.color = color;
    }
    document.getElementById("modal").style.background = color
      ? COLOR_HEX[color]
      : "";
  }
}

// ── COMPOSE ──
document.getElementById("composeCard").addEventListener("click", function (e) {
  if (!this.classList.contains("open")) {
    this.classList.add("open");
    document.getElementById("composeBody").focus();
    buildPicker("composePicker", null, composeColor);
  }
});

document.getElementById("closeCompose").addEventListener("click", saveCompose);

function saveCompose() {
  const title = document.getElementById("composeTitle").value.trim();
  const body = document.getElementById("composeBody").value.trim();
  if (title || body) {
    const note = {
      id: uid(),
      title,
      body,
      color: composeColor,
      pinned: false,
      archived: false,
      trash: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    notes.unshift(note);
    saveNotes();
    render();
    toast("Note saved");
  }
  // Reset
  document.getElementById("composeTitle").value = "";
  document.getElementById("composeBody").value = "";
  composeColor = "";
  document.getElementById("composeCard").classList.remove("open");
  document.getElementById("composeCard").style.background = "";
}

// ── EDIT MODAL ──
function openEdit(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;
  if (note.trash) return; // no editing trash
  editingId = id;
  document.getElementById("modalTitle").value = note.title || "";
  document.getElementById("modalBody").value = note.body || "";
  document.getElementById("modal").style.background = note.color
    ? COLOR_HEX[note.color]
    : "";
  buildPicker("modalPicker", null, note.color || "");
  document.getElementById("modalOverlay").classList.add("open");
  document.getElementById("modalTitle").focus();
}

document.getElementById("modalSave").addEventListener("click", () => {
  if (!editingId) return;
  const note = notes.find((n) => n.id === editingId);
  if (note) {
    note.title = document.getElementById("modalTitle").value.trim();
    note.body = document.getElementById("modalBody").value.trim();
    note.updatedAt = Date.now();
    saveNotes();
    render();
    toast("Note updated");
  }
  closeModal();
});

document.getElementById("modalCancel").addEventListener("click", closeModal);
document.getElementById("modalOverlay").addEventListener("click", function (e) {
  if (e.target === this) {
    // auto-save on outside click
    document.getElementById("modalSave").click();
  }
});

function closeModal() {
  editingId = null;
  document.getElementById("modalOverlay").classList.remove("open");
  document.getElementById("modal").style.background = "";
}

// ── NOTE ACTIONS ──
function togglePin(id) {
  const n = notes.find((n) => n.id === id);
  if (n) {
    n.pinned = !n.pinned;
    n.updatedAt = Date.now();
    saveNotes();
    render();
    toast(n.pinned ? "Note pinned" : "Note unpinned");
  }
}
function toggleArchive(id) {
  const n = notes.find((n) => n.id === id);
  if (n) {
    n.archived = !n.archived;
    n.updatedAt = Date.now();
    saveNotes();
    render();
    toast(n.archived ? "Note archived" : "Note unarchived");
  }
}
function deleteNote(id) {
  const n = notes.find((n) => n.id === id);
  if (!n) return;
  if (n.trash) {
    notes = notes.filter((x) => x.id !== id);
    toast("Note permanently deleted");
  } else {
    n.trash = true;
    n.pinned = false;
    n.archived = false;
    toast("Note moved to trash");
  }
  saveNotes();
  render();
}
function restoreNote(id) {
  const n = notes.find((n) => n.id === id);
  if (n) {
    n.trash = false;
    n.updatedAt = Date.now();
    saveNotes();
    render();
    toast("Note restored");
  }
}

document.getElementById("emptyTrashBtn").addEventListener("click", () => {
  if (!confirm("Permanently delete all notes in trash?")) return;
  notes = notes.filter((n) => !n.trash);
  saveNotes();
  render();
  toast("Trash emptied");
});

// ── NAV ──
document.querySelectorAll(".nav-item[data-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    document
      .querySelectorAll(".nav-item[data-filter]")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentColorFilter = "";
    document
      .querySelectorAll(".color-dot")
      .forEach((d) => d.classList.remove("selected"));
    document
      .querySelector('.color-dot[data-color=""]')
      ?.classList.add("selected");
    render();
    if (window.innerWidth <= 900) closeSidebar();
  });
});

// ── COLOR SIDEBAR FILTER ──
document.querySelectorAll("#colorFilters .color-dot").forEach((dot) => {
  dot.addEventListener("click", () => {
    currentColorFilter = dot.dataset.color;
    document
      .querySelectorAll("#colorFilters .color-dot")
      .forEach((d) => d.classList.remove("selected"));
    dot.classList.add("selected");
    render();
  });
});
// Default: select "all" dot
document
  .querySelector('#colorFilters .color-dot[data-color=""]')
  ?.classList.add("selected");

// ── SEARCH ──
document.getElementById("searchInput").addEventListener("input", function () {
  searchQuery = this.value.trim();
  render();
});

// ── VIEW TOGGLE ──
document.getElementById("gridBtn").addEventListener("click", () => {
  currentView = "grid";
  document.getElementById("gridBtn").classList.add("active");
  document.getElementById("listBtn").classList.remove("active");
  render();
});
document.getElementById("listBtn").addEventListener("click", () => {
  currentView = "list";
  document.getElementById("listBtn").classList.add("active");
  document.getElementById("gridBtn").classList.remove("active");
  render();
});

// ── SIDEBAR MOBILE ──
document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebarOverlay").classList.toggle("open");
});
document
  .getElementById("sidebarOverlay")
  .addEventListener("click", closeSidebar);
function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
}

// ── KEYBOARD SHORTCUTS ──
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (document.getElementById("modalOverlay").classList.contains("open")) {
      document.getElementById("modalSave").click();
    }
    if (document.getElementById("composeCard").classList.contains("open")) {
      saveCompose();
    }
  }
});

// ── INIT ──
loadNotes();
render();
