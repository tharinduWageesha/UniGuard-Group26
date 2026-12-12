/**
 * UniGuard CSO Reports & Analytics Controller
 * Handles reviewing OIC Department Reports & Compiling University-Wide Summary Reports for University Management
 */

let oicReportsList = [];
let summaryReportsList = [];
let activeOicFreq = "All";
let activeSumFreq = "All";
let csoCurrentMode = "system"; // 'system' or 'upload'
let csoCampusStatsData = null;
let currentViewingReport = null;

document.addEventListener("DOMContentLoaded", async () => {
    onSummaryFrequencyChange();
    await loadOicReports();
    await loadSummaryReports();
    await loadCsoCampusStats();
});

/* ==========================================
   1. LOAD OIC DEPARTMENT REPORTS
   ========================================== */
async function loadOicReports() {
    const tbody = document.getElementById("reports-table-body");
    if (!tbody) return;

    try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=get_reports&scope=department");
        const json = await res.json();

        if (json.status === "success" && Array.isArray(json.data)) {
            oicReportsList = json.data;
            updateMetricsCounters();
            renderOicReportsTable();
        } else {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:#64748b;">No department reports received yet.</td></tr>`;
        }
    } catch (err) {
        console.error("Error loading OIC reports:", err);
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:#ef4444;">Failed to load department reports from server.</td></tr>`;
    }
}

/* ==========================================
   2. LOAD SUMMARY REPORTS (CSO -> ADMIN)
   ========================================== */
async function loadSummaryReports() {
    const tbody = document.getElementById("summary-table-body");
    if (!tbody) return;

    try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=get_reports&scope=summary");
        const json = await res.json();

        if (json.status === "success" && Array.isArray(json.data)) {
            summaryReportsList = json.data;
            updateMetricsCounters();
            renderSummaryReportsTable();
        } else {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">No summary reports dispatched yet.</td></tr>`;
        }
    } catch (err) {
        console.error("Error loading summary reports:", err);
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#ef4444;">Failed to load summary reports.</td></tr>`;
    }
}

function updateMetricsCounters() {
    const totalEl = document.getElementById("total-reports-count");
    const pendingEl = document.getElementById("pending-reports-count");
    const sentEl = document.getElementById("summary-reports-count");

    if (totalEl) totalEl.textContent = oicReportsList.length;
    if (pendingEl) {
        pendingEl.textContent = oicReportsList.filter(r => !(r.status || "").toLowerCase().includes("review")).length;
    }
    if (sentEl) sentEl.textContent = summaryReportsList.length;
}

/* ==========================================
   3. OIC REPORTS TABLE & FILTERING
   ========================================== */
function setOicFrequencyFilter(freq) {
    activeOicFreq = freq;
    document.querySelectorAll("[data-oic-freq]").forEach(btn => {
        if (btn.getAttribute("data-oic-freq") === freq) btn.classList.add("active");
        else btn.classList.remove("active");
    });
    renderOicReportsTable();
}

function filterReportTable() {
    renderOicReportsTable();
}

function renderOicReportsTable() {
    const tbody = document.getElementById("reports-table-body");
    if (!tbody) return;

    const search = (document.getElementById("report-search-input")?.value || "").toLowerCase().trim();

    let filtered = oicReportsList.filter(r => {
        if (activeOicFreq !== "All") {
            if ((r.frequency || "").toLowerCase() !== activeOicFreq.toLowerCase()) return false;
        }
        if (search) {
            const t = (r.title || "").toLowerCase();
            const c = (r.code || "").toLowerCase();
            const d = (r.dept || "").toLowerCase();
            const o = (r.oic_name || "").toLowerCase();
            if (!t.includes(search) && !c.includes(search) && !d.includes(search) && !o.includes(search)) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color:#64748b;">No ${activeOicFreq === "All" ? "" : activeOicFreq} department reports match your filter.</td></tr>`;
        return;
    }

    tbody.innerHTML = "";
    filtered.forEach(r => {
        const tr = document.createElement("tr");

        const isReviewed = (r.status || "").toLowerCase().includes("review") || (r.status || "").toLowerCase().includes("approv");
        const statusBadgeClass = isReviewed ? "severity-low" : "severity-high";
        const iconClass = isReviewed ? "fa-circle-check" : "fa-clock";

        const freqBadgeClass = (r.frequency || "").toLowerCase() === "daily"
            ? "badge-freq-daily"
            : ((r.frequency || "").toLowerCase() === "annually" ? "badge-freq-annually" : "badge-freq-monthly");

        const fileName = r.file_name || "Department_Report.pdf";
        const fileUrl = r.file_url || "";

        tr.innerHTML = `
            <td>
                <strong>#${escapeHtml(r.code || "REP-" + r.id)}</strong><br>
                <small style="color: var(--text-muted);">${escapeHtml(r.title)}</small>
            </td>
            <td><strong>${escapeHtml(r.dept || "Sector")}</strong></td>
            <td>${escapeHtml(r.oic_name || r.submitted_by_name || "OIC Officer")}</td>
            <td>
                <span class="badge-frequency ${freqBadgeClass}">${escapeHtml(r.frequency || "Monthly")}</span><br>
                <small class="text-muted">${escapeHtml(r.period || "")}</small>
            </td>
            <td>${formatDate(r.report_date || r.created_at)}</td>
            <td><span class="sev-badge ${statusBadgeClass}"><i class="fa-solid ${iconClass}"></i> ${escapeHtml(r.status || "Submitted to CSO")}</span></td>
            <td class="text-right">
                <div class="action-btns" style="display:flex; justify-content:flex-end;">
                    ${fileUrl ? `
                        <a href="${escapeHtml(fileUrl)}" download="${escapeHtml(fileName)}" class="btn-primary btn-xs" title="Download Attached PDF" style="text-decoration:none; padding:5px 12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-download"></i> Download
                        </a>
                    ` : `
                        <button class="btn-primary btn-xs" title="Generate PDF" onclick="downloadDepartmentPdf(${r.id})" style="padding:5px 12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-download"></i> Download
                        </button>
                    `}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

/* ==========================================
   4. SUMMARY REPORTS TABLE & FILTERING
   ========================================== */
function setSummaryFrequencyFilter(freq) {
    activeSumFreq = freq;
    document.querySelectorAll("[data-sum-freq]").forEach(btn => {
        if (btn.getAttribute("data-sum-freq") === freq) btn.classList.add("active");
        else btn.classList.remove("active");
    });
    renderSummaryReportsTable();
}

function filterSummaryTable() {
    renderSummaryReportsTable();
}

function renderSummaryReportsTable() {
    const tbody = document.getElementById("summary-table-body");
    if (!tbody) return;

    const search = (document.getElementById("summary-search-input")?.value || "").toLowerCase().trim();

    let filtered = summaryReportsList.filter(s => {
        if (activeSumFreq !== "All") {
            if ((s.frequency || "").toLowerCase() !== activeSumFreq.toLowerCase()) return false;
        }
        if (search) {
            const t = (s.title || "").toLowerCase();
            const c = (s.code || "").toLowerCase();
            if (!t.includes(search) && !c.includes(search)) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">No ${activeSumFreq === "All" ? "" : activeSumFreq} summary reports found.</td></tr>`;
        return;
    }

    tbody.innerHTML = "";
    filtered.forEach(s => {
        const tr = document.createElement("tr");

        const freqBadgeClass = (s.frequency || "").toLowerCase() === "daily"
            ? "badge-freq-daily"
            : ((s.frequency || "").toLowerCase() === "annually" ? "badge-freq-annually" : "badge-freq-monthly");

        const fileUrl = s.file_url || "";
        const fileName = s.file_name || "Campus_Security_Summary.pdf";

        tr.innerHTML = `
            <td>
                <strong>#${escapeHtml(s.code || "SUM-" + s.id)}</strong><br>
                <small style="color: var(--text-muted);">${escapeHtml(s.title)}</small>
            </td>
            <td>
                <span class="badge-frequency ${freqBadgeClass}">${escapeHtml(s.frequency || "Monthly")}</span><br>
                <small class="text-muted">${escapeHtml(s.period || "")}</small>
            </td>
            <td><strong style="color:var(--primary-blue);"><i class="fa-solid fa-landmark"></i> ${escapeHtml(s.recipient || "University Management")}</strong></td>
            <td>${formatDate(s.report_date || s.created_at)}</td>
            <td><span class="sev-badge severity-low"><i class="fa-solid fa-paper-plane"></i> ${escapeHtml(s.status || "Sent to University Management")}</span></td>
            <td class="text-right">
                <div class="action-btns" style="display:flex; justify-content:flex-end;">
                    ${fileUrl ? `
                        <a href="${escapeHtml(fileUrl)}" download="${escapeHtml(fileName)}" class="btn-primary btn-xs" title="Download PDF" style="text-decoration:none; padding:5px 12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-download"></i> Download
                        </a>
                    ` : `
                        <button class="btn-primary btn-xs" title="Generate PDF" onclick="downloadSummaryPdf(${s.id})" style="padding:5px 12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-download"></i> Download
                        </button>
                    `}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

/* ==========================================
   5. SUMMARY REPORT COMPILATION MODAL & PDF
   ========================================== */
function openGenerateModal() {
    const modal = document.getElementById("generateReportModal");
    if (modal) modal.classList.add("active");
    onSummaryFrequencyChange();
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("active");
}

function switchCsoMode(mode) {
    csoCurrentMode = mode;
    const btnSys = document.getElementById("btnCsoModeSystem");
    const btnUp = document.getElementById("btnCsoModeUpload");
    const previewBox = document.getElementById("csoStatsPreviewBox");
    const uploadBox = document.getElementById("csoUploadBox");
    const btnSubmitText = document.getElementById("btnSubmitSummaryText");

    if (mode === "system") {
        btnSys?.classList.add("active");
        btnUp?.classList.remove("active");
        if (previewBox) previewBox.style.display = "block";
        if (uploadBox) uploadBox.style.display = "none";
        if (btnSubmitText) btnSubmitText.textContent = "Compile & Send to Uni Management";
        loadCsoCampusStats();
    } else {
        btnUp?.classList.add("active");
        btnSys?.classList.remove("active");
        if (previewBox) previewBox.style.display = "none";
        if (uploadBox) uploadBox.style.display = "block";
        if (btnSubmitText) btnSubmitText.textContent = "Upload & Send to Uni Management";
    }
}

function onSummaryFrequencyChange() {
    const freq = document.getElementById("summaryFrequency")?.value || "Monthly";
    const now = new Date();
    const titleInput = document.getElementById("report-title");
    const periodInput = document.getElementById("summaryPeriod");

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const curMonth = monthNames[now.getMonth()];
    const curYear = now.getFullYear();
    const curDay = now.getDate();

    if (freq === "Daily") {
        const dayStr = `${curDay} ${curMonth} ${curYear}`;
        if (titleInput) titleInput.value = `University-Wide Daily Security Summary (${dayStr})`;
        if (periodInput) periodInput.value = dayStr;
    } else if (freq === "Annually") {
        if (titleInput) titleInput.value = `Annual Campus Security Comprehensive Audit (${curYear})`;
        if (periodInput) periodInput.value = `Calendar Year ${curYear}`;
    } else {
        // Monthly
        if (titleInput) titleInput.value = `University-Wide Monthly Security Summary (${curMonth} ${curYear})`;
        if (periodInput) periodInput.value = `${curMonth} ${curYear}`;
    }

    if (csoCurrentMode === "system") {
        loadCsoCampusStats();
    }
}

async function loadCsoCampusStats() {
    const freq = document.getElementById("summaryFrequency")?.value || "Monthly";
    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_report_stats&scope=summary&frequency=${encodeURIComponent(freq)}`;
        const res = await fetch(url);
        const json = await res.json();

        if (json.status === "success" && json.data) {
            csoCampusStatsData = json.data;
            const incTotal = document.getElementById("csoIncTotal");
            const incCrit = document.getElementById("csoIncCritical");
            const evtTotal = document.getElementById("csoEvtTotal");
            const evtAtt = document.getElementById("csoEvtAttendees");
            const visTotal = document.getElementById("csoVisTotal");
            const visIssued = document.getElementById("csoVisIssued");
            const taskTotal = document.getElementById("csoTaskTotal");

            if (incTotal) incTotal.textContent = csoCampusStatsData.incidents?.total || 0;
            if (incCrit) incCrit.textContent = `${csoCampusStatsData.incidents?.critical || 0} Critical Alerts`;
            if (evtTotal) evtTotal.textContent = csoCampusStatsData.events?.total || 0;
            if (evtAtt) evtAtt.textContent = `${csoCampusStatsData.events?.attendees || 0} Total Attendees`;
            if (visTotal) visTotal.textContent = csoCampusStatsData.visitors?.total || 0;
            if (visIssued) visIssued.textContent = `${csoCampusStatsData.visitors?.pass_issued || 0} Passes Issued`;
            if (taskTotal) taskTotal.textContent = csoCampusStatsData.tasks?.completed || 0;
        }
    } catch (err) {
        console.error("Error loading CSO campus statistics:", err);
    }
}

function updateCsoFileName(input) {
    const display = document.getElementById("csoFileNameDisplay");
    if (input.files && input.files[0]) {
        const f = input.files[0];
        display.innerHTML = `<span style="color:#0284c7; font-weight:700;"><i class="fa-solid fa-file-circle-check"></i> ${escapeHtml(f.name)} (${(f.size / (1024*1024)).toFixed(2)} MB)</span>`;
    } else {
        display.textContent = "Select a compiled PDF document from your device.";
    }
}

/* Official University-Wide Summary PDF */
function generateOfficialSummaryPdf(reportData, stats) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    const primaryColor = [15, 23, 42]; // Navy dark
    const blueColor = [0, 85, 170];

    // Header Background Accent
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 24, "F");

    // Header Title
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("UNIGUARD SECURITY MANAGEMENT SYSTEM", 105, 10, { align: "center" });
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("OFFICE OF THE CHIEF SECURITY OFFICER · UNIVERSITY OF COLOMBO", 105, 16, { align: "center" });

    // Document Subject
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("CONSOLIDATED CAMPUS SECURITY SUMMARY REPORT", 14, 36);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("Executive Security & Safety Briefing Prepared for University Management", 14, 42);

    // Meta Box
    const metaData = [
        ["Summary ID:", reportData.code || "REP-SUM-PENDING", "Report Frequency:", reportData.frequency],
        ["Target Recipient:", "University Management", "Reporting Period:", reportData.period],
        ["Prepared By:", "Chief Security Officer (CSO)", "Coverage Scope:", "All University Campuses & Sectors"],
        ["Submission Date:", new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), "Classification:", "CONFIDENTIAL / EXECUTIVE"]
    ];

    doc.autoTable({
        startY: 46,
        body: metaData,
        theme: "plain",
        styles: { fontSize: 8.5, cellPadding: 2, textColor: [15, 23, 42] },
        columnStyles: {
            0: { fontStyle: "bold", textColor: blueColor, cellWidth: 38 },
            1: { cellWidth: 62 },
            2: { fontStyle: "bold", textColor: blueColor, cellWidth: 38 },
            3: { cellWidth: 62 }
        }
    });

    let currentY = doc.lastAutoTable.finalY + 6;

    // Section 1: Executive Observations & Recommendations
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0, 85, 170);
    doc.text("1. EXECUTIVE ASSESSMENT & MANAGEMENT RECOMMENDATIONS", 14, currentY);

    const notesText = reportData.summary && reportData.summary.trim() !== ""
        ? reportData.summary
        : "Consolidated security operations across all university sectors functioned stably during the reporting period. All key perimeters, student faculties, and research complexes maintained continuous surveillance coverage. Sector Officers in Charge reported timely shift handovers with no critical escalations requiring external law enforcement intervention.";

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    const splitNotes = doc.splitTextToSize(notesText, 182);
    doc.text(splitNotes, 14, currentY + 5);

    currentY += 8 + (splitNotes.length * 4.5);

    // Section 2: Consolidated Campuswide Security Data
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0, 85, 170);
    doc.text("2. UNIVERSITY-WIDE CONSOLIDATED SECURITY DATA", 14, currentY);

    const s = stats || { incidents: {}, events: {}, visitors: {}, tasks: {} };

    const summaryTable = [
        ["Total Campus Incidents", `${s.incidents?.total || 0}`, `Critical Alerts: ${s.incidents?.critical || 0} | Normal: ${s.incidents?.normal || 0} | Low: ${s.incidents?.low || 0}`],
        ["Incident Resolution Rates", `${s.incidents?.resolved || 0} Resolved`, `Under Active Investigation: ${s.incidents?.under_investigation || 0} | Pending Review: ${s.incidents?.pending || 0}`],
        ["University Campus Events", `${s.events?.total || 0} Logged`, `Active/Deployed: ${s.events?.active || 0} | Expected Attendees: ${s.events?.attendees || 0}`],
        ["Visitor Clearances & Access Passes", `${s.visitors?.total || 0} Requests`, `Official Passes Issued: ${s.visitors?.pass_issued || 0} | Pending: ${s.visitors?.pending || 0} | Rejected: ${s.visitors?.rejected || 0}`],
        ["Security Officer Deployment Tasks", `${s.tasks?.total || 0} Tasks`, `Completed Patrols: ${s.tasks?.completed || 0} | Active Guard Posts: ${s.tasks?.in_progress || 0}`],
        ["OIC Department Submissions", `${oicReportsList.length} Received`, `Aggregated across all university sectors and faculty security checkpoints`]
    ];

    doc.autoTable({
        startY: currentY + 3,
        head: [["Consolidated Security Domain", "Campus Total", "Detailed Analysis"]],
        body: summaryTable,
        theme: "striped",
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold", fontSize: 9 },
        bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42] },
        columnStyles: {
            0: { fontStyle: "bold", cellWidth: 55 },
            1: { cellWidth: 35 },
            2: { cellWidth: 92 }
        }
    });

    currentY = doc.lastAutoTable.finalY + 12;

    // Digital Sign-Off Seal
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, currentY, 182, 32, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("EXECUTIVE SECURITY CERTIFICATION & DIGITAL SIGN-OFF", 20, currentY + 7);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Compiled & Certified by: Chief Security Officer (CSO) · Security Management Division", 20, currentY + 14);
    doc.text("Delivered to: University Management · Senate House & Vice Chancellor's Directorate", 20, currentY + 20);
    doc.text(`Digital Verification Token: UNIGUARD-EXEC-${Date.now().toString(36).toUpperCase()}-AUTHENTICATED`, 20, currentY + 26);

    // Footer
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text("UniGuard Security Management System · Executive Security Summary · Page 1 of 1", 105, 287, { align: "center" });

    return doc;
}

async function handleGenerateSummaryReport(e) {
    e.preventDefault();

    const title = document.getElementById("report-title")?.value.trim();
    const frequency = document.getElementById("summaryFrequency")?.value || "Monthly";
    const period = document.getElementById("summaryPeriod")?.value.trim();
    const notes = document.getElementById("report-notes")?.value.trim();
    const submitBtn = document.getElementById("btnSubmitSummary");

    if (!title || !period) {
        alert("Please complete the summary title and period.");
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Dispatching to University Management...`;
    }

    try {
        if (csoCurrentMode === "system") {
            const tempCode = `REP-SUM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const reportData = {
                code: tempCode,
                title: title,
                frequency: frequency,
                period: period,
                dept: "All University Sectors",
                summary: notes
            };

            const doc = generateOfficialSummaryPdf(reportData, csoCampusStatsData);
            const pdfBase64 = doc.output("datauristring");

            const payload = {
                title: title,
                report_scope: "summary",
                frequency: frequency,
                period: period,
                dept: "All University Sectors",
                oic_name: "Chief Security Officer",
                submitted_by_role: "cso",
                submitted_by_name: "Chief Security Officer (CSO)",
                recipient: "University Management",
                summary: notes,
                generated_type: "system_generated",
                file_name: `${title.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`,
                pdf_base64: pdfBase64,
                stats_data: csoCampusStatsData
            };

            const res = await fetch("/Uniguard/BackEnd/index.php?action=submit_report", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const result = await res.json();
            if (result.status === "success") {
                doc.save(`${title.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
                alert(`Success! "${title}" compiled and dispatched to University Management.`);
                closeModal("generateReportModal");
                document.getElementById("report-notes").value = "";
                await loadSummaryReports();
            } else {
                alert("Error submitting summary: " + (result.message || "Failed."));
            }

        } else {
            // Upload Local PDF
            const fileInput = document.getElementById("csoSummaryFileInput");
            if (!fileInput.files || fileInput.files.length === 0) {
                alert("Please attach a PDF summary document file.");
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Upload & Send to Uni Management`;
                }
                return;
            }

            const formData = new FormData();
            formData.append("title", title);
            formData.append("report_scope", "summary");
            formData.append("frequency", frequency);
            formData.append("period", period);
            formData.append("dept", "All University Sectors");
            formData.append("submitted_by_role", "cso");
            formData.append("submitted_by_name", "Chief Security Officer (CSO)");
            formData.append("recipient", "University Management");
            formData.append("summary", notes);
            formData.append("generated_type", "uploaded_pdf");
            formData.append("report_file", fileInput.files[0]);

            const res = await fetch("/Uniguard/BackEnd/index.php?action=submit_report", {
                method: "POST",
                body: formData
            });

            const result = await res.json();
            if (result.status === "success") {
                alert(`Success! Summary report "${title}" uploaded and sent to University Management.`);
                closeModal("generateReportModal");
                document.getElementById("report-notes").value = "";
                fileInput.value = "";
                await loadSummaryReports();
            } else {
                alert("Error uploading summary: " + (result.message || "Failed."));
            }
        }
    } catch (err) {
        console.error("Failed to dispatch summary report:", err);
        alert("Server or network error. Please try again.");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> <span id="btnSubmitSummaryText">Compile & Send to Uni Management</span>`;
        }
    }
}

/* ==========================================
   6. VIEW BRIEFING MODAL & REVIEW ACTIONS
   ========================================== */
function openBriefingModal(reportId, type) {
    const list = type === "summary" ? summaryReportsList : oicReportsList;
    const report = list.find(r => r.id === reportId);
    if (!report) return;

    currentViewingReport = report;

    const modal = document.getElementById("viewReportModal");
    const titleEl = document.getElementById("viewReportTitle");
    const bodyEl = document.getElementById("viewReportBody");
    const downloadBtn = document.getElementById("btnDownloadBriefingFile");
    const reviewBtn = document.getElementById("btnMarkReviewed");

    if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-file-invoice"></i> ${escapeHtml(report.title)}`;

    let statsHtml = "";
    if (report.stats) {
        statsHtml = `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-top:12px;">
                <h4 style="font-size:0.85rem; color:#0f172a; margin-bottom:8px;"><i class="fa-solid fa-chart-column" style="color:var(--primary-blue);"></i> Security Domain Breakdown</h4>
                <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:8px; font-size:12px;">
                    <div><strong>Incidents:</strong> ${report.stats.incidents?.total || 0} (${report.stats.incidents?.critical || 0} Critical)</div>
                    <div><strong>Events:</strong> ${report.stats.events?.total || 0} (${report.stats.events?.attendees || 0} Attendees)</div>
                    <div><strong>Visitors:</strong> ${report.stats.visitors?.total || 0} (${report.stats.visitors?.pass_issued || 0} Passes)</div>
                    <div><strong>Tasks:</strong> ${report.stats.tasks?.completed || 0} Completed</div>
                </div>
            </div>
        `;
    }

    if (bodyEl) {
        bodyEl.innerHTML = `
            <div style="font-size:13px; line-height:1.6;">
                <p><strong>Report Reference:</strong> #${escapeHtml(report.code || "REP-" + report.id)}</p>
                <p><strong>Department / Sector:</strong> ${escapeHtml(report.dept || "All Sectors")}</p>
                <p><strong>Submitted By:</strong> ${escapeHtml(report.oic_name || report.submitted_by_name || "Security Officer")}</p>
                <p><strong>Frequency & Period:</strong> <span class="badge-frequency badge-freq-monthly">${escapeHtml(report.frequency || "Monthly")}</span> (${escapeHtml(report.period || "")})</p>
                <p><strong>Target Recipient:</strong> ${escapeHtml(report.recipient || "Chief Security Officer")}</p>
                <p><strong>Date Received:</strong> ${formatDate(report.report_date || report.created_at)}</p>
                <p><strong>Current Status:</strong> <span style="font-weight:700; color:#0284c7;">${escapeHtml(report.status || "Received")}</span></p>
                <div style="margin-top:12px; background:#f1f5f9; padding:10px; border-radius:6px;">
                    <strong>Executive Notes / Summary Observations:</strong>
                    <p style="margin-top:4px; color:#334155;">${escapeHtml(report.summary || "No notes attached.")}</p>
                </div>
                ${statsHtml}
            </div>
        `;
    }

    // Toggle Review Button: only visible if type === 'department' and not already reviewed
    if (reviewBtn) {
        if (type === "department" && !(report.status || "").toLowerCase().includes("review")) {
            reviewBtn.style.display = "inline-flex";
        } else {
            reviewBtn.style.display = "none";
        }
    }

    if (downloadBtn) {
        downloadBtn.onclick = () => {
            if (report.file_url) {
                const a = document.createElement("a");
                a.href = report.file_url;
                a.download = report.file_name || `${(report.title || "Report").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            } else if (type === "summary") {
                downloadSummaryPdf(report.id);
            } else {
                downloadDepartmentPdf(report.id);
            }
        };
    }

    if (modal) modal.classList.add("active");
}

async function markReportReviewed() {
    if (!currentViewingReport) return;
    const reportId = currentViewingReport.id;

    const remarks = prompt("Enter optional review remarks / sign-off notes for OIC:", "Reviewed and verified by Chief Security Officer.");
    if (remarks === null) return; // User cancelled

    try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=update_report_status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: reportId,
                status: "Reviewed by CSO",
                remarks: remarks
            })
        });

        const json = await res.json();
        if (json.status === "success") {
            alert("Report successfully marked as Reviewed by CSO.");
            closeModal("viewReportModal");
            await loadOicReports();
        } else {
            alert("Error updating report status: " + (json.message || "Failed."));
        }
    } catch (e) {
        console.error("Error marking report reviewed:", e);
        alert("Failed to connect to server.");
    }
}

function downloadDepartmentPdf(reportId) {
    const report = oicReportsList.find(r => r.id === reportId);
    if (!report) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text(`UniGuard Department Security Report: ${report.title}`, 14, 20);
    doc.text(`Sector: ${report.dept} | Frequency: ${report.frequency}`, 14, 30);
    doc.text(`Notes: ${report.summary || "None"}`, 14, 40);
    doc.save(`${(report.title || "Report").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
}

function downloadSummaryPdf(reportId) {
    const report = summaryReportsList.find(r => r.id === reportId);
    if (!report) return;
    const doc = generateOfficialSummaryPdf(report, report.stats || csoCampusStatsData);
    doc.save(`${(report.title || "Summary_Report").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
}

/* ==========================================
   7. UTILITIES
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
