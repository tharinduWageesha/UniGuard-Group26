/* ==========================================================
   UNIGUARD JSO DASHBOARD CONTROLLER (REAL-TIME DB + CHART.JS)
   Fetches live shift tasks, gate verification trends, and
   task distribution metrics directly from the database.
   ========================================================== */

let currentJsoUser = null;
let trendsChartInstance = null;
let distributionChartInstance = null;

document.addEventListener("DOMContentLoaded", async () => {
  initClock();
  await initJsoDashboard();

  // Dedicated JSO Logout Button Listener
  const logoutBtn = document.querySelector('.sidebar-footer .btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', function(e) {
      if (typeof handleJsoDirectLogout === 'function') {
        handleJsoDirectLogout(e);
      } else {
        e.preventDefault();
        if (confirm("Are you sure you want to log out of UniGuard?")) {
          sessionStorage.clear();
          localStorage.removeItem("uniguard_user");
          window.location.replace('/Uniguard/FrontEnd/Member1/jso/loginPage.html');
        }
      }
    });
  }

  // Auto-refresh every 8 seconds for live operational synchronization
  setInterval(() => {
    loadJsoDashboardData(true);
  }, 8000);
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
   2. INITIALIZE DASHBOARD & AUTHENTICATION
   ========================================== */
async function initJsoDashboard() {
  // Check session storage first
  try {
    const sessionStr = sessionStorage.getItem("uniguard_user") || sessionStorage.getItem("user");
    if (sessionStr) {
      currentJsoUser = JSON.parse(sessionStr);
    }
  } catch (e) {}

  // Verify auth session from backend
  try {
    const authRes = await fetch("/Uniguard/BackEnd/index.php?action=check_auth");
    const authData = await authRes.json();
    if (authRes.ok && authData.authenticated && authData.user) {
      currentJsoUser = authData.user;
      sessionStorage.setItem("uniguard_user", JSON.stringify(currentJsoUser));
    }
  } catch (e) {
    console.warn("Auth check fallback:", e);
  }

  await loadJsoDashboardData(false);
}

/* ==========================================
   3. LOAD REAL-TIME DASHBOARD DATA FROM DB
   ========================================== */
async function loadJsoDashboardData(isSilent = false) {
  try {
    let url = "/Uniguard/BackEnd/index.php?action=get_jso_dashboard_data";
    if (currentJsoUser) {
      if (currentJsoUser.id) url += `&jso_id=${encodeURIComponent(currentJsoUser.id)}`;
      if (currentJsoUser.badge_id) url += `&badge_id=${encodeURIComponent(currentJsoUser.badge_id)}`;
    }

    const response = await fetch(url);
    const result = await response.json();

    if (response.ok && result.status === "success") {
      // 1. Sync User Profile in Topbar & Banner
      if (result.user) {
        applyJsoUserData(result.user);
      }

      // 2. Render Real-Time Duty Activity Trend (Chart.js Line Chart)
      if (result.trend) {
        renderTrendLineChart(result.trend);
      }

      // 3. Render Real-Time Task Breakdown (Chart.js Doughnut Chart)
      if (result.distribution) {
        renderTaskBreakdownChart(result.distribution, result.stats);
      }

      // 4. Render Shift Tasks Table
      if (Array.isArray(result.tasks)) {
        renderShiftTasksTable(result.tasks);
      }
    } else if (!isSilent) {
      console.warn("Dashboard data endpoint notice:", result.message);
    }
  } catch (err) {
    if (!isSilent) {
      console.error("Failed to load JSO real-time dashboard data:", err);
    }
  }
}

/* ==========================================
   4. APPLY USER DATA TO DOM
   ========================================== */
function applyJsoUserData(user) {
  const fname = user.fname || "";
  const lname = user.lname || "";
  const fullName = `${fname} ${lname}`.trim() || user.username || "Junior Security Officer";
  const badge = user.badge_id || `JSO-${user.id || '112'}`;
  const sector = user.assigned_sector || "Main Gate Complex";

  // Initials
  const initials = ((fname[0] || "") + (lname[0] || "")).toUpperCase() || "JSO";

  // Welcome greeting
  const welcomeName = document.querySelector(".welcome-name");
  if (welcomeName) welcomeName.textContent = fname || fullName;

  // Topbar profile
  const userNameElem = document.querySelector(".user-profile .user-name");
  if (userNameElem) userNameElem.textContent = fullName;

  const userRoleElem = document.querySelector(".user-profile .user-role");
  if (userRoleElem) userRoleElem.textContent = sector ? `JSO - ${sector.toUpperCase()}` : `JSO (${badge})`;

  const avatarInitElem = document.querySelector(".user-profile .avatar-initial");
  if (avatarInitElem) avatarInitElem.textContent = initials;

  // Banner Header Sector Tag
  const bannerTitle = document.getElementById("jsoBannerTitle");
  if (bannerTitle) {
    bannerTitle.innerHTML = `Junior Security Officer Dashboard <span style="font-size: 0.85rem; font-weight: 600; background: #0088ff; color: white; padding: 4px 12px; border-radius: 20px; margin-left: 10px; display: inline-flex; align-items: center; gap: 6px;"><i class="fa-solid fa-building-shield"></i> Sector: ${escapeHtml(sector)}</span>`;
  }
}

/* ==========================================
   5. RENDER LINE CHART (DUTY ACTIVITY TREND)
   Real interactive Chart.js with gradient area fill
   ========================================== */
function renderTrendLineChart(trend) {
  const canvas = document.getElementById("trendsChart");
  if (!canvas) return;

  const labels = trend.labels || ["06:00", "09:00", "12:00", "15:00", "18:00", "21:00"];
  const data = trend.data || [0, 0, 0, 0, 0, 0];

  if (trendsChartInstance) {
    trendsChartInstance.data.labels = labels;
    trendsChartInstance.data.datasets[0].data = data;
    trendsChartInstance.update();
    return;
  }

  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 220);
  gradient.addColorStop(0, "rgba(0, 136, 255, 0.3)");
  gradient.addColorStop(1, "rgba(0, 136, 255, 0.0)");

  trendsChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Gate Checks / Verifications",
        data: data,
        borderColor: "#0088ff",
        borderWidth: 3,
        fill: true,
        backgroundColor: gradient,
        tension: 0.38,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#0088ff",
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointHoverBackgroundColor: "#0088ff",
        pointHoverBorderColor: "#ffffff",
        pointHoverBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0f172a",
          titleFont: { size: 12, weight: "700" },
          bodyFont: { size: 12 },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: function(context) {
              return ` ${context.parsed.y} Checks Recorded`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: 8,
          ticks: {
            stepSize: 2,
            precision: 0,
            color: "#94a3b8",
            font: { size: 11, weight: "600" }
          },
          grid: {
            color: "#f1f5f9"
          }
        },
        x: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11, weight: "600" }
          },
          grid: {
            display: false
          }
        }
      }
    }
  });
}

/* ==========================================
   6. RENDER DOUGHNUT CHART (TASK BREAKDOWN)
   Real interactive Chart.js doughnut with cutout
   ========================================== */
function renderTaskBreakdownChart(distribution, stats) {
  const canvas = document.getElementById("distributionChart");
  if (!canvas) return;

  const labels = distribution.labels && distribution.labels.length > 0
    ? distribution.labels
    : ["Patrol", "Gate Duty", "Incident Response"];
  const data = distribution.data && distribution.data.length > 0
    ? distribution.data
    : [1, 1, 1];
  const colors = distribution.colors && distribution.colors.length > 0
    ? distribution.colors
    : ["#0088ff", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444"];

  if (distributionChartInstance) {
    distributionChartInstance.data.labels = labels;
    distributionChartInstance.data.datasets[0].data = data;
    distributionChartInstance.data.datasets[0].backgroundColor = colors;
    distributionChartInstance.update();
  } else {
    const ctx = canvas.getContext("2d");
    distributionChartInstance = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: "#ffffff",
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              usePointStyle: true,
              pointStyle: "circle",
              boxWidth: 8,
              padding: 12,
              font: { size: 11, weight: "600" },
              color: "#475569"
            }
          },
          tooltip: {
            backgroundColor: "#0f172a",
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const val = context.parsed;
                const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                return ` ${context.label}: ${val} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  const footerNote = document.getElementById("donutFooterNote");
  if (footerNote && stats) {
    const total = stats.total_tasks || data.reduce((a, b) => a + b, 0);
    footerNote.innerHTML = total > 0
      ? `Real-time breakdown of <strong>${total}</strong> assigned shift duties in database.`
      : `Shift duty breakdown loaded from operational database.`;
  }
}

/* ==========================================
   7. RENDER SHIFT TASKS SNAPSHOT TABLE
   ========================================== */
function renderShiftTasksTable(tasks) {
  const tbody = document.getElementById("shiftTasksBody");
  if (!tbody) return;

  if (tasks.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align:center; padding: 2.5rem; color: #94a3b8;">
          <i class="fa-solid fa-clipboard-check" style="font-size:2rem; margin-bottom:8px; display:block; color:#cbd5e1;"></i>
          No shift tasks currently assigned for your duty.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = tasks.slice(0, 5).map(t => {
    const prio = (t.priority || "Normal").toLowerCase();
    let prioBadgeClass = "normal";
    if (prio === "high" || prio === "urgent") prioBadgeClass = "high";
    else if (prio === "medium") prioBadgeClass = "medium";

    const st = (t.status || "Pending").toLowerCase().trim();
    let statusClass = "pending";
    if (st === "in progress") statusClass = "in-progress";
    else if (st === "completed") statusClass = "completed";

    return `
      <tr>
        <td>
          <strong>${escapeHtml(t.title)}</strong><br>
          <small class="text-muted" style="font-family: monospace; font-size: 0.75rem;">${escapeHtml(t.task_code || `TSK-${t.id}`)}</small>
        </td>
        <td><i class="fa-solid fa-location-dot" style="color:#0088ff; font-size:0.75rem; margin-right:4px;"></i>${escapeHtml(t.sector || "Assigned Sector")}</td>
        <td><span class="priority-badge ${prioBadgeClass}">${escapeHtml(t.priority || "Normal")}</span></td>
        <td><i class="fa-regular fa-clock" style="color:#64748b; font-size:0.75rem; margin-right:4px;"></i>${escapeHtml(t.deadline || "Shift End")}</td>
        <td><span class="status-pill ${statusClass}">${escapeHtml(t.status || "Pending")}</span></td>
      </tr>
    `;
  }).join("");
}

/* ==========================================
   8. UTILITIES & HELPERS
   ========================================== */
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
