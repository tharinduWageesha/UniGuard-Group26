/* ==========================================================
   OIC NIGHT VEHICLE ACCESS CONTROL CONTROLLER (REAL-TIME DB)
   ========================================================== */

let oicAssignedSector = "";
let currentOicUser = null;
let pendingNightPasses = [];
let activeNightPasses = [];
let activeReviewPass = null;

document.addEventListener("DOMContentLoaded", async () => {
    initClock();
    await initOicContext();
    await loadNightVehicleData();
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

/* ==========================================
   2. INITIALIZE OIC SECTOR CONTEXT
   ========================================== */
async function initOicContext() {
    try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=get_logged_in_user");
        const data = await res.json();
        if (data && data.status === "success" && data.user) {
            currentOicUser = data.user;
            oicAssignedSector = data.user.assigned_sector || (data.user.meta_data ? data.user.meta_data.assigned_sector : "") || "";
        }
    } catch (e) {
        console.warn("Could not fetch logged in OIC user, falling back to storage:", e);
    }

    if (!oicAssignedSector) {
        try {
            const stored = sessionStorage.getItem("user") || localStorage.getItem("user");
            if (stored) {
                const u = JSON.parse(stored);
                currentOicUser = u;
                oicAssignedSector = u.assigned_sector || (u.meta_data ? u.meta_data.assigned_sector : "") || "";
            }
        } catch (e) {}
    }

    // Default sector if none found
    if (!oicAssignedSector) {
        oicAssignedSector = "Main Gate Complex";
    }

    // Update Header and Banner UI
    const userRoleEl = document.querySelector(".user-role");
    if (userRoleEl) {
        userRoleEl.textContent = `OIC - ${oicAssignedSector.toUpperCase()}`;
    }

    const userNameEl = document.querySelector(".user-name");
    if (userNameEl && currentOicUser) {
        const name = `${currentOicUser.fname || ''} ${currentOicUser.lname || ''}`.trim() || currentOicUser.name || "Officer In Charge";
        userNameEl.textContent = name;
    }

    const bannerH1 = document.querySelector(".banner-body h1");
    if (bannerH1) {
        bannerH1.innerHTML = `Night Vehicle Access Control <span style="font-size: 0.85rem; font-weight: 600; background: #0088ff; color: white; padding: 4px 12px; border-radius: 20px; margin-left: 10px; display: inline-flex; align-items: center; gap: 6px;"><i class="fa-solid fa-building-shield"></i> Sector: ${escapeHtml(oicAssignedSector)}</span>`;
    }
}

/* ==========================================
   3. LOAD REAL NIGHT VEHICLE DATA & STATS
   ========================================== */
async function loadNightVehicleData() {
    await Promise.all([
        loadPendingNightRequests(),
        loadActiveNightRegistry(),
        loadNightStats()
    ]);
}

async function loadPendingNightRequests() {
    const tbody = document.getElementById("pendingRequestsBody");
    if (!tbody) return;

    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_vehicle_passes&pass_type=night&sector=${encodeURIComponent(oicAssignedSector)}&status=Pending`;
        const res = await fetch(url);
        const data = await res.json();

        if (res.ok && data.status === "success" && Array.isArray(data.data)) {
            pendingNightPasses = data.data;
        } else {
            pendingNightPasses = [];
        }

        renderPendingTable();
    } catch (err) {
        console.error("Error loading pending night requests:", err);
        pendingNightPasses = [];
        renderPendingTable();
    }
}

function renderPendingTable() {
    const tbody = document.getElementById("pendingRequestsBody");
    if (!tbody) return;

    if (pendingNightPasses.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding: 2.5rem; color: #94a3b8;">
                    <i class="fa-solid fa-clipboard-check" style="font-size:2rem; margin-bottom:8px; display:block; color:#cbd5e1;"></i>
                    No pending night vehicle access requests for <strong>${escapeHtml(oicAssignedSector)}</strong>.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = pendingNightPasses.map(p => {
        const role = capitalize(p.requester_role || "Student");
        const isStudent = (p.requester_role || "").toLowerCase() === "student";
        const idLabel = isStudent ? `Index: ${p.reg_staff_id || 'N/A'}` : `ID: ${p.reg_staff_id || 'N/A'}`;
        const windowStr = formatWindow(p.night_start_time, p.night_end_time);

        return `
            <tr data-id="${p.id}">
                <td><strong>${escapeHtml(p.pass_code)}</strong></td>
                <td>
                    <strong>${escapeHtml(p.requester_name)}</strong><br>
                    <small class="priority-badge ${isStudent ? 'normal' : 'high'}" style="${!isStudent ? 'background:#e0e7ff; color:#3730a3;' : ''}">
                        ${escapeHtml(role)}
                    </small>
                    <small class="text-muted" style="margin-left:4px;">${escapeHtml(idLabel)}</small>
                </td>
                <td>${escapeHtml(p.vehicle_type || 'Vehicle')}<br><small class="text-muted">Target: ${escapeHtml(p.sector || oicAssignedSector)}</small></td>
                <td><strong style="letter-spacing: 1px; color:#1e3a8a;">${escapeHtml(p.vehicle_number)}</strong></td>
                <td>${windowStr}</td>
                <td>${escapeHtml(p.purpose || 'Night sector academic/administrative work')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-primary btn-xs" onclick="openReviewModalById(${p.id})">
                            <i class="fa-solid fa-magnifying-glass-check"></i> Review Request
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

async function loadActiveNightRegistry() {
    const tbody = document.getElementById("activeRegistryBody");
    if (!tbody) return;

    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_vehicle_passes&pass_type=night&sector=${encodeURIComponent(oicAssignedSector)}&status=Approved`;
        const res = await fetch(url);
        const data = await res.json();

        if (res.ok && data.status === "success" && Array.isArray(data.data)) {
            activeNightPasses = data.data;
        } else {
            activeNightPasses = [];
        }

        renderActiveTable();
    } catch (err) {
        console.error("Error loading active night registry:", err);
        activeNightPasses = [];
        renderActiveTable();
    }
}

function renderActiveTable() {
    const tbody = document.getElementById("activeRegistryBody");
    if (!tbody) return;

    if (activeNightPasses.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding: 2.5rem; color: #94a3b8;">
                    <i class="fa-solid fa-moon" style="font-size:2rem; margin-bottom:8px; display:block; color:#cbd5e1;"></i>
                    No active night passes registered for <strong>${escapeHtml(oicAssignedSector)}</strong>.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = activeNightPasses.map(p => {
        const windowStr = formatWindow(p.night_start_time, p.night_end_time);
        const role = capitalize(p.requester_role || "User");

        return `
            <tr>
                <td><strong class="pass-code-tag">${escapeHtml(p.pass_code)}</strong></td>
                <td><strong style="color: var(--primary-blue); font-size: 0.9rem;">${escapeHtml(p.vehicle_number)}</strong></td>
                <td>${escapeHtml(p.vehicle_type || 'Vehicle')}</td>
                <td><strong>${escapeHtml(p.requester_name)}</strong><br><small class="text-muted">${escapeHtml(role)}</small></td>
                <td>${windowStr}</td>
                <td><span class="status-pill completed"><i class="fa-solid fa-circle-check"></i> Approved & Active</span></td>
                <td><span class="priority-badge normal"><i class="fa-solid fa-gate"></i> Gate Access Authorized</span></td>
            </tr>
        `;
    }).join("");
}

async function loadNightStats() {
    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_night_vehicle_stats&sector=${encodeURIComponent(oicAssignedSector)}`;
        const res = await fetch(url);
        const data = await res.json();

        if (res.ok && data.status === "success" && data.data) {
            const stats = data.data;
            const pEl = document.getElementById("countPendingVehicles");
            const aEl = document.getElementById("countActivePasses");
            const rEl = document.getElementById("countRejectedVehicles");

            if (pEl) pEl.innerText = stats.pending ?? 0;
            if (aEl) aEl.innerText = stats.active ?? 0;
            if (rEl) rEl.innerText = stats.rejected ?? 0;
        }
    } catch (err) {
        console.error("Error loading night vehicle stats:", err);
    }
}

/* ==========================================
   4. REVIEW MODAL & DECISION HANDLING
   ========================================== */
function openReviewModalById(passId) {
    const pass = pendingNightPasses.find(p => p.id == passId);
    if (!pass) return;

    activeReviewPass = pass;

    document.getElementById("modalReqId").value = pass.id;
    document.getElementById("modalApplicant").innerText = pass.requester_name || "Applicant";
    document.getElementById("modalCategory").innerText = `${capitalize(pass.requester_role || "User")} (${pass.reg_staff_id || 'N/A'})`;
    document.getElementById("modalPlate").innerText = pass.vehicle_number || "--";
    document.getElementById("modalModel").innerText = `${pass.vehicle_type || 'Vehicle'} (Sector: ${pass.sector || oicAssignedSector})`;
    document.getElementById("modalWindow").innerText = formatWindow(pass.night_start_time, pass.night_end_time);
    const expEl = document.getElementById("modalExpiry");
    if (expEl) expEl.innerText = `${pass.expire_date || 'Calculated on approval'} (Max 3 Days)`;
    document.getElementById("modalReason").innerText = pass.purpose || "Night sector access";
    document.getElementById("modalOicRemarks").value = "";
    document.getElementById("modalDecisionSelect").value = "APPROVE";

    document.getElementById("reviewVehicleModal").classList.add("active");
}

function closeReviewModal() {
    const modal = document.getElementById("reviewVehicleModal");
    if (modal) modal.classList.remove("active");
    activeReviewPass = null;
}

async function submitVehicleDecision() {
    if (!activeReviewPass) return;

    const decision = document.getElementById("modalDecisionSelect").value;
    const remarks = document.getElementById("modalOicRemarks").value.trim();

    if (decision === "REJECT" && !remarks) {
        alert("Please provide remarks/reason for rejecting this request.");
        return;
    }

    const action = (decision === "APPROVE") ? "approve" : "reject";

    try {
        const payload = {
            pass_id: activeReviewPass.id,
            review_action: action,
            remarks: remarks || (action === "approve" ? `Approved by ${oicAssignedSector} OIC for night entry.` : "Night entry request declined.")
        };

        const res = await fetch("/Uniguard/BackEnd/index.php?action=review_vehicle_pass", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();

        if (res.ok && data.status === "success") {
            closeReviewModal();
            alert(data.message || (action === "approve" 
                ? `NIGHT VEHICLE PASS APPROVED!\nPass Code [${activeReviewPass.pass_code}] issued for ${activeReviewPass.vehicle_number}.\nThe Gate JSO barcode scanner registry has been updated.`
                : `Night access request for ${activeReviewPass.vehicle_number} has been rejected.`));
            await loadNightVehicleData();
        } else {
            alert(data.message || "Failed to process decision. Please try again.");
        }
    } catch (err) {
        console.error("Error submitting vehicle decision:", err);
        alert("Network error. Please try again.");
    }
}

/* ==========================================
   5. SEARCH / FILTER & HELPERS
   ========================================== */
function filterNightVehicleTables() {
    const query = (document.getElementById("searchVehicleReq")?.value || "").toLowerCase().trim();

    const pendingRows = document.querySelectorAll("#pendingRequestsTable tbody tr");
    pendingRows.forEach(row => {
        row.style.display = row.innerText.toLowerCase().includes(query) ? "" : "none";
    });

    const registryRows = document.querySelectorAll("#activeNightRegistryTable tbody tr");
    registryRows.forEach(row => {
        row.style.display = row.innerText.toLowerCase().includes(query) ? "" : "none";
    });
}

function formatWindow(start, end) {
    if (!start && !end) return "Overnight (20:00 - 06:00)";
    try {
        const startDate = start ? start.split(" ")[0] : "";
        const startTime = start ? start.split(" ")[1].substring(0, 5) : "20:00";
        const endTime = end ? end.split(" ")[1].substring(0, 5) : "06:00";
        return `${startDate}<br><small class="text-muted">${startTime} - ${endTime}</small>`;
    } catch (e) {
        return `${start || ''} - ${end || ''}`;
    }
}

function capitalize(s) {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1);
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
