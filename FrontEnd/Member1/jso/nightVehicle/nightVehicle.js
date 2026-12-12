/* ==========================================================
   JSO — NIGHT VEHICLE PASS CHECK (FOR TODAY ONLY)
   Checks whether a vehicle has a valid approved Night Vehicle
   Pass for today's date and lists today's valid night passes.
   ========================================================== */

const NV_API_BASE = "/Uniguard/BackEnd/index.php";

let todayValidPasses = [];

document.addEventListener("DOMContentLoaded", async () => {
  initGreeting();
  renderTodayLabel();
  initHandlers();
  await loadTodayValidNightPasses();
  setInterval(loadTodayValidNightPasses, 20000);
});

function getTodayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function renderTodayLabel() {
  const el = document.getElementById("todayLabel");
  if (!el) return;
  el.textContent = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

/**
 * Determine if a night pass record is Approved and valid for today's date.
 */
function isNightPassValidForToday(pass) {
  if (!pass) return false;
  if (String(pass.pass_type || "").toLowerCase() !== "night") return false;
  if (String(pass.status || "").toLowerCase() !== "approved") return false;

  const today = getTodayYmd();

  const startDate = pass.night_start_time
    ? String(pass.night_start_time).slice(0, 10)
    : (pass.issued_date ? String(pass.issued_date).slice(0, 10) : null);

  const endDate = pass.expire_date
    ? String(pass.expire_date).slice(0, 10)
    : (pass.night_end_time ? String(pass.night_end_time).slice(0, 10) : startDate);

  if (startDate && today < startDate) return false;
  if (endDate && today > endDate) return false;
  return true;
}

/**
 * Load all approved night passes that are valid for TODAY.
 */
async function loadTodayValidNightPasses() {
  const listEl = document.getElementById("todayPassesList");
  if (!listEl) return;

  try {
    const res = await fetch(`${NV_API_BASE}?action=get_vehicle_passes&pass_type=night&status=Approved`);
    const json = await res.json();
    const allApproved = (res.ok && json.status === "success" && Array.isArray(json.data)) ? json.data : [];
    todayValidPasses = allApproved.filter(isNightPassValidForToday);
  } catch (err) {
    console.error("Failed to load today's night passes:", err);
  }

  setText("todayPassesCount", todayValidPasses.length);

  if (todayValidPasses.length === 0) {
    listEl.innerHTML = `<div class="nv-empty">No vehicles have a valid night pass for today.</div>`;
    return;
  }

  listEl.innerHTML = todayValidPasses.map((p) => {
    const plate = p.vehicle_number || p.pass_code || "--";
    const owner = p.requester_name || "Pass Holder";
    const role = p.requester_role ? `(${p.requester_role})` : "";
    const meta = [
      p.vehicle_type || "Vehicle",
      p.sector || "Campus",
      p.expire_date ? `Valid thru ${p.expire_date}` : null
    ].filter(Boolean).join(" · ");

    return `
      <div class="nv-row" onclick="quickCheckVehicle('${escapeJs(plate)}')">
        <span class="nv-plate">${escapeHtml(plate)}</span>
        <div class="nv-details">
          <span class="nv-owner">${escapeHtml(owner)} ${escapeHtml(role)}</span>
          <span class="nv-meta">${escapeHtml(meta)}</span>
        </div>
        <span class="nv-valid-pill">Valid Today</span>
      </div>
    `;
  }).join("");
}

window.quickCheckVehicle = function(plate) {
  const input = document.getElementById("vehicleInput");
  if (input) {
    input.value = plate;
  }
  checkNightPassForToday(plate);
};

/**
 * Check if the given plate/pass code has a valid Night Vehicle Pass for TODAY.
 */
async function checkNightPassForToday(rawInput) {
  const code = (rawInput || "").trim().toUpperCase();
  if (!code) return;

  const btn = document.getElementById("searchBtn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Checking...";
  }

  try {
    const res = await fetch(`${NV_API_BASE}?action=verify_vehicle_pass&vehicle_no=${encodeURIComponent(code)}`);
    const json = await res.json();

    // Look specifically for a night pass in the returned passes
    const allPasses = Array.isArray(json.all_passes) ? json.all_passes : (json.data ? [json.data] : []);
    const nightPasses = allPasses.filter((p) => String(p.pass_type || "").toLowerCase() === "night");
    const validToday = nightPasses.find(isNightPassValidForToday);

    if (res.ok && json.status === "success" && validToday) {
      const plate = validToday.vehicle_number || code;
      const details = [
        validToday.requester_name || "Pass Holder",
        validToday.vehicle_type || null,
        validToday.sector || null,
        validToday.pass_code || null,
        validToday.expire_date ? `Valid until ${validToday.expire_date}` : null
      ].filter(Boolean).join(" · ");

      showVerdict(true, plate, "Has Night Pass for Today", details);
      return;
    }

    // No valid night pass for today — show a clear, short reason
    let reason = "This vehicle does not have a night vehicle pass for today.";
    if (nightPasses.length > 0) {
      const p = nightPasses[0];
      const st = String(p.status || "").toLowerCase();
      if (st === "pending") {
        reason = "Night pass request is still pending OIC approval (not valid for today).";
      } else if (st === "rejected") {
        reason = "Night pass request was rejected.";
      } else if (st === "approved") {
        const startDate = p.night_start_time ? String(p.night_start_time).slice(0, 10) : (p.issued_date || "");
        const endDate = p.expire_date || (p.night_end_time ? String(p.night_end_time).slice(0, 10) : "");
        const today = getTodayYmd();
        if (startDate && today < startDate) {
          reason = `Night pass starts on ${startDate} (not valid for today).`;
        } else if (endDate && today > endDate) {
          reason = `Night pass expired on ${endDate}.`;
        }
      }
    }

    const displayPlate = (nightPasses[0]?.vehicle_number) || (json.data?.vehicle_number) || code;
    showVerdict(false, displayPlate, "No Night Pass for Today", reason);
  } catch (err) {
    console.error("Error checking night pass:", err);
    showVerdict(false, code, "Unable to Verify", "Could not connect to server. Please try again.");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Check Pass";
    }
  }
}

function showVerdict(hasPass, plate, statusText, detailText) {
  const panel = document.getElementById("verdictPanel");
  const iconEl = document.getElementById("verdictIcon");
  if (!panel) return;

  panel.className = `nv-verdict ${hasPass ? "has-pass" : "no-pass"}`;
  panel.style.display = "flex";

  if (iconEl) {
    iconEl.innerHTML = hasPass
      ? '<i class="fa-solid fa-check"></i>'
      : '<i class="fa-solid fa-xmark"></i>';
    if (typeof ugRenderIcons === "function") {
      ugRenderIcons(iconEl);
    }
  }

  setText("verdictPlate", plate);
  setText("verdictStatus", statusText);
  setText("verdictDetail", detailText);
}

function initHandlers() {
  const form = document.getElementById("nvLookupForm");
  const input = document.getElementById("vehicleInput");

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      checkNightPassForToday(input ? input.value : "");
    });
  }

  document.getElementById("clearResultBtn")?.addEventListener("click", () => {
    const panel = document.getElementById("verdictPanel");
    if (panel) panel.style.display = "none";
    if (input) {
      input.value = "";
      input.focus();
    }
  });
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.innerText = val;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeJs(str) {
  return String(str ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function initGreeting() {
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
