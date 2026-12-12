// =========================================================
// UNIVERSITY MANAGEMENT DASHBOARD
// Real-time Database Chart & Metrics Initialization
// =========================================================

document.addEventListener("DOMContentLoaded", async function () {
    let trendChartInstance = null;
    let donutChartInstance = null;

    const trendCtx = document.getElementById("approvalTrendChart");
    const donutCtx = document.getElementById("incidentDonutChart");

    // Initialize with placeholders or loading
    if (trendCtx) {
        trendChartInstance = new Chart(trendCtx, {
            type: "line",
            data: {
                labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
                datasets: [{
                    label: "Visitor Approvals",
                    data: [0, 0, 0, 0, 0, 0],
                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37, 99, 235, 0.12)",
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: "#2563eb",
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return ` Approvals: ${context.parsed.y}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        },
                        grid: { color: "#eef2f9" }
                    },
                    x: {
                        grid: { display: false }
                    }
                }
            }
        });
    }

    if (donutCtx) {
        donutChartInstance = new Chart(donutCtx, {
            type: "doughnut",
            data: {
                labels: ["Security", "Property", "Vehicle"],
                datasets: [{
                    data: [0, 0, 0],
                    backgroundColor: ["#2563eb", "#5b8def", "#93b4f4"],
                    borderColor: ["#ffffff", "#ffffff", "#ffffff"],
                    borderWidth: 2,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "68%",
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    // Fetch real-time data from database
    async function loadRealTimeDashboardData() {
        try {
            const res = await fetch("/Uniguard/BackEnd/index.php?action=get_visitor_approval_trend");
            const result = await res.json();

            if (res.ok && result.status === "success" && result.data) {
                const { trend, stats, incidents_by_category } = result.data;

                // 1. Update Visitor Approvals Trend Line Chart
                if (trendChartInstance && trend && Array.isArray(trend.labels)) {
                    trendChartInstance.data.labels = trend.labels;
                    trendChartInstance.data.datasets[0].data = trend.data;
                    trendChartInstance.update();
                }

                // 2. Update Stat Cards
                if (stats) {
                    const elPending = document.getElementById("statPendingVisitors");
                    const elVehicles = document.getElementById("statActiveVehicles");
                    const elEvents = document.getElementById("statUpcomingEvents");
                    const elIncidents = document.getElementById("statOpenIncidents");

                    if (elPending) elPending.textContent = stats.pending_visitors ?? 0;
                    if (elVehicles) elVehicles.textContent = stats.active_vehicles ?? 0;
                    if (elEvents) elEvents.textContent = stats.upcoming_events ?? 0;
                    if (elIncidents) elIncidents.textContent = stats.open_incidents ?? 0;
                }

                // 3. Update Incidents Doughnut Chart
                if (donutChartInstance && incidents_by_category && Array.isArray(incidents_by_category.data)) {
                    donutChartInstance.data.labels = incidents_by_category.labels || ["Security", "Property", "Vehicle"];
                    donutChartInstance.data.datasets[0].data = incidents_by_category.data;
                    donutChartInstance.update();
                }
            }
        } catch (err) {
            console.error("Failed to load real-time dashboard data:", err);
        }
    }

    await loadRealTimeDashboardData();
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

(function () {
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", updateGreeting);
    } else {
        updateGreeting();
    }
})();
