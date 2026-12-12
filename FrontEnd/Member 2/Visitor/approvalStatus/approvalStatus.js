// Visitor Approval Status - Real-Time Database Tracking
document.addEventListener("DOMContentLoaded", async () => {
  const tableBody = document.getElementById("statusTableBody");
  const searchInput = document.getElementById("statusSearch");
  const statusFilter = document.getElementById("statusFilter");
  const emptyState = document.getElementById("statusEmptyState");
  const paginationInfo = document.getElementById("statusPaginationInfo");

  // Modal elements
  const modal = document.getElementById("statusDetailsModal");
  const modalContent = document.getElementById("statusModalContent");
  const closeModalBtn = document.getElementById("closeStatusModalBtn");
  const closeModalFooterBtn = document.getElementById("closeStatusModalFooterBtn");

  let allRequests = [];
  let currentUser = null;

  if (window.Auth) {
    currentUser = window.Auth.getCurrentUser();
    if (!currentUser && typeof window.Auth.checkAuth === "function") {
      currentUser = await window.Auth.checkAuth();
    }
  }

  function getStatusBadge(status) {
    const s = (status || "").toLowerCase().trim();
    if (s === "approved") {
      return `<span class="badge badge-success" style="background:#dcfce7; color:#15803d; font-weight:700;">Approved by Management</span>`;
    } else if (s === "forwarded to oic") {
      return `<span class="badge badge-info" style="background:#e0f2fe; color:#0369a1; font-weight:700;">Forwarded to OIC</span>`;
    } else if (s === "pass issued") {
      return `<span class="badge badge-success" style="background:#bbf7d0; color:#166534; font-weight:700;">Pass Issued</span>`;
    } else if (s === "rejected") {
      return `<span class="badge badge-danger" style="background:#fee2e2; color:#b91c1c; font-weight:700;">Rejected</span>`;
    } else {
      return `<span class="badge badge-warning" style="background:#fef3c7; color:#b45309; font-weight:700;">Pending Review</span>`;
    }
  }

  function renderTable(requests) {
    if (!tableBody) return;
    tableBody.innerHTML = "";

    if (!requests || requests.length === 0) {
      if (emptyState) emptyState.style.display = "block";
      if (paginationInfo) paginationInfo.textContent = "Showing 0 requests";
      return;
    }

    if (emptyState) emptyState.style.display = "none";
    if (paginationInfo) {
      paginationInfo.textContent = `Showing 1–${requests.length} of ${requests.length} requests`;
    }

    requests.forEach((req) => {
      const tr = document.createElement("tr");
      const currentStatus = (req.status || "Pending").toLowerCase().trim();
      tr.dataset.status = currentStatus;

      tr.innerHTML = `
        <td class="cell-primary"><strong>${escapeHtml(req.ref_no || "REQ-" + req.id)}</strong></td>
        <td>
          <span>${formatDate(req.visit_date)}</span><br>
          <small style="color:var(--color-text-muted);">${formatTime(req.visit_time)}</small>
        </td>
        <td>${escapeHtml(req.department || "Campus")}</td>
        <td>${escapeHtml(req.purpose || "Official Visit")}</td>
        <td>${getStatusBadge(req.status)}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn" title="View details" onclick="showStatusDetails(${req.id})">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </td>
      `;

      tableBody.appendChild(tr);
    });
  }

  function applyFilters() {
    const q = (searchInput?.value || "").toLowerCase().trim();
    const filter = (statusFilter?.value || "all").toLowerCase().trim();

    const filtered = allRequests.filter((r) => {
      const matchSearch =
        !q ||
        (r.ref_no && r.ref_no.toLowerCase().includes(q)) ||
        (r.department && r.department.toLowerCase().includes(q)) ||
        (r.purpose && r.purpose.toLowerCase().includes(q));

      const rStatus = (r.status || "pending").toLowerCase().trim();
      let matchStatus = true;
      if (filter === "pending") matchStatus = rStatus === "pending";
      else if (filter === "approved") matchStatus = ["approved", "forwarded to oic", "pass issued"].includes(rStatus);
      else if (filter === "rejected") matchStatus = rStatus === "rejected";

      return matchSearch && matchStatus;
    });

    renderTable(filtered);
  }

  async function loadRequests() {
    try {
      let url = "/Uniguard/BackEnd/index.php?action=get_visitor_requests";
      if (currentUser && currentUser.id) {
        url += `&user_id=${currentUser.id}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.status === "success" && Array.isArray(data.data)) {
        allRequests = data.data;
        applyFilters();
      } else {
        if (tableBody) tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#ef4444;">No requests found.</td></tr>`;
      }
    } catch (err) {
      console.error("Error loading approval status:", err);
      if (tableBody) tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#ef4444;">Server error loading requests.</td></tr>`;
    }
  }

  window.showStatusDetails = function (reqId) {
    const r = allRequests.find((item) => parseInt(item.id, 10) === parseInt(reqId, 10));
    if (!r || !modal || !modalContent) return;

    let lifecycleStep = "";
    const s = (r.status || "").toLowerCase().trim();
    if (s === "pass issued") {
      lifecycleStep = `<div style="background:#dcfce7; border:1px solid #86efac; color:#166534; padding:10px; border-radius:6px;"><strong>Gate Pass Issued!</strong> You can now view, download, or print your digital barcode pass in the <a href="../visitorPass/visitorPass.html" style="color:#15803d; font-weight:700; text-decoration:underline;">Visitor Pass page</a>.</div>`;
    } else if (s === "forwarded to oic") {
      lifecycleStep = `<div style="background:#e0f2fe; border:1px solid #7dd3fc; color:#0369a1; padding:10px; border-radius:6px;"><strong>Forwarded to Sector OIC.</strong> Approved by University Management. The Officer in Charge is issuing your security gate pass.</div>`;
    } else if (s === "approved") {
      lifecycleStep = `<div style="background:#dcfce7; border:1px solid #86efac; color:#166534; padding:10px; border-radius:6px;"><strong>Approved by University Management.</strong> The Chief Security Officer (CSO) is dispatching clearance to your host department.</div>`;
    } else if (s === "rejected") {
      lifecycleStep = `<div style="background:#fee2e2; border:1px solid #fca5a5; color:#991b1b; padding:10px; border-radius:6px;"><strong>Request Rejected.</strong> The university administration has declined this visitor request.</div>`;
    } else {
      lifecycleStep = `<div style="background:#fef3c7; border:1px solid #fde047; color:#854d0e; padding:10px; border-radius:6px;"><strong>Pending Review.</strong> Awaiting University Management clearance.</div>`;
    }

    modalContent.innerHTML = `
      <div style="background:#f1f5f9; padding:12px; border-radius:8px; border:1px solid #cbd5e1;">
        <span style="font-size:0.75rem; color:#64748b; font-weight:700; text-transform:uppercase;">Pass Reference</span>
        <h2 style="margin:2px 0 0; color:#1e40af; font-size:1.25rem;">${escapeHtml(r.ref_no || "N/A")}</h2>
        <div style="margin-top:6px;">${getStatusBadge(r.status)}</div>
      </div>
      ${lifecycleStep}
      <div><strong>Visitor Name:</strong> ${escapeHtml(r.full_name || "N/A")}</div>
      <div><strong>NIC / ID:</strong> ${escapeHtml(r.nic || "N/A")}</div>
      <div><strong>Target Department:</strong> ${escapeHtml(r.department || "N/A")}</div>
      <div><strong>Purpose:</strong> ${escapeHtml(r.purpose || "N/A")}</div>
      <div><strong>Visit Date:</strong> ${formatDate(r.visit_date)} at ${formatTime(r.visit_time)}</div>
      <div><strong>Vehicle Number:</strong> ${escapeHtml(r.vehicle_no || "None")}</div>
      <div><strong>Additional Notes:</strong> ${escapeHtml(r.notes || "None")}</div>
      ${r.assigned_oic ? `<div><strong>Assigned OIC:</strong> ${escapeHtml(r.assigned_oic)}</div>` : ""}
      ${r.cso_remarks ? `<div><strong>CSO Remarks:</strong> ${escapeHtml(r.cso_remarks)}</div>` : ""}
      ${r.pass_issued_at ? `<div style="color:#059669;"><strong>Pass Issued On:</strong> ${r.pass_issued_at} (by ${escapeHtml(r.issued_by_oic || "OIC")})</div>` : ""}
    `;
    modal.style.display = "flex";
  };

  function closeModal() {
    if (modal) modal.style.display = "none";
  }

  closeModalBtn?.addEventListener("click", closeModal);
  closeModalFooterBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  searchInput?.addEventListener("input", applyFilters);
  statusFilter?.addEventListener("change", applyFilters);

  function formatDate(d) {
    if (!d) return "N/A";
    try {
      const dt = new Date(d);
      return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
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

  loadRequests();
});
