// --- CSO Events Management Controller (Connected to Real-Time Database) ---
let eventsData = [];
let availableOics = [];

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    if (typeof initLiveClock === 'function') {
        initLiveClock();
    }
    loadOics();
    loadCsoEvents();

    // Auto-refresh every 15 seconds
    setInterval(() => {
        loadCsoEvents(true);
    }, 15000);
});

// --- CLOCK & DATE FUNCTIONALITY ---
function updateClock() {
    if (typeof initLiveClock === 'function') {
        initLiveClock();
    }
}

/**
 * Load dynamic OICs from Database for the dispatch dropdown
 */
async function loadOics() {
    try {
        const res = await fetch('/Uniguard/BackEnd/index.php?action=get_oics');
        const data = await res.json();
        if (res.ok && data.status === 'success' && Array.isArray(data.data) && data.data.length > 0) {
            availableOics = data.data;
            const select = document.getElementById('dispatch-oic-select');
            if (select) {
                select.innerHTML = '<option value="">-- Select Department OIC --</option>';
                availableOics.forEach(oic => {
                    const opt = document.createElement('option');
                    const sectorText = oic.assigned_sector ? ` (${oic.assigned_sector})` : '';
                    const fullText = `${oic.name}${sectorText}`;
                    opt.value = fullText;
                    opt.textContent = fullText;
                    select.appendChild(opt);
                });
            }
        }
    } catch (e) {
        console.warn('Could not load OIC list dynamically:', e);
    }
}

/**
 * Fetch all events from database for CSO
 */
async function loadCsoEvents(silent = false) {
    try {
        const res = await fetch('/Uniguard/BackEnd/index.php?action=get_events&status=cso_visible');
        const data = await res.json();

        if (res.ok && data.status === 'success' && Array.isArray(data.data)) {
            eventsData = data.data;
            renderEventsTable(eventsData);
        } else if (!silent) {
            console.error('Failed to load events:', data.message);
        }
    } catch (err) {
        if (!silent) console.error('Error fetching events from server:', err);
    }
}

// --- RENDER TABLE & METRICS ---
function renderEventsTable(data = eventsData) {
    const tbody = document.getElementById('events-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #64748b; padding: 24px;">No registered university events found.</td></tr>`;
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
        const assignedOic = evt.assigned_oic || 'Unassigned';
        const status = evt.status || 'Registered';

        const isDispatched = status.toLowerCase().includes('forwarded') || 
                             status.toLowerCase().includes('dispatched') || 
                             status.toLowerCase().includes('deployed') || 
                             status.toLowerCase().includes('assigned');

        const dispatchBtn = isDispatched 
            ? `<button class="btn-icon" style="color:#059669;" onclick="openDispatchModal(${eventId})" title="Re-assign / Update OIC Dispatch"><i class="fa-solid fa-circle-check"></i></button>`
            : `<button class="btn-icon" style="color:#2563a9;" onclick="openDispatchModal(${eventId})" title="Dispatch to Department OIC"><i class="fa-solid fa-paper-plane"></i></button>`;

        tr.innerHTML = `
          <td>
            <strong>${escapeHtml(title)}</strong>
            <div style="font-size: 0.75rem; color: var(--text-muted);">Ref: ${escapeHtml(refNo)} | Dept: ${escapeHtml(organizer)}</div>
          </td>
          <td><i class="fa-solid fa-location-dot" style="color: var(--text-muted); margin-right: 4px;"></i>${escapeHtml(venue)}</td>
          <td>${formatDateTime(datetimeStr)}</td>
          <td>
            <span style="font-weight: 500; font-size: 0.85rem;">${escapeHtml(assignedOic)}</span>
          </td>
          <td>${getStatusPill(status)}</td>
          <td class="text-right">
            <div class="action-btns" style="justify-content: flex-end; display: flex; gap: 8px;">
              <button class="btn-icon" onclick="openViewEventModal(${eventId})" title="View Event Details">
                <i class="fa-solid fa-eye"></i>
              </button>
              ${dispatchBtn}
            </div>
          </td>
        `;
        tbody.appendChild(tr);
    });

    updateMetrics();
}

function updateMetrics() {
    const totalElem = document.getElementById('total-events-count');
    const pendingElem = document.getElementById('pending-dispatch-count');
    const dispatchedElem = document.getElementById('dispatched-count');

    if (totalElem) totalElem.textContent = eventsData.length;

    const dispatched = eventsData.filter(e => {
        const s = (e.status || '').toLowerCase();
        return s.includes('forwarded') || s.includes('dispatched') || s.includes('deployed') || s.includes('assigned');
    }).length;

    const pending = eventsData.length - dispatched;

    if (pendingElem) pendingElem.textContent = pending >= 0 ? pending : 0;
    if (dispatchedElem) dispatchedElem.textContent = dispatched;
}

// --- STATUS PILL HELPER ---
function getStatusPill(status) {
    const s = (status || '').toLowerCase();
    if (s.includes('forwarded') || s.includes('dispatched')) {
        return `<span class="status-pill status-open" style="background:#e0f2fe; color:#0369a1;"><i class="fa-solid fa-circle-check"></i> Forwarded to OIC</span>`;
    }
    if (s.includes('deployed') || s.includes('assigned')) {
        return `<span class="status-pill status-resolved" style="background:#dcfce7; color:#15803d;"><i class="fa-solid fa-user-shield"></i> Officers Deployed</span>`;
    }
    if (s.includes('completed')) {
        return `<span class="status-pill status-resolved" style="background:#f1f5f9; color:#475569;"><i class="fa-solid fa-check-double"></i> Completed</span>`;
    }
    return `<span class="status-pill status-escalated" style="background:#fef3c7; color:#b45309;"><i class="fa-solid fa-clock"></i> Pending Dispatch</span>`;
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

// --- FILTER / SEARCH TABLE ---
function filterEventTable() {
    const query = (document.getElementById('event-search-input')?.value || '').toLowerCase().trim();
    if (!query) {
        renderEventsTable(eventsData);
        return;
    }

    const filtered = eventsData.filter(e =>
        (e.event_name && e.event_name.toLowerCase().includes(query)) ||
        (e.venue && e.venue.toLowerCase().includes(query)) ||
        (e.organizer && e.organizer.toLowerCase().includes(query)) ||
        (e.assigned_oic && e.assigned_oic.toLowerCase().includes(query)) ||
        (e.ref_no && e.ref_no.toLowerCase().includes(query))
    );
    renderEventsTable(filtered);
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

function openViewEventModal(eventId) {
    const evt = eventsData.find(e => parseInt(e.id, 10) === parseInt(eventId, 10));
    if (!evt) return;

    document.getElementById('view-event-id').value = evt.ref_no || `EVT-${evt.id}`;
    document.getElementById('view-event-title').value = evt.event_name || 'N/A';
    document.getElementById('view-event-dept').value = evt.organizer || 'N/A';
    document.getElementById('view-event-venue').value = evt.venue || 'N/A';
    document.getElementById('view-event-datetime').value = `${evt.event_date || ''} from ${evt.start_time || '--'} to ${evt.end_time || '--'}`;
    document.getElementById('view-event-attendance').value = evt.expected_attendees ? `${evt.expected_attendees} Expected Guests` : 'General';
    document.getElementById('view-event-description').value = evt.description || 'No special admin notes.';

    openModal('viewEventModal');
}

function openDispatchModal(eventId) {
    const evt = eventsData.find(e => parseInt(e.id, 10) === parseInt(eventId, 10));
    if (!evt) return;

    document.getElementById('dispatch-event-id').value = evt.id;
    document.getElementById('dispatch-event-title').value = evt.event_name || 'N/A';
    document.getElementById('dispatch-event-dept').value = evt.organizer || evt.venue || 'University';

    // Reset remarks
    const remarksEl = document.getElementById('dispatch-cso-remarks');
    if (remarksEl) remarksEl.value = evt.cso_remarks || '';

    // Auto-select matching OIC if already assigned
    const select = document.getElementById('dispatch-oic-select');
    if (select && evt.assigned_oic) {
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].value.includes(evt.assigned_oic) || evt.assigned_oic.includes(select.options[i].value)) {
                select.selectedIndex = i;
                break;
            }
        }
    }

    openModal('dispatchOicModal');
}

/**
 * Handle CSO dispatching event to Department OIC (Database API POST)
 */
async function handleDispatchToOic(e) {
    e.preventDefault();

    const id = document.getElementById('dispatch-event-id')?.value;
    const selectedOic = document.getElementById('dispatch-oic-select')?.value;
    const remarks = document.getElementById('dispatch-cso-remarks')?.value.trim();

    if (!id || !selectedOic) {
        alert('Please select a department Officer In Charge (OIC) to assign this event.');
        return;
    }

    const submitBtn = e.target.querySelector("button[type='submit']");
    const origHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Dispatching...';
    }

    try {
        const res = await fetch('/Uniguard/BackEnd/index.php?action=cso_forward_event', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: parseInt(id, 10),
                assigned_oic: selectedOic,
                remarks: remarks
            })
        });

        const result = await res.json();
        if (res.ok && result.status === 'success') {
            alert(`✅ Event has been successfully dispatched to ${selectedOic}!`);
            closeModal('dispatchOicModal');
            await loadCsoEvents();
        } else {
            alert(result.message || 'Failed to dispatch event to OIC.');
        }
    } catch (err) {
        console.error('Dispatch error:', err);
        alert('Server connection error while dispatching event to OIC.');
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
