/**
 * UNIGUARD - CSO CRITICAL INCIDENTS CONTROL PANEL
 * CSO ONLY views critical incidents escalated by OICs (escalated_to_cso = 1)
 */

let incidentData = [];

document.addEventListener("DOMContentLoaded", () => {
  startLiveClock();
  fetchCsoIncidents();
});

// Live Clock in Topbar
function startLiveClock() {
  updateGreeting();
  const updateClock = () => {
    if (typeof initLiveClock === 'function') initLiveClock();
  };
  updateClock();
}

// Fetch Critical Incidents escalated by OICs from Database
async function fetchCsoIncidents() {
  const tbody = document.getElementById("incident-table-body");
  if (!tbody) return;

  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=get_incidents&role=cso');
    const result = await res.json();

    if (result.status === 'success' && Array.isArray(result.data)) {
      incidentData = result.data.map(i => ({
        id: i.id,
        code: i.code,
        type: i.type,
        sector: i.sector,
        location: i.location,
        status: i.status || 'Pending Action',
        assignedOic: i.assigned_oic || 'Unassigned',
        description: i.description || '',
        evidence: Array.isArray(i.evidence) ? i.evidence : [],
        directives: i.directives || i.oic_remarks || 'Pending CSO directive.'
      }));
      renderIncidentTable(incidentData);
      updateMetrics();
    } else {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem; color: #94a3b8;">No critical incidents escalated by OICs at this time.</td></tr>`;
      updateMetrics();
    }
  } catch (err) {
    console.error("Failed to load CSO critical incidents:", err);
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem; color: #dc2626;">Error retrieving critical incidents from database.</td></tr>`;
  }
}

// Render Table (Replacing Severity with CSO Resolution Status)
function renderIncidentTable(dataToRender = incidentData) {
  const tbody = document.getElementById("incident-table-body");
  if (!tbody) return;

  tbody.innerHTML = "";

  if (dataToRender.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 2rem; color: #94a3b8;">No matching critical incident records found.</td></tr>`;
    return;
  }

  dataToRender.forEach((inc) => {
    const tr = document.createElement("tr");

    // Resolution Status Badges
    const isResolved = inc.status === "CSO Resolved" || inc.status === "Resolved";
    const statusBadgeClass = isResolved ? "status-resolved" : "status-pending";
    const statusIcon = isResolved ? "fa-circle-check" : "fa-clock";
    const statusColor = isResolved ? "#059669" : "#d97706";
    const statusBg = isResolved ? "#d1fae5" : "#fef3c7";

    tr.innerHTML = `
      <td>
        <div style="font-weight:700; color:#1e293b;">${escapeHTML(inc.code)}</div>
        <div style="font-size:0.85rem; color:#475569; font-weight:600;">${escapeHTML(inc.type)}</div>
      </td>
      <td>
        <span class="department-badge">${escapeHTML(inc.sector)}</span>
        <div style="font-size:0.75rem; color:#64748b; margin-top:2px;"><i class="fa-solid fa-location-dot"></i> ${escapeHTML(inc.location)}</div>
      </td>
      <td>
        <span class="status-pill ${statusBadgeClass}" style="background: ${statusBg}; color: ${statusColor}; padding: 4px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">
          <i class="fa-solid ${statusIcon}"></i> ${escapeHTML(inc.status)}
        </span>
      </td>
      <td>
        <div style="font-weight:600; color:#334155;"><i class="fa-solid fa-user-shield" style="color: #0088ff; margin-right: 4px;"></i>${escapeHTML(inc.assignedOic || "Unassigned")}</div>
      </td>
      <td class="text-right">
        <div class="action-btns">
          <button class="btn-icon" title="View Full Briefing & Evidence" onclick="openBriefingModal(${inc.id})">
            <i class="fa-solid fa-eye" style="color: #0284c7;"></i>
          </button>
          <button class="btn-icon" title="Take CSO Action & Update Status" onclick="openActionModal(${inc.id})">
            <i class="fa-solid fa-user-shield" style="color: #059669;"></i>
          </button>
          <button class="btn-icon delete" title="Delete Incident Record" onclick="deleteIncident(${inc.id})">
            <i class="fa-solid fa-trash-can" style="color: #dc2626;"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function updateMetrics() {
  const totalElem = document.getElementById("total-incidents-count");
  const activeElem = document.getElementById("active-incidents-count");
  const resolvedElem = document.getElementById("urgent-incidents-count");

  if (totalElem) totalElem.textContent = incidentData.length;

  const pendingCount = incidentData.filter((i) => i.status === "Pending Action").length;
  if (activeElem) activeElem.textContent = pendingCount;

  const resolvedCount = incidentData.filter((i) => i.status === "CSO Resolved" || i.status === "Resolved").length;
  if (resolvedElem) resolvedElem.textContent = resolvedCount;
}

// Filter Search Handler
function filterIncidentTable() {
  const input = document.getElementById("incident-search-input");
  if (!input) return;

  const query = input.value.toLowerCase().trim();
  const filtered = incidentData.filter(
    (i) =>
      (i.code && i.code.toLowerCase().includes(query)) ||
      (i.type && i.type.toLowerCase().includes(query)) ||
      (i.sector && i.sector.toLowerCase().includes(query)) ||
      (i.location && i.location.toLowerCase().includes(query)) ||
      (i.status && i.status.toLowerCase().includes(query)) ||
      (i.assignedOic && i.assignedOic.toLowerCase().includes(query))
  );
  renderIncidentTable(filtered);
}

// Modal Toggle Helpers
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add("active");
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove("active");
}

function openReportModal() {
  const title = document.getElementById("modalTitle");
  if (title) title.textContent = "Log New Critical Incident";
  
  const form = document.getElementById("incidentForm");
  if (form) form.reset();
  
  document.getElementById("incident-id").value = "";
  openModal("incidentModal");
}

// Open CSO Take Action Modal
function openActionModal(id) {
  const inc = incidentData.find((item) => item.id === id);
  if (!inc) return;

  document.getElementById("action-incident-id").value = inc.id;
  document.getElementById("action-incident-code").value = `${inc.code} - ${inc.type}`;

  const isResolved = (inc.status === "CSO Resolved" || inc.status === "Resolved");
  const decisionSelect = document.getElementById("action-decision");
  if (decisionSelect) {
    decisionSelect.value = isResolved ? "RESOLVED" : "NOT_RESOLVED";
  }

  const oicSelect = document.getElementById("action-assigned-oic");
  if (oicSelect) {
    let found = false;
    for (let opt of oicSelect.options) {
      if (opt.value === inc.assignedOic || (inc.assignedOic && inc.assignedOic.includes(opt.value))) {
        opt.selected = true;
        found = true;
        break;
      }
    }
    if (!found && inc.assignedOic && inc.assignedOic !== "Unassigned") {
      const newOpt = new Option(inc.assignedOic, inc.assignedOic, true, true);
      oicSelect.add(newOpt);
    }
  }

  document.getElementById("action-directive").value = inc.directives || "";

  toggleCsoActionFields();
  openModal("actionModal");
}

// Toggle display fields based on CSO Decision (Resolved, Not Resolved, Delete)
function toggleCsoActionFields() {
  const decision = document.getElementById("action-decision") ? document.getElementById("action-decision").value : "RESOLVED";
  const detailsSection = document.getElementById("cso-details-section");
  const deleteWarning = document.getElementById("cso-delete-warning");
  const submitBtn = document.getElementById("btn-cso-submit");
  const directiveLabel = document.getElementById("cso-directive-label");

  if (decision === "DELETE") {
    if (detailsSection) detailsSection.style.display = "none";
    if (deleteWarning) deleteWarning.style.display = "block";
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Permanently Delete Incident';
      submitBtn.style.background = "#dc2626";
    }
  } else if (decision === "RESOLVED") {
    if (detailsSection) detailsSection.style.display = "block";
    if (deleteWarning) deleteWarning.style.display = "none";
    if (directiveLabel) directiveLabel.textContent = "Resolution Summary / Directives";
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Mark as Resolved';
      submitBtn.style.background = "#10b981";
    }
  } else {
    // NOT_RESOLVED
    if (detailsSection) detailsSection.style.display = "block";
    if (deleteWarning) deleteWarning.style.display = "none";
    if (directiveLabel) directiveLabel.textContent = "CSO Directives & Investigation Notes";
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-clock"></i> Keep Not Resolved / Update Directives';
      submitBtn.style.background = "#0284c7";
    }
  }
}

// Delete directly from action modal footer button
async function deleteFromModal() {
  const id = parseInt(document.getElementById("action-incident-id").value);
  if (!id) return;
  closeModal("actionModal");
  await deleteIncident(id);
}

// Process CSO Take Action Submit to Database
async function handleActionSubmit(event) {
  event.preventDefault();

  const id = parseInt(document.getElementById("action-incident-id").value);
  const decision = document.getElementById("action-decision").value;

  if (decision === "DELETE") {
    closeModal("actionModal");
    await deleteIncident(id);
    return;
  }

  const updatedStatus = (decision === "RESOLVED") ? "CSO Resolved" : "Pending Action";
  const updatedOic = document.getElementById("action-assigned-oic") ? document.getElementById("action-assigned-oic").value : "Unassigned";
  const newDirective = document.getElementById("action-directive") ? document.getElementById("action-directive").value.trim() : "";

  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=cso_incident_action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incident_id: id,
        status: updatedStatus,
        assigned_oic: updatedOic,
        directive: newDirective
      })
    });

    const result = await res.json();
    if (result.status === 'success') {
      closeModal("actionModal");
      alert(result.message || 'CSO action saved successfully.');
      await fetchCsoIncidents();
    } else {
      alert('Error: ' + (result.message || 'Failed to update action.'));
    }
  } catch (err) {
    console.error('Error updating CSO action:', err);
    alert('Server communication error. Please try again.');
  }
}

// Delete Incident from Database
async function deleteIncident(id) {
  const inc = incidentData.find((item) => item.id === id);
  if (!inc) return;

  if (confirm(`Are you sure you want to permanently delete critical incident record ${inc.code}?`)) {
    try {
      const res = await fetch(`/Uniguard/BackEnd/index.php?action=delete_incident&id=${id}`, {
        method: 'POST'
      });
      const result = await res.json();
      if (result.status === 'success') {
        alert(result.message || 'Incident deleted.');
        await fetchCsoIncidents();
      } else {
        alert('Error: ' + (result.message || 'Failed to delete incident.'));
      }
    } catch (err) {
      console.error('Error deleting incident:', err);
      alert('Server communication error. Please try again.');
    }
  }
}

// Open Briefing Modal with Evidence Gallery
function openBriefingModal(id) {
  const inc = incidentData.find((item) => item.id === id);
  if (!inc) return;

  document.getElementById("briefing-code").textContent = `${inc.code} (${inc.status})`;
  document.getElementById("briefing-title").textContent = `${inc.type} - ${inc.sector} [${inc.location}]`;
  
  const formattedDetails = `
    <strong>Report Observations:</strong><br>${escapeHTML(inc.description)}
    <br><br>
    <strong>Resolution Status:</strong> ${escapeHTML(inc.status)}
    <br>
    <strong>Assigned OIC:</strong> ${escapeHTML(inc.assignedOic || "Unassigned")}
    <br>
    <strong>CSO Action Directives / OIC Remarks:</strong> ${escapeHTML(inc.directives || "No action log attached.")}
  `;
  document.getElementById("briefing-details").innerHTML = formattedDetails;

  // Render Evidence Pictures
  const galleryContainer = document.getElementById("briefing-evidence-gallery");
  galleryContainer.innerHTML = "";

  if (inc.evidence && inc.evidence.length > 0) {
    inc.evidence.forEach((imgUrl, idx) => {
      const imgAnchor = document.createElement("a");
      imgAnchor.href = imgUrl;
      imgAnchor.target = "_blank";
      imgAnchor.innerHTML = `
        <img src="${imgUrl}" alt="Evidence ${idx + 1}" style="width: 100%; height: 90px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.04)'" onmouseout="this.style.transform='scale(1)'">
      `;
      galleryContainer.appendChild(imgAnchor);
    });
  } else {
    galleryContainer.innerHTML = `<div style="font-size: 0.85rem; color: #94a3b8; grid-column: 1 / -1;">No evidence media uploaded for this incident.</div>`;
  }

  openModal("briefingModal");
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

document.querySelector('.sidebar-footer .btn-logout')?.addEventListener('click', function() {
  window.location.href = '../loginPage.html';
});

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
