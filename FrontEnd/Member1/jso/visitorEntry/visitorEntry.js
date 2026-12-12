/* ==========================================================
   JSO — VISITOR ENTRY & GATE CLEARANCE MANAGEMENT (v2.0)
   100% Real-Time Database Integration. No Mock / Sample Data.
   Strict Pass Verification & Directional Presence Enforcement.
   ========================================================== */

const API_BASE = '/Uniguard/BackEnd/index.php';

let currentVerifiedVisitor = null;
let lastObservedDate = new Date().toDateString();
let searchDebounceTimer = null;

// Helper: Format initials for avatar
function getInitials(name) {
  if (!name) return '--';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Helper: Format date string
function formatDateStr(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Helper: Format time string
function formatTimeStr(isoStr) {
  if (!isoStr) return '--';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// Helper: Format date & time
function formatDateTimeStr(isoStr) {
  if (!isoStr) return '--';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' +
         d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/**
 * 1. ACTIVE GATE SELECTOR MANAGEMENT
 */
function initGateSelector() {
  const gateSelect = document.getElementById('gateSelect');
  const gateDisplay = document.getElementById('activeGateDisplay');
  if (!gateSelect) return;

  const savedGate = localStorage.getItem('uniguard_active_gate');
  if (savedGate) {
    gateSelect.value = savedGate;
  }
  if (gateDisplay) {
    gateDisplay.textContent = gateSelect.value;
  }

  gateSelect.addEventListener('change', () => {
    localStorage.setItem('uniguard_active_gate', gateSelect.value);
    if (gateDisplay) {
      gateDisplay.textContent = gateSelect.value;
    }
  });
}

function getActiveGate() {
  const gateSelect = document.getElementById('gateSelect');
  return gateSelect ? gateSelect.value : 'Gate 01 - Main Entrance';
}

/**
 * 2. REAL-TIME VISITOR GATE STATS
 */
async function loadVisitorStats() {
  try {
    const res = await fetch(`${API_BASE}?action=get_visitor_stats`);
    const data = await res.json();
    if (data.status === 'success') {
      const elInside = document.getElementById('statInsideCount');
      const elEntries = document.getElementById('statTodayEntries');
      const elExits = document.getElementById('statTodayExits');
      const elPasses = document.getElementById('statTodayPasses');

      if (elInside) elInside.textContent = data.currently_inside ?? 0;
      if (elEntries) elEntries.textContent = data.today_entries ?? 0;
      if (elExits) elExits.textContent = data.today_exits ?? 0;
      if (elPasses) elPasses.textContent = data.today_passes ?? 0;
    }
  } catch (err) {
    console.error('Failed to load visitor stats:', err);
  }
}

/**
 * 3. REAL-TIME TODAY'S VISITOR MOVEMENTS LOG TABLE
 */
async function loadVisitorLogs(searchQuery = '') {
  const tbody = document.getElementById('logTableBody');
  const indicatorText = document.getElementById('logIndicatorText');
  const clearBtn = document.getElementById('btnClearVisitorSearch');
  if (!tbody) return;

  try {
    let url = `${API_BASE}?action=get_gate_logs&verification_type=VISITOR`;
    const cleanSearch = searchQuery.trim();
    if (cleanSearch) {
      url += `&search=${encodeURIComponent(cleanSearch)}`;
      if (clearBtn) clearBtn.style.display = 'block';
    } else {
      if (clearBtn) clearBtn.style.display = 'none';
    }

    const res = await fetch(url);
    const result = await res.json();

    if (result.status !== 'success' || !Array.isArray(result.data)) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#ef4444;padding:1.5rem;">Failed to load visitor movements.</td></tr>`;
      return;
    }

    const logs = result.data;

    // Update indicator
    if (indicatorText) {
      if (cleanSearch) {
        indicatorText.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> Search results for "<strong>${escapeHtml(cleanSearch)}</strong>": ${logs.length} record(s) found across all history`;
      } else {
        indicatorText.innerHTML = `<i class="fa-solid fa-list-check"></i> Showing latest records for today (Total Today: <strong>${result.today_count ?? logs.length}</strong>)`;
      }
    }

    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:2rem;">
        <i class="fa-solid fa-clipboard-check" style="font-size:1.5rem;color:#cbd5e1;display:block;margin-bottom:0.5rem;"></i>
        ${cleanSearch ? 'No matching visitor records found.' : "No visitor movements recorded for today yet."}
      </td></tr>`;
      return;
    }

    tbody.innerHTML = logs.map(row => {
      const isEntry = (row.movement_type || '').toUpperCase() === 'ENTRY';
      const pillClass = isEntry ? 'movement-pill entry' : 'movement-pill exit';
      const pillIcon = isEntry ? 'fa-right-to-bracket' : 'fa-arrow-right-from-bracket';
      const pillLabel = isEntry ? 'ENTRY' : 'EXIT';

      const timeFormatted = formatDateTimeStr(row.created_at);
      const gateFormatted = escapeHtml(row.gate_name || 'Main Gate');
      const passId = escapeHtml(row.identifier || '--');
      const visitorName = escapeHtml(row.person_name || 'Visitor');
      const officer = escapeHtml(row.jso_name || (row.jso_badge ? `JSO ${row.jso_badge}` : 'Security Officer'));

      return `
        <tr>
          <td><strong style="color:#0f172a;">${timeFormatted}</strong></td>
          <td><span style="color:#475569;font-weight:600;"><i class="fa-solid fa-torii-gate" style="color:#94a3b8;margin-right:4px;"></i>${gateFormatted}</span></td>
          <td><span class="badge-ref-id">${passId}</span></td>
          <td><strong>${visitorName}</strong></td>
          <td><span style="font-size:0.8rem;color:#64748b;">Visitor Gate Clearance</span></td>
          <td>
            <span class="${pillClass}">
              <i class="fa-solid ${pillIcon}"></i> ${pillLabel}
            </span>
          </td>
          <td><span style="font-size:0.75rem;color:#64748b;font-weight:600;">${officer}</span></td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    console.error('Error fetching gate logs:', err);
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#ef4444;padding:1.5rem;">Connection error loading movements.</td></tr>`;
  }
}

/**
 * 4. VERIFY VISITOR PASS
 * Only visitors whose pass is issued by OIC (status === 'Pass Issued') and valid for today are authorized.
 */
async function verifyVisitorPass(query) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) {
    alert('Please enter a Visitor Pass ID (Ref No) or NIC number.');
    return;
  }

  const statusBadge = document.getElementById('visitorStatusBadge');
  const detailsCard = document.getElementById('verificationDetailsCard');
  const resultEmpty = document.getElementById('resultEmpty');
  const resultPanel = document.getElementById('resultPanel');

  if (statusBadge) {
    statusBadge.className = 'status-badge ready';
    statusBadge.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Verifying...';
  }

  try {
    const res = await fetch(`${API_BASE}?action=verify_visitor_pass&pass_id=${encodeURIComponent(cleanQuery)}`);
    const resp = await res.json();

    if (resp.status !== 'success' || !resp.data) {
      // 404 Not Found or Unrecognized Pass ID
      renderUnrecognizedPass(cleanQuery, resp.message || 'Visitor record not found in system.');
      return;
    }

    const visitor = resp.data;
    const isAuthorized = !!resp.authorized;
    const presence = resp.presence || {
      is_inside: false,
      entry_state: 0,
      can_record_entry: true,
      can_record_exit: false
    };

    currentVerifiedVisitor = {
      ...visitor,
      isAuthorized,
      presence
    };

    renderVisitorDetails(currentVerifiedVisitor, resp);

  } catch (err) {
    console.error('Error verifying pass:', err);
    alert('Failed to connect to verification server. Please try again.');
    if (statusBadge) {
      statusBadge.className = 'status-badge ready';
      statusBadge.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Ready';
    }
  }
}

/**
 * Render when pass ID is completely not found in database
 */
function renderUnrecognizedPass(query, errorMsg) {
  currentVerifiedVisitor = null;
  const statusBadge = document.getElementById('visitorStatusBadge');
  const detailsCard = document.getElementById('verificationDetailsCard');
  const resultEmpty = document.getElementById('resultEmpty');
  const resultPanel = document.getElementById('resultPanel');
  const visitorDataBody = document.getElementById('visitorDataBody');

  if (statusBadge) {
    statusBadge.className = 'status-badge denied';
    statusBadge.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> UNRECOGNIZED';
  }
  if (detailsCard) {
    detailsCard.classList.add('state-denied');
  }

  if (resultEmpty) resultEmpty.style.display = 'none';
  if (resultPanel) resultPanel.style.display = 'block';

  // Banner: Keep only the Access Denied - Unrecognized Pass banner
  const banner = document.getElementById('clearanceBanner');
  const bannerIcon = document.getElementById('clearanceBannerIcon');
  const bannerTitle = document.getElementById('clearanceBannerTitle');
  const bannerDesc = document.getElementById('clearanceBannerDesc');
  if (banner) banner.className = 'clearance-banner denied';
  if (bannerIcon) bannerIcon.className = 'fa-solid fa-triangle-exclamation';
  if (bannerTitle) bannerTitle.textContent = 'ACCESS DENIED - UNRECOGNIZED PASS';
  if (bannerDesc) bannerDesc.textContent = `No visitor request or pass found for identifier: "${query}". Please check the Pass ID or NIC number.`;

  // Hide the profile header, details grid, and action buttons when unrecognized
  if (visitorDataBody) {
    visitorDataBody.style.display = 'none';
  }

  // Ensure movement buttons are disabled
  setButtonsState({
    canEntry: false,
    canExit: false,
    hint: ''
  });
}

/**
 * Render loaded visitor pass details and enforce direction rules
 */
function renderVisitorDetails(visitor, apiResponse) {
  const statusBadge = document.getElementById('visitorStatusBadge');
  const detailsCard = document.getElementById('verificationDetailsCard');
  const resultEmpty = document.getElementById('resultEmpty');
  const resultPanel = document.getElementById('resultPanel');
  const visitorDataBody = document.getElementById('visitorDataBody');

  const isAuthorized = visitor.isAuthorized;
  const presence = visitor.presence;

  if (visitorDataBody) {
    visitorDataBody.style.display = 'block';
  }

  if (detailsCard) {
    if (isAuthorized) {
      detailsCard.classList.remove('state-denied');
    } else {
      detailsCard.classList.add('state-denied');
    }
  }

  if (statusBadge) {
    if (isAuthorized) {
      statusBadge.className = 'status-badge authorized';
      statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> VERIFIED & AUTHORIZED';
    } else {
      statusBadge.className = 'status-badge denied';
      statusBadge.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> ACCESS DENIED';
    }
  }

  if (resultEmpty) resultEmpty.style.display = 'none';
  if (resultPanel) resultPanel.style.display = 'block';

  // Banner
  const banner = document.getElementById('clearanceBanner');
  const bannerIcon = document.getElementById('clearanceBannerIcon');
  const bannerTitle = document.getElementById('clearanceBannerTitle');
  const bannerDesc = document.getElementById('clearanceBannerDesc');

  if (isAuthorized) {
    if (banner) banner.className = 'clearance-banner authorized';
    if (bannerIcon) bannerIcon.className = 'fa-solid fa-circle-check';
    if (bannerTitle) bannerTitle.textContent = 'ACCESS AUTHORIZED';
    if (bannerDesc) bannerDesc.textContent = apiResponse.message || 'Active visitor pass verified and authorized for entry today.';
  } else {
    if (banner) banner.className = 'clearance-banner denied';
    if (bannerIcon) bannerIcon.className = 'fa-solid fa-triangle-exclamation';
    if (bannerTitle) bannerTitle.textContent = 'ACCESS DENIED';
    if (bannerDesc) bannerDesc.textContent = apiResponse.message || 'Visitor pass is not authorized for campus entry.';
  }

  // Profile Header
  const avatarEl = document.getElementById('resultAvatar');
  if (avatarEl) {
    avatarEl.textContent = getInitials(visitor.full_name);
    avatarEl.className = isAuthorized ? 'v-avatar-circle' : 'v-avatar-circle denied-avatar';
  }

  document.getElementById('resultName').textContent = visitor.full_name || 'Unnamed Visitor';
  document.getElementById('resultRefNo').textContent = visitor.ref_no || '--';

  const statusPill = document.getElementById('resultPassStatus');
  if (statusPill) {
    const rawStat = (visitor.status || '').toLowerCase();
    statusPill.textContent = visitor.status || 'Pending';
    if (rawStat === 'pass issued') {
      statusPill.className = 'badge-status-pill pass-issued';
    } else if (rawStat === 'rejected') {
      statusPill.className = 'badge-status-pill rejected';
    } else {
      statusPill.className = 'badge-status-pill pending';
    }
  }

  // Key-Value Grid
  document.getElementById('resultNic').textContent = visitor.nic || '--';
  document.getElementById('resultDept').textContent = visitor.department || 'General University';
  document.getElementById('resultPurpose').textContent = visitor.purpose || 'Official Visit';

  const dateStr = formatDateStr(visitor.visit_date);
  const timeStr = visitor.visit_time ? visitor.visit_time : '';
  document.getElementById('resultDateTime').textContent = dateStr + (timeStr ? ` at ${timeStr}` : '');

  document.getElementById('resultVehicle').textContent = visitor.vehicle_no ? visitor.vehicle_no : 'Pedestrian (No Vehicle)';
  document.getElementById('resultContact').textContent = visitor.contact_phone || visitor.contact || '--';

  let issuedByText = 'Pending OIC Issue';
  if (visitor.issued_by_oic) {
    issuedByText = `OIC (${visitor.issued_by_oic})`;
  } else if (visitor.assigned_oic) {
    issuedByText = `Assigned to ${visitor.assigned_oic} (Pass Not Issued)`;
  }
  document.getElementById('resultIssuedBy').textContent = issuedByText;

  // Campus Presence State
  const presenceEl = document.getElementById('resultPresence');
  if (presenceEl) {
    if (presence.is_inside) {
      const gateNote = presence.last_gate ? ` at ${presence.last_gate}` : '';
      const timeNote = presence.last_movement_time ? ` (${formatTimeStr(presence.last_movement_time)})` : '';
      presenceEl.innerHTML = `<span style="color:#2563eb;font-weight:800;"><i class="fa-solid fa-circle-dot"></i> Inside Campus (Entry=1)</span><br><small style="color:#64748b;">Entered${gateNote}${timeNote}</small>`;
    } else {
      presenceEl.innerHTML = `<span style="color:#10b981;font-weight:800;"><i class="fa-regular fa-circle-check"></i> Outside Campus (Exit=0)</span>`;
    }
  }

  // Directional Action Buttons
  // Rule: "record entry only canrecord if exit-0 exit is can record only if entry=1"
  if (!isAuthorized) {
    // Both disabled
    setButtonsState({
      canEntry: false,
      canExit: false,
      hint: 'Both Entry and Exit are blocked. Gate clearance is only granted for valid issued passes.'
    });
  } else {
    if (presence.is_inside) {
      // Inside -> Only EXIT allowed
      setButtonsState({
        canEntry: false,
        canExit: true,
        hint: 'Visitor is currently INSIDE campus (Entry=1). Only EXIT can be recorded.'
      });
    } else {
      // Outside -> Only ENTRY allowed
      setButtonsState({
        canEntry: true,
        canExit: false,
        hint: 'Visitor is currently OUTSIDE campus (Exit=0). Only ENTRY can be recorded.'
      });
    }
  }
}

/**
 * Helper: Configure Entry / Exit Buttons state
 */
function setButtonsState({ canEntry, canExit, hint }) {
  const btnEntry = document.getElementById('recordEntryBtn');
  const btnExit = document.getElementById('recordExitBtn');
  const hintEl = document.getElementById('actionRuleHint');

  if (btnEntry) {
    btnEntry.disabled = !canEntry;
    if (canEntry) {
      btnEntry.classList.remove('btn-disabled');
    } else {
      btnEntry.classList.add('btn-disabled');
    }
  }

  if (btnExit) {
    btnExit.disabled = !canExit;
    if (canExit) {
      btnExit.classList.remove('btn-disabled');
    } else {
      btnExit.classList.add('btn-disabled');
    }
  }

  if (hintEl && hint) {
    hintEl.textContent = hint;
  }
}

/**
 * 5. RECORD GATE MOVEMENT (ENTRY or EXIT)
 */
async function recordVisitorAction(movementType) {
  if (!currentVerifiedVisitor) {
    alert('No visitor pass loaded. Please verify a visitor pass first.');
    return;
  }

  if (!currentVerifiedVisitor.isAuthorized) {
    alert('Access Denied: This visitor request has not been authorized with an active pass issued for today.');
    return;
  }

  const isEntry = movementType === 'ENTRY';
  const currentInside = currentVerifiedVisitor.presence && currentVerifiedVisitor.presence.is_inside;

  // Strict UI check
  if (isEntry && currentInside) {
    alert('Cannot record ENTRY: Visitor is already inside campus (Entry=1). You can only record EXIT.');
    return;
  }
  if (!isEntry && !currentInside) {
    alert('Cannot record EXIT: Visitor is currently outside campus (Exit=0). You can only record ENTRY.');
    return;
  }

  const activeGate = getActiveGate();
  const btnEntry = document.getElementById('recordEntryBtn');
  const btnExit = document.getElementById('recordExitBtn');

  // Disable buttons while saving
  if (btnEntry) btnEntry.disabled = true;
  if (btnExit) btnExit.disabled = true;

  try {
    const payload = {
      gate_name: activeGate,
      verification_type: 'VISITOR',
      identifier: currentVerifiedVisitor.ref_no,
      alt_identifier: currentVerifiedVisitor.nic || currentVerifiedVisitor.vehicle_no || '',
      person_name: currentVerifiedVisitor.full_name + (currentVerifiedVisitor.department ? ` (${currentVerifiedVisitor.department})` : ''),
      movement_type: movementType,
      status: 'Authorized'
    };

    const res = await fetch(`${API_BASE}?action=log_gate_movement`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await res.json();

    if (result.status !== 'success') {
      alert(`Error: ${result.message || 'Failed to record movement.'}`);
      // Re-enable according to current presence
      if (currentInside) {
        setButtonsState({ canEntry: false, canExit: true });
      } else {
        setButtonsState({ canEntry: true, canExit: false });
      }
      return;
    }

    // Success! Update presence state
    const newIsInside = (movementType === 'ENTRY');
    currentVerifiedVisitor.presence = {
      is_inside: newIsInside,
      entry_state: newIsInside ? 1 : 0,
      last_movement: movementType,
      last_movement_time: new Date().toISOString(),
      last_gate: activeGate,
      can_record_entry: !newIsInside,
      can_record_exit: newIsInside
    };

    // Update presence label on screen
    const presenceEl = document.getElementById('resultPresence');
    if (presenceEl) {
      if (newIsInside) {
        presenceEl.innerHTML = `<span style="color:#2563eb;font-weight:800;"><i class="fa-solid fa-circle-dot"></i> Inside Campus (Entry=1)</span><br><small style="color:#64748b;">Entered at ${activeGate} (Just now)</small>`;
      } else {
        presenceEl.innerHTML = `<span style="color:#10b981;font-weight:800;"><i class="fa-regular fa-circle-check"></i> Outside Campus (Exit=0)</span><br><small style="color:#64748b;">Exited at ${activeGate} (Just now)</small>`;
      }
    }

    // Update buttons according to the new presence
    if (newIsInside) {
      setButtonsState({
        canEntry: false,
        canExit: true,
        hint: 'Visitor is now INSIDE campus (Entry=1). Next allowed action is EXIT.'
      });
    } else {
      setButtonsState({
        canEntry: true,
        canExit: false,
        hint: 'Visitor is now OUTSIDE campus (Exit=0). Next allowed action is ENTRY.'
      });
    }

    // Refresh Visitor movements table & Stats
    await loadVisitorLogs();
    await loadVisitorStats();

    alert(`Visitor ${movementType} recorded successfully for ${currentVerifiedVisitor.full_name} (${currentVerifiedVisitor.ref_no}) at ${activeGate}.`);

  } catch (err) {
    console.error('Error logging visitor movement:', err);
    alert('Network error recording visitor movement. Please try again.');
  }
}

/**
 * 6. DATE CHANGE WATCHER (Refreshes on new day)
 */
function initDayChangeWatcher() {
  setInterval(() => {
    const todayStr = new Date().toDateString();
    if (todayStr !== lastObservedDate) {
      console.log('New day detected. Refreshing today visitor movements table and statistics...');
      lastObservedDate = todayStr;
      loadVisitorLogs();
      loadVisitorStats();
    }
  }, 30000); // Check every 30 seconds
}

/**
 * 7. CLEAR CURRENT SELECTION
 */
function clearVisitorSelection() {
  currentVerifiedVisitor = null;
  const input = document.getElementById('visitorInput');
  if (input) input.value = '';

  const statusBadge = document.getElementById('visitorStatusBadge');
  if (statusBadge) {
    statusBadge.className = 'status-badge ready';
    statusBadge.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Ready';
  }

  const detailsCard = document.getElementById('verificationDetailsCard');
  if (detailsCard) {
    detailsCard.classList.remove('state-denied');
  }

  const resultEmpty = document.getElementById('resultEmpty');
  const resultPanel = document.getElementById('resultPanel');
  const visitorDataBody = document.getElementById('visitorDataBody');
  if (resultEmpty) resultEmpty.style.display = 'flex';
  if (resultPanel) resultPanel.style.display = 'none';
  if (visitorDataBody) visitorDataBody.style.display = 'block';

  if (input) input.focus();
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * DOM Ready Initialization
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Gate selector
  initGateSelector();

  // 2. Load Real-Time Statistics & Logs
  loadVisitorStats();
  loadVisitorLogs();

  // 3. Start Day Change Watcher
  initDayChangeWatcher();

  // 4. Input & Search Bindings
  const visitorInput = document.getElementById('visitorInput');
  const loadBtn = document.getElementById('loadVisitorBtn');
  const clearBtn = document.getElementById('clearVisitorBtn');

  if (loadBtn) {
    loadBtn.addEventListener('click', () => {
      verifyVisitorPass(visitorInput.value);
    });
  }

  if (visitorInput) {
    visitorInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        verifyVisitorPass(visitorInput.value);
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', clearVisitorSelection);
  }

  // 5. Entry & Exit Movement Buttons
  const btnEntry = document.getElementById('recordEntryBtn');
  const btnExit = document.getElementById('recordExitBtn');

  if (btnEntry) {
    btnEntry.addEventListener('click', () => recordVisitorAction('ENTRY'));
  }
  if (btnExit) {
    btnExit.addEventListener('click', () => recordVisitorAction('EXIT'));
  }

  // 6. Search Bar in Visitor Movements Table
  const searchInput = document.getElementById('visitorLogSearch');
  const btnClearSearch = document.getElementById('btnClearVisitorSearch');

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        loadVisitorLogs(searchInput.value);
      }, 300);
    });
  }

  if (btnClearSearch) {
    btnClearSearch.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      loadVisitorLogs('');
    });
  }
});
