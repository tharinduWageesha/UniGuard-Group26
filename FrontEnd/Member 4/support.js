/* =====================================================
   SUPPORT REQUESTS MANAGEMENT (MEMBER 4 - 4-CRUD ENGINE)
===================================================== */

document.addEventListener("DOMContentLoaded", function () {
    checkAuth();
    updateClock();
    setInterval(updateClock, 1000);
    fetchSupportRequests();
    setupEventListeners();
});

let currentTickets = [];

async function checkAuth() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=check_auth');
        const data = await response.json();
        if (!response.ok || !data.authenticated) {
            window.location.href = "login.html";
            return;
        }
        const user = data.user;
        const nameEl = document.querySelector(".user-info strong");
        if (nameEl) nameEl.textContent = `${user.fname} ${user.lname}`.trim();
    } catch (e) {}
}

function updateClock() {
    const clockEl = document.getElementById("clock");
    if (clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString("en-US", { hour12: false });
    }
}

/* =====================================================
   READ: FETCH SUPPORT REQUESTS FROM DATABASE
===================================================== */
async function fetchSupportRequests() {
    const search = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : '';
    const category = document.getElementById("categoryFilter") ? document.getElementById("categoryFilter").value : 'All';
    const status = document.getElementById("statusFilter") ? document.getElementById("statusFilter").value : 'All';

    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_tickets&search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}&status=${encodeURIComponent(status)}`;
        const response = await fetch(url);
        const result = await response.json();

        if (result.status === 'success' && Array.isArray(result.data)) {
            currentTickets = result.data;
            renderTicketsTable(currentTickets);
            updateStats(currentTickets);
        }
    } catch (err) {
        console.error("Error fetching support tickets", err);
    }
}

function renderTicketsTable(tickets) {
    const tableBody = document.getElementById("requestTableBody");
    if (!tableBody) return;

    tableBody.innerHTML = "";

    if (tickets.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 2rem; color: #64748b;">
                    📩 No support requests found matching criteria.
                </td>
            </tr>
        `;
        const countEl = document.getElementById("requestCount");
        if (countEl) countEl.textContent = "0 requests";
        return;
    }

    tickets.forEach(ticket => {
        let statusClass = "status-pending";
        if (ticket.status === "In Progress") statusClass = "status-progress";
        else if (ticket.status === "Resolved") statusClass = "status-resolved";

        const formattedDate = new Date(ticket.created_at).toLocaleDateString("en-GB");

        const row = document.createElement("tr");
        row.innerHTML = `
            <td>#${escapeHTML(ticket.ticket_number || String(ticket.id))}</td>
            <td><strong>${escapeHTML(ticket.sender_name)}</strong><br><small style="color:#64748b;">${escapeHTML(ticket.sender_email)}</small></td>
            <td>${escapeHTML(ticket.subject || ticket.category)}</td>
            <td><span class="category-badge">${escapeHTML(ticket.category)}</span></td>
            <td><span class="status-badge ${statusClass}">${escapeHTML(ticket.status)}</span></td>
            <td>${formattedDate}</td>
            <td>
                <div class="action-buttons">
                    <button class="view-btn" onclick="openReplyModal(${ticket.id})">💬 Reply</button>
                    <button class="delete-btn" onclick="deleteTicket(${ticket.id})">🗑️ Delete</button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });

    const countEl = document.getElementById("requestCount");
    if (countEl) countEl.textContent = `${tickets.length} request${tickets.length === 1 ? '' : 's'}`;
}

function updateStats(tickets) {
    const total = tickets.length;
    const pending = tickets.filter(t => t.status === "Pending").length;
    const progress = tickets.filter(t => t.status === "In Progress").length;
    const resolved = tickets.filter(t => t.status === "Resolved").length;

    if (document.getElementById("totalRequests")) document.getElementById("totalRequests").textContent = total;
    if (document.getElementById("pendingRequests")) document.getElementById("pendingRequests").textContent = pending;
    if (document.getElementById("progressRequests")) document.getElementById("progressRequests").textContent = progress;
    if (document.getElementById("resolvedRequests")) document.getElementById("resolvedRequests").textContent = resolved;
}

/* =====================================================
   CREATE / UPDATE / DELETE TICKET HANDLERS
===================================================== */
let selectedTicketId = null;

function openReplyModal(ticketId) {
    const ticket = currentTickets.find(t => t.id == ticketId);
    if (!ticket) return;

    selectedTicketId = ticketId;

    const modal = document.getElementById("replyModal") || createReplyModalHTML();
    document.getElementById("modalTicketNumber").textContent = `#${ticket.ticket_number || ticket.id}`;
    document.getElementById("modalSender").textContent = `${ticket.sender_name} (${ticket.sender_email})`;
    document.getElementById("modalMessage").textContent = ticket.message;
    document.getElementById("modalStatus").value = ticket.status;
    document.getElementById("modalPriority").value = ticket.priority || 'Normal';
    document.getElementById("modalResponse").value = ticket.response || '';
    document.getElementById("modalEscalation").value = ticket.escalated_to || '';

    modal.style.display = "flex";
}

function closeReplyModal() {
    const modal = document.getElementById("replyModal");
    if (modal) modal.style.display = "none";
}

async function submitReply() {
    if (!selectedTicketId) return;

    const status = document.getElementById("modalStatus").value;
    const priority = document.getElementById("modalPriority").value;
    const responseText = document.getElementById("modalResponse").value.trim();
    const escalatedTo = document.getElementById("modalEscalation").value;

    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=update_ticket', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: selectedTicketId,
                status: status,
                priority: priority,
                response: responseText,
                escalated_to: escalatedTo
            })
        });

        const result = await response.json();
        if (result.status === 'success') {
            alert("Support request updated successfully!");
            closeReplyModal();
            fetchSupportRequests();
        } else {
            alert(result.message || "Failed to update ticket.");
        }
    } catch (err) {
        alert("Error saving response to database.");
    }
}

async function deleteTicket(ticketId) {
    if (!confirm("Are you sure you want to delete this support request?")) return;

    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=delete_ticket', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: ticketId })
        });

        const result = await response.json();
        if (result.status === 'success') {
            alert("Ticket deleted successfully.");
            fetchSupportRequests();
        } else {
            alert(result.message || "Failed to delete ticket.");
        }
    } catch (err) {
        alert("Error deleting ticket.");
    }
}

/* Modal Helper */
function createReplyModalHTML() {
    let modal = document.getElementById("replyModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "replyModal";
    modal.className = "modal-backdrop";
    modal.style.cssText = "display:none; position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; align-items:center; justify-content:center; padding:1rem;";

    modal.innerHTML = `
        <div style="background:#fff; border-radius:12px; width:100%; max-width:600px; padding:1.5rem; box-shadow:0 10px 25px rgba(0,0,0,0.2); font-family:sans-serif;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:0.75rem; margin-bottom:1rem;">
                <h3 style="margin:0; font-size:1.2rem; color:#1e293b;">Reply to Support Request <span id="modalTicketNumber" style="color:#0284c7;"></span></h3>
                <button onclick="closeReplyModal()" style="background:none; border:none; font-size:1.5rem; cursor:pointer;">&times;</button>
            </div>
            <div style="margin-bottom:1rem; background:#f8fafc; padding:0.85rem; border-radius:8px; border:1px solid #e2e8f0;">
                <p style="margin:0 0 0.25rem 0; font-weight:bold; font-size:0.9rem;" id="modalSender"></p>
                <p style="margin:0; font-size:0.85rem; color:#475569;" id="modalMessage"></p>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1rem; margin-bottom:1rem;">
                <div>
                    <label style="display:block; font-size:0.8rem; font-weight:bold; margin-bottom:0.3rem;">Status</label>
                    <select id="modalStatus" style="width:100%; padding:0.5rem; border-radius:6px; border:1px solid #cbd5e1;">
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                    </select>
                </div>
                <div>
                    <label style="display:block; font-size:0.8rem; font-weight:bold; margin-bottom:0.3rem;">Priority</label>
                    <select id="modalPriority" style="width:100%; padding:0.5rem; border-radius:6px; border:1px solid #cbd5e1;">
                        <option value="Normal">Normal</option>
                        <option value="High">High</option>
                        <option value="Emergency">Emergency</option>
                    </select>
                </div>
            </div>
            <div style="margin-bottom:1rem;">
                <label style="display:block; font-size:0.8rem; font-weight:bold; margin-bottom:0.3rem;">Escalate Alert to (Optional)</label>
                <select id="modalEscalation" style="width:100%; padding:0.5rem; border-radius:6px; border:1px solid #cbd5e1;">
                    <option value="">None (Handle by Support)</option>
                    <option value="CSO">Chief Security Officer (CSO)</option>
                    <option value="OIC">Officer in Charge (OIC)</option>
                </select>
            </div>
            <div style="margin-bottom:1.25rem;">
                <label style="display:block; font-size:0.8rem; font-weight:bold; margin-bottom:0.3rem;">Agent Response / Resolution Details</label>
                <textarea id="modalResponse" rows="4" style="width:100%; padding:0.6rem; border-radius:6px; border:1px solid #cbd5e1; font-family:sans-serif;" placeholder="Type your response to the user..."></textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
                <button onclick="closeReplyModal()" style="padding:0.5rem 1rem; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer;">Cancel</button>
                <button onclick="submitReply()" style="padding:0.5rem 1.25rem; border-radius:6px; border:none; background:#0284c7; color:white; font-weight:bold; cursor:pointer;">Save Response</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    return modal;
}

function setupEventListeners() {
    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");
    const statusFilter = document.getElementById("statusFilter");

    if (searchInput) searchInput.addEventListener("keyup", fetchSupportRequests);
    if (categoryFilter) categoryFilter.addEventListener("change", fetchSupportRequests);
    if (statusFilter) statusFilter.addEventListener("change", fetchSupportRequests);

    const logoutBtn = document.getElementById("logoutButton");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function (e) {
            e.preventDefault();
            try { await fetch('/Uniguard/BackEnd/index.php?action=logout'); } catch(e){}
            sessionStorage.clear();
            window.location.href = "login.html";
        });
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}