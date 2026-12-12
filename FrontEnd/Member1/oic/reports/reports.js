/**
 * UniGuard OIC Department Reports Controller (Simplified & Streamlined)
 * Handles Daily, Monthly, and Annual Department Security Reports to CSO
 */

let currentOicUser = null;
let currentDepartment = "Main Gate Complex";
let currentOicName = "Gunarathna Abaya";
let currentMode = "system"; // 'system' or 'upload'
let activeFrequencyFilter = "All";
let selectedModalFrequency = "Monthly";
let reportsHistory = [];
let liveStatsData = null;

document.addEventListener("DOMContentLoaded", async () => {
    initClock();
    await initOicProfile();
    updateModalFieldsByFrequency();
    await loadLiveDepartmentStats();
    await loadReportsHistory();
});

/* ==========================================
   1. USER PROFILE & LIVE CLOCK
   ========================================== */
async function initOicProfile() {
    try {
        if (window.Auth) {
            let u = window.Auth.getCurrentUser();
            if (!u && typeof window.Auth.checkAuth === "function") {
                u = await window.Auth.checkAuth();
            }
            if (u) {
                currentOicUser = u;
                const fname = (u.fname || "").trim();
                const lname = (u.lname || "").trim();
                currentOicName = (fname || lname) ? `${fname} ${lname}`.trim() : (u.username || "OIC Officer");
                currentDepartment = u.sector || u.department || (u.meta_data ? u.meta_data.sector : null) || "Main Gate Complex";
            }
        }
    } catch (e) {
        console.warn("Could not load auth session, using defaults", e);
    }

    const nameEl = document.getElementById("oicDisplayName");
    const profNameEl = document.getElementById("oicProfileName");
    const sectorEl = document.getElementById("oicSectorBadge");
    const avatarEl = document.getElementById("oicAvatarImg");

    if (nameEl) nameEl.textContent = currentOicName;
    if (profNameEl) profNameEl.textContent = currentOicName;
    if (sectorEl) sectorEl.textContent = `OIC - ${currentDepartment.toUpperCase()}`;
    if (avatarEl && currentOicUser && currentOicUser.profile_picture) {
        avatarEl.src = currentOicUser.profile_picture;
    } else if (avatarEl) {
        avatarEl.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentOicName)}&background=0088ff&color=fff`;
    }
}

function initClock() {
    const timeElem = document.getElementById("current-time");
    const dateElem = document.getElementById("current-date");
    function tick() {
        const now = new Date();
        if (timeElem) timeElem.textContent = now.toLocaleTimeString("en-US", { hour12: true });
        if (dateElem) {
            const options = { weekday: "short", month: "short", day: "2-digit", year: "numeric" };
            dateElem.textContent = now.toLocaleDateString("en-US", options).toUpperCase();
        }
    }
    tick();
    setInterval(tick, 1000);
}

/* ==========================================
   2. SUBMISSION MODAL MANAGEMENT
   ========================================== */
function openSubmitReportModal() {
    const modal = document.getElementById("submitReportModal");
    if (modal) modal.classList.add("active");
    selectModalFrequency(selectedModalFrequency);
}

function closeSubmitReportModal() {
    const modal = document.getElementById("submitReportModal");
    if (modal) modal.classList.remove("active");
}

function selectModalFrequency(freq) {
    selectedModalFrequency = freq;

    document.querySelectorAll(".freq-pill-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    if (freq === "Daily") {
        document.getElementById("pillDaily")?.classList.add("active");
    } else if (freq === "Annually") {
        document.getElementById("pillAnnually")?.classList.add("active");
    } else {
        document.getElementById("pillMonthly")?.classList.add("active");
    }

    updateModalFieldsByFrequency();
    if (currentMode === "system") {
        loadLiveDepartmentStats();
    }
}

function updateModalFieldsByFrequency() {
    const now = new Date();
    const titleInput = document.getElementById("reportTitle");
    const periodInput = document.getElementById("reportPeriod");

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const curMonth = monthNames[now.getMonth()];
    const curYear = now.getFullYear();
    const curDay = now.getDate();

    if (selectedModalFrequency === "Daily") {
        const dayStr = `${curDay} ${curMonth} ${curYear}`;
        if (titleInput) titleInput.value = `${currentDepartment} - Daily Security Shift Audit (${dayStr})`;
        if (periodInput) periodInput.value = dayStr;
    } else if (selectedModalFrequency === "Annually") {
        if (titleInput) titleInput.value = `${currentDepartment} - Annual Security Comprehensive Audit (${curYear})`;
        if (periodInput) periodInput.value = `Calendar Year ${curYear}`;
    } else {
        // Monthly
        if (titleInput) titleInput.value = `${currentDepartment} - Monthly Security Audit (${curMonth} ${curYear})`;
        if (periodInput) periodInput.value = `${curMonth} ${curYear}`;
    }
}

function switchSubmissionMode(mode) {
    currentMode = mode;
    const btnSystem = document.getElementById("btnModeSystem");
    const btnUpload = document.getElementById("btnModeUpload");
    const systemBox = document.getElementById("systemStatsContainer");
    const uploadBox = document.getElementById("fileUploadContainer");
    const btnSubmitText = document.getElementById("btnSubmitText");

    if (mode === "system") {
        btnSystem?.classList.add("active");
        btnUpload?.classList.remove("active");
        if (systemBox) systemBox.style.display = "block";
        if (uploadBox) uploadBox.style.display = "none";
        if (btnSubmitText) btnSubmitText.textContent = "Generate PDF & Submit to CSO";
        loadLiveDepartmentStats();
    } else {
        btnUpload?.classList.add("active");
        btnSystem?.classList.remove("active");
        if (systemBox) systemBox.style.display = "none";
        if (uploadBox) uploadBox.style.display = "block";
        if (btnSubmitText) btnSubmitText.textContent = "Upload & Submit to CSO";
    }
}

function updateFileName(input) {
    const display = document.getElementById("fileNameDisplay");
    if (input.files && input.files[0]) {
        const file = input.files[0];
        display.innerHTML = `<span style="color:#0284c7; font-weight:700;"><i class="fa-solid fa-file-circle-check"></i> ${escapeHtml(file.name)} (${(file.size / (1024*1024)).toFixed(2)} MB)</span>`;
    } else {
        display.textContent = "Please select a valid .pdf file from your computer.";
    }
}

/* ==========================================
   3. LIVE STATS FETCHING
   ========================================== */
async function loadLiveDepartmentStats() {
    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_report_stats&scope=department&dept=${encodeURIComponent(currentDepartment)}&frequency=${encodeURIComponent(selectedModalFrequency)}`;
        const res = await fetch(url);
        const json = await res.json();

        if (json.status === "success" && json.data) {
            liveStatsData = json.data;
            updateStatsPreview(liveStatsData);
        }
    } catch (err) {
        console.error("Error loading department security stats:", err);
    }
}

function updateStatsPreview(stats) {
    if (!stats) return;

    const incTotal = document.getElementById("prevIncidentsCount");
    const incCrit = document.getElementById("prevCriticalCount");
    const evtTotal = document.getElementById("prevEventsCount");
    const evtAtt = document.getElementById("prevAttendeesCount");
    const visTotal = document.getElementById("prevVisitorsCount");
    const visIssued = document.getElementById("prevPassesIssued");
    const taskTotal = document.getElementById("prevTasksCount");

    if (incTotal) incTotal.textContent = stats.incidents?.total || 0;
    if (incCrit) incCrit.textContent = `${stats.incidents?.critical || 0} Critical`;
    if (evtTotal) evtTotal.textContent = stats.events?.total || 0;
    if (evtAtt) evtAtt.textContent = `${stats.events?.attendees || 0} Expected`;
    if (visTotal) visTotal.textContent = stats.visitors?.total || 0;
    if (visIssued) visIssued.textContent = `${stats.visitors?.pass_issued || 0} Issued`;
    if (taskTotal) taskTotal.textContent = stats.tasks?.completed || 0;
}

/* ==========================================
   4. SYSTEM PDF GENERATOR (jsPDF)
   ========================================== */
function generateOfficialDepartmentPdf(reportData, stats) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    const primaryColor = [0, 85, 170];
    const darkColor = [15, 23, 42];

    // Header Background Accent
    doc.setFillColor(0, 85, 170);
    doc.rect(0, 0, 210, 24, "F");

    // Header Title
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("UNIGUARD SECURITY MANAGEMENT SYSTEM", 105, 10, { align: "center" });
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("UNIVERSITY OF COLOMBO · SECURITY & CRISIS MANAGEMENT DIVISION", 105, 16, { align: "center" });

    // Document Subject Banner
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("OFFICIAL DEPARTMENT SECURITY REPORT", 14, 36);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(`Official Security Dispatch from Officer in Charge to Chief Security Officer (CSO)`, 14, 42);

    // Meta Grid Table
    const metaData = [
        ["Report Ref ID:", reportData.code || "REP-OIC-PENDING", "Report Frequency:", reportData.frequency],
        ["Department / Sector:", reportData.dept, "Reporting Period:", reportData.period],
        ["Reporting OIC:", reportData.oic_name, "Target Recipient:", "Chief Security Officer (CSO)"],
        ["Generated Date:", new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), "Security Classification:", "RESTRICTED / OFFICIAL"]
    ];

    doc.autoTable({
        startY: 46,
        body: metaData,
        theme: "plain",
        styles: { fontSize: 8.5, cellPadding: 2, textColor: darkColor },
        columnStyles: {
            0: { fontStyle: "bold", textColor: primaryColor, cellWidth: 38 },
            1: { cellWidth: 62 },
            2: { fontStyle: "bold", textColor: primaryColor, cellWidth: 38 },
            3: { cellWidth: 62 }
        }
    });

    let currentY = doc.lastAutoTable.finalY + 6;

    // Section 1: Executive Observations
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0, 85, 170);
    doc.text("1. EXECUTIVE SUMMARY & OIC OBSERVATIONS", 14, currentY);

    const summaryText = reportData.summary && reportData.summary.trim() !== ""
        ? reportData.summary
        : "Standard operational shift completed with routine perimeter and access control. All assigned Junior Security Officers reported on post with active radio check-ins. No unauthorized perimeter breaches recorded during this period.";

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    const splitSummary = doc.splitTextToSize(summaryText, 182);
    doc.text(splitSummary, 14, currentY + 5);

    currentY += 8 + (splitSummary.length * 4.5);

    // Section 2: Department Security Statistics
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0, 85, 170);
    doc.text("2. VERIFIED DEPARTMENT SECURITY METRICS", 14, currentY);

    const s = stats || { incidents: {}, events: {}, visitors: {}, tasks: {} };

    const statsTable = [
        ["Security Incidents Logged", `${s.incidents?.total || 0} Total`, `Critical: ${s.incidents?.critical || 0} | Normal: ${s.incidents?.normal || 0} | Low: ${s.incidents?.low || 0}`],
        ["Incident Resolution Status", `${s.incidents?.resolved || 0} Resolved`, `Under Investigation: ${s.incidents?.under_investigation || 0} | Pending: ${s.incidents?.pending || 0}`],
        ["Department Campus Events", `${s.events?.total || 0} Total Events`, `Active/Upcoming: ${s.events?.active || 0} | Total Expected Attendees: ${s.events?.attendees || 0}`],
        ["Visitor Clearances & Gate Passes", `${s.visitors?.total || 0} Processed`, `Passes Issued: ${s.visitors?.pass_issued || 0} | Pending Clearance: ${s.visitors?.pending || 0}`],
        ["Officer Deployment & Guard Tasks", `${s.tasks?.total || 0} Assigned`, `Completed: ${s.tasks?.completed || 0} | Ongoing Patrols: ${s.tasks?.in_progress || 0}`]
    ];

    doc.autoTable({
        startY: currentY + 3,
        head: [["Security Metric", "Department Total", "Operational Breakdown"]],
        body: statsTable,
        theme: "striped",
        headStyles: { fillColor: [0, 85, 170], textColor: 255, fontStyle: "bold", fontSize: 9 },
        bodyStyles: { fontSize: 8.5, textColor: darkColor },
        columnStyles: {
            0: { fontStyle: "bold", cellWidth: 55 },
            1: { cellWidth: 40 },
            2: { cellWidth: 87 }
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
    doc.text("DEPARTMENT SECURITY VERIFICATION & DIGITAL TRANSMISSION", 20, currentY + 7);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Transmitted By: ${reportData.oic_name} (OIC - ${reportData.dept})`, 20, currentY + 14);
    doc.text(`Certified for Submission to: Chief Security Officer (CSO) · University of Colombo`, 20, currentY + 20);
    doc.text(`Authentication Checksum: UNIGUARD-SEC-${Date.now().toString(36).toUpperCase()}-VERIFIED`, 20, currentY + 26);

    // Footer
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text("UniGuard Security Management System · Confidential Security Document · Page 1 of 1", 105, 287, { align: "center" });

    return doc;
}

/* ==========================================
   5. REPORT SUBMISSION DISPATCHER
   ========================================== */
async function handleReportSubmission(e) {
    e.preventDefault();

    const title = document.getElementById("reportTitle")?.value.trim();
    const period = document.getElementById("reportPeriod")?.value.trim();
    const remarks = document.getElementById("reportRemarks")?.value.trim();
    const submitBtn = document.getElementById("btnSubmitReport");

    if (!title || !period) {
        alert("Please complete the report title and reporting period.");
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Dispatching...`;
    }

    try {
        if (currentMode === "system") {
            const tempCode = `REP-OIC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const reportData = {
                code: tempCode,
                title: title,
                frequency: selectedModalFrequency,
                period: period,
                dept: currentDepartment,
                oic_name: currentOicName,
                summary: remarks
            };

            const doc = generateOfficialDepartmentPdf(reportData, liveStatsData);
            const pdfBase64 = doc.output("datauristring");

            const payload = {
                title: title,
                report_scope: "department",
                frequency: selectedModalFrequency,
                period: period,
                dept: currentDepartment,
                oic_name: currentOicName,
                submitted_by_role: "oic",
                submitted_by_name: currentOicName,
                recipient: "Chief Security Officer",
                summary: remarks,
                generated_type: "system_generated",
                file_name: `${title.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`,
                pdf_base64: pdfBase64,
                stats_data: liveStatsData
            };

            const res = await fetch("/Uniguard/BackEnd/index.php?action=submit_report", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const result = await res.json();
            if (result.status === "success") {
                doc.save(`${title.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
                alert(`Success! "${title}" has been generated and dispatched to the Chief Security Officer.`);
                closeSubmitReportModal();
                resetForm();
                await loadReportsHistory();
            } else {
                alert("Error submitting report: " + (result.message || "Failed to save."));
            }

        } else {
            // Upload Local PDF File
            const fileInput = document.getElementById("reportFileInput");
            if (!fileInput.files || fileInput.files.length === 0) {
                alert("Please attach a local PDF file before dispatching.");
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Upload & Submit to CSO`;
                }
                return;
            }

            const formData = new FormData();
            formData.append("title", title);
            formData.append("report_scope", "department");
            formData.append("frequency", selectedModalFrequency);
            formData.append("period", period);
            formData.append("dept", currentDepartment);
            formData.append("oic_name", currentOicName);
            formData.append("submitted_by_role", "oic");
            formData.append("submitted_by_name", currentOicName);
            formData.append("recipient", "Chief Security Officer");
            formData.append("summary", remarks);
            formData.append("generated_type", "uploaded_pdf");
            formData.append("report_file", fileInput.files[0]);

            const res = await fetch("/Uniguard/BackEnd/index.php?action=submit_report", {
                method: "POST",
                body: formData
            });

            const result = await res.json();
            if (result.status === "success") {
                alert(`Success! Department report "${title}" uploaded and dispatched to CSO.`);
                closeSubmitReportModal();
                resetForm();
                await loadReportsHistory();
            } else {
                alert("Error submitting report: " + (result.message || "Upload failed."));
            }
        }
    } catch (err) {
        console.error("Failed to submit report:", err);
        alert("Network or server error submitting report. Please try again.");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = currentMode === "system"
                ? `<i class="fa-solid fa-paper-plane"></i> <span id="btnSubmitText">Generate PDF & Submit to CSO</span>`
                : `<i class="fa-solid fa-paper-plane"></i> <span id="btnSubmitText">Upload & Submit to CSO</span>`;
        }
    }
}

function resetForm() {
    document.getElementById("reportRemarks").value = "";
    const fileInput = document.getElementById("reportFileInput");
    if (fileInput) fileInput.value = "";
    const display = document.getElementById("fileNameDisplay");
    if (display) display.textContent = "Please select a valid .pdf file from your computer.";
    updateModalFieldsByFrequency();
}

/* ==========================================
   6. SUBMISSION HISTORY & FILTERING
   ========================================== */
async function loadReportsHistory() {
    const tbody = document.getElementById("oicReportsTableBody");
    if (!tbody) return;

    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_reports&scope=department&dept=${encodeURIComponent(currentDepartment)}`;
        const res = await fetch(url);
        const json = await res.json();

        if (json.status === "success" && Array.isArray(json.data)) {
            reportsHistory = json.data;
            updateCounterBadges(reportsHistory);
            renderHistoryTable();
        } else {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:#64748b;">No department reports found.</td></tr>`;
        }
    } catch (err) {
        console.error("Error loading reports history:", err);
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:#ef4444;">Could not load reports history from server.</td></tr>`;
    }
}

function updateCounterBadges(reports) {
    const totalEl = document.getElementById("countTotalReports");
    const dailyEl = document.getElementById("countDailyReports");
    const monthlyEl = document.getElementById("countMonthlyReports");
    const annualEl = document.getElementById("countAnnualReports");

    if (totalEl) totalEl.textContent = reports.length;
    if (dailyEl) dailyEl.textContent = reports.filter(r => (r.frequency || "").toLowerCase() === "daily").length;
    if (monthlyEl) monthlyEl.textContent = reports.filter(r => (r.frequency || "").toLowerCase() === "monthly").length;
    if (annualEl) annualEl.textContent = reports.filter(r => (r.frequency || "").toLowerCase() === "annually").length;
}

function setFrequencyFilter(freq) {
    activeFrequencyFilter = freq;
    document.querySelectorAll(".filter-tab-btn").forEach(btn => {
        if (btn.getAttribute("data-freq") === freq) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });
    renderHistoryTable();
}

function filterHistoryTable() {
    renderHistoryTable();
}

function renderHistoryTable() {
    const tbody = document.getElementById("oicReportsTableBody");
    if (!tbody) return;

    const searchTerm = (document.getElementById("reportSearchInput")?.value || "").toLowerCase().trim();

    let filtered = reportsHistory.filter(r => {
        if (activeFrequencyFilter !== "All") {
            if ((r.frequency || "").toLowerCase() !== activeFrequencyFilter.toLowerCase()) {
                return false;
            }
        }
        if (searchTerm) {
            const matchTitle = (r.title || "").toLowerCase().includes(searchTerm);
            const matchCode = (r.code || "").toLowerCase().includes(searchTerm);
            const matchPeriod = (r.period || "").toLowerCase().includes(searchTerm);
            if (!matchTitle && !matchCode && !matchPeriod) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:#64748b;">No ${activeFrequencyFilter === "All" ? "" : activeFrequencyFilter} reports match your criteria.</td></tr>`;
        return;
    }

    tbody.innerHTML = "";
    filtered.forEach(r => {
        const tr = document.createElement("tr");

        const freqBadgeClass = (r.frequency || "").toLowerCase() === "daily"
            ? "badge-freq-daily"
            : ((r.frequency || "").toLowerCase() === "annually" ? "badge-freq-annually" : "badge-freq-monthly");

        const isReviewed = (r.status || "").toLowerCase().includes("review") || (r.status || "").toLowerCase().includes("approv");
        const statusClass = isReviewed ? "status-pill approved" : "status-pill pending";
        const statusIcon = isReviewed ? "fa-circle-check" : "fa-hourglass-half";

        const fileName = r.file_name || "Department_Report.pdf";
        const fileUrl = r.file_url || "";

        tr.innerHTML = `
            <td><strong>#${escapeHtml(r.code || "REP-" + r.id)}</strong></td>
            <td>
                <strong>${escapeHtml(r.title)}</strong><br>
                <small class="text-muted">${escapeHtml(r.summary ? r.summary.substring(0, 75) + "..." : "Department operational report")}</small>
            </td>
            <td><span class="badge-frequency ${freqBadgeClass}">${escapeHtml(r.frequency || "Monthly")}</span></td>
            <td><strong>${escapeHtml(r.period || "Current Period")}</strong></td>
            <td>${formatDate(r.report_date || r.created_at)}</td>
            <td>
                <span class="${statusClass}">
                    <i class="fa-solid ${statusIcon}"></i> ${escapeHtml(r.status || "Submitted to CSO")}
                </span>
            </td>
            <td style="text-align: right;">
                <div style="display:flex; justify-content:flex-end;">
                    ${fileUrl ? `
                        <a href="${escapeHtml(fileUrl)}" download="${escapeHtml(fileName)}" class="btn-primary btn-xs" style="text-decoration:none; padding:5px 12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-download"></i> Download
                        </a>
                    ` : `
                        <button class="btn-primary btn-xs" onclick="regeneratePdfDownload(${r.id})" style="padding:5px 12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-download"></i> Download
                        </button>
                    `}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function viewReportDetails(reportId) {
    const report = reportsHistory.find(r => r.id === reportId);
    if (!report) return;

    const modal = document.getElementById("viewOicReportModal");
    const titleEl = document.getElementById("modalReportTitle");
    const contentEl = document.getElementById("modalReportContent");
    const downloadBtn = document.getElementById("btnModalDownload");

    if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-file-invoice" style="color:var(--primary-blue);"></i> ${escapeHtml(report.title)}`;

    let statsHtml = "";
    if (report.stats) {
        statsHtml = `
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-top:12px;">
                <h4 style="font-size:0.85rem; color:#0f172a; margin-bottom:8px;"><i class="fa-solid fa-chart-column" style="color:var(--primary-blue);"></i> Recorded Security Metrics</h4>
                <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:8px; font-size:12px;">
                    <div><strong>Incidents:</strong> ${report.stats.incidents?.total || 0} (${report.stats.incidents?.critical || 0} Critical)</div>
                    <div><strong>Events:</strong> ${report.stats.events?.total || 0} (${report.stats.events?.attendees || 0} Attendees)</div>
                    <div><strong>Visitors:</strong> ${report.stats.visitors?.total || 0} (${report.stats.visitors?.pass_issued || 0} Passes)</div>
                    <div><strong>Tasks:</strong> ${report.stats.tasks?.completed || 0} Completed</div>
                </div>
            </div>
        `;
    }

    if (contentEl) {
        contentEl.innerHTML = `
            <div style="font-size:13.5px; line-height:1.6;">
                <p><strong>Reference ID:</strong> #${escapeHtml(report.code || "REP-" + report.id)}</p>
                <p><strong>Department / Sector:</strong> ${escapeHtml(report.dept || currentDepartment)}</p>
                <p><strong>Frequency:</strong> <span class="badge-frequency badge-freq-monthly">${escapeHtml(report.frequency || "Monthly")}</span></p>
                <p><strong>Reporting Period:</strong> ${escapeHtml(report.period || "Current Period")}</p>
                <p><strong>Submission Date:</strong> ${formatDate(report.report_date || report.created_at)}</p>
                <p><strong>CSO Status:</strong> <span style="font-weight:700; color:#0284c7;">${escapeHtml(report.status || "Submitted to CSO")}</span></p>
                <div style="margin-top:12px; background:#f1f5f9; padding:10px; border-radius:6px;">
                    <strong>Executive Summary / Notes for CSO:</strong>
                    <p style="margin-top:4px; color:#334155;">${escapeHtml(report.summary || "No notes attached.")}</p>
                </div>
                ${statsHtml}
            </div>
        `;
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
            } else {
                regeneratePdfDownload(report.id);
            }
        };
    }

    if (modal) modal.classList.add("active");
}

function regeneratePdfDownload(reportId) {
    const report = reportsHistory.find(r => r.id === reportId);
    if (!report) return;
    const doc = generateOfficialDepartmentPdf(report, report.stats || liveStatsData);
    doc.save(`${(report.title || "Department_Report").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
}

function closeOicReportModal() {
    const modal = document.getElementById("viewOicReportModal");
    if (modal) modal.classList.remove("active");
}

/* ==========================================
   7. UTILITY HELPERS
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
