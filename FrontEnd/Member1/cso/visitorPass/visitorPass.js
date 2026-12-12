/* ===================================================
   CSO VISITOR REQUESTS & OIC DISPATCH CONTROLLER
   Real-Time Database Operations
   =================================================== */

let csoVisitorRequests = [];
let availableOics = [];

document.addEventListener('DOMContentLoaded', () => {
  initializeClock();
  loadOics();
  loadCsoVisitorRequests();
});

/**
 * Live Clock & Date Updater
 */
function initializeClock() {
  if (typeof initLiveClock === 'function') {
    initLiveClock();
  }
}

/**
 * Load available OICs from database for the dropdown
 */
async function loadOics() {
  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=get_oics');
    const data = await res.json();

    if (res.ok && data.status === 'success' && Array.isArray(data.data) && data.data.length > 0) {
      availableOics = data.data;
      const select = document.getElementById('forwardOicSelect');
      if (select) {
        select.innerHTML = '';
        availableOics.forEach(oic => {
          const opt = document.createElement('option');
          const sectorText = oic.assigned_sector ? ` (${oic.assigned_sector})` : '';
          opt.value = `${oic.name}${sectorText}`;
          opt.textContent = `${oic.name}${sectorText}`;
          select.appendChild(opt);
        });
      }
    }
  } catch (e) {
    console.warn('Could not load dynamic OICs list from database:', e);
  }
}

/**
 * Load approved visitor requests for CSO
 */
async function loadCsoVisitorRequests() {
  const tbody = document.getElementById('csoVisitorTableBody');
  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=get_visitor_requests&status=cso_visible');
    const data = await res.json();

    if (res.ok && data.status === 'success' && Array.isArray(data.data)) {
      csoVisitorRequests = data.data;
      renderCsoTable(csoVisitorRequests);
      updateCsoStats(csoVisitorRequests);
    } else {
      if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#ef4444;">No approved visitor requests found.</td></tr>`;
    }
  } catch (err) {
    console.error('Error loading CSO visitor requests:', err);
    if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#ef4444;">Server error loading visitor requests.</td></tr>`;
  }
}

/**
 * Render CSO Visitor Table
 */
function renderCsoTable(requests) {
  const tbody = document.getElementById('csoVisitorTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!requests || requests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#64748b;">No approved visitor requests awaiting clearance.</td></tr>`;
    return;
  }

  requests.forEach(req => {
    const tr = document.createElement('tr');
    tr.dataset.id = req.ref_no || req.id;
    const reqStatus = (req.status || '').toLowerCase().trim();

    let statusPill = '';
    let actionButtons = '';

    if (reqStatus === 'approved') {
      statusPill = `<span class="status-pill pending"><i class="fa-solid fa-clock"></i> Pending CSO Forward</span>`;
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Briefing" onclick="viewRequestDetails(${req.id})"><i class="fa-regular fa-eye"></i></button>
          <button class="btn-primary" title="Forward to OIC" onclick="openForwardModalById(${req.id})">
            <i class="fa-solid fa-paper-plane"></i> Forward to OIC
          </button>
        </div>
      `;
    } else if (reqStatus === 'forwarded to oic') {
      statusPill = `<span class="status-pill completed"><i class="fa-solid fa-circle-check"></i> Forwarded to OIC</span>`;
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Briefing" onclick="viewRequestDetails(${req.id})"><i class="fa-regular fa-eye"></i></button>
          <button class="btn-disabled" disabled><i class="fa-solid fa-check"></i> Forwarded</button>
        </div>
      `;
    } else if (reqStatus === 'pass issued') {
      statusPill = `<span class="status-pill completed" style="background:#dcfce7; color:#15803d;"><i class="fa-solid fa-id-card"></i> Pass Issued</span>`;
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Briefing" onclick="viewRequestDetails(${req.id})"><i class="fa-regular fa-eye"></i></button>
          <button class="btn-disabled" disabled style="background:#dcfce7; color:#166534;"><i class="fa-solid fa-check-double"></i> Pass Issued</button>
        </div>
      `;
    } else {
      statusPill = `<span class="status-pill pending">${req.status}</span>`;
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Briefing" onclick="viewRequestDetails(${req.id})"><i class="fa-regular fa-eye"></i></button>
        </div>
      `;
    }

    tr.innerHTML = `
      <td>
        <strong>${escapeHtml(req.ref_no || 'REQ-' + req.id)}</strong><br>
        <span style="color: #334155; font-weight: 600;">${escapeHtml(req.full_name || 'Visitor')}</span><br>
        <small class="text-muted"><i class="fa-solid fa-id-card"></i> NIC: ${escapeHtml(req.nic || 'N/A')}</small>
      </td>
      <td>
        <strong>${formatDate(req.visit_date)}</strong><br>
        <small class="text-muted"><i class="fa-regular fa-clock"></i> ${formatTime(req.visit_time)}</small>
      </td>
      <td>
        <span class="badge-tag">${escapeHtml(req.department || 'Campus')}</span><br>
        <small class="text-muted">${escapeHtml(req.purpose || 'Official Visit')}</small>
      </td>
      <td>${statusPill}</td>
      <td style="text-align: right;">${actionButtons}</td>
    `;

    tbody.appendChild(tr);
  });
}

/**
 * Update CSO Summary Metric Counters
 */
function updateCsoStats(requests) {
  let pendingForward = 0;
  let forwarded = 0;
  let total = requests.length;

  requests.forEach(r => {
    const s = (r.status || '').toLowerCase().trim();
    if (s === 'approved') pendingForward++;
    if (s === 'forwarded to oic' || s === 'pass issued') forwarded++;
  });

  const countPendingEl = document.getElementById('countPendingForward');
  const countForwardedEl = document.getElementById('countForwarded');
  const countVipEl = document.getElementById('countVipVisits');

  if (countPendingEl) countPendingEl.innerText = pendingForward;
  if (countForwardedEl) countForwardedEl.innerText = forwarded;
  if (countVipEl) countVipEl.innerText = total;
}

/**
 * View request details
 */
function viewRequestDetails(reqId) {
  const req = csoVisitorRequests.find(r => parseInt(r.id, 10) === parseInt(reqId, 10));
  if (!req) return;

  const adminClearance = req.cso_remarks
    ? `Admin Approved. CSO Remarks: ${req.cso_remarks}`
    : `Approved by University Management. Clearance Status: ${req.status}`;

  openViewModal(
    req.ref_no || `VP-2026-${req.id}`,
    req.full_name || 'Visitor',
    req.nic || 'N/A',
    req.purpose || 'Visit',
    `${formatDate(req.visit_date)} [${formatTime(req.visit_time)}]`,
    req.department || 'Campus',
    adminClearance,
    req.status
  );
}

/**
 * Open Forward Modal by Record ID
 */
function openForwardModalById(reqId) {
  const req = csoVisitorRequests.find(r => parseInt(r.id, 10) === parseInt(reqId, 10));
  if (!req) return;

  document.getElementById('forwardRequestId').value = req.id;
  document.getElementById('forwardVisitorSummary').value = `${req.ref_no || req.id} - ${req.full_name} (${req.department || 'General'})`;
  document.getElementById('csoSecurityRemarks').value = '';

  // Auto-match and pre-select the relevant OIC based on visitor's host department
  const oicSelect = document.getElementById('forwardOicSelect');
  if (oicSelect && req.department) {
    const targetDept = req.department.toLowerCase().trim();
    for (let i = 0; i < oicSelect.options.length; i++) {
      const optText = oicSelect.options[i].text.toLowerCase();
      if (optText.includes(targetDept) || targetDept.includes(optText.split('(')[0].trim())) {
        oicSelect.selectedIndex = i;
        break;
      }
    }
  }

  const modal = document.getElementById('forwardModal');
  if (modal) modal.classList.add('active');
}

/**
 * Open View Details Modal
 */
function openViewModal(refId, visitor, visitorId, purpose, schedule, sector, adminDocs, status) {
  document.getElementById('viewRefCode').innerText = refId;
  document.getElementById('viewVisitorName').innerText = visitor;
  document.getElementById('viewVisitorId').innerText = `ID/NIC: ${visitorId}`;
  document.getElementById('viewPurpose').innerText = purpose;
  document.getElementById('viewSchedule').innerText = schedule;
  document.getElementById('viewSector').innerText = sector;
  document.getElementById('viewAdminDocs').innerText = adminDocs;

  const modal = document.getElementById('viewModal');
  if (modal) modal.classList.add('active');
}

function closeViewModal() {
  const modal = document.getElementById('viewModal');
  if (modal) modal.classList.remove('active');
}

function closeForwardModal() {
  const modal = document.getElementById('forwardModal');
  if (modal) modal.classList.remove('active');
}

/**
 * Submit CSO Forward Directive to Department OIC (Database API Call)
 */
async function submitForwardToOic() {
  const reqId = document.getElementById('forwardRequestId').value;
  const assignedOic = document.getElementById('forwardOicSelect').value;
  const remarks = document.getElementById('csoSecurityRemarks').value.trim();

  if (!remarks) {
    alert('Please enter CSO security directives or remarks before dispatching to the OIC.');
    return;
  }

  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=cso_forward_visitor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: parseInt(reqId, 10),
        assigned_oic: assignedOic,
        remarks: remarks
      })
    });

    const data = await res.json();
    if (res.ok && data.status === 'success') {
      alert(`Visitor request has been successfully dispatched to ${assignedOic}.`);
      closeForwardModal();
      await loadCsoVisitorRequests();
    } else {
      alert(data.message || 'Failed to forward request to OIC.');
    }
  } catch (err) {
    console.error('Error forwarding request:', err);
    alert('Server connection error while dispatching request to OIC.');
  }
}

/**
 * Filter Table Records
 */
function filterVisitorRequests() {
  const topInput = document.getElementById('searchRequests');
  const tableInput = document.getElementById('tableFilterInput');
  const query = (topInput && topInput.value ? topInput.value : tableInput ? tableInput.value : '').toLowerCase().trim();

  if (!query) {
    renderCsoTable(csoVisitorRequests);
    return;
  }

  const filtered = csoVisitorRequests.filter(req => {
    return (
      (req.ref_no && req.ref_no.toLowerCase().includes(query)) ||
      (req.full_name && req.full_name.toLowerCase().includes(query)) ||
      (req.nic && req.nic.toLowerCase().includes(query)) ||
      (req.department && req.department.toLowerCase().includes(query)) ||
      (req.purpose && req.purpose.toLowerCase().includes(query))
    );
  });

  renderCsoTable(filtered);
}

function formatDate(d) {
  if (!d) return 'N/A';
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  } catch (e) {
    return d;
  }
}

function formatTime(t) {
  if (!t) return '';
  return t.substring(0, 5);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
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
