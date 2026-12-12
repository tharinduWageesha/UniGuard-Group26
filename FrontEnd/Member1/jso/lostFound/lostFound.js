/* ==========================================================
   JSO — LOST & FOUND CONTROLLER (REAL-TIME DATABASE)
   - JSO posts Found items to the Public Campus Feed
   - JSO can Delete items from the Public Feed
   - JSO reviews Lost item reports from Students & Staff and
     sends Marshal Office pickup messages
   - JSO approves/rejects Ownership Claims on Found items
   ========================================================== */

let feedItems = [];
let lostReportsList = [];
let claimsList = [];
let activeClaimId = null;
let activeLostReportId = null;
let activeTab = "found-feed";
let searchQuery = "";

const DEFAULT_FOUND_MESSAGE =
  "Good news! Your reported lost item has been found and is safely kept at the Marshal Office. Please visit the Marshal Office physically with your University ID to collect it.";

document.addEventListener("DOMContentLoaded", async () => {
  initSearch();
  initModalsAndForms();
  await refreshAllJsoData();

  // Real-time refresh every 20s
  setInterval(refreshAllJsoData, 20000);
});

async function refreshAllJsoData() {
  await Promise.all([
    loadFeed(),
    loadLostReports(),
    loadClaims(),
    loadStats()
  ]);
}

function initSearch() {
  const input = document.getElementById("lfSearchInput");
  if (!input) return;
  input.addEventListener("input", () => {
    searchQuery = (input.value || "").trim().toLowerCase();
    renderFeed(feedItems);
    renderLostReports(lostReportsList);
    renderClaims(claimsList);
  });
}

/**
 * Switch top-level Lost & Found workspace tabs
 */
window.switchLfTab = function(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".lf-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-lf-tab") === tabName);
  });
  document.querySelectorAll(".lf-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `panel-${tabName}`);
  });
};

// Backwards-compatible alias
window.switchJsoInboxTab = window.switchLfTab;

function getActiveJsoOfficerName() {
  try {
    const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
    if (raw) {
      const u = JSON.parse(raw);
      const role = String(u.role || "").toLowerCase();
      if (role.includes("jso") || role.includes("security")) {
        const name = [u.fname, u.lname].filter(Boolean).join(" ").trim();
        if (name) return `JSO ${name}`;
      }
    }
  } catch (e) {}
  return "JSO Security Officer";
}

/**
 * 1. Found Items Feed
 */
async function loadFeed() {
  const grid = document.getElementById("feedGrid");
  if (!grid) return;

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_lost_found_feed");
    const json = await res.json();

    if (res.ok && json.status === "success" && Array.isArray(json.data)) {
      feedItems = json.data;
    } else {
      feedItems = [];
    }
    renderFeed(feedItems);
  } catch (err) {
    console.error("Failed to load public feed:", err);
  }
}

function renderFeed(items) {
  const grid = document.getElementById("feedGrid");
  if (!grid) return;

  const allItems = items || [];
  setText("statFeed", allItems.length);
  setText("tabFeedCount", allItems.length);

  const filtered = searchQuery
    ? allItems.filter((item) =>
        `${item.item_name || ""} ${item.location || ""} ${item.category || ""} ${item.reported_by_name || ""}`
          .toLowerCase()
          .includes(searchQuery)
      )
    : allItems;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="lf-empty">${
      searchQuery
        ? "No found items match your search."
        : 'No found items posted yet. Use "Post Found Item" to add one.'
    }</div>`;
    return;
  }

  grid.innerHTML = filtered.map((item) => {
    const iconName = item.icon || "box";
    const mediaHtml = item.photo
      ? `<img src="${escapeHtml(item.photo)}" alt="${escapeHtml(item.item_name)}" loading="lazy" onerror="this.parentElement.innerHTML='<i class=\\'fa-solid fa-${iconName}\\'></i>'">`
      : `<i class="fa-solid fa-${iconName}"></i>`;

    return `
      <article class="lf-item-card">
        <div class="lf-item-media">${mediaHtml}</div>
        <div class="lf-item-body">
          <h4 class="lf-item-title">${escapeHtml(item.item_name)}</h4>
          <div class="lf-item-meta">${escapeHtml(item.location || "Campus")}</div>
          <div class="lf-item-foot">
            <span>${escapeHtml(item.time_ago || item.item_date || "Recent")}</span>
            <button type="button" class="lf-delete-btn" onclick="deleteFeedItem(${item.id}, this)" title="Remove from feed">
              <i class="fa-regular fa-trash-can"></i> Delete
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

/**
 * 2. Lost Item Reports (Clean Flat List)
 */
async function loadLostReports() {
  const listEl = document.getElementById("lostReportsGrid");
  if (!listEl) return;

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_lost_reports_for_jso");
    const json = await res.json();

    if (res.ok && json.status === "success" && Array.isArray(json.data)) {
      lostReportsList = json.data;
    } else {
      lostReportsList = [];
    }
    renderLostReports(lostReportsList);
  } catch (err) {
    console.error("Failed to load lost item reports:", err);
  }
}

function renderLostReports(reports) {
  const listEl = document.getElementById("lostReportsGrid");
  if (!listEl) return;

  const allReports = reports || [];
  setText("tabLostCount", allReports.length);

  const filtered = searchQuery
    ? allReports.filter((r) =>
        `${r.item_name || ""} ${r.reported_by_name || ""} ${r.location || ""} ${r.category || ""} ${r.description || ""}`
          .toLowerCase()
          .includes(searchQuery)
      )
    : allReports;

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="lf-empty">${
      searchQuery
        ? "No lost reports match your search."
        : "No lost item reports submitted by students or staff yet."
    }</div>`;
    return;
  }

  listEl.innerHTML = filtered.map((r) => {
    const st = (r.status || "Pending").toLowerCase();
    let statusLabel = "Pending";
    let statusClass = "pending";
    if (st === "matched") {
      statusLabel = "Notified";
      statusClass = "notified";
    } else if (st === "returned" || st === "claimed") {
      statusLabel = "Returned";
      statusClass = "done";
    }

    const isDone = st === "returned" || st === "claimed";
    const formattedDate = r.item_date || (r.created_at ? r.created_at.split(" ")[0] : "--");
    const thumbHtml = r.photo
      ? `<img src="${escapeHtml(r.photo)}" alt="${escapeHtml(r.item_name)}">`
      : `<i class="fa-regular fa-file-lines"></i>`;

    const metaParts = [
      `${r.reported_by_name || "Campus Member"} (${r.reported_by_role || "User"})`,
      r.location || "Campus",
      formattedDate
    ].filter(Boolean);

    const previewText = r.jso_message
      ? `Pickup notice sent: ${r.jso_message}`
      : (r.description || "");

    return `
      <div class="lf-row ${isDone ? "is-closed" : ""}" ${isDone ? "" : `onclick="openReviewLostReport(${r.id})"`}>
        <div class="lf-row-thumb">${thumbHtml}</div>
        <div class="lf-row-main">
          <div class="lf-row-top">
            <span class="lf-row-title">${escapeHtml(r.item_name)}</span>
          </div>
          <div class="lf-row-sub">${escapeHtml(metaParts.join(" · "))}</div>
          ${previewText ? `<div class="lf-row-note">${escapeHtml(previewText)}</div>` : ""}
        </div>
        <div class="lf-row-right">
          <span class="lf-status ${statusClass}">${statusLabel}</span>
          ${isDone
            ? ""
            : `<button type="button" class="lf-action-btn" onclick="event.stopPropagation(); openReviewLostReport(${r.id})">${st === "matched" ? "Update" : "Review"}</button>`
          }
        </div>
      </div>
    `;
  }).join("");
}

window.openReviewLostReport = function(itemId) {
  activeLostReportId = itemId;
  const r = lostReportsList.find((x) => parseInt(x.id, 10) === parseInt(itemId, 10));
  if (!r) return;

  const photoWrap = document.getElementById("lostReportPhotoWrap");
  const photoImg = document.getElementById("lostReportPhotoImg");
  if (photoWrap && photoImg) {
    if (r.photo) {
      photoImg.src = r.photo;
      photoWrap.style.display = "block";
    } else {
      photoWrap.style.display = "none";
      photoImg.src = "";
    }
  }

  setText("lrItemName", r.item_name || "--");
  setText("lrCategory", r.category || "Other");
  setText("lrReporter", `${r.reported_by_name || "Campus Member"} (${r.reported_by_role || "User"})`);
  setText("lrContact", r.reported_by_contact || "Not provided");
  setText("lrLocation", r.location || "--");
  setText("lrDate", r.item_date || (r.created_at ? r.created_at.split(" ")[0] : "--"));
  setText("lrDescription", r.description || "--");

  const msgBox = document.getElementById("lrJsoMessage");
  if (msgBox) {
    msgBox.value = r.jso_message || DEFAULT_FOUND_MESSAGE;
  }

  if (typeof ugOpenModal === "function") {
    ugOpenModal("reviewLostReportModal");
  } else {
    const modal = document.getElementById("reviewLostReportModal");
    if (modal) modal.classList.add("active");
  }
};

/**
 * 3. Ownership Claims (Clean Flat List)
 */
async function loadClaims() {
  const listEl = document.getElementById("claimsGrid");
  if (!listEl) return;

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_lost_found_claims");
    const json = await res.json();

    if (res.ok && json.status === "success" && Array.isArray(json.data)) {
      claimsList = json.data;
    } else {
      claimsList = [];
    }
    renderClaims(claimsList);
  } catch (err) {
    console.error("Failed to load claims:", err);
  }
}

function renderClaims(claims) {
  const listEl = document.getElementById("claimsGrid");
  if (!listEl) return;

  const allClaims = claims || [];
  const pendingCount = allClaims.filter((c) => (c.status || "").toLowerCase() === "pending").length;
  setText("tabClaimsCount", pendingCount);
  setText("statClaims", pendingCount);

  const filtered = searchQuery
    ? allClaims.filter((c) =>
        `${c.item_name || ""} ${c.claimant_name || ""} ${c.claimant_identifier || ""} ${c.claim_notes || ""}`
          .toLowerCase()
          .includes(searchQuery)
      )
    : allClaims;

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="lf-empty">${
      searchQuery
        ? "No ownership claims match your search."
        : "No ownership claims submitted yet."
    }</div>`;
    return;
  }

  listEl.innerHTML = filtered.map((c) => {
    const statusLower = (c.status || "pending").toLowerCase();
    const isPending = statusLower === "pending";
    const statusLabel = isPending ? "Pending" : (statusLower === "approved" ? "Approved" : "Rejected");
    const statusClass = isPending ? "pending" : (statusLower === "approved" ? "done" : "rejected");

    const subLine = [
      c.claimant_name || "Claimant",
      c.claimant_identifier || null,
      c.claimant_phone || null
    ].filter(Boolean).join(" · ");

    return `
      <div class="lf-row ${isPending ? "" : "is-closed"}" ${isPending ? `onclick="reviewClaim(${c.id})"` : ""}>
        <div class="lf-row-thumb"><i class="fa-regular fa-hand"></i></div>
        <div class="lf-row-main">
          <div class="lf-row-top">
            <span class="lf-row-title">${escapeHtml(c.item_name || "Found Item")}</span>
          </div>
          <div class="lf-row-sub">${escapeHtml(subLine)}</div>
          ${c.claim_notes ? `<div class="lf-row-note">${escapeHtml(c.claim_notes)}</div>` : ""}
        </div>
        <div class="lf-row-right">
          <span class="lf-status ${statusClass}">${statusLabel}</span>
          ${isPending
            ? `<button type="button" class="lf-action-btn" onclick="event.stopPropagation(); reviewClaim(${c.id})">Review</button>`
            : ""
          }
        </div>
      </div>
    `;
  }).join("");
}

/**
 * 4. Stats from Database
 */
async function loadStats() {
  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_lost_found_stats&role=jso");
    const json = await res.json();

    if (res.ok && json.status === "success" && json.data) {
      const s = json.data;
      setText("statFeed", s.feed_count ?? 0);
      setText("statLostReports", s.lost_reports_pending ?? 0);
      setText("statClaims", s.pending_claims ?? 0);
      setText("statReturned", s.returned_this_week ?? 0);
    }
  } catch (err) {
    console.error("Failed to load JSO stats:", err);
  }
}

/**
 * 5. Delete a Found item from the public feed
 */
window.deleteFeedItem = async function(itemId, btnEl) {
  const item = feedItems.find((x) => parseInt(x.id, 10) === parseInt(itemId, 10));
  const itemLabel = item ? item.item_name : `Item #${itemId}`;

  if (!confirm(`Delete "${itemLabel}" from the Found Items feed? Any associated claims will also be removed.`)) {
    return;
  }

  let origHtml = "";
  if (btnEl) {
    origHtml = btnEl.innerHTML;
    btnEl.disabled = true;
    btnEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
  }

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=delete_lost_found_item", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: itemId })
    });
    const result = await res.json();

    if (res.ok && result.status === "success") {
      await refreshAllJsoData();
    } else {
      alert(result.message || "Failed to delete item from feed.");
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origHtml;
      }
    }
  } catch (err) {
    console.error("Error deleting Lost & Found item:", err);
    alert("Network error while deleting item. Please try again.");
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = origHtml;
    }
  }
};

/**
 * 6. Open Review Claim Modal
 */
window.reviewClaim = function(claimId) {
  activeClaimId = claimId;
  const c = claimsList.find((x) => parseInt(x.id, 10) === parseInt(claimId, 10));
  if (!c) return;

  setText("claimItem", c.item_name || "--");
  setText("claimName", c.claimant_name || "--");
  setText("claimId", c.claimant_identifier || "--");
  setText("claimNotes", c.claim_notes || "--");

  if (typeof ugOpenModal === "function") {
    ugOpenModal("reviewClaimModal");
  } else {
    const modal = document.getElementById("reviewClaimModal");
    if (modal) modal.classList.add("active");
  }
};

/**
 * 7. Modals & Submission Handlers
 */
function initModalsAndForms() {
  const submitFoundBtn = document.getElementById("submitFoundBtn");
  if (submitFoundBtn) {
    submitFoundBtn.addEventListener("click", async () => {
      const form = document.getElementById("foundForm");
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const itemName = document.getElementById("foundItemName").value.trim();
      const category = (document.getElementById("foundCategory")?.value || "Other").trim();
      const location = document.getElementById("foundLocation").value.trim();
      const description = document.getElementById("foundDescription").value.trim();
      const photoInput = document.getElementById("foundPhoto");

      submitFoundBtn.disabled = true;
      submitFoundBtn.textContent = "Posting...";

      try {
        const formData = new FormData();
        formData.append("item_name", itemName);
        formData.append("category", category);
        formData.append("type", "Found");
        formData.append("location", location);
        formData.append("description", description);
        formData.append("reported_by_name", getActiveJsoOfficerName());
        formData.append("reported_by_role", "JSO");
        formData.append("reported_by_contact", "Marshal Office");
        formData.append("is_public_feed", 1);
        formData.append("status", "Active");

        if (photoInput && photoInput.files && photoInput.files[0]) {
          formData.append("photo", photoInput.files[0]);
        }

        const res = await fetch("/Uniguard/BackEnd/index.php?action=create_lost_found_report", {
          method: "POST",
          body: formData
        });
        const result = await res.json();

        if (res.ok && result.status === "success") {
          alert(`Found item posted: "${itemName}".`);
          form.reset();
          closeModalById("recordFoundModal");
          await refreshAllJsoData();
        } else {
          alert(result.message || "Failed to post found item.");
        }
      } catch (err) {
        console.error("Error posting found item:", err);
        alert("Network error posting found item.");
      } finally {
        submitFoundBtn.disabled = false;
        submitFoundBtn.textContent = "Post Found Item";
      }
    });
  }

  const sendLostMsgBtn = document.getElementById("sendLostFoundMsgBtn");
  if (sendLostMsgBtn) {
    sendLostMsgBtn.addEventListener("click", async () => {
      await submitLostReportResponse("Matched", sendLostMsgBtn, "Notify Owner");
    });
  }

  const markReturnedBtn = document.getElementById("markLostReturnedBtn");
  if (markReturnedBtn) {
    markReturnedBtn.addEventListener("click", async () => {
      if (!confirm("Confirm that the owner has physically collected this item from the Marshal Office?")) return;
      await submitLostReportResponse("Returned", markReturnedBtn, "Mark Returned");
    });
  }

  const approveClaimBtn = document.getElementById("approveClaimBtn");
  if (approveClaimBtn) {
    approveClaimBtn.addEventListener("click", async () => {
      if (!activeClaimId) return;

      approveClaimBtn.disabled = true;
      approveClaimBtn.textContent = "Approving...";

      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=review_lost_found_claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            claim_id: activeClaimId,
            action: "approve",
            remarks: "Ownership verified. Please collect the item physically at the Marshal Office."
          })
        });
        const result = await res.json();

        if (res.ok && result.status === "success") {
          alert(result.message || "Claim approved successfully.");
          closeModalById("reviewClaimModal");
          await refreshAllJsoData();
        } else {
          alert(result.message || "Failed to approve claim.");
        }
      } catch (err) {
        alert("Network error approving claim.");
      } finally {
        approveClaimBtn.disabled = false;
        approveClaimBtn.textContent = "Approve Pickup";
      }
    });
  }

  const rejectClaimBtn = document.getElementById("rejectClaimBtn");
  if (rejectClaimBtn) {
    rejectClaimBtn.addEventListener("click", async () => {
      if (!activeClaimId) return;

      rejectClaimBtn.disabled = true;
      rejectClaimBtn.textContent = "Rejecting...";

      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=review_lost_found_claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            claim_id: activeClaimId,
            action: "reject",
            remarks: "Details provided do not match the item."
          })
        });
        const result = await res.json();

        if (res.ok && result.status === "success") {
          alert(result.message || "Claim rejected.");
          closeModalById("reviewClaimModal");
          await refreshAllJsoData();
        } else {
          alert(result.message || "Failed to reject claim.");
        }
      } catch (err) {
        alert("Network error rejecting claim.");
      } finally {
        rejectClaimBtn.disabled = false;
        rejectClaimBtn.textContent = "Reject";
      }
    });
  }
}

async function submitLostReportResponse(status, btnEl, defaultText) {
  if (!activeLostReportId) return;
  const msgInput = document.getElementById("lrJsoMessage");
  const msg = (msgInput ? msgInput.value.trim() : "") || DEFAULT_FOUND_MESSAGE;

  btnEl.disabled = true;
  btnEl.textContent = "Saving...";

  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=notify_lost_report_owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        item_id: activeLostReportId,
        status: status,
        message: msg,
        officer_name: getActiveJsoOfficerName()
      })
    });
    const result = await res.json();

    if (res.ok && result.status === "success") {
      alert(result.message || "Notification sent to owner.");
      closeModalById("reviewLostReportModal");
      await refreshAllJsoData();
    } else {
      alert(result.message || "Failed to send response.");
    }
  } catch (err) {
    console.error("Failed to send lost report notification:", err);
    alert("Network error sending message.");
  } finally {
    btnEl.disabled = false;
    btnEl.textContent = defaultText;
  }
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.innerText = val;
}

function closeModalById(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("active");
  modal.classList.remove("open");
  if (typeof ugCloseModal === "function") {
    ugCloseModal(modal);
  }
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
