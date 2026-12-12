/**
 * UniGuard Security System - OIC Visitor Pass Management
 * Real-Time Database Operations
 */

let oicVisitorRequests = [];

document.addEventListener("DOMContentLoaded", () => {
  initClock();
  loadOicVisitorRequests();
});

/* ==========================================
   1. LIVE CLOCK & DATE
   ========================================== */
function initClock() {
  updateGreeting();
  function updateClock() {
    const timeElem = document.getElementById("current-time");
    const dateElem = document.getElementById("current-date");

    if (!timeElem || !dateElem) return;

    const now = new Date();
    const hours = now.toLocaleTimeString("en-US", { hour12: true });
    const options = { weekday: "long", day: "2-digit", month: "short", year: "numeric" };
    const dateStr = now.toLocaleDateString("en-US", options).toUpperCase();

    timeElem.innerText = hours;
    dateElem.innerText = dateStr;
  }

  setInterval(updateClock, 1000);
  updateClock();
}

/* ==========================================
   2. LOAD & RENDER VISITOR REQUESTS (DB)
   ========================================== */
async function getCurrentOic() {
  let user = null;
  try {
    const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
    if (raw) {
      const u = JSON.parse(raw);
      if (u && (u.fname || u.username)) {
        user = {
          name: `${u.fname || ""} ${u.lname || ""}`.trim() || u.username || "",
          sector: u.assigned_sector || (u.meta_data ? u.meta_data.assigned_sector : "") || ""
        };
      }
    }
  } catch (e) {}

  if (!user) {
    try {
      const res = await fetch("/Uniguard/BackEnd/index.php?action=check_auth");
      const data = await res.json();
      if (res.ok && data.authenticated && data.user) {
        const u = data.user;
        user = {
          name: `${u.fname || ""} ${u.lname || ""}`.trim() || u.username || "",
          sector: u.assigned_sector || (u.meta_data ? u.meta_data.assigned_sector : "") || ""
        };
      }
    } catch (e) {}
  }

  const nameEl = document.querySelector(".user-profile .user-name");
  const roleEl = document.querySelector(".user-profile .user-role");

  if (user && user.name) {
    if (nameEl) nameEl.textContent = user.name;
    if (roleEl) roleEl.textContent = user.sector ? `OIC - ${user.sector.toUpperCase()}` : "OFFICER IN CHARGE";
    return user;
  }

  return {
    name: (nameEl && nameEl.textContent.trim()) || "Gunarathna Abaya",
    sector: roleEl ? roleEl.textContent.replace(/^OIC\s*-\s*/i, "").trim() : "Main Gate Complex"
  };
}

async function loadOicVisitorRequests() {
  const tbody = document.getElementById("oicVisitorTableBody");
  try {
    const officer = await getCurrentOic();
    const scopeSelect = document.getElementById("oicScopeFilter");
    const scope = scopeSelect ? scopeSelect.value : "my_sector";

    let url = "/Uniguard/BackEnd/index.php?action=get_visitor_requests&status=oic_visible";
    if (scope === "my_sector" && officer && (officer.name || officer.sector)) {
      url += `&assigned_oic=${encodeURIComponent(officer.name || officer.sector)}`;
    }

    const res = await fetch(url);
    const data = await res.json();

    if (res.ok && data.status === "success" && Array.isArray(data.data)) {
      oicVisitorRequests = data.data;
      renderOicTable(oicVisitorRequests);
      updateOicStats(oicVisitorRequests);
    } else {
      if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:28px; color:#64748b;">
        <i class="fa-solid fa-clipboard-check" style="font-size:2rem; color:#cbd5e1; margin-bottom:8px; display:block;"></i>
        No visitor requests dispatched to this OIC yet.<br>
        <span style="font-size:0.8rem; color:#94a3b8;">Approved visitor requests only become visible once the CSO dispatches them to your department.</span>
      </td></tr>`;
    }
  } catch (err) {
    console.error("Error loading OIC visitor requests:", err);
    if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#ef4444;">Server error loading visitor requests.</td></tr>`;
  }
}

function renderOicTable(requests) {
  const tbody = document.getElementById("oicVisitorTableBody");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!requests || requests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:28px; color:#64748b;">
      <i class="fa-solid fa-clipboard-check" style="font-size:2rem; color:#cbd5e1; margin-bottom:8px; display:block;"></i>
      No visitor requests dispatched to this OIC yet.<br>
      <span style="font-size:0.8rem; color:#94a3b8;">Approved visitor requests only become visible once the CSO dispatches them to your department.</span>
    </td></tr>`;
    return;
  }

  requests.forEach((req) => {
    const tr = document.createElement("tr");
    tr.dataset.id = req.ref_no || req.id;
    const reqStatus = (req.status || "").toLowerCase().trim();

    const isPassIssued = reqStatus === "pass issued";

    let statusPill = "";
    let actionButtons = "";

    if (isPassIssued) {
      statusPill = `<span class="status-pill completed"><i class="fa-solid fa-check-circle"></i> Pass Issued</span>`;
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Visitor Details" onclick="viewVisitorDetailsById(${req.id})"><i class="fa-regular fa-eye"></i></button>
          <button class="btn-disabled" disabled style="background:#dcfce7; color:#15803d; border-radius:6px; font-size:0.8rem; padding:4px 8px; border:none; font-weight:700;"><i class="fa-solid fa-check"></i> Issued</button>
        </div>
      `;
    } else {
      statusPill = `<span class="status-pill pending"><i class="fa-solid fa-clock"></i> Pending Clearance</span>`;
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Visitor Details" onclick="viewVisitorDetailsById(${req.id})"><i class="fa-regular fa-eye"></i></button>
          <button class="icon-btn" title="Approve & Issue Pass" onclick="openPassActionModalById(${req.id})" style="color:#10b981; border-color:#10b981;"><i class="fa-solid fa-user-check"></i></button>
        </div>
      `;
    }

    tr.innerHTML = `
      <td>
        <strong>${escapeHtml(req.ref_no || "REQ-" + req.id)}</strong><br>
        <span style="color: #334155; font-weight: 600;">${escapeHtml(req.full_name || "Visitor")}</span><br>
        <small style="color: #64748b;"><i class="fa-regular fa-id-card"></i> NIC: ${escapeHtml(req.nic || "N/A")}</small>
      </td>
      <td>
        <strong>${escapeHtml(req.department || "Campus")}</strong><br>
        ${req.assigned_oic ? `<span class="badge-tag">${escapeHtml(req.assigned_oic)}</span>` : ""}
      </td>
      <td>
        <span>${formatDate(req.visit_date)}</span><br>
        <small style="color: #64748b;">${formatTime(req.visit_time)}</small>
      </td>
      <td>${statusPill}</td>
      <td style="text-align: right;">${actionButtons}</td>
    `;

    tbody.appendChild(tr);
  });
}

function updateOicStats(requests) {
  let pendingCount = 0;
  let approvedCount = 0;

  requests.forEach((r) => {
    const s = (r.status || "").toLowerCase().trim();
    if (s === "pass issued") approvedCount++;
    else pendingCount++;
  });

  const countPending = document.getElementById("countPending");
  const countApproved = document.getElementById("countApproved");
  const countTotal = document.getElementById("countTotalPasses");

  if (countPending) countPending.innerText = pendingCount;
  if (countApproved) countApproved.innerText = approvedCount;
  if (countTotal) countTotal.innerText = requests.length;
}

/* ==========================================
   3. MODAL HANDLERS & PASS ISSUANCE
   ========================================== */
function viewVisitorDetailsById(reqId) {
  const req = oicVisitorRequests.find((r) => parseInt(r.id, 10) === parseInt(reqId, 10));
  if (!req) return;

  openVisitorModal(
    req.ref_no || `VP-2026-${req.id}`,
    req.full_name || "Visitor",
    req.nic || "N/A",
    `${req.department || "Campus"} ${req.assigned_oic ? `(${req.assigned_oic})` : ""}`,
    req.purpose || "Official Visit",
    `${formatDate(req.visit_date)} (${formatTime(req.visit_time)})`,
    req.status || "Pending"
  );
}

function openVisitorModal(passId, name, nic, host, purpose, schedule, status) {
  document.getElementById("modalPassCode").innerText = passId;
  document.getElementById("modalVisitorName").innerText = name;
  document.getElementById("modalNicNumber").innerText = nic;
  document.getElementById("modalHostDept").innerText = host;
  document.getElementById("modalPurpose").innerText = purpose;
  document.getElementById("modalSchedule").innerText = schedule;
  document.getElementById("modalPassStatus").innerText = status;

  const modal = document.getElementById("visitorModal");
  if (modal) modal.style.display = "flex";
}

function closeVisitorModal() {
  const modal = document.getElementById("visitorModal");
  if (modal) modal.style.display = "none";
}

function openPassActionModalById(reqId) {
  const req = oicVisitorRequests.find((r) => parseInt(r.id, 10) === parseInt(reqId, 10));
  if (!req) return;

  document.getElementById("modalTargetPassId").value = req.id;
  document.getElementById("modalPassTitle").value = `${req.ref_no || req.id} - ${req.full_name} (${req.department})`;

  const modal = document.getElementById("passActionModal");
  if (modal) {
    modal.style.display = "flex";
    modal.classList.add("active");
  }
}

function closePassActionModal() {
  const modal = document.getElementById("passActionModal");
  if (modal) {
    modal.style.display = "none";
    modal.classList.remove("active");
  }
}

async function submitPassAction() {
  const passId = document.getElementById("modalTargetPassId").value;
  const btn = document.getElementById("btnSubmitPassAction");
  if (btn) btn.disabled = true;

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=oic_issue_pass", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: parseInt(passId, 10) })
    });

    const data = await res.json();
    if (res.ok && data.status === "success") {
      alert("Visitor Security Gate Pass has been issued successfully. The visitor can now view their digital pass.");
      closePassActionModal();
      await loadOicVisitorRequests();
    } else {
      alert(data.message || "Failed to issue visitor pass.");
    }
  } catch (err) {
    console.error("Pass issuance error:", err);
    alert("Server error processing pass issuance.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ==========================================
   4. FILTER & SEARCH
   ========================================== */
function filterVisitors() {
  const searchInput = document.getElementById("searchVisitors") || document.getElementById("tableFilterInput");
  if (!searchInput) return;

  const query = searchInput.value.toLowerCase().trim();
  if (!query) {
    renderOicTable(oicVisitorRequests);
    return;
  }

  const filtered = oicVisitorRequests.filter((req) => {
    return (
      (req.ref_no && req.ref_no.toLowerCase().includes(query)) ||
      (req.full_name && req.full_name.toLowerCase().includes(query)) ||
      (req.nic && req.nic.toLowerCase().includes(query)) ||
      (req.department && req.department.toLowerCase().includes(query)) ||
      (req.purpose && req.purpose.toLowerCase().includes(query))
    );
  });

  renderOicTable(filtered);
}

function formatDate(d) {
  if (!d) return "N/A";
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  } catch (e) {
    return d;
  }
}

function formatTime(t) {
  if (!t) return "";
  return t.substring(0, 5);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function updateGreeting() {
  const elements = document.querySelectorAll(".welcome-hi");
  if (!elements.length) return;
  const hour = new Date().getHours();
  let greetingText = "Good morning";
  if (hour >= 12 && hour < 17) {
    greetingText = "Good afternoon";
  } else if (hour >= 17) {
    greetingText = "Good evening";
  }
  elements.forEach((el) => {
    const text = el.textContent || "";
    const hasComma = text.trim().endsWith(",");
    el.textContent = greetingText + (hasComma ? "," : "");
  });
}

(function() { if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", updateGreeting); } else { updateGreeting(); } })();
