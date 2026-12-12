/**
 * UniGuard Security System - Visitor Dashboard
 * Real-Time Database Integration
 */

let visitLineChart = null;
let approvalDonutChart = null;

document.addEventListener("DOMContentLoaded", async () => {
  await loadVisitorDashboard();
});

/* ==========================================================
   1. REAL-TIME DATA LOADER
   ========================================================== */
async function loadVisitorDashboard() {
  let currentUser = null;

  // Retrieve authenticated visitor
  if (window.Auth) {
    currentUser = window.Auth.getCurrentUser();
    if (!currentUser && typeof window.Auth.checkAuth === "function") {
      currentUser = await window.Auth.checkAuth();
    }
  }

  // Fallback to sessionStorage if Auth didn't return
  if (!currentUser) {
    try {
      const stored = sessionStorage.getItem("uniguard_user");
      if (stored) currentUser = JSON.parse(stored);
    } catch (e) {}
  }

  // Update User Identity in Topbar & Welcome Banner
  updateUserProfileUI(currentUser);

  // Fetch real data in parallel
  let requests = [];
  let events = [];

  try {
    let reqUrl = "/Uniguard/BackEnd/index.php?action=get_visitor_requests";
    if (currentUser && currentUser.id) {
      reqUrl += `&user_id=${currentUser.id}`;
    }

    const [reqRes, eventRes] = await Promise.all([
      fetch(reqUrl),
      fetch("/Uniguard/BackEnd/index.php?action=get_events")
    ]);

    const reqData = await reqRes.json();
    if (reqRes.ok && reqData.status === "success" && Array.isArray(reqData.data)) {
      requests = reqData.data;
    }

    const eventData = await eventRes.json();
    if (eventRes.ok && eventData.status === "success" && Array.isArray(eventData.data)) {
      events = eventData.data;
    }
  } catch (err) {
    console.error("Error fetching visitor dashboard data:", err);
  }

  // Compute and Render Metrics
  updateStatCards(requests, events);

  // Render Charts
  renderVisitTrendChart(requests);
  renderApprovalDonutChart(requests);

  // Render Recent Passes Table
  renderRecentPassesTable(requests);

  // Update Dynamic Notifications Dropdown
  renderNotifications(requests, events);
}

/* ==========================================================
   2. USER IDENTITY & GREETINGS
   ========================================================== */
function updateUserProfileUI(user) {
  if (!user) return;

  const displayName = user.fname || user.name || user.username || "Visitor";
  const fullName = `${user.fname || ""} ${user.lname || ""}`.trim() || displayName;

  const welcomeName = document.getElementById("welcomeUserName");
  const bannerName = document.getElementById("bannerUserName");
  const topbarName = document.getElementById("topbarUserName");

  if (welcomeName) welcomeName.textContent = displayName;
  if (bannerName) bannerName.textContent = displayName;
  if (topbarName) topbarName.textContent = fullName;

  if (user.profile_picture) {
    const avatar = document.getElementById("topbarUserAvatar");
    if (avatar) avatar.src = user.profile_picture;
  }
}

/* ==========================================================
   3. STAT CARDS CALCULATION
   ========================================================== */
function updateStatCards(requests, events) {
  const today = new Date().toISOString().split("T")[0];

  let activePasses = 0;
  let pendingApprovals = 0;
  const totalVisits = requests.length;

  requests.forEach((r) => {
    const s = (r.status || "").toLowerCase().trim();
    const vDate = r.visit_date ? r.visit_date.trim() : "";

    // Active Pass: Pass has been issued and date is today or future
    if (s === "pass issued") {
      if (!vDate || vDate >= today) {
        activePasses++;
      }
    } else if (s === "pending" || s === "approved" || s === "forwarded to oic") {
      pendingApprovals++;
    }
  });

  // Upcoming campus events count
  const upcomingEvents = events.filter((e) => {
    if (!e.event_date) return true;
    return e.event_date >= today;
  }).length;

  const elActive = document.getElementById("statActivePasses");
  const elPending = document.getElementById("statPendingApprovals");
  const elTotal = document.getElementById("statTotalVisits");
  const elEvents = document.getElementById("statUpcomingEvents");

  if (elActive) elActive.textContent = activePasses;
  if (elPending) elPending.textContent = pendingApprovals;
  if (elTotal) elTotal.textContent = totalVisits;
  if (elEvents) elEvents.textContent = upcomingEvents;
}

/* ==========================================================
   4. VISIT ACTIVITY (LAST 6 MONTHS) LINE CHART
   ========================================================== */
function renderVisitTrendChart(requests) {
  const canvas = document.getElementById("visitTrendChart");
  if (!canvas) return;

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const last6Months = [];
  const now = new Date();

  // Generate last 6 months intervals
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    last6Months.push({
      label: monthNames[d.getMonth()],
      year: d.getFullYear(),
      month: d.getMonth(),
      count: 0
    });
  }

  // Count visits per month
  requests.forEach((r) => {
    const dStr = r.visit_date || r.created_at;
    if (dStr) {
      const d = new Date(dStr);
      if (!isNaN(d.getTime())) {
        last6Months.forEach((m) => {
          if (d.getFullYear() === m.year && d.getMonth() === m.month) {
            m.count++;
          }
        });
      }
    }
  });

  const labels = last6Months.map((m) => m.label);
  const data = last6Months.map((m) => m.count);

  if (visitLineChart) {
    visitLineChart.destroy();
  }

  const maxVal = Math.max(...data, 4);

  visitLineChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Visits",
          data: data,
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.12)",
          borderWidth: 3,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: "#ffffff",
          pointBorderColor: "#2563eb",
          pointBorderWidth: 3,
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
          backgroundColor: "#1e293b",
          titleColor: "#ffffff",
          bodyColor: "#ffffff",
          padding: 10,
          cornerRadius: 6,
          displayColors: false,
          callbacks: {
            label: (ctx) => `${ctx.parsed.y} Visit${ctx.parsed.y === 1 ? "" : "s"}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: "#64748b", font: { size: 12 } }
        },
        y: {
          beginAtZero: true,
          suggestedMax: maxVal + 1,
          ticks: {
            stepSize: 1,
            color: "#64748b",
            font: { size: 12 },
            precision: 0
          },
          grid: { color: "#f1f5f9" },
          border: { display: false }
        }
      }
    }
  });
}

/* ==========================================================
   5. APPROVAL OUTCOMES DOUGHNUT CHART
   ========================================================== */
function renderApprovalDonutChart(requests) {
  const canvas = document.getElementById("approvalDonutChart");
  if (!canvas) return;

  let approvedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;

  requests.forEach((r) => {
    const s = (r.status || "").toLowerCase().trim();
    if (s === "pass issued" || s === "approved" || s === "forwarded to oic") {
      approvedCount++;
    } else if (s === "rejected") {
      rejectedCount++;
    } else {
      pendingCount++;
    }
  });

  const legendApproved = document.getElementById("legendApproved");
  const legendPending = document.getElementById("legendPending");
  const legendRejected = document.getElementById("legendRejected");

  if (legendApproved) legendApproved.textContent = approvedCount;
  if (legendPending) legendPending.textContent = pendingCount;
  if (legendRejected) legendRejected.textContent = rejectedCount;

  if (approvalDonutChart) {
    approvalDonutChart.destroy();
  }

  // Handle case with zero requests
  const hasData = approvedCount > 0 || pendingCount > 0 || rejectedCount > 0;
  const chartData = hasData ? [approvedCount, pendingCount, rejectedCount] : [1];
  const chartColors = hasData ? ["#2563eb", "#5b8def", "#ef4444"] : ["#cbd5e1"];
  const chartLabels = hasData ? ["Approved", "Pending", "Rejected"] : ["No Data"];

  approvalDonutChart = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels: chartLabels,
      datasets: [
        {
          data: chartData,
          backgroundColor: chartColors,
          borderColor: "#ffffff",
          borderWidth: 4,
          hoverOffset: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#1e293b",
          titleColor: "#ffffff",
          bodyColor: "#ffffff",
          padding: 10,
          cornerRadius: 6,
          enabled: hasData
        }
      }
    }
  });
}

/* ==========================================================
   6. RECENT PASSES TABLE
   ========================================================== */
function renderRecentPassesTable(requests) {
  const tbody = document.getElementById("recentPassesTableBody");
  if (!tbody) return;

  if (!requests || requests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:#64748b;">
      No visitor pass requests recorded yet. Click <strong>Visitor Form</strong> to request a gate pass.
    </td></tr>`;
    return;
  }

  tbody.innerHTML = "";

  const recent = requests.slice(0, 5);

  recent.forEach((r) => {
    const tr = document.createElement("tr");
    const status = (r.status || "").toLowerCase().trim();

    let badgeClass = "badge-neutral";
    let badgeLabel = r.status || "Pending";
    let actionBtn = "";

    if (status === "pass issued") {
      badgeClass = "badge-success";
      badgeLabel = "Pass Issued";
      actionBtn = `<a href="../visitorPass/visitorPass.html" class="btn btn-sm btn-primary" style="padding:4px 10px; font-size:0.75rem; text-decoration:none;">View Pass</a>`;
    } else if (status === "approved") {
      badgeClass = "badge-info";
      badgeLabel = "Approved by Management";
      actionBtn = `<a href="../approvalStatus/approvalStatus.html" class="btn btn-sm btn-secondary" style="padding:4px 10px; font-size:0.75rem; text-decoration:none;">Status</a>`;
    } else if (status === "forwarded to oic") {
      badgeClass = "badge-info";
      badgeLabel = "Forwarded to OIC";
      actionBtn = `<a href="../approvalStatus/approvalStatus.html" class="btn btn-sm btn-secondary" style="padding:4px 10px; font-size:0.75rem; text-decoration:none;">Status</a>`;
    } else if (status === "rejected") {
      badgeClass = "badge-danger";
      badgeLabel = "Rejected";
      actionBtn = `<a href="../approvalStatus/approvalStatus.html" class="btn btn-sm btn-secondary" style="padding:4px 10px; font-size:0.75rem; text-decoration:none;">Reason</a>`;
    } else {
      badgeClass = "badge-warning";
      badgeLabel = "Pending Review";
      actionBtn = `<a href="../approvalStatus/approvalStatus.html" class="btn btn-sm btn-secondary" style="padding:4px 10px; font-size:0.75rem; text-decoration:none;">Track</a>`;
    }

    tr.innerHTML = `
      <td><strong>${escapeHtml(r.ref_no || "VP-" + r.id)}</strong></td>
      <td>${escapeHtml(r.department || "Campus General")}</td>
      <td>${formatDate(r.visit_date)} <small style="color:#64748b;">${formatTime(r.visit_time)}</small></td>
      <td>${escapeHtml(r.vehicle_no || "Pedestrian")}</td>
      <td><span class="badge ${badgeClass}">${badgeLabel}</span></td>
      <td style="text-align:right;">${actionBtn}</td>
    `;

    tbody.appendChild(tr);
  });
}

/* ==========================================================
   7. DYNAMIC NOTIFICATIONS
   ========================================================== */
function renderNotifications(requests, events) {
  const notifContainer = document.getElementById("notifItemsContainer");
  const countBadge = document.getElementById("notifCountBadge");
  const headerBadge = document.getElementById("notifHeaderBadge");

  if (!notifContainer) return;

  const notifs = [];

  // Recent status notifications from passes
  requests.slice(0, 3).forEach((r) => {
    const s = (r.status || "").toLowerCase().trim();
    if (s === "pass issued") {
      notifs.push({
        text: `Your visitor pass <strong>${escapeHtml(r.ref_no)}</strong> has been issued. Click to view pass.`,
        time: r.pass_issued_at ? formatDate(r.pass_issued_at) : "Recently",
        dotColor: "#10b981"
      });
    } else if (s === "forwarded to oic") {
      notifs.push({
        text: `Pass <strong>${escapeHtml(r.ref_no)}</strong> forwarded to Department OIC for security clearance.`,
        time: r.forwarded_at ? formatDate(r.forwarded_at) : "Recently",
        dotColor: "#0284c7"
      });
    } else if (s === "approved") {
      notifs.push({
        text: `Visitor request <strong>${escapeHtml(r.ref_no)}</strong> approved by University Management.`,
        time: "Approved",
        dotColor: "#0284c7"
      });
    } else if (s === "rejected") {
      notifs.push({
        text: `Visitor request <strong>${escapeHtml(r.ref_no)}</strong> declined by administration.`,
        time: "Notice",
        dotColor: "#ef4444"
      });
    }
  });

  // Upcoming campus event notifications
  if (events && events.length > 0) {
    const latestEvent = events[0];
    notifs.push({
      text: `Campus Event: <strong>${escapeHtml(latestEvent.event_name || "University Event")}</strong> on ${formatDate(latestEvent.event_date)}.`,
      time: "Notice",
      dotColor: "#f59e0b"
    });
  }

  if (notifs.length === 0) {
    notifContainer.innerHTML = `<div class="notif-dropdown-item"><span class="notif-dot"></span><div><p>No new notifications at this time.</p><span>All caught up</span></div></div>`;
    if (countBadge) countBadge.textContent = "0";
    if (headerBadge) headerBadge.textContent = "0 New";
    return;
  }

  if (countBadge) countBadge.textContent = notifs.length;
  if (headerBadge) headerBadge.textContent = `${notifs.length} New`;

  notifContainer.innerHTML = "";
  notifs.forEach((n) => {
    const item = document.createElement("div");
    item.className = "notif-dropdown-item";
    item.innerHTML = `
      <span class="notif-dot" style="background:${n.dotColor};"></span>
      <div>
        <p>${n.text}</p>
        <span>${n.time}</span>
      </div>
    `;
    notifContainer.appendChild(item);
  });
}

/* ==========================================================
   8. HELPER UTILITIES
   ========================================================= */
function formatDate(dateStr) {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(timeStr) {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  if (parts.length >= 2) {
    let hour = parseInt(parts[0], 10);
    const min = parts[1];
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return `(${hour}:${min} ${ampm})`;
  }
  return `(${timeStr})`;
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
