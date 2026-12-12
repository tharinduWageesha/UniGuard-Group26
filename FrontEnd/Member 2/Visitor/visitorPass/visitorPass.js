// Real-Time Visitor Pass Generator & Viewer
document.addEventListener("DOMContentLoaded", async () => {
  let currentUser = null;
  if (window.Auth) {
    currentUser = window.Auth.getCurrentUser();
    if (!currentUser && typeof window.Auth.checkAuth === "function") {
      currentUser = await window.Auth.checkAuth();
    }
  }

  // Draw initial barcode for static view if present
  const initialCanvas = document.getElementById("visitorBarcode");
  if (initialCanvas && typeof JsBarcode === "function") {
    try {
      JsBarcode(initialCanvas, "VP-2026-00842", {
        format: "CODE128",
        lineColor: "#1f2937",
        width: 2.2,
        height: 75,
        displayValue: false,
        margin: 8,
        background: "#ffffff"
      });
    } catch (e) {}
  }

  await loadVisitorPassData(currentUser);

  // Initial event bindings if static buttons exist
  const downloadBtn = document.getElementById("downloadPassBtn");
  downloadBtn?.addEventListener("click", () => {
    downloadPassAsPdf();
  });

  const printBtn = document.getElementById("printPassBtn");
  printBtn?.addEventListener("click", () => {
    window.print();
  });
});

async function loadVisitorPassData(user) {
  window.currentUser = user;

  // Update topbar user name and avatar if present
  if (user) {
    const topNameEl = document.querySelector(".topbar-user .user-name");
    const topAvatarEl = document.querySelector(".topbar-user img");
    const welcomeNameEl = document.querySelector(".welcome-name");
    const fullName = `${user.fname || ""} ${user.lname || ""}`.trim() || user.username || "Visitor";
    if (topNameEl) topNameEl.textContent = fullName;
    if (welcomeNameEl) welcomeNameEl.textContent = user.fname || fullName;
    const userPic = user.profile_picture || (user.meta_data ? user.meta_data.profile_picture : null) || user.avatar;
    if (topAvatarEl && userPic) topAvatarEl.src = userPic;
  }

  const passCard = document.getElementById("passCard");
  const historyTbody = document.querySelector(".panel.section-gap table tbody");

  try {
    let url = "/Uniguard/BackEnd/index.php?action=get_visitor_requests";
    if (user && user.id) {
      url += `&user_id=${user.id}`;
    }

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok || data.status !== "success" || !Array.isArray(data.data) || data.data.length === 0) {
      renderNoPassState(passCard, "No Visitor Pass Found", "You have not submitted any visitor pass requests yet. Submit a request using the Visitor Form to receive a digital gate pass.");
      if (historyTbody) {
        historyTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px; color:#64748b;">No pass history available.</td></tr>`;
      }
      return;
    }

    const requests = data.data;

    // Render history table
    if (historyTbody) {
      historyTbody.innerHTML = "";
      requests.forEach((r) => {
        const tr = document.createElement("tr");
        const statusClass = r.status === "Pass Issued" ? "badge-success" : (r.status === "Rejected" ? "badge-danger" : "badge-neutral");
        tr.innerHTML = `
          <td class="cell-primary"><strong>${escapeHtml(r.ref_no || "REQ-" + r.id)}</strong></td>
          <td>${formatDate(r.visit_date)}</td>
          <td>${escapeHtml(r.department || "Campus")}</td>
          <td><span class="badge ${statusClass}">${escapeHtml(r.status || "Pending")}</span></td>
        `;
        historyTbody.appendChild(tr);
      });
    }

    // Find the most recent active or issued pass
    const activePass = requests.find((r) => r.status === "Pass Issued") || requests[0];

    if (activePass && activePass.status === "Pass Issued") {
      renderActivePass(passCard, activePass);
    } else if (activePass) {
      // Pending or approved by UM or forwarded to OIC
      renderPendingPassState(passCard, activePass);
    } else {
      renderNoPassState(passCard, "No Active Pass", "You currently do not have an active security gate pass.");
    }
  } catch (err) {
    console.error("Error loading visitor pass:", err);
    renderNoPassState(passCard, "Error Loading Pass", "Could not connect to the security server. Please try refreshing the page.");
  }
}

function renderActivePass(card, pass) {
  if (!card) return;

  window.currentActivePass = pass;
  const validStr = `${formatDate(pass.visit_date)} · ${formatTime(pass.visit_time)} onwards`;

  // Profile picture: from pass, current user, or fallback avatar
  let profilePhotoUrl = pass.profile_picture ||
    (window.currentUser && window.currentUser.profile_picture) ||
    (window.currentUser && window.currentUser.meta_data && window.currentUser.meta_data.profile_picture) ||
    (window.Auth && window.Auth.getCurrentUser() && window.Auth.getCurrentUser().profile_picture) ||
    "";

  if (!profilePhotoUrl) {
    profilePhotoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(pass.full_name || 'Visitor')}&background=0284c7&color=fff&size=160`;
  }

  const vehicleText = (pass.vehicle_no && pass.vehicle_no.trim() !== "") ? pass.vehicle_no.trim() : "None (Pedestrian)";

  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
      <div>
        <h3 class="panel-title" style="margin-bottom:4px;">Digital Visitor Gate Pass</h3>
        <p style="margin:0;color:var(--color-text-muted);font-size:12.5px;">Pass ID: <strong style="color:var(--color-text-dark);">${escapeHtml(pass.ref_no)}</strong></p>
      </div>
      <span class="badge badge-success" style="background:#dcfce7; color:#15803d; font-weight:700;"><i class="fa-solid fa-circle-check"></i> Active Pass</span>
    </div>

    <div style="display:flex;gap:26px;align-items:center;margin-top:20px;flex-wrap:wrap;">
      <div class="barcode-box">
        <div class="barcode-title">UNIGUARD VISITOR PASS</div>
        <div class="pass-avatar-wrap">
          <img id="passVisitorPhoto" class="pass-avatar-img" src="${escapeHtml(profilePhotoUrl)}" alt="Visitor Photo" crossorigin="anonymous" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(pass.full_name || 'Visitor')}&background=0284c7&color=fff&size=160'">
        </div>
        <div class="barcode-wrapper">
          <canvas id="visitorBarcode" style="max-width:100%; height:auto; display:block; margin:0 auto;"></canvas>
        </div>
        <div class="barcode-details">
          <div class="barcode-detail">
            <span class="detail-label">PASS ID</span>
            <span class="detail-value">${escapeHtml(pass.ref_no)}</span>
          </div>
          <div class="barcode-detail">
            <span class="detail-label">VISITOR</span>
            <span class="detail-value">${escapeHtml(pass.full_name)}</span>
          </div>
          <div class="barcode-detail">
            <span class="detail-label">NIC</span>
            <span class="detail-value">${escapeHtml(pass.nic)}</span>
          </div>
          <div class="barcode-detail">
            <span class="detail-label">VEHICLE NO</span>
            <span class="detail-value">${escapeHtml(vehicleText)}</span>
          </div>
          <div class="barcode-detail">
            <span class="detail-label">VALID ON</span>
            <span class="detail-value">${validStr}</span>
          </div>
        </div>
      </div>

      <div style="flex:1;min-width:220px;" class="pass-table-wrapper">
        <table class="data-table" style="min-width:0;">
          <tbody>
            <tr><td class="cell-primary">Visitor Name</td><td><strong>${escapeHtml(pass.full_name)}</strong></td></tr>
            <tr><td class="cell-primary">NIC / ID</td><td>${escapeHtml(pass.nic)}</td></tr>
            <tr><td class="cell-primary">Visiting Dept</td><td>${escapeHtml(pass.department)}</td></tr>
            <tr><td class="cell-primary">Purpose</td><td>${escapeHtml(pass.purpose)}</td></tr>
            <tr><td class="cell-primary">Valid On</td><td>${validStr}</td></tr>
            <tr><td class="cell-primary">Vehicle Number</td><td><strong>${escapeHtml(vehicleText)}</strong></td></tr>
            <tr><td class="cell-primary">Cleared By OIC</td><td><span style="color:#059669; font-weight:600;"><i class="fa-solid fa-shield"></i> Verified Security Pass</span></td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="form-actions" style="justify-content:flex-start; margin-top:20px;">
      <button class="btn btn-primary" type="button" id="downloadPassBtn" onclick="downloadPassAsPdf()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>Download / Print Pass</button>
    </div>
  `;

  // Render Barcode using JsBarcode onto canvas
  setTimeout(() => {
    const barcodeCanvas = document.getElementById("visitorBarcode");
    if (barcodeCanvas && typeof JsBarcode === "function") {
      try {
        JsBarcode(barcodeCanvas, pass.ref_no, {
          format: "CODE128",
          lineColor: "#1f2937",
          width: 2.2,
          height: 75,
          displayValue: false,
          margin: 8,
          background: "#ffffff"
        });
      } catch (e) {
        console.warn("Barcode rendering error:", e);
      }
    }
  }, 100);
}

/**
 * Downloads strictly the Visitor Pass card as a PDF
 * Uses direct jsPDF vector rendering with barcode image to guarantee 100% reliability (never blank or clipped)
 */
window.downloadPassAsPdf = async function () {
  let pass = window.currentActivePass;

  // If not set, scrape from currently rendered DOM details
  if (!pass) {
    const barcodeDetails = document.querySelectorAll(".barcode-detail");
    let scrapedRef = "VP-PASS";
    let scrapedName = "Visitor";
    let scrapedNic = "";
    let scrapedVehicle = "None (Pedestrian)";
    let scrapedValid = "";

    barcodeDetails.forEach(d => {
      const label = d.querySelector(".detail-label")?.textContent.trim().toUpperCase() || "";
      const val = d.querySelector(".detail-value")?.textContent.trim() || "";
      if (label.includes("PASS ID")) scrapedRef = val;
      else if (label.includes("VISITOR")) scrapedName = val;
      else if (label.includes("NIC")) scrapedNic = val;
      else if (label.includes("VEHICLE")) scrapedVehicle = val;
      else if (label.includes("VALID")) scrapedValid = val;
    });

    pass = {
      ref_no: scrapedRef,
      full_name: scrapedName,
      nic: scrapedNic,
      vehicle_no: scrapedVehicle,
      valid_str: scrapedValid
    };
  }

  if (!pass) {
    if (typeof showToast === "function") {
      showToast("No active visitor pass available to download.", "error");
    } else {
      alert("No active visitor pass available to download.");
    }
    return;
  }

  const refNo = pass.ref_no || "VP-PASS";
  const btn = document.getElementById("downloadPassBtn");
  const originalHtml = btn ? btn.innerHTML : "";

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Downloading PDF...`;
  }

  try {
    const jsPdfClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;

    if (jsPdfClass) {
      // 1. Generate high-resolution barcode image on offscreen canvas
      const barcodeCanvas = document.createElement("canvas");
      if (typeof JsBarcode === "function") {
        JsBarcode(barcodeCanvas, refNo, {
          format: "CODE128",
          lineColor: "#1f2937",
          width: 2.5,
          height: 65,
          displayValue: false,
          margin: 0,
          background: "#ffffff"
        });
      }

      const barcodeImg = barcodeCanvas.toDataURL("image/png");

      // 2. Extract profile photo image data URL
      let photoDataUrl = null;
      const photoImgEl = document.getElementById("passVisitorPhoto");
      if (photoImgEl && photoImgEl.complete && photoImgEl.naturalWidth > 0) {
        try {
          const pCanvas = document.createElement("canvas");
          const pSize = 160;
          pCanvas.width = pSize;
          pCanvas.height = pSize;
          const pCtx = pCanvas.getContext("2d");

          pCtx.beginPath();
          pCtx.arc(pSize / 2, pSize / 2, pSize / 2, 0, Math.PI * 2);
          pCtx.closePath();
          pCtx.clip();
          pCtx.drawImage(photoImgEl, 0, 0, pSize, pSize);

          photoDataUrl = pCanvas.toDataURL("image/png");
        } catch (e) {
          console.warn("Could not extract canvas photo (possibly cross-origin):", e);
        }
      }

      // If toDataURL failed or not loaded, generate clean circular badge with visitor initials
      if (!photoDataUrl) {
        try {
          const pCanvas = document.createElement("canvas");
          const pSize = 160;
          pCanvas.width = pSize;
          pCanvas.height = pSize;
          const pCtx = pCanvas.getContext("2d");
          pCtx.fillStyle = "#2563a9";
          pCtx.beginPath();
          pCtx.arc(pSize / 2, pSize / 2, pSize / 2, 0, Math.PI * 2);
          pCtx.fill();

          const names = (pass.full_name || "Visitor").trim().split(" ");
          const initials = (names[0][0] + (names.length > 1 ? names[names.length - 1][0] : "")).toUpperCase();
          pCtx.fillStyle = "#ffffff";
          pCtx.font = "bold 64px Helvetica, Arial, sans-serif";
          pCtx.textAlign = "center";
          pCtx.textBaseline = "middle";
          pCtx.fillText(initials, pSize / 2, pSize / 2);

          photoDataUrl = pCanvas.toDataURL("image/png");
        } catch (e) {}
      }

      // 3. Create clean PDF document with card dimensions (100mm x 150mm)
      const doc = new jsPdfClass({
        orientation: "portrait",
        unit: "mm",
        format: [100, 150]
      });

      // 4. Card Background & Rounded Border
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(215, 221, 231); // #d7dde7
      doc.setLineWidth(0.4);
      doc.roundedRect(6, 6, 88, 138, 4, 4, "FD");

      // 5. Header Title (Matching UNIGUARD VISITOR PASS)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(37, 99, 169); // #2563a9
      doc.text("UNIGUARD VISITOR PASS", 50, 15, { align: "center" });

      // 6. Centered Profile Photo (19mm x 19mm)
      if (photoDataUrl) {
        doc.setDrawColor(37, 99, 169);
        doc.setLineWidth(0.5);
        doc.circle(50, 27.5, 9.8, "S");
        doc.addImage(photoDataUrl, "PNG", 40.5, 18, 19, 19);
      }

      // 7. Centered Barcode
      if (barcodeImg) {
        doc.addImage(barcodeImg, "PNG", 12, 40, 76, 18);
      }

      // 8. Horizontal Divider
      doc.setDrawColor(226, 232, 240); // #e2e8f0
      doc.setLineWidth(0.3);
      doc.line(12, 62, 88, 62);

      // 9. Formatted Details Rows
      let validStr = pass.valid_str;
      if (!validStr && pass.visit_date) {
        validStr = `${formatDate(pass.visit_date)} · ${formatTime(pass.visit_time || "")} onwards`;
      }
      if (!validStr) validStr = "Approved Visit Date";

      const vehicleVal = (pass.vehicle_no && pass.vehicle_no.trim() !== "") ? pass.vehicle_no.trim() : "None (Pedestrian)";

      const drawRow = (label, value, y) => {
        // Label (left, bold, light slate)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184); // #94a3b8
        doc.text(label, 12, y);

        // Value (right, bold, dark slate)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59); // #1e293b

        const maxValWidth = 46;
        let displayVal = String(value || "N/A");
        if (doc.getTextWidth(displayVal) > maxValWidth) {
          while (doc.getTextWidth(displayVal + "...") > maxValWidth && displayVal.length > 0) {
            displayVal = displayVal.slice(0, -1);
          }
          displayVal += "...";
        }
        doc.text(displayVal, 88, y, { align: "right" });
      };

      drawRow("PASS ID", refNo, 71);
      drawRow("VISITOR", pass.full_name || "Visitor", 80);
      drawRow("NIC", pass.nic || "N/A", 89);
      drawRow("VEHICLE NO", vehicleVal, 98);
      drawRow("VALID ON", validStr, 107);
      if (pass.department) {
        drawRow("DEPARTMENT", pass.department, 116);
      }

      // 10. Footer Security Note
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text("UNIVERSITY OF COLOMBO • SECURITY MANAGEMENT SYSTEM", 50, 137, { align: "center" });

      // 11. Save file directly
      doc.save(`Visitor_Pass_${refNo}.pdf`);

      if (typeof showToast === "function") {
        showToast("Visitor Pass PDF downloaded successfully!", "success");
      }
    } else {
      // Fallback: browser print (styles.css ensures only pass card prints)
      window.print();
    }
  } catch (err) {
    console.error("PDF download error:", err);
    window.print();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  }
};

function renderPendingPassState(card, pass) {
  if (!card) return;

  let statusBadge = "";
  let message = "";

  if (pass.status === "Approved") {
    statusBadge = `<span class="badge badge-success" style="background:#dcfce7; color:#15803d; font-weight:700;">Approved by Management</span>`;
    message = "Your visitor request has been approved by University Management! The Chief Security Officer (CSO) is now forwarding it to the department Officer in Charge (OIC) to generate your security gate pass.";
  } else if (pass.status === "Forwarded to OIC") {
    statusBadge = `<span class="badge badge-info" style="background:#e0f2fe; color:#0369a1; font-weight:700;">Forwarded to OIC</span>`;
    message = "Your request has been dispatched to the Sector OIC. Once the OIC issues your digital gate pass, your barcode will appear here immediately.";
  } else if (pass.status === "Rejected") {
    statusBadge = `<span class="badge badge-danger" style="background:#fee2e2; color:#b91c1c; font-weight:700;">Rejected</span>`;
    message = "Your visitor request was rejected by University Management. Please contact the security division or submit a new request if needed.";
  } else {
    statusBadge = `<span class="badge badge-warning" style="background:#fef3c7; color:#b45309; font-weight:700;">Pending Review</span>`;
    message = "Your visitor request is currently awaiting review and approval by University Management.";
  }

  card.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
      <div>
        <h3 class="panel-title" style="margin-bottom:4px;">Digital Visitor Pass</h3>
        <p style="margin:0;color:var(--color-text-muted);font-size:12.5px;">Pass Reference: <strong style="color:var(--color-text-dark);">${escapeHtml(pass.ref_no || "Pending")}</strong></p>
      </div>
      ${statusBadge}
    </div>

    <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:24px; margin-top:20px; text-align:center;">
      <div style="width:60px; height:60px; border-radius:50%; background:#e0f2fe; color:#0284c7; display:grid; place-items:center; margin:0 auto 14px; font-size:1.6rem;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="28" height="28"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
      </div>
      <h3 style="color:#1e293b; margin-bottom:8px;">Pass Status: ${escapeHtml(pass.status)}</h3>
      <p style="color:#64748b; font-size:0.92rem; max-width:480px; margin:0 auto 16px; line-height:1.5;">${message}</p>
      <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
        <a href="../approvalStatus/approvalStatus.html" class="btn btn-secondary" style="font-size:0.85rem;">Check Approval Status</a>
        <a href="../registerVisitor/registerVisitor.html" class="btn btn-primary" style="font-size:0.85rem;">Submit Another Request</a>
      </div>
    </div>
  `;
}

function renderNoPassState(card, title, message) {
  if (!card) return;
  card.innerHTML = `
    <div style="text-align:center; padding:32px 20px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px;">
      <h3 style="color:#1e293b; margin-bottom:8px;">${escapeHtml(title)}</h3>
      <p style="color:#64748b; font-size:0.92rem; max-width:460px; margin:0 auto 16px; line-height:1.5;">${escapeHtml(message)}</p>
      <a href="../registerVisitor/registerVisitor.html" class="btn btn-primary">Submit Visitor Request Form</a>
    </div>
  `;
}

function formatDate(d) {
  if (!d) return "N/A";
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch (e) {
    return d;
  }
}

function formatTime(t) {
  if (!t) return "";
  return t.substring(0, 5);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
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

(function () {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", updateGreeting);
  } else {
    updateGreeting();
  }
})();
