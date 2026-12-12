// Vehicle Passes - Real-Time Database Integration (University Management)
document.addEventListener("DOMContentLoaded", async () => {
  const tableBody = document.getElementById("vehicleTableBody");
  const searchInput = document.getElementById("vehicleSearch");
  const categoryFilter = document.getElementById("vehicleCategoryFilter");
  const statusFilter = document.getElementById("vehicleStatusFilter");
  const emptyState = document.getElementById("vehicleEmptyState");
  const paginationInfo = document.getElementById("vehiclePaginationInfo");

  // Detail Modal
  const detailModal = document.getElementById("vehiclePassDetailsModal");
  const modalContent = document.getElementById("vehiclePassModalContent");
  const closePassModalBtn = document.getElementById("closePassModalBtn");
  const closePassModalFooterBtn = document.getElementById("closePassModalFooterBtn");

  // Reject Modal
  const rejectModal = document.getElementById("rejectReasonModal");
  const rejectRemarksInput = document.getElementById("rejectRemarksInput");
  const closeRejectModalBtn = document.getElementById("closeRejectModalBtn");
  const cancelRejectModalBtn = document.getElementById("cancelRejectModalBtn");
  const confirmRejectModalBtn = document.getElementById("confirmRejectModalBtn");

  let allPasses = [];
  let currentPassToReject = null;

  // Initialize
  await loadStats();
  await loadPasses();

  // Search & Filter listeners
  searchInput?.addEventListener("input", applyFilters);
  categoryFilter?.addEventListener("change", applyFilters);
  statusFilter?.addEventListener("change", applyFilters);

  // Close Detail Modal handlers
  closePassModalBtn?.addEventListener("click", () => closeModal(detailModal));
  closePassModalFooterBtn?.addEventListener("click", () => closeModal(detailModal));

  // Close Reject Modal handlers
  closeRejectModalBtn?.addEventListener("click", () => closeModal(rejectModal));
  cancelRejectModalBtn?.addEventListener("click", () => closeModal(rejectModal));

  confirmRejectModalBtn?.addEventListener("click", async () => {
    if (!currentPassToReject) return;
    const remarks = rejectRemarksInput.value.trim() || "Rejected by University Management";
    await handleReview(currentPassToReject.id, "reject", remarks);
    closeModal(rejectModal);
    currentPassToReject = null;
  });

  // Table row actions delegation
  tableBody?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const passId = parseInt(btn.dataset.id, 10);
    const pass = allPasses.find(p => p.id == passId);
    if (!pass) return;

    const action = btn.dataset.action;
    if (action === "approve") {
      if (confirm(`Are you sure you want to approve vehicle pass ${pass.pass_code} for vehicle ${pass.vehicle_number}?`)) {
        await handleReview(passId, "approve");
      }
    } else if (action === "reject") {
      currentPassToReject = pass;
      rejectRemarksInput.value = "";
      openModal(rejectModal);
    } else if (action === "view") {
      showPassDetails(pass);
    }
  });

  async function loadStats() {
    try {
      const res = await fetch("/Uniguard/BackEnd/index.php?action=get_vehicle_pass_stats");
      const result = await res.json();
      if (res.ok && result.status === "success" && result.data) {
        const stats = result.data;
        document.getElementById("statActive").textContent = stats.active || 0;
        document.getElementById("statPending").textContent = stats.pending || 0;
        document.getElementById("statApprovedToday").textContent = stats.approved_today || 0;
        document.getElementById("statRejected").textContent = stats.rejected || 0;
      }
    } catch (err) {
      console.error("Error loading vehicle pass stats:", err);
    }
  }

  async function loadPasses() {
    try {
      const res = await fetch("/Uniguard/BackEnd/index.php?action=get_vehicle_passes");
      const result = await res.json();
      if (res.ok && result.status === "success") {
        allPasses = Array.isArray(result.data) ? result.data : [];
        applyFilters();
      } else {
        renderTable([]);
      }
    } catch (err) {
      console.error("Error fetching vehicle passes:", err);
      renderTable([]);
    }
  }

  function applyFilters() {
    const searchTerm = (searchInput?.value || "").toLowerCase().trim();
    const selectedCategory = (categoryFilter?.value || "all").toLowerCase().trim();
    const selectedStatus = (statusFilter?.value || "all").toLowerCase().trim();

    const filtered = allPasses.filter(pass => {
      // Search
      const matchSearch = !searchTerm ||
        (pass.pass_code && pass.pass_code.toLowerCase().includes(searchTerm)) ||
        (pass.requester_name && pass.requester_name.toLowerCase().includes(searchTerm)) ||
        (pass.vehicle_number && pass.vehicle_number.toLowerCase().includes(searchTerm)) ||
        (pass.reg_staff_id && pass.reg_staff_id.toLowerCase().includes(searchTerm));

      // Category
      const matchCategory = selectedCategory === "all" ||
        (pass.requester_role && pass.requester_role.toLowerCase() === selectedCategory);

      // Status
      const matchStatus = selectedStatus === "all" ||
        (pass.status && pass.status.toLowerCase() === selectedStatus);

      return matchSearch && matchCategory && matchStatus;
    });

    renderTable(filtered);
  }

  function renderTable(passes) {
    if (!tableBody) return;
    tableBody.innerHTML = "";

    if (!passes || passes.length === 0) {
      if (emptyState) emptyState.style.display = "block";
      if (paginationInfo) paginationInfo.textContent = "Showing 0 passes";
      return;
    }

    if (emptyState) emptyState.style.display = "none";
    if (paginationInfo) {
      paginationInfo.textContent = `Showing 1–${passes.length} of ${passes.length} passes`;
    }

    passes.forEach(pass => {
      const tr = document.createElement("tr");
      const statusLower = (pass.status || "pending").toLowerCase();
      tr.dataset.category = (pass.requester_role || "student").toLowerCase();
      tr.dataset.status = statusLower;

      let badgeHtml = "";
      if (statusLower === "approved") {
        badgeHtml = `<span class="badge badge-success" data-status-cell style="background:#dcfce7; color:#15803d; font-weight:700;">Approved</span>`;
      } else if (statusLower === "rejected") {
        badgeHtml = `<span class="badge badge-danger" data-status-cell style="background:#fee2e2; color:#b91c1c; font-weight:700;">Rejected</span>`;
      } else {
        badgeHtml = `<span class="badge badge-warning" data-status-cell style="background:#fef3c7; color:#b45309; font-weight:700;">Pending</span>`;
      }

      const roleBadge = capitalize(pass.requester_role || "Student");
      const formattedDate = pass.created_at ? pass.created_at.split(" ")[0] : "N/A";

      let actionsHtml = "";
      if (statusLower === "pending") {
        actionsHtml = `
          <div class="row-actions">
            <button class="icon-btn" title="Approve Pass" data-action="approve" data-id="${pass.id}" style="color:#10b981;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M20 6 9 17l-5-5"/></svg>
            </button>
            <button class="icon-btn danger" title="Reject Pass" data-action="reject" data-id="${pass.id}" style="color:#ef4444;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
            <button class="icon-btn" title="View Details" data-action="view" data-id="${pass.id}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        `;
      } else {
        actionsHtml = `
          <div class="row-actions">
            <button class="icon-btn" title="View Details" data-action="view" data-id="${pass.id}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        `;
      }

      tr.innerHTML = `
        <td class="cell-primary"><strong>${escapeHtml(pass.pass_code)}</strong></td>
        <td>
          <strong>${escapeHtml(pass.requester_name)}</strong><br>
          <small style="color:var(--color-text-muted);">${escapeHtml(pass.reg_staff_id || pass.requester_email || "")}</small>
        </td>
        <td>
          <span style="font-weight:700; color:#1e3a8a;">${escapeHtml(pass.vehicle_number)}</span><br>
          <small style="color:var(--color-text-muted);">${escapeHtml(pass.vehicle_type || "Vehicle")}</small>
        </td>
        <td><span class="badge badge-info" style="font-weight:600;">${roleBadge}</span></td>
        <td>${formattedDate}</td>
        <td>${badgeHtml}</td>
        <td>${actionsHtml}</td>
      `;

      tableBody.appendChild(tr);
    });
  }

  async function handleReview(passId, action, remarks = "") {
    try {
      const response = await fetch("/Uniguard/BackEnd/index.php?action=review_vehicle_pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pass_id: passId,
          action: action,
          remarks: remarks
        })
      });

      const data = await response.json();
      if (response.ok && data.status === "success") {
        if (typeof showToast === "function") {
          showToast(data.message, "success");
        } else {
          alert(data.message);
        }
        await loadStats();
        await loadPasses();
      } else {
        const errorMsg = data.message || "Failed to process vehicle pass review.";
        if (typeof showToast === "function") {
          showToast(errorMsg, "error");
        } else {
          alert(errorMsg);
        }
      }
    } catch (err) {
      console.error("Review request error:", err);
      alert("Network error occurred while updating pass status.");
    }
  }

  function showPassDetails(pass) {
    if (!detailModal || !modalContent) return;
    const statusLower = (pass.status || "pending").toLowerCase();

    let statusBadge = "";
    if (statusLower === "approved") {
      statusBadge = `<span class="badge badge-success" style="background:#dcfce7; color:#15803d; font-weight:700; padding:4px 8px; border-radius:4px;">Approved</span>`;
    } else if (statusLower === "rejected") {
      statusBadge = `<span class="badge badge-danger" style="background:#fee2e2; color:#b91c1c; font-weight:700; padding:4px 8px; border-radius:4px;">Rejected</span>`;
    } else {
      statusBadge = `<span class="badge badge-warning" style="background:#fef3c7; color:#b45309; font-weight:700; padding:4px 8px; border-radius:4px;">Pending Review</span>`;
    }

    modalContent.innerHTML = `
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:16px; text-align:center;">
        <canvas id="modalBarcodeCanvas" style="max-width:100%; height:auto; display:block; margin:0 auto;"></canvas>
        <div style="font-family:monospace; font-size:1rem; font-weight:700; letter-spacing:2px; margin-top:6px; color:#1e293b;">
          ${escapeHtml(pass.barcode || pass.pass_code)}
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:0.875rem;">
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Pass ID</span>
          <p style="font-weight:700; margin-top:2px; color:#1e3a8a;">${escapeHtml(pass.pass_code)}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Status</span>
          <div style="margin-top:2px;">${statusBadge}</div>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Requester Name</span>
          <p style="font-weight:700; margin-top:2px;">${escapeHtml(pass.requester_name)}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Category / Role</span>
          <p style="font-weight:700; margin-top:2px;">${capitalize(pass.requester_role)}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Vehicle Number</span>
          <p style="font-weight:800; font-size:1.05rem; margin-top:2px; color:#0f172a;">${escapeHtml(pass.vehicle_number)}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Vehicle Type</span>
          <p style="font-weight:700; margin-top:2px;">${escapeHtml(pass.vehicle_type)}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">ID / Index Number</span>
          <p style="font-weight:600; margin-top:2px;">${escapeHtml(pass.reg_staff_id || "N/A")}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Contact Phone</span>
          <p style="font-weight:600; margin-top:2px;">${escapeHtml(pass.requester_phone || "N/A")}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Issue Date</span>
          <p style="font-weight:600; margin-top:2px;">${pass.issued_date || "Not yet issued"}</p>
        </div>
        <div>
          <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Expiry Date</span>
          <p style="font-weight:600; margin-top:2px;">${pass.expire_date || "Pending Approval"}</p>
        </div>
      </div>

      <div>
        <span style="font-size:0.75rem; color:#64748b; font-weight:600; text-transform:uppercase;">Purpose / Notes</span>
        <p style="background:#f1f5f9; padding:8px 12px; border-radius:6px; margin-top:4px; font-size:0.85rem;">${escapeHtml(pass.purpose || "Daily commute")}</p>
      </div>

      ${pass.review_remarks ? `
        <div>
          <span style="font-size:0.75rem; color:#dc2626; font-weight:600; text-transform:uppercase;">Review Remarks</span>
          <p style="background:#fee2e2; color:#991b1b; padding:8px 12px; border-radius:6px; margin-top:4px; font-size:0.85rem; font-weight:600;">${escapeHtml(pass.review_remarks)}</p>
        </div>
      ` : ""}
    `;

    openModal(detailModal);

    // Draw high-contrast scanner-ready CODE128 barcode
    const canvas = document.getElementById("modalBarcodeCanvas");
    if (canvas && typeof JsBarcode === "function") {
      try {
        JsBarcode(canvas, pass.barcode || pass.pass_code, {
          format: "CODE128",
          background: "#ffffff",
          lineColor: "#000000",
          width: 2.4,
          height: 78,
          displayValue: false,
          margin: 14
        });
      } catch (err) {
        console.error("Barcode generation error:", err);
      }
    }
  }

  function openModal(modalEl) {
    if (modalEl) modalEl.style.display = "flex";
  }

  function closeModal(modalEl) {
    if (modalEl) modalEl.style.display = "none";
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function capitalize(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
});
