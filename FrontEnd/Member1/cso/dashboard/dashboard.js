// ==========================================================
// CSO DASHBOARD — REAL-TIME DATABASE INTEGRATION
// Fetches live OIC, JSO, Reports, Incident counts & Chart.js data.
// ==========================================================

let csoTrendsChart = null;
let csoDistChart = null;

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof initLiveClock === 'function') {
    initLiveClock();
  }
  await loadCsoDashboard();
  setInterval(loadCsoDashboard, 15000);
});

async function loadCsoDashboard() {
  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=get_cso_dashboard_data');
    const json = await res.json();
    if (!res.ok || json.status !== 'success') return;

    if (json.stats) {
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val ?? 0; };
      setTxt('stat-oic-count', json.stats.active_oics);
      setTxt('stat-jso-count', json.stats.active_jsos);
      setTxt('stat-report-count', json.stats.reports_count);
    }

    if (json.trend) {
      renderCsoTrendsChart(json.trend.labels || [], json.trend.data || []);
    }
    if (json.distribution) {
      renderCsoDistributionChart(json.distribution.labels || [], json.distribution.data || []);
    }
  } catch (err) {
    console.error('Failed to load CSO real-time dashboard:', err);
  }
}

function renderCsoTrendsChart(labels, data) {
  const canvas = document.getElementById('trendsChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (csoTrendsChart) {
    csoTrendsChart.data.labels = labels;
    csoTrendsChart.data.datasets[0].data = data;
    csoTrendsChart.update();
    return;
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, 'rgba(0, 136, 255, 0.25)');
  gradient.addColorStop(1, 'rgba(0, 136, 255, 0.0)');

  csoTrendsChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Security Incidents',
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

function renderCsoDistributionChart(labels, data) {
  const canvas = document.getElementById('distributionChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const safeLabels = labels.length ? labels : ['No Incidents Recorded'];
  const safeData = data.length ? data : [1];
  const palette = ['#ef4444', '#f59e0b', '#10b981', '#2563eb', '#8b5cf6', '#06b6d4'];

  if (csoDistChart) {
    csoDistChart.data.labels = safeLabels;
    csoDistChart.data.datasets[0].data = safeData;
    csoDistChart.update();
    return;
  }

  csoDistChart = new Chart(ctx, {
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

const csoLogoutBtn = document.querySelector('.sidebar-footer .btn-logout');
if (csoLogoutBtn) {
  csoLogoutBtn.addEventListener('click', function () {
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
