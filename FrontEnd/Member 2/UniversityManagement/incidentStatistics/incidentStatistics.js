// =========================================================
// CRITICAL INCIDENT STATISTICS - REAL-TIME DATABASE DRIVEN
// Focused Exclusively on Critical Incidents | Category Removed
// =========================================================

let trendChartInstance = null;
let allIncidentsList = [];

document.addEventListener("DOMContentLoaded", () => {
    updateGreeting();
    loadIncidentStatistics();

    // Hook search & status filter listeners
    const searchInput = document.getElementById("incidentsSearch");
    const statusSelect = document.getElementById("incidentsStatusFilter");

    if (searchInput) {
        searchInput.addEventListener("input", applyTableFilters);
    }
    if (statusSelect) {
        statusSelect.addEventListener("change", applyTableFilters);
    }

    // Auto-refresh every 15 seconds for real-time telemetry
    setInterval(loadIncidentStatistics, 15000);
});

/**
 * Fetch live critical incident statistics and records from database
 */
async function loadIncidentStatistics() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=get_incident_statistics');
        const result = await response.json();

        if (result.status === 'success') {
            allIncidentsList = result.data || [];
            updateSummaryCards(result.summary);
            renderTrendChart(result.trend);
            renderIncidentsTable(allIncidentsList);
        } else {
            console.error('Failed to load incident statistics:', result.message);
        }
    } catch (err) {
        console.error('Error connecting to incident statistics API:', err);
    }
}

/**
 * Update the 4 top summary cards
 */
function updateSummaryCards(summary) {
    if (!summary) return;

    const totalEl = document.getElementById("statTotalIncidents");
    const reviewEl = document.getElementById("statInReview");
    const resolvedEl = document.getElementById("statResolved");
    const avgEl = document.getElementById("statAvgResolution");

    if (totalEl) totalEl.textContent = summary.total_incidents ?? 0;
    if (reviewEl) reviewEl.textContent = summary.in_review ?? 0;
    if (resolvedEl) resolvedEl.textContent = summary.resolved ?? 0;
    if (avgEl) avgEl.textContent = summary.avg_resolution_days ?? 0;
}

/**
 * Render or update 6-Month Incidents Trend Line Chart
 */
function renderTrendChart(trendData) {
    const trendCtx = document.getElementById("incidentTrendChart");
    if (!trendCtx || !Array.isArray(trendData)) return;

    const labels = trendData.map(item => item.label);
    const dataPoints = trendData.map(item => item.count);

    if (trendChartInstance) {
        trendChartInstance.data.labels = labels;
        trendChartInstance.data.datasets[0].data = dataPoints;
        trendChartInstance.update();
        return;
    }

    trendChartInstance = new Chart(trendCtx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Critical Incidents",
                    data: dataPoints,
                    borderColor: "#dc2626",
                    backgroundColor: "rgba(220, 38, 38, 0.08)",
                    fill: true,
                    tension: 0.35,
                    borderWidth: 3,
                    pointBackgroundColor: "#dc2626",
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => ` ${ctx.parsed.y} critical incident${ctx.parsed.y === 1 ? '' : 's'}`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: "#64748b"
                    },
                    grid: {
                        color: "rgba(148, 163, 184, 0.15)"
                    },
                    border: { display: false }
                },
                x: {
                    ticks: { color: "#64748b" },
                    grid: { display: false },
                    border: { display: false }
                }
            }
        }
    });
}

/**
 * Render real critical incident records in table
 */
function renderIncidentsTable(incidents) {
    const tbody = document.getElementById("incidentsTableBody");
    const emptyState = document.getElementById("incidentsEmptyState");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!Array.isArray(incidents) || incidents.length === 0) {
        if (emptyState) emptyState.style.display = "block";
        return;
    }

    if (emptyState) emptyState.style.display = "none";

    incidents.forEach((inc) => {
        const tr = document.createElement("tr");
        tr.setAttribute("data-status", inc.status_key || "in-review");
        tr.setAttribute("data-id", inc.id);

        const statusBadgeClass = inc.status === "Resolved" ? "badge badge-success" : "badge badge-warning";

        tr.innerHTML = `
            <td class="cell-primary"><strong>${escapeHTML(inc.code)}</strong></td>
            <td>${escapeHTML(inc.date)}</td>
            <td>${escapeHTML(inc.location)}</td>
            <td><strong style="color: #1e293b; font-size: 0.88rem;">${escapeHTML(inc.type)}</strong></td>
            <td><span class="${statusBadgeClass}">${escapeHTML(inc.status)}</span></td>
            <td>
                <div class="row-actions">
                    <button class="icon-btn" title="View details" onclick="showIncidentModal(${inc.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/>
                            <circle cx="12" cy="12" r="3"/>
                        </svg>
                    </button>
                </div>
            </td>
        `;

        tbody.appendChild(tr);
    });

    applyTableFilters();
}

/**
 * Filter Table rows based on Search and Status Dropdown
 */
function applyTableFilters() {
    const searchInput = document.getElementById("incidentsSearch");
    const statusSelect = document.getElementById("incidentsStatusFilter");
    const tbody = document.getElementById("incidentsTableBody");
    const emptyState = document.getElementById("incidentsEmptyState");

    if (!tbody) return;

    const query = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const statusFilter = statusSelect ? statusSelect.value.toLowerCase() : "all";

    const rows = tbody.querySelectorAll("tr");
    let visibleCount = 0;

    rows.forEach((row) => {
        const rowText = row.textContent.toLowerCase();
        const rowStatus = (row.getAttribute("data-status") || "").toLowerCase();

        const matchesSearch = !query || rowText.includes(query);
        const matchesStatus = (statusFilter === "all") || (rowStatus === statusFilter);

        const show = matchesSearch && matchesStatus;
        row.style.display = show ? "" : "none";
        if (show) visibleCount++;
    });

    if (emptyState) {
        emptyState.style.display = (visibleCount === 0) ? "block" : "none";
    }
}

/**
 * Open details modal for an incident
 */
function showIncidentModal(incidentId) {
    const inc = allIncidentsList.find(item => item.id === incidentId);
    if (!inc) return;

    document.getElementById("modalIncidentTitle").textContent = `${inc.code} - ${inc.type}`;
    document.getElementById("modalIncidentCode").textContent = inc.code;
    
    const typeEl = document.getElementById("modalIncidentType");
    if (typeEl) typeEl.textContent = inc.type;

    document.getElementById("modalIncidentDate").textContent = inc.date;
    document.getElementById("modalIncidentLocation").textContent = inc.location;
    
    const statusSpan = document.getElementById("modalIncidentStatus");
    if (statusSpan) {
        const isResolved = inc.status === "Resolved";
        statusSpan.innerHTML = `<span class="badge ${isResolved ? 'badge-success' : 'badge-warning'}">${escapeHTML(inc.status)} (${escapeHTML(inc.raw_status)})</span>`;
    }

    const officerText = `${inc.assigned_oic || 'Unassigned'} (Reported by: ${inc.reporting_jso || 'JSO Officer'})`;
    document.getElementById("modalIncidentOfficer").textContent = officerText;
    document.getElementById("modalIncidentDescription").textContent = inc.description || "No narrative reported.";

    const directivesGroup = document.getElementById("modalDirectivesGroup");
    const directivesContent = document.getElementById("modalIncidentDirectives");
    if (inc.directives && inc.directives.trim()) {
        directivesContent.textContent = inc.directives;
        directivesGroup.style.display = "block";
    } else {
        directivesGroup.style.display = "none";
    }

    const modal = document.getElementById("incidentDetailsModal");
    if (modal) {
        modal.style.display = "flex";
    }
}

function closeIncidentModal() {
    const modal = document.getElementById("incidentDetailsModal");
    if (modal) {
        modal.style.display = "none";
    }
}

// Global window exposure for inline onclick handlers
window.showIncidentModal = showIncidentModal;
window.closeIncidentModal = closeIncidentModal;

// Close modal on outside click
document.addEventListener("click", (e) => {
    const modal = document.getElementById("incidentDetailsModal");
    if (modal && e.target === modal) {
        closeIncidentModal();
    }
});

function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
