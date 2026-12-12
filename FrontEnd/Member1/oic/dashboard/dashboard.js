// ==========================================================
// OIC DASHBOARD — REAL-TIME DATABASE INTEGRATION
// Fetches live JSO, Task, Visitor, Night Permit counts & Chart.js data.
// ==========================================================

let oicTrendsChart = null;
let oicDistChart = null;

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Live Clock & Date Update
  function updateClock() {
    updateGreeting();
    const now = new Date();
    const timeEl = document.getElementById('current-time');
    const dateEl = document.getElementById('current-date');
    if (timeEl) timeEl.innerText = now.toLocaleTimeString('en-US', { hour12: true });
    if (dateEl) {
      dateEl.innerText = now.toLocaleDateString('en-US', {
        weekday: 'long', day: '2-digit', month: 'short', year: 'numeric'
      }).toUpperCase();
    }
  }
  setInterval(updateClock, 1000);
  updateClock();

  await loadOicDashboard();
  setInterval(loadOicDashboard, 15000);
});

async function loadOicDashboard() {
  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=get_oic_dashboard_data');
    const json = await res.json();
    if (!res.ok || json.status !== 'success') return;

    if (json.stats) {
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val ?? 0; };
      setTxt('stat-oic-jsos', json.stats.active_jsos);
      setTxt('stat-oic-tasks', json.stats.pending_tasks);
      setTxt('stat-oic-visitors', json.stats.pending_visitors);
      setTxt('stat-oic-night', json.stats.night_permits);
    }

    if (json.trend) {
      renderOicTrendsChart(json.trend.labels || [], json.trend.data || []);
    }
    if (json.distribution) {
      renderOicDistributionChart(json.distribution.labels || [], json.distribution.data || []);
    }
  } catch (err) {
    console.error('Failed to load OIC real-time dashboard:', err);
  }
}

function renderOicTrendsChart(labels, data) {
  const canvas = document.getElementById('trendsChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (oicTrendsChart) {
    oicTrendsChart.data.labels = labels;
    oicTrendsChart.data.datasets[0].data = data;
    oicTrendsChart.update();
    return;
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, 'rgba(0, 136, 255, 0.25)');
  gradient.addColorStop(1, 'rgba(0, 136, 255, 0.0)');

  oicTrendsChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Gate Entries & Incidents',
        data: data,
        borderColor: '#0088ff',
        borderWidth: 3,
        fill: true,
        backgroundColor: gradient,
        tension: 0.4,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#0088ff',
        pointBorderWidth: 2,
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0, color: '#94a3b8' },
          grid: { color: '#f1f5f9' }
        },
        x: {
          ticks: { color: '#94a3b8' },
          grid: { display: false }
        }
      }
    }
  });
}

function renderOicDistributionChart(labels, data) {
  const canvas = document.getElementById('distributionChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const safeLabels = labels.length ? labels : ['No Active JSOs'];
  const safeData = data.length ? data : [1];
  const palette = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  if (oicDistChart) {
    oicDistChart.data.labels = safeLabels;
    oicDistChart.data.datasets[0].data = safeData;
    oicDistChart.update();
    return;
  }

  oicDistChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: safeLabels,
      datasets: [{
        data: safeData,
        backgroundColor: labels.length ? palette.slice(0, safeLabels.length) : ['#e2e8f0'],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            usePointStyle: true,
            pointStyle: 'rect',
            boxWidth: 10,
            padding: 12,
            font: { size: 10, weight: '600' }
          }
        }
      }
    }
  });
}

const logoutBtn = document.querySelector('.sidebar-footer .btn-logout');
if (logoutBtn) {
  logoutBtn.addEventListener('click', function () {
    sessionStorage.clear();
    localStorage.removeItem('uniguard_user');
    window.location.href = '../loginPage.html';
  });
}

function updateGreeting() {
  const elements = document.querySelectorAll(".welcome-hi");
  if (!elements.length) return;
  const hour = new Date().getHours();
  let greetingText = "Good morning";
  if (hour >= 12 && hour < 17) greetingText = "Good afternoon";
  else if (hour >= 17) greetingText = "Good evening";
  elements.forEach((el) => {
    const text = el.textContent || "";
    el.textContent = greetingText + (text.trim().endsWith(",") ? "," : "");
  });
}
