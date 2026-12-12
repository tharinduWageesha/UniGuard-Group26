// --- OIC Event Duty Assignments Controller (Real-Time Database Operations) ---
let oicEventsData = [];
let departmentJsos = [];
let currentOic = null;

document.addEventListener('DOMContentLoaded', async () => {
    updateClock();
    setInterval(updateClock, 1000);

    currentOic = await getCurrentOic();
    await loadOicEvents();

    // Auto-refresh every 10 seconds
    setInterval(() => {
        loadOicEvents(true);
    }, 10000);
});

function updateClock() {
    updateGreeting();
    const now = new Date();
    const timeElem = document.getElementById('current-time');
    const dateElem = document.getElementById('current-date');

    if (timeElem) {
        timeElem.textContent = now.toLocaleTimeString('en-US', { hour12: true });
    }
    if (dateElem) {
        const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
        dateElem.textContent = now.toLocaleDateString('en-US', options).toUpperCase();
    }
}

/**
 * Identify authenticated OIC from session or DB
 */
async function getCurrentOic() {
    let user = null;
    try {
        const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
        if (raw) {
            const u = JSON.parse(raw);
            if (u && (u.fname || u.username)) {
                user = {
                    name: `${u.fname || ""} ${u.lname || ""}`.trim() || u.username || "",
                    sector: u.assigned_sector || (u.meta_data ? u.meta_data.assigned_sector : "") || "Main Gate Complex",
                    badge: u.badge_id || ""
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
                    sector: u.assigned_sector || (u.meta_data ? u.meta_data.assigned_sector : "") || "Main Gate Complex",
                    badge: u.badge_id || ""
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
        sector: (roleEl && roleEl.textContent.replace(/^OIC\s*-\s*/i, "").trim()) || "Main Gate Complex",
        badge: "OIC-290"
    };
}

/**
 * Load events forwarded by CSO to this specific OIC
 */
async function loadOicEvents(silent = false) {
    try {
        const officer = currentOic || await getCurrentOic();
        let url = '/Uniguard/BackEnd/index.php?action=get_events&status=oic_visible';
        if (officer && (officer.name || officer.sector)) {
            url += `&assigned_oic=${encodeURIComponent(officer.name || officer.sector)}`;
        }

        const res = await fetch(url);
        const data = await res.json();

        if (res.ok && data.status === 'success' && Array.isArray(data.data)) {
            oicEventsData = data.data;
            renderOicEventsTable(oicEventsData);
        } else if (!silent) {
            console.error('Failed to load OIC events:', data.message);
        }
    } catch (err) {
        if (!silent) console.error('Error connecting to event service:', err);
    }
}

function renderOicEventsTable(data = oicEventsData) {
    const tbody = document.getElementById('oic-events-table-body');
    if (!tbody) return;
    
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #64748b; padding: 28px;">
            <i class="fa-solid fa-calendar-xmark" style="font-size:2rem; color:#cbd5e1; margin-bottom:8px; display:block;"></i>
            No events currently dispatched to your department by the CSO.<br>
            <span style="font-size:0.8rem; color:#94a3b8;">Events will appear here immediately once the Chief Security Officer forwards an approved event to your sector.</span>
        </td></tr>`;
        updateMetrics();
        return;
    }

    data.forEach(evt => {
        const tr = document.createElement('tr');
        const eventId = evt.id;
        const refNo = evt.ref_no || `EVT-${evt.id}`;
        const title = evt.event_name || 'University Event';
        const organizer = evt.organizer || 'Administration';
        const venue = evt.venue || 'Campus Venue';
        const datetimeStr = evt.event_date ? `${evt.event_date}T${evt.start_time || '00:00:00'}` : null;
        const status = evt.status || 'Forwarded to OIC';

        // Parse assigned JSOs
        let jsosArray = [];
        if (evt.assigned_jsos) {
            try {
                jsosArray = typeof evt.assigned_jsos === 'string' ? JSON.parse(evt.assigned_jsos) : evt.assigned_jsos;
            } catch (e) {
                jsosArray = evt.assigned_jsos.split(',');
            }
        }

        const jsosFormatted = (Array.isArray(jsosArray) && jsosArray.length > 0)
            ? jsosArray.map(jso => {
                const nameSnippet = typeof jso === 'object' ? `${jso.name || jso.badge_id || 'Officer'}` : jso;
                return `<span class="badge-tag" style="background:#e0f2fe; color:#0369a1; padding:3px 8px; border-radius:12px; font-size:0.75rem; display:inline-block; margin:2px; font-weight:600;"><i class="fa-solid fa-user-shield"></i> ${escapeHtml(nameSnippet)}</span>`;
              }).join('') 
            : `<span style="color: #94a3b8; font-style: italic; font-size:0.82rem;">None Assigned</span>`;

        tr.innerHTML = `
          <td>
            <strong>${escapeHtml(title)}</strong>
            <div style="font-size: 0.75rem; color: #64748b;">Ref: ${escapeHtml(refNo)} | Dept: ${escapeHtml(organizer)}</div>
          </td>
          <td><i class="fa-solid fa-location-dot" style="color: #64748b; margin-right: 4px;"></i>${escapeHtml(venue)}</td>
          <td>${formatDateTime(datetimeStr)}</td>
          <td>${jsosFormatted}</td>
          <td>${getOicStatusPill(status)}</td>
          <td class="text-right">
            <div class="action-btn-group" style="justify-content: flex-end; display: flex; gap: 6px;">
              <button class="btn-icon" onclick="openViewOicEventModal(${eventId})" title="View Details">
                <i class="fa-solid fa-eye"></i>
              </button>
              <button class="btn-icon" onclick="openAssignJsoModal(${eventId})" title="Assign / Deploy JSOs">
                <i class="fa-solid fa-user-plus"></i>
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
    });

    updateMetrics();
}

function updateMetrics() {
    const assignedElem = document.getElementById('countAssignedEvents');
    const pendingElem = document.getElementById('countPendingJso');
    const mannedElem = document.getElementById('countMannedEvents');

    if (assignedElem) assignedElem.textContent = oicEventsData.length;

    const manned = oicEventsData.filter(e => {
        const s = (e.status || '').toLowerCase();
        return s.includes('deployed') || s.includes('assigned');
    }).length;

    const pending = oicEventsData.length - manned;

    if (pendingElem) pendingElem.textContent = pending >= 0 ? pending : 0;
    if (mannedElem) mannedElem.textContent = manned;
}

function getOicStatusPill(status) {
    const s = (status || '').toLowerCase();
    if (s.includes('deployed') || s.includes('assigned')) {
        return `<span class="status-pill completed" style="background:#dcfce7; color:#15803d; padding:4px 10px; border-radius:12px; font-weight:600; font-size:0.8rem;"><i class="fa-solid fa-check-circle"></i> Deployed</span>`;
    }
    return `<span class="status-pill pending" style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:12px; font-weight:600; font-size:0.8rem;"><i class="fa-solid fa-clock"></i> Pending JSOs</span>`;
}

function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '--';
    const d = new Date(dateTimeStr);
    if (isNaN(d.getTime())) return dateTimeStr;
    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// --- FILTER TABLE ---
function filterOicEvents() {
    const searchVal = document.getElementById('search-events')?.value.toLowerCase() || '';
    const tableSearchVal = document.getElementById('event-table-search')?.value.toLowerCase() || '';
    const query = (searchVal || tableSearchVal).trim();

    if (!query) {
        renderOicEventsTable(oicEventsData);
        return;
    }

    const filtered = oicEventsData.filter(e =>
        (e.event_name && e.event_name.toLowerCase().includes(query)) ||
        (e.venue && e.venue.toLowerCase().includes(query)) ||
        (e.organizer && e.organizer.toLowerCase().includes(query)) ||
        (e.ref_no && e.ref_no.toLowerCase().includes(query))
    );
    renderOicEventsTable(filtered);
}

// --- MODAL CONTROLS ---
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
}

function openViewOicEventModal(eventId) {
    const evt = oicEventsData.find(e => parseInt(e.id, 10) === parseInt(eventId, 10));
    if (!evt) return;

    document.getElementById('view-oic-event-id').value = evt.ref_no || `EVT-${evt.id}`;
    document.getElementById('view-oic-event-title').value = evt.event_name || 'N/A';
    document.getElementById('view-oic-event-dept').value = evt.organizer || 'N/A';
    document.getElementById('view-oic-event-venue').value = evt.venue || 'N/A';
    document.getElementById('view-oic-event-datetime').value = `${evt.event_date || ''} from ${evt.start_time || '--'} to ${evt.end_time || '--'}`;
    document.getElementById('view-oic-event-attendance').value = evt.expected_attendees ? `${evt.expected_attendees} Expected Guests` : 'General';
    
    let desc = evt.description || 'No special admin notes.';
    if (evt.cso_remarks) {
        desc += `\n\n[CSO DIRECTIVES]: ${evt.cso_remarks}`;
    }
    if (evt.oic_instructions) {
        desc += `\n\n[OIC DUTY ALLOCATION]: ${evt.oic_instructions}`;
    }
    document.getElementById('view-oic-event-description').value = desc;

    openModal('viewOicEventModal');
}

/**
 * Open Assign JSOs Modal & dynamically populate department officers
 */
async function openAssignJsoModal(eventId) {
    const evt = oicEventsData.find(e => parseInt(e.id, 10) === parseInt(eventId, 10));
    if (!evt) return;

    document.getElementById('assign-event-id').value = evt.id;
    document.getElementById('assign-event-title').value = `${evt.event_name} (${evt.venue || 'Campus'})`;

    const instructionsEl = document.getElementById('jso-duty-instructions');
    if (instructionsEl) instructionsEl.value = evt.oic_instructions || '';

    const deptLabel = document.getElementById('jsoDeptLabel');
    const officer = currentOic || await getCurrentOic();
    if (deptLabel && officer.sector) {
        deptLabel.textContent = `(${officer.sector} Department Only)`;
    }

    const jsoListContainer = document.getElementById('dynamicJsoList');
    if (jsoListContainer) {
        jsoListContainer.innerHTML = `<div style="text-align: center; color: #64748b; padding: 12px;"><i class="fa-solid fa-spinner fa-spin"></i> Loading officers in your department...</div>`;
    }

    openModal('assignJsoModal');

    // Fetch JSOs belonging strictly to this OIC's department / sector
    try {
        const sectorParam = encodeURIComponent(officer.sector || '');
        const res = await fetch(`/Uniguard/BackEnd/index.php?action=get_jsos&sector=${sectorParam}`);
        const result = await res.json();

        if (res.ok && result.status === 'success' && Array.isArray(result.data)) {
            departmentJsos = result.data;
            renderDynamicJsoCheckboxes(evt, departmentJsos);
        } else {
            if (jsoListContainer) {
                jsoListContainer.innerHTML = `<div style="text-align: center; color: #ef4444; padding: 12px;">Failed to load department officers.</div>`;
            }
        }
    } catch (err) {
        console.error('Error fetching department JSOs:', err);
        if (jsoListContainer) {
            jsoListContainer.innerHTML = `<div style="text-align: center; color: #ef4444; padding: 12px;">Server error fetching officers.</div>`;
        }
    }
}

/**
 * Render checkboxes for each JSO in the OIC's department
 */
function renderDynamicJsoCheckboxes(event, jsos) {
    const container = document.getElementById('dynamicJsoList');
    if (!container) return;

    if (jsos.length === 0) {
        container.innerHTML = `<div style="text-align: center; color: #64748b; padding: 14px; font-size: 0.88rem;">
            <i class="fa-solid fa-user-xmark" style="font-size:1.5rem; color:#cbd5e1; margin-bottom:6px; display:block;"></i>
            No Junior Security Officers registered under department <strong>${escapeHtml(currentOic?.sector || '')}</strong>.
        </div>`;
        return;
    }

    // Determine previously assigned JSO IDs / Badges
    let assignedIdentifiers = [];
    if (event.assigned_jsos) {
        try {
            const parsed = typeof event.assigned_jsos === 'string' ? JSON.parse(event.assigned_jsos) : event.assigned_jsos;
            if (Array.isArray(parsed)) {
                assignedIdentifiers = parsed.map(j => (typeof j === 'object' ? String(j.badge_id || j.id) : String(j)));
            }
        } catch (e) {}
    }

    container.innerHTML = '';
    jsos.forEach(jso => {
        const badgeId = jso.badge_id || `JSO-${jso.id}`;
        const isChecked = assignedIdentifiers.some(id => id.includes(badgeId) || id.includes(String(jso.id)));
        const dutyStatus = jso.duty_status || jso.status || 'Active';

        const label = document.createElement('label');
        label.className = 'officer-item';
        label.style.display = 'flex';
        label.style.justifyContent = 'space-between';
        label.style.alignItems = 'center';
        label.style.padding = '8px 10px';
        label.style.marginBottom = '6px';
        label.style.background = '#ffffff';
        label.style.border = '1px solid #e2e8f0';
        label.style.borderRadius = '6px';
        label.style.cursor = 'pointer';

        label.innerHTML = `
            <div class="officer-info" style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" name="assigned_jsos" value="${escapeHtml(badgeId)}" ${isChecked ? 'checked' : ''} style="cursor:pointer; width:16px; height:16px;">
                <span style="font-weight:600; color:#1e293b;">${escapeHtml(jso.name)}</span>
                <span style="font-size:0.75rem; color:#64748b; background:#f1f5f9; padding:2px 6px; border-radius:4px;">${escapeHtml(badgeId)}</span>
            </div>
            <span class="officer-role-badge" style="font-size:0.75rem; background:#dcfce7; color:#15803d; padding:2px 8px; border-radius:12px; font-weight:600;">${escapeHtml(dutyStatus)}</span>
        `;
        container.appendChild(label);
    });
}

/**
 * Handle OIC Confirming JSO Deployment (Database API POST)
 */
async function handleSaveJsoAssignment(e) {
    e.preventDefault();

    const eventId = document.getElementById('assign-event-id')?.value;
    const instructions = document.getElementById('jso-duty-instructions')?.value.trim();

    // Collect all checked JSOs
    const checkboxes = document.querySelectorAll('input[name="assigned_jsos"]:checked');
    const selectedJsos = Array.from(checkboxes).map(cb => cb.value);

    if (!eventId || selectedJsos.length === 0) {
        alert('Please select at least one Junior Security Officer (JSO) from your department for this event.');
        return;
    }

    const officer = currentOic || await getCurrentOic();
    const submitBtn = e.target.querySelector("button[type='submit']");
    const origHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Deploying...';
    }

    try {
        const res = await fetch('/Uniguard/BackEnd/index.php?action=oic_assign_event_jsos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                event_id: parseInt(eventId, 10),
                assigned_jsos: selectedJsos,
                instructions: instructions,
                oic_name: officer.name,
                oic_sector: officer.sector
            })
        });

        const result = await res.json();
        if (res.ok && result.status === 'success') {
            alert(`✅ Officers successfully deployed! Security tasks have been dispatched to ${selectedJsos.length} JSO(s).`);
            closeModal('assignJsoModal');
            await loadOicEvents();
        } else {
            alert(result.message || 'Failed to deploy JSOs to event.');
        }
    } catch (err) {
        console.error('Error assigning JSOs:', err);
        alert('Server connection error while deploying officers to event.');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origHtml;
        }
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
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
