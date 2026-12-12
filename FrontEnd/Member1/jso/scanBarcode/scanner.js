/* =========================================================
   JSO BARCODE & VEHICLE SCANNER CONTROLLER (WITH REAL-TIME DB)
   ========================================================= */

// Mock Database fallback for legacy/sample entries
const MOCK_SECURITY_DATABASE = {
  // Student & Staff IDs
  "STU-220045A": {
    category: "STUDENT",
    type: "Student ID Pass",
    name: "Kamal Gunawardena",
    id: "Index: 220045A",
    destination: "Faculty of Science",
    validDate: "Active Student",
    photo: "https://i.pravatar.cc/100?img=15"
  },
  "STF-402": {
    category: "STAFF",
    type: "Academic Staff ID",
    name: "Prof. S.K. Jayawardena",
    id: "Staff ID: STF-402",
    destination: "Computer Center",
    validDate: "Active Staff",
    photo: "https://i.pravatar.cc/100?img=53"
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const barcodeForm = document.getElementById("barcodeForm");
  const gateSelect = document.getElementById("gateSelect");
  const inputElem = document.getElementById("barcodeInput");
  const btnClearScan = document.getElementById("btnClearScan");
  const quickChips = document.querySelectorAll(".quick-chip");

  if (barcodeForm) {
    barcodeForm.addEventListener("submit", processBarcodeScan);
  }

  // Update active gate indicator
  if (gateSelect) {
    gateSelect.addEventListener("change", (e) => {
      const selectedGateDisplay = document.getElementById("selectedGateDisplay");
      if (selectedGateDisplay) {
        selectedGateDisplay.textContent = e.target.value;
      }
    });
  }

  // Clear / Reset button
  if (btnClearScan) {
    btnClearScan.addEventListener("click", () => {
      resetVerificationState();
    });
  }

  // Quick Test Chips
  quickChips.forEach(chip => {
    chip.addEventListener("click", () => {
      const code = chip.dataset.code;
      if (inputElem && code) {
        inputElem.value = code;
        inputElem.focus();
        if (barcodeForm) {
          barcodeForm.dispatchEvent(new Event("submit", { cancelable: true }));
        }
      }
    });
  });

  if (inputElem) inputElem.focus();

  // Gate movements search box & clear
  const gateLogSearch = document.getElementById("gateLogSearch");
  const btnClearGateSearch = document.getElementById("btnClearGateSearch");
  let searchDebounceTimer = null;

  if (gateLogSearch) {
    gateLogSearch.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      if (btnClearGateSearch) {
        btnClearGateSearch.style.display = val ? "inline-flex" : "none";
      }
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        loadGateMovements(val);
      }, 300);
    });

    gateLogSearch.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        clearGateLogSearch();
      }
    });
  }

  if (btnClearGateSearch) {
    btnClearGateSearch.addEventListener("click", () => {
      clearGateLogSearch();
    });
  }

  // Load last 15 gate movements for today from DB
  loadGateMovements();

  // Watch for the beginning of a new day (midnight) and auto-refresh
  initDayChangeWatcher();
});

/**
 * Resets the verification details panel back to empty state
 */
function resetVerificationState() {
  const inputElem = document.getElementById("barcodeInput");
  const detailsContainer = document.getElementById("scanDetailsContainer");
  const statusBadge = document.getElementById("scanStatusBadge");

  if (inputElem) {
    inputElem.value = "";
    inputElem.focus();
  }

  if (statusBadge) {
    statusBadge.className = "status-badge ready";
    statusBadge.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Ready`;
  }

  if (detailsContainer) {
    detailsContainer.innerHTML = `
      <div class="empty-verification-state">
        <div class="empty-icon-wrap">
          <i class="fa-solid fa-id-card-clip"></i>
        </div>
        <h4>No Pass or Vehicle Scanned</h4>
        <p>Scan a vehicle pass, night permit, visitor pass, or student/staff ID using the scanner on the left to view verification details.</p>
      </div>
    `;
  }
}

/**
 * Handles barcode scan submit
 */
async function processBarcodeScan(event) {
  event.preventDefault();

  const inputElem = document.getElementById("barcodeInput");
  const barcodeValue = inputElem.value.trim().toUpperCase();

  if (!barcodeValue) return;

  const detailsContainer = document.getElementById("scanDetailsContainer");
  const statusBadge = document.getElementById("scanStatusBadge");

  statusBadge.className = "status-badge verifying";
  statusBadge.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Verifying...`;

  // 1. STEP 1: Query Vehicle Passes Database first (e.g., "CP BD-9821", barcode "UGVP-...", or pass code "VP-...")
  try {
    const res = await fetch(`/Uniguard/BackEnd/index.php?action=verify_vehicle_pass&vehicle_no=${encodeURIComponent(barcodeValue)}`);
    const result = await res.json();

    if (res.ok && result.status === "success" && result.data) {
      renderVehicleScanResult(result.data, result, statusBadge, detailsContainer, inputElem);
      return;
    }
  } catch (err) {
    console.warn("Vehicle pass verification API error:", err);
  }

  // 2. STEP 2: Query Visitor Passes Database
  try {
    const res = await fetch(`/Uniguard/BackEnd/index.php?action=verify_visitor_pass&pass_id=${encodeURIComponent(barcodeValue)}`);
    const result = await res.json();

    if (res.ok && result.status === "success" && result.data) {
      const v = result.data;
      const isAuthorized = result.authorized === true;

      if (isAuthorized) {
        statusBadge.className = "status-badge success";
        statusBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> ACCESS AUTHORIZED`;

        const visitorPresence = result.presence || { is_inside: false, entry_state: 0 };
        const isVisitorInside = (visitorPresence.is_inside === true || visitorPresence.entry_state === 1);

        detailsContainer.innerHTML = `
          <div class="verified-result-box">
            <div class="result-hero-row">
              <div class="visitor-hero-card">
                <i class="fa-solid fa-id-card-clip"></i>
                <div>
                  <span class="visitor-ref">${escapeHtml(v.ref_no)}</span>
                  <h3 class="visitor-name">${escapeHtml(v.full_name)}</h3>
                </div>
              </div>
              <div class="pass-type-badge visitor">
                <i class="fa-solid fa-user-check"></i> Official Visitor Pass
              </div>
            </div>

            <div class="verified-info-grid">
              <div class="info-cell">
                <span class="cell-label"><i class="fa-solid fa-id-card"></i> NIC / Contact</span>
                <strong class="cell-value">${escapeHtml(v.nic)}</strong>
                <small class="cell-sub">Tel: ${escapeHtml(v.contact_phone || 'N/A')}</small>
              </div>
              <div class="info-cell">
                <span class="cell-label"><i class="fa-solid fa-building"></i> Permitted Area</span>
                <strong class="cell-value text-indigo">${escapeHtml(v.department)}</strong>
                <small class="cell-sub">Purpose: ${escapeHtml(v.purpose || 'Official Visit')}</small>
              </div>
              <div class="info-cell">
                <span class="cell-label"><i class="fa-solid fa-calendar-day"></i> Scheduled Visit</span>
                <strong class="cell-value">${v.visit_date} at ${v.visit_time}</strong>
                <small class="cell-sub">Issued by: ${escapeHtml(v.issued_by_oic || 'Sector OIC')}</small>
              </div>
              <div class="info-cell">
                <span class="cell-label"><i class="fa-solid fa-car-side"></i> Vehicle Details</span>
                <strong class="cell-value">${escapeHtml(v.vehicle_no || 'Pedestrian (No Vehicle)')}</strong>
                <small class="cell-sub">Visitor Transport</small>
              </div>
            </div>

            <div class="verification-actions">
              <button class="btn-action-entry ${isVisitorInside ? 'btn-disabled' : ''}" 
                      ${isVisitorInside ? 'disabled title="Only EXIT can be recorded (Visitor already inside)."' : ''} 
                      onclick="recordGateMovement('${escapeHtml(v.ref_no)}', '${escapeHtml(v.full_name)} (Visitor - ${escapeHtml(v.department)})', 'VISITOR', 'ENTRY', '${escapeHtml(v.vehicle_no || '')}')">
                <i class="fa-solid fa-right-to-bracket"></i> Record Visitor ENTRY
              </button>
              <button class="btn-action-exit ${!isVisitorInside ? 'btn-disabled' : ''}" 
                      ${!isVisitorInside ? 'disabled title="Only ENTRY can be recorded (Visitor currently outside)."' : ''} 
                      onclick="recordGateMovement('${escapeHtml(v.ref_no)}', '${escapeHtml(v.full_name)} (Visitor - ${escapeHtml(v.department)})', 'VISITOR', 'EXIT', '${escapeHtml(v.vehicle_no || '')}')">
                <i class="fa-solid fa-right-from-bracket"></i> Record Visitor EXIT
              </button>
            </div>
          </div>
        `;
        inputElem.value = "";
        inputElem.focus();
        return;
      } else {
        const isDateInvalid = result.date_valid === false;
        const dateStatus = result.date_status || "";

        let badgeText = "ACCESS DENIED";
        let badgeClass = "danger";
        let iconClass = "fa-ban";

        if (isDateInvalid) {
          if (dateStatus === "future") {
            badgeText = "NOT VALID TODAY (FUTURE DATE)";
            badgeClass = "warning";
            iconClass = "fa-calendar-days";
          } else if (dateStatus === "expired") {
            badgeText = "PASS EXPIRED";
            badgeClass = "danger";
            iconClass = "fa-calendar-xmark";
          }
        } else {
          badgeText = "PASS NOT ISSUED (PENDING)";
          badgeClass = "warning";
          iconClass = "fa-hourglass-half";
        }

        statusBadge.className = `status-badge ${badgeClass}`;
        statusBadge.innerHTML = `<i class="fa-solid ${iconClass}"></i> ${badgeText}`;

        detailsContainer.innerHTML = `
          <div class="verified-result-box">
            <div class="result-hero-row">
              <div class="visitor-hero-card" style="border-color:#fca5a5;">
                <i class="fa-solid fa-id-card-clip text-danger"></i>
                <div>
                  <span class="visitor-ref">${escapeHtml(v.ref_no)}</span>
                  <h3 class="visitor-name">${escapeHtml(v.full_name)}</h3>
                </div>
              </div>
              <div class="pass-type-badge danger">
                <i class="fa-solid fa-ban"></i> Status: ${escapeHtml(v.status || 'Pending')}
              </div>
            </div>

            <div class="alert-notice error">
              <i class="fa-solid fa-triangle-exclamation"></i>
              <span><strong>Security Notice:</strong> ${escapeHtml(result.message)}</span>
            </div>

            <div class="verified-info-grid">
              <div class="info-cell">
                <span class="cell-label"><i class="fa-solid fa-calendar-day"></i> Scheduled Date</span>
                <strong class="cell-value">${v.visit_date} (${v.visit_time})</strong>
                <small class="cell-sub">Today: ${result.today || new Date().toISOString().split('T')[0]}</small>
              </div>
              <div class="info-cell">
                <span class="cell-label"><i class="fa-solid fa-building"></i> Destination</span>
                <strong class="cell-value">${escapeHtml(v.department)}</strong>
                <small class="cell-sub">NIC: ${escapeHtml(v.nic)}</small>
              </div>
            </div>

            <div class="unauthorized-footer">
              <i class="fa-solid fa-hand"></i> Visitor entry is NOT authorized. Instruct visitor to obtain proper clearance.
            </div>
          </div>
        `;
        inputElem.value = "";
        inputElem.focus();
        return;
      }
    }
  } catch (err) {
    console.warn("DB visitor pass lookup error:", err);
  }

  // 3. STEP 3: Query Database for Student / Staff Personnel ID
  try {
    const pRes = await fetch(`/Uniguard/BackEnd/index.php?action=verify_personnel&identifier=${encodeURIComponent(barcodeValue)}`);
    const pResult = await pRes.json();

    if (pRes.ok && pResult.status === "success" && pResult.data) {
      const record = pResult.data;
      const isAuthorized = pResult.authorized === true;

      statusBadge.className = isAuthorized ? "status-badge success" : "status-badge danger";
      statusBadge.innerHTML = isAuthorized 
        ? `<i class="fa-solid fa-circle-check"></i> ACCESS AUTHORIZED`
        : `<i class="fa-solid fa-ban"></i> ACCESS DENIED (INACTIVE)`;

      let isPersonInside = false;
      try {
        const presRes = await fetch(`/Uniguard/BackEnd/index.php?action=get_movement_status&identifier=${encodeURIComponent(record.identifier || barcodeValue)}`);
        const presJson = await presRes.json();
        if (presRes.ok && presJson.status === "success") {
          isPersonInside = (presJson.is_inside === true || presJson.entry_state === 1);
        }
      } catch (e) {
        console.warn("Could not fetch presence for personnel:", e);
      }

      detailsContainer.innerHTML = `
        <div class="verified-result-box">
          <div class="result-hero-row">
            <div class="person-hero-card">
              <img src="${record.photo}" alt="Holder Photo" class="person-avatar" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(record.name)}&background=2563eb&color=fff'">
              <div>
                <span class="person-id-chip">${escapeHtml(record.id)}</span>
                <h3 class="person-name">${escapeHtml(record.name)}</h3>
              </div>
            </div>
            <div class="pass-type-badge standard">
              <i class="fa-solid ${record.category === 'STAFF' ? 'fa-id-badge' : 'fa-user-graduate'}"></i> ${escapeHtml(record.type)}
            </div>
          </div>

          <div class="verified-info-grid">
            <div class="info-cell">
              <span class="cell-label"><i class="fa-solid fa-building"></i> Department / Faculty</span>
              <strong class="cell-value text-indigo">${escapeHtml(record.destination)}</strong>
              <small class="cell-sub">Campus Unit &bull; ${escapeHtml(record.category)}</small>
            </div>
            <div class="info-cell">
              <span class="cell-label"><i class="fa-solid fa-calendar-check"></i> Status</span>
              <strong class="cell-value ${isAuthorized ? 'text-success' : 'text-danger'}">${escapeHtml(record.validDate)}</strong>
              <small class="cell-sub">${isAuthorized ? 'Active University Registry' : 'Status: ' + escapeHtml(record.status)}</small>
            </div>
          </div>

          ${!isAuthorized ? `
            <div class="alert-notice error">
              <i class="fa-solid fa-triangle-exclamation"></i>
              <span><strong>Security Notice:</strong> ${escapeHtml(pResult.message || 'Personnel account is not active.')}</span>
            </div>
          ` : ''}

          ${isAuthorized ? `
            <div class="verification-actions">
              <button class="btn-action-entry ${isPersonInside ? 'btn-disabled' : ''}" 
                      ${isPersonInside ? 'disabled title="Only EXIT can be recorded (Holder already inside)."' : ''} 
                      onclick="recordGateMovement('${escapeHtml(record.identifier || barcodeValue)}', '${escapeHtml(record.name)} (${escapeHtml(record.category)})', '${escapeHtml(record.category)}', 'ENTRY')">
                <i class="fa-solid fa-right-to-bracket"></i> Record ENTRY
              </button>
              <button class="btn-action-exit ${!isPersonInside ? 'btn-disabled' : ''}" 
                      ${!isPersonInside ? 'disabled title="Only ENTRY can be recorded (Holder currently outside)."' : ''} 
                      onclick="recordGateMovement('${escapeHtml(record.identifier || barcodeValue)}', '${escapeHtml(record.name)} (${escapeHtml(record.category)})', '${escapeHtml(record.category)}', 'EXIT')">
                <i class="fa-solid fa-right-from-bracket"></i> Record EXIT
              </button>
            </div>
          ` : `
            <div class="unauthorized-footer">
              <i class="fa-solid fa-hand"></i> Access NOT authorized. Holder is not an active staff/student.
            </div>
          `}
        </div>
      `;

      inputElem.value = "";
      inputElem.focus();
      return;
    }
  } catch (err) {
    console.warn("DB personnel lookup error:", err);
  }

  // 4. STEP 4: Fallback to Mock Database for static personnel IDs
  const record = MOCK_SECURITY_DATABASE[barcodeValue];

  if (record) {
    statusBadge.className = "status-badge success";
    statusBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> ACCESS AUTHORIZED`;

    let isPersonInside = false;
    try {
      const presRes = await fetch(`/Uniguard/BackEnd/index.php?action=get_movement_status&identifier=${encodeURIComponent(barcodeValue)}`);
      const presJson = await presRes.json();
      if (presRes.ok && presJson.status === "success") {
        isPersonInside = (presJson.is_inside === true || presJson.entry_state === 1);
      }
    } catch (e) {
      console.warn("Could not fetch presence for personnel:", e);
    }

    detailsContainer.innerHTML = `
      <div class="verified-result-box">
        <div class="result-hero-row">
          <div class="person-hero-card">
            <img src="${record.photo}" alt="Holder Photo" class="person-avatar">
            <div>
              <span class="person-id-chip">${record.id}</span>
              <h3 class="person-name">${record.name}</h3>
            </div>
          </div>
          <div class="pass-type-badge standard">
            <i class="fa-solid fa-user-graduate"></i> ${record.type}
          </div>
        </div>

        <div class="verified-info-grid">
          <div class="info-cell">
            <span class="cell-label"><i class="fa-solid fa-building"></i> Department / Faculty</span>
            <strong class="cell-value text-indigo">${record.destination}</strong>
            <small class="cell-sub">Campus Destination</small>
          </div>
          <div class="info-cell">
            <span class="cell-label"><i class="fa-solid fa-calendar-check"></i> Status</span>
            <strong class="cell-value text-success">${record.validDate}</strong>
            <small class="cell-sub">Active Academic Registry</small>
          </div>
        </div>

        <div class="verification-actions">
          <button class="btn-action-entry ${isPersonInside ? 'btn-disabled' : ''}" 
                  ${isPersonInside ? 'disabled title="Only EXIT can be recorded (Holder already inside)."' : ''} 
                  onclick="recordGateMovement('${barcodeValue}', '${record.name} (${record.category})', '${record.category}', 'ENTRY')">
            <i class="fa-solid fa-right-to-bracket"></i> Record ENTRY
          </button>
          <button class="btn-action-exit ${!isPersonInside ? 'btn-disabled' : ''}" 
                  ${!isPersonInside ? 'disabled title="Only ENTRY can be recorded (Holder currently outside)."' : ''} 
                  onclick="recordGateMovement('${barcodeValue}', '${record.name} (${record.category})', '${record.category}', 'EXIT')">
            <i class="fa-solid fa-right-from-bracket"></i> Record EXIT
          </button>
        </div>
      </div>
    `;
  } else {
    // Unrecognized Code / Plate
    statusBadge.className = "status-badge danger";
    statusBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> UNRECOGNIZED`;

    detailsContainer.innerHTML = `
      <div class="empty-verification-state">
        <div class="empty-icon-wrap" style="background:#fee2e2; color:#ef4444;">
          <i class="fa-solid fa-circle-xmark"></i>
        </div>
        <h4 style="color:#b91c1c;">Unrecognized Record: "${escapeHtml(barcodeValue)}"</h4>
        <p>No registered vehicle permit, night pass, visitor gate pass, or student/staff record was found matching this code.</p>
        <button class="btn-try-again" onclick="resetVerificationState()">
          <i class="fa-solid fa-rotate-left"></i> Try Another Scan
        </button>
      </div>
    `;
  }

  inputElem.value = "";
  inputElem.focus();
}

/**
 * Render Vehicle Scan Result Card (Real-Time DB)
 */
function renderVehicleScanResult(v, result, statusBadge, detailsContainer, inputElem) {
  const isAuthorized = result.authorized === true;
  const isNightPass = (result.is_night_pass === true || v.pass_type === "night");
  const isWithinWindow = result.is_within_window === true;
  const statusLower = (v.status || "").toLowerCase().trim();

  let badgeText = "ACCESS AUTHORIZED";
  let badgeClass = "success";
  let iconClass = "fa-circle-check";

  if (isNightPass) {
    if (result.is_expired === true || statusLower === "expired") {
      badgeText = "NIGHT PASS EXPIRED (MAX 3 DAYS)";
      badgeClass = "danger";
      iconClass = "fa-calendar-xmark";
    } else if (isAuthorized && isWithinWindow) {
      badgeText = "NIGHT PASS AUTHORIZED";
      badgeClass = "night-active";
      iconClass = "fa-moon";
    } else if (!isAuthorized && !isWithinWindow && statusLower === "approved") {
      badgeText = "OUTSIDE NIGHT HOURS";
      badgeClass = "warning";
      iconClass = "fa-clock";
    } else if (statusLower === "pending") {
      badgeText = "PENDING OIC APPROVAL";
      badgeClass = "warning";
      iconClass = "fa-hourglass-half";
    } else if (statusLower === "rejected") {
      badgeText = "NIGHT PASS REJECTED";
      badgeClass = "danger";
      iconClass = "fa-ban";
    }
  } else {
    if (!isAuthorized) {
      if (statusLower === "pending") {
        badgeText = "PASS PENDING APPROVAL";
        badgeClass = "warning";
        iconClass = "fa-hourglass-half";
      } else if (statusLower === "rejected") {
        badgeText = "ACCESS DENIED (REJECTED)";
        badgeClass = "danger";
        iconClass = "fa-ban";
      } else {
        badgeText = "ACCESS DENIED (EXPIRED)";
        badgeClass = "danger";
        iconClass = "fa-calendar-xmark";
      }
    }
  }

  statusBadge.className = `status-badge ${badgeClass}`;
  statusBadge.innerHTML = `<i class="fa-solid ${iconClass}"></i> ${badgeText}`;

  // Vehicle type icon
  const vType = (v.vehicle_type || "Car").toLowerCase();
  let vIcon = "fa-car";
  if (vType.includes("motorcycle") || vType.includes("bike")) vIcon = "fa-motorcycle";
  else if (vType.includes("van") || vType.includes("bus")) vIcon = "fa-van-shuttle";
  else if (vType.includes("bicycle")) vIcon = "fa-bicycle";

  const roleName = capitalize(v.requester_role || "Student");

  const presence = result.presence || { is_inside: false, entry_state: 0, can_record_entry: true, can_record_exit: false };
  const isInside = (presence.is_inside === true || presence.entry_state === 1);

  detailsContainer.innerHTML = `
    <div class="verified-result-box">
      <!-- TOP BANNER: LICENSE PLATE & PASS TYPE -->
      <div class="result-hero-row">
        <div class="vehicle-plate-card">
          <span class="plate-flag">🇱🇰</span>
          <span class="plate-number">${escapeHtml(v.vehicle_number)}</span>
        </div>
        <div class="result-hero-meta">
          <div class="vehicle-model-pill">
            <i class="fa-solid ${vIcon}"></i> ${escapeHtml(v.vehicle_type || 'Vehicle')}
          </div>
          <div class="pass-type-badge ${isNightPass ? 'night' : 'standard'}">
            <i class="fa-solid ${isNightPass ? 'fa-moon' : 'fa-id-card'}"></i>
            ${isNightPass ? 'Night Vehicle Permit' : 'General Vehicle Pass'}
          </div>
        </div>
      </div>

      <!-- DETAILS GRID -->
      <div class="verified-info-grid">
        <div class="info-cell">
          <span class="cell-label"><i class="fa-solid fa-user"></i> Registered Holder</span>
          <strong class="cell-value">${escapeHtml(v.requester_name)}</strong>
          <small class="cell-sub">${roleName} ${v.reg_staff_id ? '&bull; ' + escapeHtml(v.reg_staff_id) : ''}</small>
        </div>

        <div class="info-cell">
          <span class="cell-label"><i class="fa-solid fa-barcode"></i> Pass Code</span>
          <strong class="cell-value text-primary">${escapeHtml(v.pass_code)}</strong>
          <small class="cell-sub">Barcode: <code>${escapeHtml(v.barcode || v.pass_code)}</code></small>
        </div>

        ${isNightPass ? `
          <div class="info-cell highlight-sector">
            <span class="cell-label"><i class="fa-solid fa-building-shield"></i> Permitted Sector</span>
            <strong class="cell-value text-indigo">${escapeHtml(v.sector || 'Main Campus')}</strong>
            <small class="cell-sub">Authorized Sector Only</small>
          </div>

          <div class="info-cell ${result.is_expired || statusLower === 'expired' ? 'highlight-inactive' : (isAuthorized ? 'highlight-active' : 'highlight-inactive')}">
            <span class="cell-label"><i class="fa-solid ${result.is_expired || statusLower === 'expired' ? 'fa-calendar-xmark' : 'fa-clock'}"></i> ${result.is_expired || statusLower === 'expired' ? 'Expiry Date (Max 3 Days)' : 'Night Window'}</span>
            <strong class="cell-value">${result.is_expired || statusLower === 'expired' ? (v.expire_date || 'Expired') : (v.night_start_time || '20:00') + ' &mdash; ' + (v.night_end_time || '06:00')}</strong>
            <small class="cell-sub font-bold">${result.is_expired || statusLower === 'expired' ? '⛔ EXPIRED (MAX 3 DAYS REACHED)' : (isAuthorized ? '● ACTIVE TIME PERIOD' : '⚠ OUTSIDE ALLOWED HOURS')}</small>
          </div>
        ` : `
          <div class="info-cell">
            <span class="cell-label"><i class="fa-solid fa-calendar-check"></i> Validity Period</span>
            <strong class="cell-value">${v.issued_date || 'Approved'} &mdash; ${v.expire_date || 'Active'}</strong>
            <small class="cell-sub">Annual Campus Vehicle Permit</small>
          </div>

          <div class="info-cell">
            <span class="cell-label"><i class="fa-solid fa-circle-check"></i> Clearance Status</span>
            <strong class="cell-value text-success">${escapeHtml(v.status)}</strong>
            <small class="cell-sub">${result.night_pass && result.night_pass.status === 'Approved' ? '<i class=\"fa-solid fa-moon text-indigo\"></i> Has Night Permit (' + escapeHtml(result.night_pass.sector || 'Main Campus') + ')' : 'Approved by University Mgmt'}</small>
          </div>
        `}
      </div>

      <!-- NOTICE IF UNAUTHORIZED -->
      ${!isAuthorized ? `
        <div class="alert-notice error">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <span><strong>Security Notice:</strong> ${escapeHtml(result.message)}</span>
        </div>
      ` : ''}

      <!-- GATE ACTION BUTTONS -->
      ${isAuthorized ? `
        <div class="verification-actions">
          <button class="btn-action-entry ${isInside ? 'btn-disabled' : ''}" 
                  ${isInside ? 'disabled title="Only EXIT can be recorded (Vehicle already inside)."' : ''} 
                  onclick="recordGateMovement('${escapeHtml(v.vehicle_number)}', '${escapeHtml(v.requester_name)} (${escapeHtml(v.vehicle_type || 'Vehicle')}) - ${isNightPass ? 'Night Sector ' + escapeHtml(v.sector || '') : 'General Pass'}', 'VEHICLE', 'ENTRY', '${escapeHtml(v.pass_code)}')">
            <i class="fa-solid fa-right-to-bracket"></i> Record ENTRY
          </button>
          <button class="btn-action-exit ${!isInside ? 'btn-disabled' : ''}" 
                  ${!isInside ? 'disabled title="Only ENTRY can be recorded (Vehicle currently outside)."' : ''} 
                  onclick="recordGateMovement('${escapeHtml(v.vehicle_number)}', '${escapeHtml(v.requester_name)} (${escapeHtml(v.vehicle_type || 'Vehicle')}) - ${isNightPass ? 'Night Sector ' + escapeHtml(v.sector || '') : 'General Pass'}', 'VEHICLE', 'EXIT', '${escapeHtml(v.pass_code)}')">
            <i class="fa-solid fa-right-from-bracket"></i> Record EXIT
          </button>
        </div>
      ` : `
        <div class="unauthorized-footer">
          <i class="fa-solid fa-hand"></i> Access NOT authorized. Vehicle must not proceed through gate.
        </div>
      `}
    </div>
  `;

  inputElem.value = "";
  inputElem.focus();
}

/**
 * Clears the gate movement search and restores latest 15 records
 */
function clearGateLogSearch() {
  const gateLogSearch = document.getElementById("gateLogSearch");
  const btnClearGateSearch = document.getElementById("btnClearGateSearch");
  if (gateLogSearch) {
    gateLogSearch.value = "";
    gateLogSearch.focus();
  }
  if (btnClearGateSearch) {
    btnClearGateSearch.style.display = "none";
  }
  loadGateMovements("");
}
window.clearGateLogSearch = clearGateLogSearch;

/**
 * Logs Entry or Exit into the activity log table with Entry=1 / Exit=0 verification
 */
async function recordGateMovement(code, infoName, category, movementType, altCode = "") {
  const logBody = document.getElementById("activityLogBody");
  const selectedGate = document.getElementById("gateSelect") ? document.getElementById("gateSelect").value : "Gate 01 - Main Entrance";
  const shortGateName = selectedGate.split("-")[0].trim();
  const statusBadge = document.getElementById("scanStatusBadge");
  const detailsContainer = document.getElementById("scanDetailsContainer");

  // Show recording in-progress indicator
  if (statusBadge) {
    statusBadge.className = "status-badge verifying";
    statusBadge.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Recording ${movementType}...`;
  }

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=log_gate_movement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gate_name: selectedGate,
        verification_type: category,
        identifier: code,
        alt_identifier: altCode || "",
        person_name: infoName,
        movement_type: movementType,
        status: "Authorized"
      })
    });

    const result = await res.json();

    if (!res.ok || result.status !== "success") {
      // Backend rejected due to presence rule (e.g. entry=1 or exit=0) or error
      if (statusBadge) {
        statusBadge.className = "status-badge danger";
        statusBadge.innerHTML = `<i class="fa-solid fa-ban"></i> ${movementType} REJECTED`;
      }
      if (detailsContainer) {
        detailsContainer.innerHTML = `
          <div class="empty-verification-state">
            <div class="empty-icon-wrap" style="background:#fee2e2; color:#ef4444;">
              <i class="fa-solid fa-ban"></i>
            </div>
            <h4 style="color:#b91c1c;">Gate Movement Blocked</h4>
            <p style="color:#475569; max-width:440px; margin-bottom:1rem;">
              <strong>${escapeHtml(result.message || 'Movement rule violation.')}</strong>
            </p>
            <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:0.65rem 1rem; font-size:0.8rem; color:#991b1b; margin-bottom:1rem;">
              Rule: <strong>Entry</strong> can only be recorded if outside (Exit=0). <strong>Exit</strong> can only be recorded if inside (Entry=1).
            </div>
            <button class="btn-try-again" onclick="resetVerificationState()">
              <i class="fa-solid fa-arrow-rotate-left"></i> Ready for Next Scan
            </button>
          </div>
        `;
      }
      return;
    }

    // Success! Update activity log table
    const now = new Date();
    const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    const dateStr = now.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
    const timeDateHtml = `<strong>${timeStr}</strong><br><small style="color:#64748b; font-size:0.75rem;">Today (${dateStr})</small>`;

    const isEntry = movementType === "ENTRY";
    const statusPillClass = isEntry ? "status-pill completed" : "status-pill pending";
    const statusStyle = isEntry ? "" : "background:#fee2e2; color:#b91c1c;";
    const icon = isEntry ? "fa-right-to-bracket" : "fa-right-from-bracket";

    // Category pill styling
    let catClass = "category-pill student";
    let catIcon = "fa-user";
    if (category === "VEHICLE") { catClass = "category-pill vehicle"; catIcon = "fa-car"; }
    else if (category === "STAFF") { catClass = "category-pill staff"; catIcon = "fa-user-tie"; }
    else if (category === "VISITOR") { catClass = "category-pill visitor"; catIcon = "fa-id-card"; }

    if (logBody) {
      const placeholder = logBody.querySelector("td[colspan]");
      if (placeholder) logBody.innerHTML = "";

      const newRow = document.createElement("tr");
      newRow.className = "row-flash";
      newRow.innerHTML = `
        <td>${timeDateHtml}</td>
        <td><small class="gate-tag"><i class="fa-solid fa-torii-gate"></i> ${escapeHtml(shortGateName)}</small></td>
        <td><small class="${catClass}"><i class="fa-solid ${catIcon}"></i> ${escapeHtml(category)}</small></td>
        <td><strong>${escapeHtml(code)}</strong></td>
        <td>${escapeHtml(infoName)}</td>
        <td><span class="${statusPillClass}" style="${statusStyle}"><i class="fa-solid ${icon}"></i> ${movementType}</span></td>
      `;
      logBody.prepend(newRow);

      const searchInput = document.getElementById("gateLogSearch");
      if (!searchInput || !searchInput.value.trim()) {
        while (logBody.children.length > 15) {
          logBody.removeChild(logBody.lastElementChild);
        }
      }
    }

    // Update status badge
    if (statusBadge) {
      statusBadge.className = "status-badge success";
      statusBadge.innerHTML = `<i class="fa-solid fa-check"></i> ${movementType} RECORDED`;
    }

    if (detailsContainer) {
      detailsContainer.innerHTML = `
        <div class="empty-verification-state">
          <div class="empty-icon-wrap" style="background:#dcfce7; color:#15803d;">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <h4 style="color:#15803d;">${movementType} Successfully Logged</h4>
          <p><strong>${escapeHtml(infoName)} [${escapeHtml(code)}]</strong> logged at ${shortGateName}. Ready for next scan.</p>
          <button class="btn-try-again" onclick="resetVerificationState()">
            <i class="fa-solid fa-barcode"></i> Ready for Next Scan
          </button>
        </div>
      `;
    }

  } catch (err) {
    console.error("Gate log async fetch error:", err);
    if (statusBadge) {
      statusBadge.className = "status-badge danger";
      statusBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> NETWORK ERROR`;
    }
  }

  const input = document.getElementById("barcodeInput");
  if (input) input.focus();
}

/**
 * Loads gate movements: latest 15 by default, or all matching records when searched
 */
async function loadGateMovements(searchQuery = "") {
  const logBody = document.getElementById("activityLogBody");
  const indicatorWrap = document.getElementById("gateLogIndicator");
  const indicatorText = document.getElementById("gateLogIndicatorText");
  if (!logBody) return;

  const query = (searchQuery || "").trim();
  const isSearched = query.length > 0;

  let url = "/Uniguard/BackEnd/index.php?action=get_gate_logs";
  if (isSearched) {
    url += `&search=${encodeURIComponent(query)}`;
  } else {
    url += "&limit=15";
  }

  try {
    const res = await fetch(url);
    const result = await res.json();

    if (res.ok && result.status === "success" && Array.isArray(result.data)) {
      logBody.innerHTML = "";

      // Update indicator bar
      if (indicatorWrap && indicatorText) {
        if (isSearched) {
          indicatorWrap.classList.add("is-searched");
          const count = result.data.length;
          indicatorText.innerHTML = `
            <span><i class="fa-solid fa-magnifying-glass"></i> Found <strong>${count}</strong> matching record${count === 1 ? '' : 's'} for "<strong>${escapeHtml(query)}</strong>"</span>
            <button type="button" class="btn-reset-search-pill" onclick="clearGateLogSearch()"><i class="fa-solid fa-xmark"></i> Clear Search</button>
          `;
        } else {
          indicatorWrap.classList.remove("is-searched");
          const todayCount = (typeof result.today_count !== 'undefined') ? result.today_count : (result.data ? result.data.length : 0);
          indicatorText.innerHTML = `
            <span><i class="fa-solid fa-list-check"></i> Showing today's gate movements (${todayCount} logged today)</span>
          `;
        }
      }

      if (result.data.length === 0) {
        if (isSearched) {
          logBody.innerHTML = `
            <tr>
              <td colspan="6" style="text-align:center; color:#64748b; padding:2rem 1rem;">
                <div style="font-size:1.3rem; margin-bottom:0.4rem; color:#94a3b8;"><i class="fa-solid fa-magnifying-glass"></i></div>
                <div>No gate movements found matching "<strong>${escapeHtml(query)}</strong>".</div>
                <div style="font-size:0.8rem; color:#94a3b8; margin-top:0.3rem;">Try searching by a different Date (YYYY-MM-DD), Plate number or ID.</div>
                <button type="button" class="btn-reset-search-pill" style="margin-top:0.75rem;" onclick="clearGateLogSearch()">
                  <i class="fa-solid fa-arrow-rotate-left"></i> View Today's Movements
                </button>
              </td>
            </tr>
          `;
        } else {
          logBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b; padding:1.75rem;"><i class="fa-solid fa-sun" style="color:#eab308; margin-right:0.35rem;"></i> No gate movements logged today yet. Table automatically refreshes for each new day.</td></tr>`;
        }
        return;
      }

      // Display the records (if unsearched, backend limits to 15, we slice at 15 to ensure strictness)
      const recordsToDisplay = isSearched ? result.data : result.data.slice(0, 15);

      recordsToDisplay.forEach(item => {
        let timeDateHtml = "--:--";
        if (item.created_at) {
          const dt = new Date(item.created_at);
          const timeStr = dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
          const dateStr = dt.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
          timeDateHtml = `<strong>${timeStr}</strong><br><small style="color:#64748b; font-size:0.75rem;">${dateStr}</small>`;
        }

        const shortGateName = (item.gate_name || "Gate 01").split("-")[0].trim();
        const cat = (item.verification_type || "VEHICLE").toUpperCase();
        const mType = (item.movement_type || "ENTRY").toUpperCase();
        const isEntry = mType === "ENTRY";
        const statusPillClass = isEntry ? "status-pill completed" : "status-pill pending";
        const statusStyle = isEntry ? "" : "background:#fee2e2; color:#b91c1c;";
        const icon = isEntry ? "fa-right-to-bracket" : "fa-right-from-bracket";

        let catClass = "category-pill student";
        let catIcon = "fa-user";
        if (cat === "VEHICLE") { catClass = "category-pill vehicle"; catIcon = "fa-car"; }
        else if (cat === "STAFF") { catClass = "category-pill staff"; catIcon = "fa-user-tie"; }
        else if (cat === "VISITOR") { catClass = "category-pill visitor"; catIcon = "fa-id-card"; }

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${timeDateHtml}</td>
          <td><small class="gate-tag"><i class="fa-solid fa-torii-gate"></i> ${escapeHtml(shortGateName)}</small></td>
          <td><small class="${catClass}"><i class="fa-solid ${catIcon}"></i> ${escapeHtml(cat)}</small></td>
          <td><strong>${escapeHtml(item.identifier || '--')}</strong></td>
          <td>${escapeHtml(item.person_name || 'Authorized Passer')}</td>
          <td><span class="${statusPillClass}" style="${statusStyle}"><i class="fa-solid ${icon}"></i> ${mType}</span></td>
        `;
        logBody.appendChild(tr);
      });
    }
  } catch (err) {
    console.warn("Could not load gate movements:", err);
  }
}

/**
 * Monitors the beginning of a new day (at midnight or whenever date rolls over)
 * Automatically refreshes "Today's Gate Movements" table and greeting.
 */
function initDayChangeWatcher() {
  let activeDateStr = new Date().toDateString();

  // Periodic check every 10 seconds to catch the midnight rollover immediately
  setInterval(() => {
    const currentDateStr = new Date().toDateString();
    if (currentDateStr !== activeDateStr) {
      console.log(`[UniGuard] New day began (${currentDateStr}). Refreshing Today's Gate Movements...`);
      activeDateStr = currentDateStr;

      // If user is viewing the default table (not an active search), refresh automatically
      const searchInput = document.getElementById("gateLogSearch");
      if (!searchInput || !searchInput.value.trim()) {
        loadGateMovements();
      }
      if (typeof updateGreeting === "function") {
        updateGreeting();
      }
    }
  }, 10000);

  // Also check when tab becomes visible or focused again (e.g. system wake / tab switch after midnight)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const currentDateStr = new Date().toDateString();
      if (currentDateStr !== activeDateStr) {
        console.log(`[UniGuard] New day detected on tab focus (${currentDateStr}). Refreshing Today's Gate Movements...`);
        activeDateStr = currentDateStr;
        const searchInput = document.getElementById("gateLogSearch");
        if (!searchInput || !searchInput.value.trim()) {
          loadGateMovements();
        }
        if (typeof updateGreeting === "function") {
          updateGreeting();
        }
      }
    }
  });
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

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}
