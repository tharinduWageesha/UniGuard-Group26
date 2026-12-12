/**
 * UNIGUARD - OIC INCIDENT REVIEW & ESCALATION PORTAL
 * Enables OIC to review field reports from JSOs, take actions:
 * 1. Mark as Resolved
 * 2. Send to CSO as a Critical Incident
 * 3. Dismiss Incident
 * 4. Real-time Incident Briefing & Evidence Gallery
 */

let incidentsList = [];
let currentBriefingIncidentId = null;

document.addEventListener("DOMContentLoaded", () => {
  initClock();
  syncUserProfile();
  fetchIncidents();

  // Auto-refresh every 10 seconds for real-time telemetry
  setInterval(() => {
    fetchIncidents(true);
  }, 10000);

  // Close modals when clicking backdrop
  document.addEventListener("click", (e) => {
    const briefingModal = document.getElementById("briefingModal");
    const actionModal = document.getElementById("actionModal");
    if (briefingModal && e.target === briefingModal) {
      closeBriefingModal();
    }
    if (actionModal && e.target === actionModal) {
      closeActionModal();
    }
  });

  // Close modals on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeBriefingModal();
      closeActionModal();
    }
  });
});

/* ==========================================
   1. LIVE CLOCK & DATE
   ========================================== */
function initClock() {
  updateGreeting();
  function updateClock() {
    updateGreeting();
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

/**
 * Synchronize current logged-in OIC name
 */
function syncUserProfile() {
  try {
    const sessionUser = sessionStorage.getItem("uniguard_user");
    if (!sessionUser) return;
    const u = JSON.parse(sessionUser);
    const fname = (u.fname || '').trim();
    const lname = (u.lname || '').trim();
    const fullName = (fname || lname) ? `${fname} ${lname}`.trim() : (u.name || u.username || 'Officer In Charge');
    
    const topbarName = document.querySelector(".user-profile .user-name");
    if (topbarName) topbarName.textContent = fullName;
  } catch (e) {
    console.error("Error syncing OIC profile:", e);
  }
}

function getOicOfficerName() {
  try {
    const sessionUser = sessionStorage.getItem("uniguard_user");
    if (sessionUser) {
      const u = JSON.parse(sessionUser);
      const fname = (u.fname || '').trim();
      const lname = (u.lname || '').trim();
      if (fname || lname) return `${fname} ${lname}`.trim();
      if (u.name) return u.name;
    }
    const topbarName = document.querySelector(".user-profile .user-name");
    if (topbarName && topbarName.textContent.trim()) {
      return topbarName.textContent.trim();
    }
  } catch (e) {}
  return "Officer In Charge";
}

/* ==========================================
   2. FETCH & RENDER INCIDENTS FROM DATABASE
   ========================================== */
async function fetchIncidents(isSilent = false) {
  const tbody = document.getElementById("incidentsTableBody");
  if (!tbody && !isSilent) return;

  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=get_incidents&role=oic');
    const result = await res.json();

    if (result.status === 'success' && Array.isArray(result.data)) {
      incidentsList = result.data;
      
      // Update table if not currently actively typing a search or if initial load
      const searchInput = document.getElementById("tableFilterInput");
      const isFiltering = searchInput && searchInput.value.trim().length > 0;
      if (!isFiltering) {
        renderIncidentsTable(incidentsList);
      } else {
        filterIncidents();
      }

      updateIncidentMetrics(incidentsList);

      // If briefing modal is currently open, refresh its data in real time
      if (currentBriefingIncidentId) {
        refreshBriefingModalContent(currentBriefingIncidentId);
      }
    } else {
      if (!isSilent && tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #94a3b8;">No incident reports currently on file.</td></tr>`;
      }
      updateIncidentMetrics([]);
    }
  } catch (err) {
    if (!isSilent) {
      console.error("Failed to load incidents from backend:", err);
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #dc2626;">Error connecting to incidents database.</td></tr>`;
      }
    }
  }
}

function renderIncidentsTable(incidents) {
  const tbody = document.getElementById("incidentsTableBody");
  if (!tbody) return;

  tbody.innerHTML = "";

  if (incidents.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #94a3b8;">No incidents matching your filter.</td></tr>`;
    return;
  }

  incidents.forEach((inc) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", inc.code || inc.id);

    // Determine status badge
    let priorityBadge = '';
    if (inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical') {
      priorityBadge = `<span class="priority-badge critical"><i class="fa-solid fa-triangle-exclamation"></i> Critical (CSO)</span>`;
    } else if ((inc.status || '').toLowerCase() === 'resolved') {
      priorityBadge = `<span class="priority-badge low" style="background: #d1fae5; color: #059669; border: 1px solid #a7f3d0;"><i class="fa-solid fa-check"></i> Resolved</span>`;
    } else {
      priorityBadge = `<span class="priority-badge high" style="background: #fef3c7; color: #d97706; border: 1px solid #fde68a;">Pending Action</span>`;
    }

    // Determine review badge
    const isReviewed = (inc.review_status || '').toLowerCase() === 'reviewed';
    const reviewPill = isReviewed
      ? `<span class="status-pill completed"><i class="fa-solid fa-check"></i> Reviewed</span>`
      : `<span class="status-pill pending"><i class="fa-solid fa-clock"></i> Not Reviewed</span>`;

    const isEscalatedToCso = inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical';

    let actionButtons = '';
    if (isEscalatedToCso) {
      actionButtons = `
        <div class="action-btn-group" style="align-items: center; justify-content: flex-end;">
          <button class="icon-btn" title="View Incident Briefing & Evidence Gallery (CSO Critical Incident)" onclick="showBriefingModal(${inc.id})">
            <i class="fa-regular fa-eye"></i>
          </button>
          <span title="Incident marked as Critical and escalated to CSO. Only CSO can edit its status." style="display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 6px; font-size: 0.74rem; font-weight: 700; background: #fee2e2; color: #dc2626; border: 1px solid #fecaca; cursor: default;">
            <i class="fa-solid fa-lock"></i> CSO Control
          </span>
        </div>
      `;
    } else {
      actionButtons = `
        <div class="action-btn-group">
          <button class="icon-btn" title="View Incident Briefing & Evidence Gallery" onclick="showBriefingModal(${inc.id})">
            <i class="fa-regular fa-eye"></i>
          </button>
          <button class="icon-btn" title="Take OIC Action / Escalate" onclick="openActionModalById(${inc.id})">
            <i class="fa-solid fa-user-gear"></i>
          </button>
          <button class="icon-btn danger" title="Dismiss Incident" onclick="dismissIncident(${inc.id})">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      `;
    }

    tr.innerHTML = `
      <td>
        <strong>${escapeHTML(inc.code)}</strong><br>
        <span style="color: #334155; font-weight: 600;">${escapeHTML(inc.type)}</span>
      </td>
      <td>
        <span class="badge-tag">${escapeHTML(inc.sector)} [${escapeHTML(inc.location)}]</span>
      </td>
      <td>${priorityBadge}</td>
      <td>${reviewPill}</td>
      <td><strong>${escapeHTML(inc.reporting_jso || 'JSO Officer')}</strong></td>
      <td style="text-align: right;">
        ${actionButtons}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function updateIncidentMetrics(incidents) {
  const countReceived = document.getElementById("countReceived");
  const countEscalated = document.getElementById("countEscalated");
  const countResolved = document.getElementById("countResolved");

  const awaitingReview = incidents.filter(i => (i.review_status || '').toLowerCase() !== 'reviewed' && (i.status || '').toLowerCase() !== 'resolved').length;
  const escalatedToCso = incidents.filter(i => i.escalated_to_cso == 1).length;
  const resolvedCount = incidents.filter(i => (i.status || '').toLowerCase() === 'resolved').length;

  if (countReceived) countReceived.innerText = awaitingReview;
  if (countEscalated) countEscalated.innerText = escalatedToCso;
  if (countResolved) countResolved.innerText = resolvedCount;
}

/* ==========================================
   3. SEARCH / FILTER HANDLER
   ========================================== */
function filterIncidents() {
  const searchInput = document.getElementById("tableFilterInput") || document.getElementById("searchIncidents");
  if (!searchInput) return;

  const query = searchInput.value.toLowerCase().trim();
  if (!query) {
    renderIncidentsTable(incidentsList);
    return;
  }

  const filtered = incidentsList.filter((inc) => {
    return (
      (inc.code && inc.code.toLowerCase().includes(query)) ||
      (inc.type && inc.type.toLowerCase().includes(query)) ||
      (inc.sector && inc.sector.toLowerCase().includes(query)) ||
      (inc.location && inc.location.toLowerCase().includes(query)) ||
      (inc.reporting_jso && inc.reporting_jso.toLowerCase().includes(query)) ||
      (inc.status && inc.status.toLowerCase().includes(query)) ||
      (inc.review_status && inc.review_status.toLowerCase().includes(query))
    );
  });

  renderIncidentsTable(filtered);
}

/* ==========================================
   4. REAL-TIME INCIDENT BRIEFING & EVIDENCE GALLERY
   ========================================== */
function showBriefingModal(incidentId) {
  const inc = incidentsList.find(i => i.id === incidentId);
  if (!inc) return;

  currentBriefingIncidentId = inc.id;
  refreshBriefingModalContent(inc.id);

  const modal = document.getElementById('briefingModal');
  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('active');
  }
}

function refreshBriefingModalContent(incidentId) {
  const inc = incidentsList.find(i => i.id === incidentId);
  if (!inc) return;

  // 1. Reference Code
  const codeElem = document.getElementById('modalRefCode');
  if (codeElem) codeElem.innerText = inc.code;

  // 2. Status & Severity Badges
  const sevBadge = document.getElementById('modalSeverityBadge');
  if (sevBadge) {
    if (inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical') {
      sevBadge.innerHTML = `<span class="priority-badge critical"><i class="fa-solid fa-triangle-exclamation"></i> Critical (CSO)</span>`;
    } else if ((inc.status || '').toLowerCase() === 'resolved') {
      sevBadge.innerHTML = `<span class="priority-badge low" style="background: #d1fae5; color: #059669; border: 1px solid #a7f3d0;"><i class="fa-solid fa-check"></i> Resolved</span>`;
    } else {
      sevBadge.innerHTML = `<span class="priority-badge high" style="background: #fef3c7; color: #d97706; border: 1px solid #fde68a;">Pending Action</span>`;
    }
  }

  const revBadge = document.getElementById('modalReviewBadge');
  if (revBadge) {
    const isReviewed = (inc.review_status || '').toLowerCase() === 'reviewed';
    revBadge.innerHTML = isReviewed
      ? `<span class="status-pill completed"><i class="fa-solid fa-check"></i> Reviewed</span>`
      : `<span class="status-pill pending"><i class="fa-solid fa-clock"></i> Not Reviewed</span>`;
  }

  // 3. Date Time
  const dateElem = document.getElementById('modalDateTime');
  if (dateElem) {
    if (inc.created_at) {
      const dt = new Date(inc.created_at.replace(/-/g, "/"));
      dateElem.innerText = isNaN(dt.getTime()) ? inc.created_at : dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } else {
      dateElem.innerText = 'Recently Reported';
    }
  }

  // 4. Meta Details
  const typeElem = document.getElementById('modalType');
  if (typeElem) typeElem.innerText = inc.type || 'General Incident';

  const locElem = document.getElementById('modalLocation');
  if (locElem) locElem.innerText = `${inc.sector || 'General Sector'} [${inc.location || 'Campus Perimeter'}]`;

  const offElem = document.getElementById('modalOfficer');
  if (offElem) offElem.innerText = inc.reporting_jso || 'JSO Field Officer';

  const oicElem = document.getElementById('modalOic');
  if (oicElem) oicElem.innerText = inc.assigned_oic || 'Unassigned';

  // 5. Full Observations / Narrative
  const obsElem = document.getElementById('modalObservations');
  if (obsElem) obsElem.innerText = inc.description || 'No detailed incident description reported.';

  // 6. Security Directives & Remarks (Real-time)
  const dirSection = document.getElementById('modalDirectivesSection');
  const dirElem = document.getElementById('modalDirectives');
  const remarksText = (inc.directives || inc.oic_remarks || '').trim();
  if (dirSection && dirElem) {
    if (remarksText) {
      dirElem.innerText = remarksText;
      dirSection.style.display = 'block';
    } else {
      dirSection.style.display = 'none';
    }
  }

  // 7. Evidence Pictures Gallery (Real-Time Visual Log)
  const gallery = document.getElementById('modalEvidenceGallery');
  if (gallery) {
    gallery.innerHTML = '';
    const evidenceList = Array.isArray(inc.evidence) 
      ? inc.evidence.filter(url => url && typeof url === 'string' && url.trim().length > 0)
      : (inc.evidence && typeof inc.evidence === 'string' ? [inc.evidence] : []);

    if (evidenceList.length > 0) {
      evidenceList.forEach((imgUrl, idx) => {
        const item = document.createElement('div');
        item.style.position = 'relative';
        item.innerHTML = `
          <a href="${escapeHTML(imgUrl)}" target="_blank" title="Click to view full image in high resolution" style="display: block; overflow: hidden; border-radius: 8px; border: 1px solid #cbd5e1; box-shadow: 0 1px 3px rgba(0,0,0,0.1); background: #f8fafc;">
            <img src="${escapeHTML(imgUrl)}" alt="Evidence Photo ${idx + 1}" style="width: 100%; height: 110px; object-fit: cover; display: block; transition: transform 0.25s;" onmouseover="this.style.transform='scale(1.06)'" onmouseout="this.style.transform='scale(1)'">
          </a>
          <span style="position: absolute; bottom: 4px; right: 4px; background: rgba(15,23,42,0.8); color: #fff; font-size: 0.68rem; font-weight: 700; padding: 2px 6px; border-radius: 4px;">Photo ${idx + 1}</span>
        `;
        gallery.appendChild(item);
      });
    } else {
      gallery.innerHTML = `
        <div style="grid-column: 1 / -1; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 18px; text-align: center; color: #64748b; font-size: 0.88rem;">
          <i class="fa-regular fa-image" style="font-size: 1.5rem; margin-bottom: 6px; display: block; color: #94a3b8;"></i>
          No evidence pictures uploaded for this incident report.
        </div>
      `;
    }
  }

  // 8. OIC Action Button vs CSO Exclusive Control Notice
  const isEscalatedToCso = inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical';
  const btnTakeAction = document.getElementById('btnTakeActionFromModal');
  const lockNotice = document.getElementById('modalCsoLockNotice');

  if (isEscalatedToCso) {
    if (btnTakeAction) btnTakeAction.style.display = 'none';
    if (lockNotice) lockNotice.style.display = 'inline-flex';
  } else {
    if (btnTakeAction) btnTakeAction.style.display = 'inline-flex';
    if (lockNotice) lockNotice.style.display = 'none';
  }
}

function openActionFromCurrentBriefing() {
  if (currentBriefingIncidentId) {
    const id = currentBriefingIncidentId;
    const inc = incidentsList.find(i => i.id === id);
    if (inc && (inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical')) {
      alert(`Incident ${inc.code} has already been marked as a Critical Incident and sent to the Chief Security Officer (CSO). OICs cannot edit its status; only the CSO can handle it.`);
      return;
    }
    closeBriefingModal();
    openActionModalById(id);
  }
}

function closeBriefingModal() {
  const modal = document.getElementById('briefingModal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
  currentBriefingIncidentId = null;
}

/* ==========================================
   5. OIC ACTION & ESCALATION MODAL
   ========================================== */
function openActionModalById(incidentId) {
  const inc = incidentsList.find(i => i.id === incidentId);
  if (!inc) return;

  // STRICT LOCK: Once escalated as critical to CSO, OIC cannot edit it!
  if (inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical') {
    alert(`Incident ${inc.code} has already been escalated to the Chief Security Officer (CSO) as a critical incident. OICs cannot edit its status; only the CSO has authority to handle it.`);
    return;
  }

  const modal = document.getElementById('actionModal');
  if (!modal) return;

  document.getElementById('modalIncidentId').value = inc.id;

  const titleField = document.getElementById('modalIncidentTitle');
  if (titleField) {
    titleField.value = `${inc.code} - ${inc.type}`;
  }

  const jsoField = document.getElementById('modalJsoName');
  if (jsoField) {
    jsoField.value = inc.reporting_jso || 'JSO Field Officer';
  }

  // Preselect sensible default based on current state
  const actionTypeSelect = document.getElementById('modalActionType');
  if (actionTypeSelect) {
    actionTypeSelect.value = inc.escalated_to_cso == 1 ? 'ESCALATE_CSO' : 'RESOLVE';
  }

  const csoRemarks = document.getElementById('modalCsoRemarks');
  if (csoRemarks) csoRemarks.value = inc.oic_remarks || inc.directives || '';

  const resolveRemarks = document.getElementById('modalResolveRemarks');
  if (resolveRemarks) resolveRemarks.value = inc.oic_remarks || '';

  toggleActionFields();

  modal.style.display = 'flex';
  modal.classList.add('active');
}

function closeActionModal() {
  const modal = document.getElementById('actionModal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}

function toggleActionFields() {
  const actionType = document.getElementById('modalActionType').value;
  const escalateGroup = document.getElementById('escalateFieldGroup');
  const resolveGroup = document.getElementById('resolveFieldGroup');
  const dismissGroup = document.getElementById('dismissFieldGroup');
  const submitBtn = document.getElementById('btnSubmitAction');

  if (escalateGroup) escalateGroup.style.display = actionType === 'ESCALATE_CSO' ? 'block' : 'none';
  if (resolveGroup) resolveGroup.style.display = actionType === 'RESOLVE' ? 'block' : 'none';
  if (dismissGroup) dismissGroup.style.display = actionType === 'DISMISS' ? 'block' : 'none';

  if (!submitBtn) return;

  if (actionType === 'RESOLVE') {
    submitBtn.innerHTML = '<i class="fa-solid fa-check-circle"></i> Mark as Resolved';
    submitBtn.style.backgroundColor = '#10b981';
  } else if (actionType === 'ESCALATE_CSO') {
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send to CSO as Critical Incident';
    submitBtn.style.backgroundColor = '#dc2626';
  } else if (actionType === 'DISMISS') {
    submitBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Confirm Dismissal';
    submitBtn.style.backgroundColor = '#64748b';
  }
}

/**
 * Submit OIC Action to Backend
 */
async function submitOicAction() {
  const incidentId = document.getElementById('modalIncidentId').value;
  const actionType = document.getElementById('modalActionType').value;
  const oicName = getOicOfficerName();

  let remarks = '';
  if (actionType === 'ESCALATE_CSO') {
    const csoRemarksField = document.getElementById('modalCsoRemarks');
    remarks = csoRemarksField ? csoRemarksField.value.trim() : '';
    if (!remarks) {
      alert('Please enter remarks and situation assessment for the Chief Security Officer.');
      return;
    }
  } else if (actionType === 'RESOLVE') {
    const resolveField = document.getElementById('modalResolveRemarks');
    remarks = resolveField ? resolveField.value.trim() : 'Resolved on site by OIC.';
  }

  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=oic_incident_action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incident_id: incidentId,
        action: actionType,
        oic_remarks: remarks,
        oic_name: oicName
      })
    });

    const result = await res.json();
    if (result.status === 'success') {
      closeActionModal();
      alert(result.message || 'Action executed successfully.');
      await fetchIncidents();
    } else {
      alert('Error: ' + (result.message || 'Failed to apply action.'));
    }
  } catch (err) {
    console.error('Error submitting OIC action:', err);
    alert('Server communication error. Please try again.');
  }
}

/**
 * Direct Dismiss helper for row action button
 */
async function dismissIncident(incidentId) {
  const inc = incidentsList.find(i => i.id === incidentId);
  const code = inc ? inc.code : `Incident #${incidentId}`;

  // STRICT LOCK: Critical incidents escalated to CSO cannot be dismissed by OIC!
  if (inc && (inc.escalated_to_cso == 1 || (inc.severity || '').toLowerCase() === 'critical')) {
    alert(`Incident ${code} has been escalated to the CSO as a critical incident and cannot be dismissed by OIC.`);
    return;
  }

  if (!confirm(`Are you sure you want to dismiss ${code}? This incident report will be archived as non-actionable.`)) {
    return;
  }

  const oicName = getOicOfficerName();

  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=oic_incident_action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incident_id: incidentId,
        action: 'DISMISS',
        oic_name: oicName
      })
    });

    const result = await res.json();
    if (result.status === 'success') {
      alert(`Incident ${code} successfully dismissed.`);
      await fetchIncidents();
    } else {
      alert('Error: ' + (result.message || 'Failed to dismiss incident.'));
    }
  } catch (err) {
    console.error('Error dismissing incident:', err);
    alert('Server communication error. Please try again.');
  }
}

// Global window exposure
window.showBriefingModal = showBriefingModal;
window.closeBriefingModal = closeBriefingModal;
window.openActionFromCurrentBriefing = openActionFromCurrentBriefing;
window.openActionModalById = openActionModalById;
window.closeActionModal = closeActionModal;
window.toggleActionFields = toggleActionFields;
window.submitOicAction = submitOicAction;
window.dismissIncident = dismissIncident;
window.filterIncidents = filterIncidents;

// Backwards compatibility aliases
window.openBriefingModal = function(code, loc, title, desc, jso, directives, img) {
  const inc = incidentsList.find(i => i.code === code || i.id === code);
  if (inc) {
    showBriefingModal(inc.id);
  }
};
window.openActionModal = function(code, title, jso) {
  const inc = incidentsList.find(i => i.code === code || i.id === code);
  if (inc) {
    openActionModalById(inc.id);
  }
};
window.deleteIncident = function(target) {
  if (typeof target === 'number') {
    dismissIncident(target);
  } else if (target && target.closest) {
    const row = target.closest('tr');
    const idStr = row ? row.getAttribute('data-id') : null;
    const inc = incidentsList.find(i => String(i.id) === idStr || i.code === idStr);
    if (inc) dismissIncident(inc.id);
  }
};

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

document.querySelector('.sidebar-footer .btn-logout')?.addEventListener('click', async function() {
  try { await fetch('/Uniguard/BackEnd/index.php?action=logout'); } catch (e) {}
  sessionStorage.clear();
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
