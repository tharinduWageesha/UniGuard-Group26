/* ==========================================
   UNIGUARD HELP CENTRE DASHBOARD
========================================== */

document.addEventListener("DOMContentLoaded", function () {
    checkAuthentication();
    updateClock();
    setInterval(updateClock, 1000);
    fetchDashboardStats();
    fetchRecentRequests();
    setupLogout();
});

/* ==========================================
   CHECK AUTHENTICATION
========================================== */
async function checkAuthentication() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=check_auth');
        const data = await response.json();

        if (!response.ok || !data.authenticated) {
            window.location.href = "login.html";
            return;
        }

        const user = data.user;
        const helperName = `${user.fname} ${user.lname}`.trim();
        const helperNameEl = document.getElementById("helperName");
        const welcomeNameEl = document.getElementById("welcomeName");

        if (helperNameEl) helperNameEl.textContent = helperName || user.username;
        if (welcomeNameEl) welcomeNameEl.textContent = helperName || user.username;
    } catch (e) {
        // Fallback session check
        const storedUser = sessionStorage.getItem("uniguard_user");
        if (!storedUser) {
            window.location.href = "login.html";
        }
    }
}

/* ==========================================
   CLOCK AND DATE
========================================== */
function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    });

    const date = now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "2-digit",
        year: "numeric"
    });

    const timeEl = document.getElementById("currentTime");
    const dateEl = document.getElementById("currentDate");

    if (timeEl) timeEl.textContent = time;
    if (dateEl) dateEl.textContent = date.toUpperCase();
}

/* ==========================================
   FETCH DASHBOARD STATS
========================================== */
async function fetchDashboardStats() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=get_support_stats');
        const result = await response.json();

        if (result.status === 'success' && result.data) {
            const stats = result.data;
            if (document.getElementById("totalFaqs")) document.getElementById("totalFaqs").textContent = stats.totalFaqs;
            if (document.getElementById("totalCategories")) document.getElementById("totalCategories").textContent = stats.totalCategories;
            if (document.getElementById("pendingRequests")) document.getElementById("pendingRequests").textContent = stats.pendingRequests;
            if (document.getElementById("resolvedRequests")) document.getElementById("resolvedRequests").textContent = stats.resolvedRequests;
        }
    } catch (err) {
        console.error("Failed to load dashboard stats", err);
    }
}

/* ==========================================
   FETCH RECENT REQUESTS
========================================== */
async function fetchRecentRequests() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=get_tickets');
        const result = await response.json();

        if (result.status === 'success' && Array.isArray(result.data)) {
            renderRecentRequestsTable(result.data.slice(0, 5));
        }
    } catch (err) {
        console.error("Failed to load recent requests", err);
    }
}

function renderRecentRequestsTable(tickets) {
    const tableBody = document.querySelector(".requests-table tbody") || document.getElementById("recentRequestsTableBody");
    if (!tableBody) return;

    tableBody.innerHTML = "";

    if (tickets.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 1.5rem; color: #64748b;">No support requests found.</td></tr>`;
        return;
    }

    tickets.forEach(ticket => {
        let statusBadge = '';
        if (ticket.status === 'Pending') {
            statusBadge = `<span class="badge badge-pending">Pending</span>`;
        } else if (ticket.status === 'In Progress') {
            statusBadge = `<span class="badge badge-progress">In Progress</span>`;
        } else {
            statusBadge = `<span class="badge badge-resolved">Resolved</span>`;
        }

        const formattedDate = new Date(ticket.created_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

        const row = document.createElement("tr");
        row.innerHTML = `
            <td>#${ticket.ticket_number || ticket.id}</td>
            <td><strong>${escapeHTML(ticket.sender_name)}</strong><br><small style="color:#64748b;">${escapeHTML(ticket.sender_email)}</small></td>
            <td>${escapeHTML(ticket.subject || ticket.category)}</td>
            <td><span class="category-tag">${escapeHTML(ticket.category)}</span></td>
            <td>${statusBadge}</td>
            <td>${formattedDate}</td>
        `;
        tableBody.appendChild(row);
    });
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ==========================================
   LOGOUT
========================================== */
function setupLogout() {
    const logoutBtn = document.getElementById("logoutButton");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function (e) {
            e.preventDefault();
            try {
                await fetch('/Uniguard/BackEnd/index.php?action=logout');
            } catch (err) {}

            sessionStorage.clear();
            window.location.href = "login.html";
        });
    }
}