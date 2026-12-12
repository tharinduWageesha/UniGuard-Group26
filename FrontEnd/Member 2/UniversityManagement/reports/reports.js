/**
 * UniGuard University Management - Security Summary Reports Controller
 * Displays Daily, Monthly, and Annual Consolidated Reports submitted by CSO
 */

let umReportsList = [];
let activeUmFrequency = "All";
let currentModalReport = null;

document.addEventListener("DOMContentLoaded", async () => {
  initUmProfile();
  await loadUmReports();
});

/* ==========================================
   1. USER PROFILE SYNC
   ========================================== */
async function initUmProfile() {
  try {
    if (window.Auth) {
      let u = window.Auth.getCurrentUser();
      if (!u && typeof window.Auth.checkAuth === "function") {
        u = await window.Auth.checkAuth();
      }
      if (u) {
        const fname = (u.fname || "").trim();
        const lname = (u.lname || "").trim();
        const fullName = (fname || lname) ? `${fname} ${lname}`.trim() : (u.username || "University Management");
        
        const greetEl = document.getElementById("umGreetingName");
        const profNameEl = document.getElementById("umProfileName");
        const avatarEl = document.getElementById("umProfileAvatar");

        if (greetEl) greetEl.textContent = fname || fullName;
        if (profNameEl) profNameEl.textContent = fullName;
        if (avatarEl && (u.profile_picture || (u.meta_data && u.meta_data.profile_picture))) {
          avatarEl.src = u.profile_picture || u.meta_data.profile_picture;
        }
      }
    }
  } catch (e) {
    console.warn("Could not load auth profile in UM reports:", e);
  }
}

/* ==========================================
   2. LOAD CSO SUMMARY REPORTS
   ========================================== */
async function loadUmReports() {
  const tbody = document.getElementById("umReportsTableBody");
  if (!tbody) return;

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_reports&scope=summary");
    const json = await res.json();

    if (json.status === "success" && Array.isArray(json.data)) {
      umReportsList = json.data;
      updateUmMetrics();
      renderUmReportsTable();
    } else {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--color-text-muted);">No summary reports submitted by Chief Security Officer yet.</td></tr>`;
    }
  } catch (err) {
    console.error("Error loading UM summary reports:", err);
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--color-danger);">Failed to load security reports from server.</td></tr>`;
  }
}

function updateUmMetrics() {
  const totalEl = document.getElementById("statTotalSummaries");
  const dailyEl = document.getElementById("statDailySummaries");
  const monthlyEl = document.getElementById("statMonthlySummaries");
  const annualEl = document.getElementById("statAnnualSummaries");

  if (totalEl) totalEl.textContent = umReportsList.length;
  if (dailyEl) dailyEl.textContent = umReportsList.filter(r => (r.frequency || "").toLowerCase() === "daily").length;
  if (monthlyEl) monthlyEl.textContent = umReportsList.filter(r => (r.frequency || "").toLowerCase() === "monthly").length;
  if (annualEl) annualEl.textContent = umReportsList.filter(r => (r.frequency || "").toLowerCase() === "annually").length;
}

/* ==========================================
   3. FILTERING & RENDERING
   ========================================== */
function setUmReportFilter(freq) {
  activeUmFrequency = freq;
  document.querySelectorAll(".filter-tab-btn").forEach(btn => {
    if (btn.getAttribute("data-freq") === freq) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
  renderUmReportsTable();
}

function filterUmReports() {
  renderUmReportsTable();
}

function renderUmReportsTable() {
  const tbody = document.getElementById("umReportsTableBody");
  const emptyState = document.getElementById("umReportsEmptyState");
  if (!tbody) return;

  const search = (document.getElementById("umSearchInput")?.value || "").toLowerCase().trim();

  let filtered = umReportsList.filter(r => {
    if (activeUmFrequency !== "All") {
      if ((r.frequency || "").toLowerCase() !== activeUmFrequency.toLowerCase()) return false;
    }
    if (search) {
      const title = (r.title || "").toLowerCase();
      const code = (r.code || "").toLowerCase();
      const period = (r.period || "").toLowerCase();
      const author = (r.submitted_by_name || "").toLowerCase();
      if (!title.includes(search) && !code.includes(search) && !period.includes(search) && !author.includes(search)) {
        return false;
      }
    }
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = "";
    if (emptyState) emptyState.style.display = "block";
    return;
  }

  if (emptyState) emptyState.style.display = "none";
  tbody.innerHTML = "";

  filtered.forEach(r => {
    const tr = document.createElement("tr");

    const freqBadgeClass = (r.frequency || "").toLowerCase() === "daily"
      ? "badge-freq-daily"
      : ((r.frequency || "").toLowerCase() === "annually" ? "badge-freq-annually" : "badge-freq-monthly");

    const fileName = r.file_name || "Campus_Security_Summary.pdf";
    const fileUrl = r.file_url || "";

    // Highlights pill
    let highlights = "<span style='color:var(--color-text-muted); font-size:12px;'>Standard Campus Patrol</span>";
    if (r.stats) {
      highlights = `
        <span style="font-size:12px; font-weight:600; color:var(--color-text-dark);">
          <span style="color:#ef4444;"><i class="fa-solid fa-triangle-exclamation"></i> ${r.stats.incidents?.critical || 0} Critical</span> · 
          <span style="color:#0284c7;"><i class="fa-solid fa-id-card"></i> ${r.stats.visitors?.total || 0} Visitors</span> · 
          <span style="color:#10b981;"><i class="fa-solid fa-calendar-check"></i> ${r.stats.events?.total || 0} Events</span>
        </span>
      `;
    }

    tr.innerHTML = `
      <td>
        <strong style="color:var(--color-primary); font-size:14px;">${escapeHtml(r.title)}</strong><br>
        <small style="color:var(--color-text-muted);"><i class="fa-regular fa-calendar"></i> ${escapeHtml(r.period || "Current Period")} &bull; Ref: #${escapeHtml(r.code || "SUM-" + r.id)}</small>
      </td>
      <td>
        <span class="badge-frequency ${freqBadgeClass}">${escapeHtml(r.frequency || "Monthly")}</span>
      </td>
      <td>
        <strong><i class="fa-solid fa-user-shield" style="color:var(--color-primary); margin-right:4px;"></i> ${escapeHtml(r.submitted_by_name || "Chief Security Officer")}</strong>
      </td>
      <td>${formatDate(r.report_date || r.created_at)}</td>
      <td style="text-align: right;">
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" class="btn btn-secondary" style="padding:6px 12px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;" onclick="openUmBriefingModal(${r.id})">
            <i class="fa-solid fa-eye"></i> Details
          </button>
          ${fileUrl ? `
            <a href="${escapeHtml(fileUrl)}" download="${escapeHtml(fileName)}" class="btn btn-primary" style="padding:6px 12px; font-size:12px; font-weight:600; text-decoration:none; display:inline-flex; align-items:center; gap:5px;">
              <i class="fa-solid fa-download"></i> PDF
            </a>
          ` : `
            <button type="button" class="btn btn-primary" style="padding:6px 12px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;" onclick="downloadGeneratedUmPdf(${r.id})">
              <i class="fa-solid fa-download"></i> PDF
            </button>
          `}
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

/* ==========================================
   4. BRIEFING MODAL & PDF VIEWER
   ========================================== */
function openUmBriefingModal(reportId) {
  const report = umReportsList.find(r => r.id === reportId);
  if (!report) return;

  currentModalReport = report;

  const modal = document.getElementById("umBriefingModal");
  const titleEl = document.getElementById("modalBriefingTitle");
  const bodyEl = document.getElementById("modalBriefingBody");
  const downloadBtn = document.getElementById("btnUmModalDownload");

  if (titleEl) {
    titleEl.innerHTML = `<i class="fa-solid fa-file-shield" style="color:var(--color-primary); margin-right:6px;"></i> ${escapeHtml(report.title)}`;
  }

  let metricsHtml = "";
  if (report.stats) {
    metricsHtml = `
      <div style="background:#f8fafc; border:1px solid var(--color-border); border-radius:8px; padding:14px; margin-top:14px;">
        <h4 style="font-size:13px; font-weight:700; color:var(--color-text-dark); margin-bottom:10px;">
          <i class="fa-solid fa-chart-pie" style="color:var(--color-primary); margin-right:6px;"></i> Verified University-Wide Statistics
        </h4>
        <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:10px; font-size:12.5px;">
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:8px 10px;">
            <strong style="color:var(--color-text-dark);">Total Campus Incidents:</strong> ${report.stats.incidents?.total || 0}<br>
            <span style="color:#ef4444; font-size:11px;">${report.stats.incidents?.critical || 0} Critical</span> · 
            <span style="color:#10b981; font-size:11px;">${report.stats.incidents?.resolved || 0} Resolved</span>
          </div>
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:8px 10px;">
            <strong style="color:var(--color-text-dark);">Campus Events:</strong> ${report.stats.events?.total || 0}<br>
            <span style="color:#0284c7; font-size:11px;">${report.stats.events?.attendees || 0} Expected Attendees</span>
          </div>
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:8px 10px;">
            <strong style="color:var(--color-text-dark);">Visitor Gate Access:</strong> ${report.stats.visitors?.total || 0}<br>
            <span style="color:#10b981; font-size:11px;">${report.stats.visitors?.pass_issued || 0} Official Passes Issued</span>
          </div>
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:8px 10px;">
            <strong style="color:var(--color-text-dark);">Security Shift Patrols:</strong> ${report.stats.tasks?.completed || 0}<br>
            <span style="color:#84cc16; font-size:11px;">Tasks Executed Across Sectors</span>
          </div>
        </div>
      </div>
    `;
  }

  if (bodyEl) {
    bodyEl.innerHTML = `
      <div style="line-height:1.6;">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:12px; font-size:13px;">
          <div><strong>Reference ID:</strong> #${escapeHtml(report.code || "SUM-" + report.id)}</div>
          <div><strong>Report Frequency:</strong> <span class="badge-frequency badge-freq-monthly">${escapeHtml(report.frequency || "Monthly")}</span></div>
          <div><strong>Reporting Period:</strong> ${escapeHtml(report.period || "Current Period")}</div>
          <div><strong>Date Dispatched:</strong> ${formatDate(report.report_date || report.created_at)}</div>
          <div><strong>Prepared By:</strong> ${escapeHtml(report.submitted_by_name || "Chief Security Officer (CSO)")}</div>
          <div><strong>Classification:</strong> <span style="color:#0284c7; font-weight:700;">OFFICIAL EXECUTIVE BRIEFING</span></div>
        </div>

        <div style="background:#f1f5f9; padding:12px; border-radius:8px; margin-top:10px;">
          <strong style="color:var(--color-text-dark); display:block; margin-bottom:4px;">
            <i class="fa-solid fa-align-left" style="margin-right:4px;"></i> Executive Assessment & CSO Observations:
          </strong>
          <p style="margin:0; color:#334155;">${escapeHtml(report.summary || "No executive remarks attached.")}</p>
        </div>

        ${metricsHtml}
      </div>
    `;
  }

  if (downloadBtn) {
    downloadBtn.onclick = () => {
      if (report.file_url) {
        const a = document.createElement("a");
        a.href = report.file_url;
        a.download = report.file_name || `${(report.title || "Security_Summary").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        downloadGeneratedUmPdf(report.id);
      }
    };
  }

  if (modal) modal.classList.add("active");
}

function closeUmBriefingModal() {
  const modal = document.getElementById("umBriefingModal");
  if (modal) modal.classList.remove("active");
}

function downloadGeneratedUmPdf(reportId) {
  const report = umReportsList.find(r => r.id === reportId);
  if (!report) return;

  if (typeof window.jspdf !== "undefined") {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 24, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("UNIGUARD - EXECUTIVE SECURITY SUMMARY", 105, 12, { align: "center" });
    doc.setFontSize(9);
    doc.text("UNIVERSITY OF COLOMBO · UNIVERSITY MANAGEMENT", 105, 18, { align: "center" });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.text(report.title || "Campus Security Summary", 14, 36);
    doc.setFontSize(10);
    doc.text(`Reference: ${report.code || "SUM-" + report.id} | Period: ${report.period || ""}`, 14, 44);
    doc.text(`Prepared By: Chief Security Officer (CSO)`, 14, 50);

    doc.setFont("helvetica", "normal");
    const splitNotes = doc.splitTextToSize(report.summary || "Standard operations completed without breaches.", 180);
    doc.text(splitNotes, 14, 60);

    doc.save(`${(report.title || "Security_Summary").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
  }
}

/* ==========================================
   5. HELPERS
   ========================================== */
function formatDate(dateStr) {
  if (!dateStr) return "--";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}
