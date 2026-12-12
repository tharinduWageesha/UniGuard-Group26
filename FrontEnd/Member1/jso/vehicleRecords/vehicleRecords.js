/* ==========================================================
   JSO — VEHICLE RECORDS LOG (REAL-TIME DATABASE)
   Compact, paginated gate movement log backed by `gate_logs`.
   Defaults to showing the past 7 days of logs.
   ========================================================== */

const API_BASE = "/Uniguard/BackEnd/index.php";
const PAGE_SIZE = 10;

let recordsData = [];
let activeAction = "ALL";
let currentPage = 1;

async function loadVehicleRecords() {
  try {
    const res = await fetch(`${API_BASE}?action=get_gate_logs&verification_type=ALL_VEHICLES&all_history=1&limit=150`);
    const json = await res.json();

    if (res.ok && json.status === "success" && Array.isArray(json.data)) {
      recordsData = json.data.map(mapGateLogRow);
    } else {
      recordsData = [];
    }
  } catch (err) {
    console.error("Failed to load vehicle records from database:", err);
  }
  renderVehicleLogs();
}

function mapGateLogRow(row) {
  const vType = String(row.verification_type || "").toUpperCase();
  let category = "Registered Vehicle";
  let shortCategory = "Registered";
  if (vType.includes("NIGHT")) {
    category = "Night Pass Vehicle";
    shortCategory = "Night Pass";
  } else if (vType.includes("VISITOR")) {
    category = "Visitor Vehicle";
    shortCategory = "Visitor";
  }

  const rawAction = String(row.movement_type || row.action || "ENTRY").toUpperCase();
  const action = rawAction.includes("EXIT") || rawAction.includes("OUT") ? "Exit" : "Entry";

  let dateLabel = "Recent";
  let timeLabel = "--";
  let fullDt = row.created_at || "--";
  let timestampMs = 0;

  if (row.created_at) {
    const dt = new Date(String(row.created_at).replace(" ", "T"));
    if (!isNaN(dt.getTime())) {
      timestampMs = dt.getTime();
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      if (dt.toDateString() === today.toDateString()) {
        dateLabel = "Today";
      } else if (dt.toDateString() === yesterday.toDateString()) {
        dateLabel = "Yesterday";
      } else {
        dateLabel = dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      }

      timeLabel = dt.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
      fullDt = `${dateLabel} ${timeLabel}`;
    }
  }

  return {
    id: row.id,
    timestampMs: timestampMs,
    dateLabel: dateLabel,
    timeLabel: timeLabel,
    datetime: fullDt,
    plate: row.identifier || "--",
    owner: row.person_name || "Registered Holder",
    category: category,
    shortCategory: shortCategory,
    gate: row.gate_name || "Main Gate",
    action: action,
    officer: row.officer_name || ""
  };
}

window.setActionFilter = function(actionVal) {
  activeAction = actionVal || "ALL";
  currentPage = 1;
  document.querySelectorAll(".vr-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-action-tab") === activeAction);
  });
  renderVehicleLogs();
};

function updateStats(allMatchedWithoutAction) {
  const total = allMatchedWithoutAction.length;
  const entries = allMatchedWithoutAction.filter((r) => r.action === "Entry").length;
  const exits = allMatchedWithoutAction.filter((r) => r.action === "Exit").length;

  const totalEl = document.getElementById("statTotalLogs");
  const entriesEl = document.getElementById("statTotalEntries");
  const exitsEl = document.getElementById("statTotalExits");

  if (totalEl) totalEl.innerText = total;
  if (entriesEl) entriesEl.innerText = entries;
  if (exitsEl) exitsEl.innerText = exits;
}

function renderVehicleLogs() {
  const categoryValue = document.getElementById("categoryFilter")?.value || "ALL";
  const rangeValue = document.getElementById("dateRangeFilter")?.value || "7";
  const searchQuery = (document.getElementById("vehicleSearchInput")?.value || "").trim().toLowerCase();

  // Compute cutoff timestamp for past N days
  let cutoffMs = 0;
  if (rangeValue !== "ALL") {
    const days = parseInt(rangeValue, 10) || 7;
    const cutoffDate = new Date();
    cutoffDate.setHours(0, 0, 0, 0);
    cutoffDate.setDate(cutoffDate.getDate() - (days - 1));
    cutoffMs = cutoffDate.getTime();
  }

  const resetBtn = document.getElementById("resetFiltersBtn");
  if (resetBtn) {
    const hasFilters = activeAction !== "ALL" || categoryValue !== "ALL" || rangeValue !== "7" || searchQuery !== "";
    resetBtn.style.display = hasFilters ? "inline-block" : "none";
  }

  const baseFiltered = recordsData.filter((item) => {
    const matchesDate = cutoffMs === 0 || (item.timestampMs && item.timestampMs >= cutoffMs);
    const matchesCategory = categoryValue === "ALL" || item.category === categoryValue;
    const matchesSearch =
      !searchQuery ||
      item.plate.toLowerCase().includes(searchQuery) ||
      item.owner.toLowerCase().includes(searchQuery) ||
      item.gate.toLowerCase().includes(searchQuery) ||
      item.category.toLowerCase().includes(searchQuery) ||
      item.datetime.toLowerCase().includes(searchQuery);
    return matchesDate && matchesCategory && matchesSearch;
  });

  updateStats(baseFiltered);

  const filtered = baseFiltered.filter(
    (item) => activeAction === "ALL" || item.action === activeAction
  );

  const listEl = document.getElementById("vehicleLogList");
  const pagerEl = document.getElementById("vrPagination");
  if (!listEl) return;

  if (filtered.length === 0) {
    const rangeLabel = rangeValue === "ALL" ? "the selected filters" : `the past ${rangeValue} ${rangeValue === "1" ? "day" : "days"}`;
    listEl.innerHTML = `<div class="vr-empty">No vehicle movements recorded in ${rangeLabel}.</div>`;
    if (pagerEl) pagerEl.style.display = "none";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageSlice = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  let lastDate = null;
  const htmlParts = [];

  pageSlice.forEach((row) => {
    if (row.dateLabel !== lastDate) {
      lastDate = row.dateLabel;
      htmlParts.push(`<div class="vr-date-group">${escapeHtml(row.dateLabel)}</div>`);
    }

    const isEntry = row.action === "Entry";
    const dirClass = isEntry ? "entry" : "exit";

    htmlParts.push(`
      <div class="vr-row">
        <span class="vr-dir-icon ${dirClass}" title="${escapeHtml(row.action)}">
          <i class="fa-solid ${isEntry ? "fa-arrow-right-to-bracket" : "fa-arrow-right-from-bracket"}"></i>
        </span>
        <span class="vr-plate">${escapeHtml(row.plate)}</span>
        <div class="vr-details">
          <span class="vr-owner">${escapeHtml(row.owner)}</span>
          <span class="vr-meta">${escapeHtml(row.shortCategory)} &middot; ${escapeHtml(row.gate)}</span>
        </div>
        <div class="vr-right">
          <span class="vr-time">${escapeHtml(row.timeLabel)}</span>
          <span class="vr-action-tag ${dirClass}">${escapeHtml(row.action)}</span>
        </div>
      </div>
    `);
  });

  listEl.innerHTML = htmlParts.join("");

  if (typeof ugRenderIcons === "function") {
    ugRenderIcons(listEl);
  }

  if (pagerEl) {
    pagerEl.style.display = filtered.length > PAGE_SIZE ? "flex" : "none";
    const infoEl = document.getElementById("vrPageInfo");
    const prevBtn = document.getElementById("vrPrevBtn");
    const nextBtn = document.getElementById("vrNextBtn");

    const endIdx = Math.min(startIdx + PAGE_SIZE, filtered.length);
    if (infoEl) infoEl.textContent = `Showing ${startIdx + 1}–${endIdx} of ${filtered.length}`;
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

document.addEventListener("DOMContentLoaded", () => {
  loadVehicleRecords();
  setInterval(loadVehicleRecords, 15000);

  document.getElementById("dateRangeFilter")?.addEventListener("change", () => {
    currentPage = 1;
    renderVehicleLogs();
  });

  document.getElementById("categoryFilter")?.addEventListener("change", () => {
    currentPage = 1;
    renderVehicleLogs();
  });

  document.getElementById("vehicleSearchInput")?.addEventListener("input", () => {
    currentPage = 1;
    renderVehicleLogs();
  });

  document.getElementById("resetFiltersBtn")?.addEventListener("click", () => {
    activeAction = "ALL";
    currentPage = 1;
    document.querySelectorAll(".vr-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-action-tab") === "ALL");
    });
    const df = document.getElementById("dateRangeFilter");
    const cf = document.getElementById("categoryFilter");
    const vs = document.getElementById("vehicleSearchInput");
    if (df) df.value = "7";
    if (cf) cf.value = "ALL";
    if (vs) vs.value = "";
    renderVehicleLogs();
  });

  document.getElementById("vrPrevBtn")?.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderVehicleLogs();
    }
  });

  document.getElementById("vrNextBtn")?.addEventListener("click", () => {
    currentPage++;
    renderVehicleLogs();
  });
});

function updateGreeting() {
  const elements = document.querySelectorAll(".welcome-hi");
  if (!elements.length) return;
  const hour = new Date().getHours();
  let greetingText = "Good morning";
  if (hour >= 12 && hour < 17) greetingText = "Good afternoon";
  else if (hour >= 17) greetingText = "Good evening";
  elements.forEach((el) => {
    const hasComma = (el.textContent || "").trim().endsWith(",");
    el.textContent = greetingText + (hasComma ? "," : "");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", updateGreeting);
} else {
  updateGreeting();
}
