/* =====================================================
   UNIGUARD JSO — MY TASKS (REAL-TIME DATABASE)
   Clean flat list for assigned duties & filed incidents.
   ===================================================== */

const MT_PAGE_SIZE = 10;

let taskData = [];
let jsoIncidentsList = [];
let activeTaskId = null;
let taskPage = 1;
let incidentPage = 1;

document.addEventListener("DOMContentLoaded", () => {
  checkJsoAuthentication();
  updateClock();
  setInterval(updateClock, 1000);

  fetchJsoTasks();
  fetchJsoIncidents();
  setupTaskEventListeners();

  // Real-time refresh every 8 seconds
  setInterval(() => {
    fetchJsoTasks(true);
    fetchJsoIncidents(true);
  }, 8000);

  // Close modals on backdrop click
  document.querySelectorAll(".modal-overlay").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.classList.remove("active");
        modal.style.display = "none";
      }
    });
  });

  // Close modals with data-close-modal
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modal = btn.closest(".modal-overlay");
      if (modal) {
        modal.classList.remove("active");
        modal.style.display = "none";
      }
    });
  });
});

/* =====================================================
   1. TABS & QUICK NAVIGATION
   ===================================================== */
window.switchMtTab = function(tabName) {
  document.querySelectorAll(".mt-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-mt-tab") === tabName);
  });
  document.querySelectorAll(".mt-tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `mt-panel-${tabName}`);
  });

  const taskCtrl = document.getElementById("taskControls");
  const incCtrl = document.getElementById("incidentControls");
  if (taskCtrl) taskCtrl.style.display = tabName === "tasks" ? "flex" : "none";
  if (incCtrl) incCtrl.style.display = tabName === "incidents" ? "flex" : "none";
};

window.jumpToTaskFilter = function(statusVal) {
  switchMtTab("tasks");
  const filterSelect = document.getElementById("filterStatus");
  if (filterSelect) filterSelect.value = statusVal;
  taskPage = 1;
  renderTasksList();
};

/* =====================================================
   2. AUTHENTICATION & HEADER SYNC
   ===================================================== */
async function checkJsoAuthentication() {
  try {
    const response = await fetch("/Uniguard/BackEnd/index.php?action=check_auth");
    const data = await response.json();

    if (response.ok && data.authenticated) {
      const user = data.user;
      const jsoName = `${user.fname || ""} ${user.lname || ""}`.trim() || user.username || "Security Officer";

      const welcomeName = document.querySelector(".welcome-name");
      const userName = document.querySelector(".user-name");
      const avatarInitial = document.querySelector(".avatar-initial");

      if (welcomeName) welcomeName.textContent = user.fname || jsoName;
      if (userName) userName.textContent = jsoName;
      if (avatarInitial) avatarInitial.textContent = getInitials(jsoName);

      sessionStorage.setItem("uniguard_user", JSON.stringify(user));
    }
  } catch (e) {
    console.warn("Auth check warning, using active session", e);
  }
}

function getJsoOfficerName() {
  try {
    const sessionUser = sessionStorage.getItem("uniguard_user");
    if (sessionUser) {
      const u = JSON.parse(sessionUser);
      const fn = (u.fname || "").trim();
      const ln = (u.lname || "").trim();
      if (fn || ln) return `${fn} ${ln}`.trim();
      if (u.name) return u.name;
    }
    const topName = document.querySelector(".user-profile .user-name");
    if (topName && topName.textContent.trim()) return topName.textContent.trim();
  } catch (e) {}
  return "Security Officer";
}

function updateClock() {
  updateGreeting();
  const now = new Date();
  const hours = now.toLocaleTimeString("en-US", { hour12: true });
  const options = { weekday: "long", day: "2-digit", month: "short", year: "numeric" };
  const dateStr = now.toLocaleDateString("en-US", options).toUpperCase();

  const timeEl = document.getElementById("current-time");
  const dateEl = document.getElementById("current-date");
  if (timeEl) timeEl.innerText = hours;
  if (dateEl) dateEl.innerText = dateStr;
}

function updateGreeting() {
  const elements = document.querySelectorAll(".welcome-hi");
  if (!elements.length) return;
  const hour = new Date().getHours();
  let greetingText = "Good morning";
  if (hour >= 12 && hour < 17) greetingText = "Good afternoon";
  else if (hour >= 17) greetingText = "Good evening";
  elements.forEach((el) => {
    const hasComma = (el.textContent || "").trim().endsWith(",");
    el.textContent = greetingText + (hasComma ? "," : "");
  });
}

function getInitials(name) {
  if (!name) return "KP";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* =====================================================
   3. FETCH & RENDER ASSIGNED DUTIES
   ===================================================== */
async function fetchJsoTasks(silent = false) {
  try {
    let jsoParam = "";
    const sessionUser = sessionStorage.getItem("uniguard_user");
    if (sessionUser) {
      try {
        const u = JSON.parse(sessionUser);
        if (u.id) jsoParam += `&jso_id=${encodeURIComponent(u.id)}`;
        if (u.badge_id) jsoParam += `&badge_id=${encodeURIComponent(u.badge_id)}`;
      } catch (e) {}
    }

    const response = await fetch(`/Uniguard/BackEnd/index.php?action=get_tasks&status=all${jsoParam}`);
    const result = await response.json();

    if (result.status === "success" && Array.isArray(result.data)) {
      taskData = result.data.map((t) => ({
        id: t.id,
        code: t.task_code || `TSK-${t.id}`,
        title: t.title,
        sector: t.sector,
        priority: (t.priority || "Normal").toLowerCase(),
        deadline: t.deadline,
        created_at: t.created_at || "",
        status: (t.status || "Pending").toLowerCase().replace(" ", "-"),
        instructions: t.instructions || "No special instructions provided.",
        oic_name: t.oic_name || "OIC Officer",
        jso_name: t.jso_name || ""
      }));
      updateStats();
      renderTasksList();
    }
  } catch (err) {
    if (!silent) console.error("Error loading JSO tasks:", err);
  }
}

function updateStats() {
  setElText("statPending", taskData.filter((t) => t.status === "pending").length);
  setElText("statProgress", taskData.filter((t) => t.status === "in-progress").length);
  setElText("statCompleted", taskData.filter((t) => t.status === "completed").length);
  setElText("tabTasksCount", taskData.length);
}

function renderTasksList() {
  const listEl = document.getElementById("taskList");
  const pagerEl = document.getElementById("taskPagination");
  if (!listEl) return;

  const activeFilter = document.getElementById("filterStatus")?.value || "all";
  const searchQuery = (document.getElementById("taskSearch")?.value || "").toLowerCase().trim();

  const filtered = taskData.filter((t) => {
    const matchesStatus = activeFilter === "all" || t.status === activeFilter;
    if (!matchesStatus) return false;
    if (!searchQuery) return true;

    return (
      String(t.id).includes(searchQuery) ||
      String(t.code || "").toLowerCase().includes(searchQuery) ||
      String(t.title || "").toLowerCase().includes(searchQuery) ||
      String(t.sector || "").toLowerCase().includes(searchQuery) ||
      String(t.oic_name || "").toLowerCase().includes(searchQuery) ||
      String(t.deadline || "").toLowerCase().includes(searchQuery) ||
      matchesDateQuery(t.created_at, searchQuery)
    );
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="mt-empty">No assigned duties match your filter.</div>`;
    if (pagerEl) pagerEl.style.display = "none";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / MT_PAGE_SIZE));
  if (taskPage > totalPages) taskPage = totalPages;

  const startIdx = (taskPage - 1) * MT_PAGE_SIZE;
  const slice = filtered.slice(startIdx, startIdx + MT_PAGE_SIZE);

  listEl.innerHTML = slice.map((t) => {
    const dotCls = t.status === "completed" ? "done" : (t.status === "in-progress" ? "progress" : "pending");
    const statusText = t.status === "completed" ? "Completed" : (t.status === "in-progress" ? "In progress" : "Pending");
    const showPrio = t.priority === "high" || t.priority === "urgent" || t.priority === "critical";

    const metaParts = [
      t.sector || "Assigned Post",
      t.deadline ? `Due ${t.deadline}` : null,
      t.oic_name ? `By ${t.oic_name}` : null
    ].filter(Boolean);

    let actionHtml = `<span class="mt-status-text done">Done</span>`;
    if (t.status === "pending") {
      actionHtml = `
        <span class="mt-status-text pending">${statusText}</span>
        <button type="button" class="mt-action-btn primary" onclick="event.stopPropagation(); acceptTask(${t.id})">Accept</button>
      `;
    } else if (t.status === "in-progress") {
      actionHtml = `
        <span class="mt-status-text progress">${statusText}</span>
        <button type="button" class="mt-action-btn complete" onclick="event.stopPropagation(); completeTask(${t.id})">Complete</button>
      `;
    }

    return `
      <div class="mt-row ${t.status === "completed" ? "is-done" : ""}" onclick="viewTaskDetails(${t.id})">
        <span class="mt-dot ${dotCls}"></span>
        <span class="mt-code">${escapeHTML(t.code)}</span>
        <div class="mt-main">
          <div class="mt-row-top">
            <span class="mt-row-title">${escapeHTML(t.title)}</span>
            ${showPrio ? `<span class="mt-prio ${escapeHTML(t.priority)}">&middot; ${priorityLabel(t.priority)}</span>` : ""}
          </div>
          <div class="mt-row-sub">${escapeHTML(metaParts.join(" · "))}</div>
        </div>
        <div class="mt-right">${actionHtml}</div>
      </div>
    `;
  }).join("");

  if (pagerEl) {
    pagerEl.style.display = filtered.length > MT_PAGE_SIZE ? "flex" : "none";
    const endIdx = Math.min(startIdx + MT_PAGE_SIZE, filtered.length);
    setElText("taskPageInfo", `Showing ${startIdx + 1}–${endIdx} of ${filtered.length}`);
    const prevBtn = document.getElementById("taskPrevBtn");
    const nextBtn = document.getElementById("taskNextBtn");
    if (prevBtn) prevBtn.disabled = taskPage <= 1;
    if (nextBtn) nextBtn.disabled = taskPage >= totalPages;
  }
}

/* =====================================================
   4. TASK DETAILS MODAL & STATUS ACTIONS
   ===================================================== */
function viewTaskDetails(id) {
  const task = taskData.find((t) => t.id == id);
  if (!task) return;
  activeTaskId = id;

  setElText("detailTitle", `${task.title} (${task.code})`);
  setElText("detailSector", task.sector || "--");
  setElText("detailPriority", priorityLabel(task.priority));
  setElText("detailDeadline", task.deadline || "--");
  setElText("detailAssignedBy", task.oic_name || "OIC Officer");
  setElText("detailInstructions", task.instructions || "--");

  const acceptBtn = document.getElementById("acceptTaskBtn");
  if (acceptBtn) {
    if (task.status === "pending") {
      acceptBtn.style.display = "inline-flex";
      acceptBtn.textContent = "Accept Task";
    } else if (task.status === "in-progress") {
      acceptBtn.style.display = "inline-flex";
      acceptBtn.textContent = "Mark Completed";
    } else {
      acceptBtn.style.display = "none";
    }
  }

  const modal = document.getElementById("taskDetailsModal");
  if (modal) {
    modal.classList.add("active");
    modal.style.display = "flex";
  }
}

async function acceptTask(id) {
  const targetId = id || activeTaskId;
  if (!targetId) return;

  try {
    const response = await fetch("/Uniguard/BackEnd/index.php?action=update_task_status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: targetId, status: "In Progress" })
    });
    const result = await response.json();
    if (result.status === "success") {
      fetchJsoTasks();
    } else {
      alert(result.message || "Failed to update task.");
    }
  } catch (err) {
    alert("Error connecting to database.");
  }
}

async function completeTask(id) {
  const targetId = id || activeTaskId;
  if (!targetId) return;

  try {
    const response = await fetch("/Uniguard/BackEnd/index.php?action=update_task_status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: targetId, status: "Completed" })
    });
    const result = await response.json();
    if (result.status === "success") {
      fetchJsoTasks();
    } else {
      alert(result.message || "Failed to complete task.");
    }
  } catch (err) {
    alert("Error connecting to database.");
  }
}

/* =====================================================
   5. FETCH & RENDER FILED INCIDENTS
   ===================================================== */
async function fetchJsoIncidents(silent = false) {
  try {
    const officer = getJsoOfficerName();
    const res = await fetch(`/Uniguard/BackEnd/index.php?action=get_incidents&role=jso&officer=${encodeURIComponent(officer)}`);
    const result = await res.json();

    jsoIncidentsList = (result.status === "success" && Array.isArray(result.data)) ? result.data : [];
    setElText("statIncidentsFiled", jsoIncidentsList.length);
    setElText("tabIncidentsCount", jsoIncidentsList.length);
    renderIncidentsList();
  } catch (err) {
    if (!silent) console.error("Error loading JSO incidents:", err);
  }
}

function renderIncidentsList() {
  const listEl = document.getElementById("incidentList");
  const pagerEl = document.getElementById("incidentPagination");
  if (!listEl) return;

  const statusFilter = document.getElementById("filterIncidentStatus")?.value || "all";
  const searchQuery = (document.getElementById("incidentSearch")?.value || "").toLowerCase().trim();

  const filtered = jsoIncidentsList.filter((inc) => {
    let matchesFilter = true;
    if (statusFilter === "pending-review") {
      matchesFilter = (inc.review_status || "").toLowerCase() !== "reviewed";
    } else if (statusFilter === "reviewed") {
      matchesFilter = (inc.review_status || "").toLowerCase() === "reviewed";
    } else if (statusFilter === "critical") {
      matchesFilter = inc.escalated_to_cso == 1 || (inc.severity || "").toLowerCase() === "critical";
    } else if (statusFilter === "resolved") {
      matchesFilter = (inc.status || "").toLowerCase() === "resolved";
    }
    if (!matchesFilter) return false;
    if (!searchQuery) return true;

    return (
      String(inc.id || "").includes(searchQuery) ||
      String(inc.code || "").toLowerCase().includes(searchQuery) ||
      String(inc.type || "").toLowerCase().includes(searchQuery) ||
      String(inc.location || "").toLowerCase().includes(searchQuery) ||
      String(inc.sector || "").toLowerCase().includes(searchQuery) ||
      matchesDateQuery(inc.created_at, searchQuery)
    );
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="mt-empty">No filed incidents match your filter.</div>`;
    if (pagerEl) pagerEl.style.display = "none";
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / MT_PAGE_SIZE));
  if (incidentPage > totalPages) incidentPage = totalPages;

  const startIdx = (incidentPage - 1) * MT_PAGE_SIZE;
  const slice = filtered.slice(startIdx, startIdx + MT_PAGE_SIZE);

  listEl.innerHTML = slice.map((inc) => {
    const isCritical = inc.escalated_to_cso == 1 || (inc.severity || "").toLowerCase() === "critical";
    const isResolved = (inc.status || "").toLowerCase() === "resolved";
    const isReviewed = (inc.review_status || "").toLowerCase() === "reviewed";

    let dotCls = "pending";
    let statusCls = "pending";
    let statusTxt = "Pending";

    if (isCritical) {
      dotCls = "critical";
      statusCls = "critical";
      statusTxt = "Critical";
    } else if (isResolved) {
      dotCls = "done";
      statusCls = "done";
      statusTxt = "Resolved";
    } else if (isReviewed) {
      dotCls = "progress";
      statusCls = "progress";
      statusTxt = "Reviewed";
    }

    let dateStr = inc.created_at || "--";
    if (inc.created_at) {
      const dt = new Date(inc.created_at.replace(/-/g, "/"));
      if (!isNaN(dt.getTime())) {
        dateStr = dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      }
    }

    const subParts = [
      inc.location || inc.sector || "Campus",
      dateStr,
      isReviewed ? "Reviewed by OIC" : "Awaiting OIC"
    ].filter(Boolean);

    return `
      <div class="mt-row" onclick="viewIncidentDetails(${inc.id})">
        <span class="mt-dot ${dotCls}"></span>
        <span class="mt-code">${escapeHTML(inc.code)}</span>
        <div class="mt-main">
          <div class="mt-row-top">
            <span class="mt-row-title">${escapeHTML(inc.type)}</span>
          </div>
          <div class="mt-row-sub">${escapeHTML(subParts.join(" · "))}</div>
        </div>
        <div class="mt-right">
          <span class="mt-status-text ${statusCls}">${statusTxt}</span>
          <button type="button" class="mt-action-btn" onclick="event.stopPropagation(); viewIncidentDetails(${inc.id})">View</button>
        </div>
      </div>
    `;
  }).join("");

  if (pagerEl) {
    pagerEl.style.display = filtered.length > MT_PAGE_SIZE ? "flex" : "none";
    const endIdx = Math.min(startIdx + MT_PAGE_SIZE, filtered.length);
    setElText("incidentPageInfo", `Showing ${startIdx + 1}–${endIdx} of ${filtered.length}`);
    const prevBtn = document.getElementById("incidentPrevBtn");
    const nextBtn = document.getElementById("incidentNextBtn");
    if (prevBtn) prevBtn.disabled = incidentPage <= 1;
    if (nextBtn) nextBtn.disabled = incidentPage >= totalPages;
  }
}

function viewIncidentDetails(id) {
  const inc = jsoIncidentsList.find((i) => i.id == id);
  if (!inc) return;

  setElText("viewIncCode", inc.code || "--");
  setElText("viewIncType", inc.type || "--");
  setElText("viewIncLocation", `${inc.sector || "Campus"} (${inc.location || "--"})`);

  let dateStr = inc.created_at || "--";
  if (inc.created_at) {
    const dt = new Date(inc.created_at.replace(/-/g, "/"));
    if (!isNaN(dt.getTime())) {
      dateStr = dt.toLocaleDateString("en-GB", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
      });
    }
  }
  setElText("viewIncDate", dateStr);

  const isReviewed = (inc.review_status || "").toLowerCase() === "reviewed";
  setElText("viewIncReviewStatus", isReviewed ? "Reviewed by OIC" : "Awaiting OIC Review");

  let stLabel = inc.status || "Pending Action";
  if (inc.escalated_to_cso == 1 || (inc.severity || "").toLowerCase() === "critical") {
    stLabel = "Critical (Escalated to CSO)";
  }
  setElText("viewIncStatus", stLabel);
  setElText("viewIncOic", inc.assigned_oic || "Assigned OIC");
  setElText("viewIncDescription", inc.description || "No details recorded.");

  const dirGroup = document.getElementById("viewIncDirectivesGroup");
  const dirEl = document.getElementById("viewIncDirectives");
  const directivesText = (inc.directives || inc.oic_remarks || "").trim();
  if (dirGroup && dirEl) {
    if (directivesText) {
      dirEl.innerText = directivesText;
      dirGroup.style.display = "block";
    } else {
      dirGroup.style.display = "none";
    }
  }

  const evidenceGroup = document.getElementById("viewIncEvidenceGroup");
  const evidenceGallery = document.getElementById("viewIncEvidenceGallery");
  if (evidenceGroup && evidenceGallery) {
    evidenceGallery.innerHTML = "";
    const list = Array.isArray(inc.evidence)
      ? inc.evidence.filter((url) => url && typeof url === "string" && url.trim().length > 0)
      : (inc.evidence && typeof inc.evidence === "string" ? [inc.evidence] : []);

    if (list.length > 0) {
      list.forEach((imgUrl, idx) => {
        const item = document.createElement("a");
        item.href = imgUrl;
        item.target = "_blank";
        item.innerHTML = `<img src="${escapeHTML(imgUrl)}" alt="Evidence ${idx + 1}" style="width: 100%; height: 75px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1;">`;
        evidenceGallery.appendChild(item);
      });
      evidenceGroup.style.display = "block";
    } else {
      evidenceGroup.style.display = "none";
    }
  }

  const modal = document.getElementById("viewIncidentModal");
  if (modal) {
    modal.classList.add("active");
    modal.style.display = "flex";
  }
}

/* =====================================================
   6. EVENT LISTENERS & FORM SUBMISSION
   ===================================================== */
function setupTaskEventListeners() {
  document.getElementById("filterStatus")?.addEventListener("change", () => {
    taskPage = 1;
    renderTasksList();
  });

  document.getElementById("taskSearch")?.addEventListener("input", () => {
    taskPage = 1;
    renderTasksList();
  });

  document.getElementById("taskPrevBtn")?.addEventListener("click", () => {
    if (taskPage > 1) {
      taskPage--;
      renderTasksList();
    }
  });

  document.getElementById("taskNextBtn")?.addEventListener("click", () => {
    taskPage++;
    renderTasksList();
  });

  document.getElementById("incidentSearch")?.addEventListener("input", () => {
    incidentPage = 1;
    renderIncidentsList();
  });

  document.getElementById("filterIncidentStatus")?.addEventListener("change", () => {
    incidentPage = 1;
    renderIncidentsList();
  });

  document.getElementById("incidentPrevBtn")?.addEventListener("click", () => {
    if (incidentPage > 1) {
      incidentPage--;
      renderIncidentsList();
    }
  });

  document.getElementById("incidentNextBtn")?.addEventListener("click", () => {
    incidentPage++;
    renderIncidentsList();
  });

  // Evidence preview
  const evidenceInput = document.getElementById("incidentEvidence");
  const evidencePreview = document.getElementById("incidentEvidencePreview");
  if (evidenceInput && evidencePreview) {
    evidenceInput.addEventListener("change", () => {
      evidencePreview.innerHTML = "";
      if (evidenceInput.files && evidenceInput.files.length > 0) {
        evidencePreview.style.display = "flex";
        Array.from(evidenceInput.files).forEach((file) => {
          if (file.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onload = (e) => {
              const img = document.createElement("img");
              img.src = e.target.result;
              img.style.width = "64px";
              img.style.height = "64px";
              img.style.objectFit = "cover";
              img.style.borderRadius = "6px";
              img.style.border = "1px solid #cbd5e1";
              evidencePreview.appendChild(img);
            };
            reader.readAsDataURL(file);
          }
        });
      } else {
        evidencePreview.style.display = "none";
      }
    });
  }

  const acceptBtn = document.getElementById("acceptTaskBtn");
  if (acceptBtn) {
    acceptBtn.addEventListener("click", () => {
      const task = taskData.find((t) => t.id == activeTaskId);
      if (task) {
        if (task.status === "pending") acceptTask(activeTaskId);
        else if (task.status === "in-progress") completeTask(activeTaskId);
      }
      const modal = document.getElementById("taskDetailsModal");
      if (modal) {
        modal.classList.remove("active");
        modal.style.display = "none";
      }
    });
  }

  const submitIncidentBtn = document.getElementById("submitIncidentBtn");
  if (submitIncidentBtn) {
    submitIncidentBtn.addEventListener("click", async () => {
      const form = document.getElementById("incidentForm");
      if (form && !form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const type = document.getElementById("incidentType")?.value || "";
      const location = document.getElementById("incidentLocation")?.value || "";
      const description = document.getElementById("incidentDetails")?.value || "";
      const jsoName = getJsoOfficerName();

      submitIncidentBtn.disabled = true;
      submitIncidentBtn.textContent = "Submitting...";

      try {
        const formData = new FormData();
        formData.append("type", type);
        formData.append("location", location);
        formData.append("description", description);
        formData.append("reporting_jso", jsoName);
        formData.append("sector", location);

        const evInput = document.getElementById("incidentEvidence");
        if (evInput && evInput.files && evInput.files.length > 0) {
          for (let i = 0; i < evInput.files.length; i++) {
            formData.append("evidence[]", evInput.files[i]);
          }
        }

        const res = await fetch("/Uniguard/BackEnd/index.php?action=create_incident", {
          method: "POST",
          body: formData
        });
        const result = await res.json();

        if (result.status === "success") {
          const reportModal = document.getElementById("reportIncidentModal");
          if (reportModal) {
            reportModal.classList.remove("active");
            reportModal.style.display = "none";
          }
          if (form) form.reset();
          if (evidencePreview) {
            evidencePreview.innerHTML = "";
            evidencePreview.style.display = "none";
          }
          alert(`Incident report ${result.code || ""} submitted to your OIC.`);
          await fetchJsoIncidents();
          switchMtTab("incidents");
        } else {
          alert("Failed to submit report: " + (result.message || "Unknown error"));
        }
      } catch (err) {
        console.error("Error submitting incident:", err);
        alert("Server communication error. Please try again.");
      } finally {
        submitIncidentBtn.disabled = false;
        submitIncidentBtn.textContent = "Submit Report";
      }
    });
  }
}

/* =====================================================
   7. HELPERS
   ===================================================== */
function matchesDateQuery(rawDateStr, searchQuery) {
  if (!rawDateStr || !searchQuery) return false;
  const raw = String(rawDateStr).toLowerCase().trim();
  if (raw.includes(searchQuery)) return true;
  try {
    const dt = new Date(String(rawDateStr).replace(/-/g, "/"));
    if (!isNaN(dt.getTime())) {
      const gb = dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toLowerCase();
      return gb.includes(searchQuery);
    }
  } catch (e) {}
  return false;
}

function priorityLabel(p) {
  if (!p) return "Normal";
  return p.charAt(0).toUpperCase() + p.slice(1);
}

function setElText(id, val) {
  const el = document.getElementById(id);
  if (el) el.innerText = val;
}

function escapeHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

window.viewTaskDetails = viewTaskDetails;
window.acceptTask = acceptTask;
window.completeTask = completeTask;
window.viewIncidentDetails = viewIncidentDetails;
