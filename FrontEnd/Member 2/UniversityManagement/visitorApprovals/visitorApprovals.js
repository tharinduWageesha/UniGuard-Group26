// Visitor Approvals - Real-Time Database Integration (University Management)
document.addEventListener("DOMContentLoaded", () => {
  const tableBody = document.getElementById("approvalsTableBody");
  const searchInput = document.getElementById("approvalsSearch");
  const statusFilter = document.getElementById("approvalsStatusFilter");
  const emptyState = document.getElementById("approvalsEmptyState");
  const paginationInfo = document.getElementById("approvalsPaginationInfo");

  // Modal elements
  const modal = document.getElementById("visitorDetailsModal");
  const modalContent = document.getElementById("visitorModalContent");
  const closeModalBtn = document.getElementById("closeVisitorModalBtn");
  const closeModalFooterBtn = document.getElementById("closeVisitorModalFooterBtn");

  let allRequests = [];

  function getStatusBadge(status) {
    const s = (status || "").toLowerCase().trim();
    if (s === "approved") {
      return `<span class="badge badge-success" data-status-cell style="background:#dcfce7; color:#15803d; font-weight:700;">Approved</span>`;
    } else if (s === "forwarded to oic") {
      return `<span class="badge badge-info" data-status-cell style="background:#e0f2fe; color:#0369a1; font-weight:700;">Forwarded to OIC</span>`;
    } else if (s === "pass issued") {
      return `<span class="badge badge-success" data-status-cell style="background:#bbf7d0; color:#166534; font-weight:700;">Pass Issued</span>`;
    } else if (s === "rejected") {
      return `<span class="badge badge-danger" data-status-cell style="background:#fee2e2; color:#b91c1c; font-weight:700;">Rejected</span>`;
    } else {
      return `<span class="badge badge-warning" data-status-cell style="background:#fef3c7; color:#b45309; font-weight:700;">Pending</span>`;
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
      tr.dataset.id = req.id;

      const isPending = currentStatus === "pending";

      let actionButtons = `
        <div class="row-actions">
          ${isPending ? `
            <button class="icon-btn" title="Approve Request" data-action="approve" data-id="${req.id}" style="color:#10b981;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M20 6 9 17l-5-5"/></svg>
            </button>
            <button class="icon-btn danger" title="Reject Request" data-action="reject" data-id="${req.id}" style="color:#ef4444;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          ` : ""}
          <button class="icon-btn" title="View Full Details" data-action="view" data-id="${req.id}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      `;

      tr.innerHTML = `
        <td class="cell-primary"><strong>${escapeHtml(req.ref_no || "REQ-" + req.id)}</strong></td>
        <td>
          <strong>${escapeHtml(req.full_name || "Visitor")}</strong><br>
          <small style="color:var(--color-text-muted);">NIC: ${escapeHtml(req.nic || "N/A")}</small>
        </td>
        <td>
          <span>${formatDate(req.visit_date)}</span><br>
          <small style="color:var(--color-text-muted);">${formatTime(req.visit_time)}</small>
        </td>
        <td>${escapeHtml(req.department || "Campus")}</td>
        <td>${escapeHtml(req.purpose || "Official Visit")}</td>
        <td>${getStatusBadge(req.status)}</td>
        <td>${actionButtons}</td>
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
        (r.full_name && r.full_name.toLowerCase().includes(q)) ||
        (r.nic && r.nic.toLowerCase().includes(q)) ||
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

  async function loadVisitorRequests() {
    try {
      const res = await fetch("/Uniguard/BackEnd/index.php?action=get_visitor_requests");
      const data = await res.json();
      if (res.ok && data.status === "success" && Array.isArray(data.data)) {
        allRequests = data.data;
        applyFilters();
      } else {
        if (tableBody) tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:#ef4444;">Failed to load visitor requests.</td></tr>`;
      }
    } catch (err) {
      console.error("Error loading visitor requests:", err);
      if (tableBody) tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:#ef4444;">Server error loading visitor requests.</td></tr>`;
    }
  }

  // Handle Approve / Reject / View
  tableBody?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const reqId = parseInt(btn.dataset.id, 10);
    const request = allRequests.find((r) => parseInt(r.id, 10) === reqId);

    if (action === "view") {
      if (request) showVisitorModal(request);
      return;
    }

    if (action === "approve") {
      btn.disabled = true;
      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=update_visitor_status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: reqId, status: "Approved" })
        });
        const data = await res.json();
        if (res.ok && data.status === "success") {
          if (typeof showToast === "function") showToast("Visitor request approved successfully.", "success");
          await loadVisitorRequests();
        } else {
          alert(data.message || "Failed to approve request.");
          btn.disabled = false;
        }
      } catch (err) {
        console.error("Approval error:", err);
        alert("Server error processing approval.");
        btn.disabled = false;
      }
    } else if (action === "reject") {
      if (!confirm("Are you sure you want to reject this visitor request?")) return;
      btn.disabled = true;
      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=update_visitor_status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: reqId, status: "Rejected" })
        });
        const data = await res.json();
        if (res.ok && data.status === "success") {
          if (typeof showToast === "function") showToast("Visitor request rejected.", "error");
          await loadVisitorRequests();
        } else {
          alert(data.message || "Failed to reject request.");
          btn.disabled = false;
        }
      } catch (err) {
        console.error("Rejection error:", err);
        alert("Server error processing rejection.");
        btn.disabled = false;
      }
    }
  });

  function showVisitorModal(r) {
    if (!modal || !modalContent) return;
    modalContent.innerHTML = `
      <div style="background:#f1f5f9; padding:12px; border-radius:8px; border:1px solid #cbd5e1;">
        <span style="font-size:0.75rem; color:#64748b; font-weight:700; text-transform:uppercase;">Pass Reference</span>
        <h2 style="margin:2px 0 0; color:#1e40af; font-size:1.25rem;">${escapeHtml(r.ref_no || "N/A")}</h2>
        <div style="margin-top:6px;">${getStatusBadge(r.status)}</div>
      </div>
      <div><strong>Visitor Name:</strong> ${escapeHtml(r.full_name || "N/A")}</div>
      <div><strong>NIC / ID:</strong> ${escapeHtml(r.nic || "N/A")}</div>
      <div><strong>Contact Number:</strong> ${escapeHtml(r.contact_phone || "N/A")}</div>
      <div><strong>Email:</strong> ${escapeHtml(r.email || "N/A")}</div>
      <div><strong>Target Department:</strong> ${escapeHtml(r.department || "N/A")}</div>
      <div><strong>Purpose of Visit:</strong> ${escapeHtml(r.purpose || "N/A")}</div>
      <div><strong>Visit Schedule:</strong> ${formatDate(r.visit_date)} at ${formatTime(r.visit_time)}</div>
      <div><strong>Vehicle Number:</strong> ${escapeHtml(r.vehicle_no || "None")}</div>
      <div><strong>Additional Notes:</strong> ${escapeHtml(r.notes || "None")}</div>
      ${r.assigned_oic ? `<div><strong>Assigned OIC:</strong> ${escapeHtml(r.assigned_oic.includes("Fernando") ? "Rookantha Gunathilake (Administration Building)" : r.assigned_oic)}</div>` : ""}
      ${r.cso_remarks ? `<div><strong>CSO Remarks:</strong> ${escapeHtml(r.cso_remarks)}</div>` : ""}
      ${r.pass_issued_at ? `<div style="color:#059669;"><strong>Gate Pass Issued:</strong> ${r.pass_issued_at} (by ${escapeHtml(r.issued_by_oic || "OIC")})</div>` : ""}
    `;
    modal.style.display = "flex";
  }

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

  // Initial load
  loadVisitorRequests();
});
