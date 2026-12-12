/**
 * OIC CSO Directives - Real-Time Database Client
 * Displays incoming CSO directives, allows acknowledging directives, and polls for real-time updates.
 */

let allDirectives = [];
let knownDirectiveIds = new Set();
let isInitialLoad = true;

document.addEventListener("DOMContentLoaded", () => {
  initClock();
  syncUserSector();
  setupDirectiveSearch();
  fetchDirectives();

  // Real-time polling every 5 seconds for live incoming directives
  setInterval(() => {
    fetchDirectives(false);
  }, 5000);
});

/**
 * Updates topbar live digital clock and greeting
 */
function initClock() {
  updateGreeting();

  function updateClock() {
    updateGreeting();
    const timeElem = document.getElementById("current-time");
    const dateElem = document.getElementById("current-date");

    if (!timeElem || !dateElem) return;

    const now = new Date();
    const hours = now.toLocaleTimeString("en-US", { hour12: true });
    const options = { weekday: "short", month: "short", day: "2-digit", year: "numeric" };
    const dateStr = now.toLocaleDateString("en-US", options).toUpperCase();

    timeElem.innerText = hours;
    dateElem.innerText = dateStr;
  }

  setInterval(updateClock, 1000);
  updateClock();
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

/**
 * Synchronize OIC User profile data across topbar and sector cards
 */
function syncUserSector() {
  try {
    const sessionUser = sessionStorage.getItem("uniguard_user");
    if (!sessionUser) return;
    const u = JSON.parse(sessionUser);

    const fname = (u.fname || '').trim();
    const lname = (u.lname || '').trim();
    const fullName = (fname || lname) ? `${fname} ${lname}`.trim() : (u.name || u.username || 'Officer');
    const firstWord = fname || fullName.split(' ')[0] || 'Officer';

    const welcomeName = document.querySelector(".welcome-name");
    if (welcomeName) welcomeName.textContent = firstWord;

    const topbarName = document.querySelector(".user-profile .user-name");
    if (topbarName) topbarName.textContent = fullName;

    const sector = u.assigned_sector || (u.meta_data ? u.meta_data.assigned_sector : '') || 'UCSC Sector & Computer Labs';
    const sectorElem = document.querySelector(".sector-name");
    if (sectorElem) sectorElem.textContent = sector;

    const roleElem = document.querySelector(".user-profile .user-role");
    if (roleElem) roleElem.textContent = `OIC - ${sector.toUpperCase()}`;

    // Update avatar if present
    const picUrl = u.profile_picture || (u.meta_data ? u.meta_data.profile_picture : null);
    if (picUrl && picUrl.trim() !== '') {
      const avatarImg = document.querySelector(".user-profile img.avatar");
      if (avatarImg) avatarImg.src = picUrl;
    }
  } catch (e) {
    console.error("Error syncing user sector:", e);
  }
}

/**
 * Fetch incoming CSO Directives from backend in real-time
 */
async function fetchDirectives(isManual = false) {
  const refreshBtn = document.getElementById("refreshBtn");
  if (isManual && refreshBtn) {
    refreshBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Refreshing...';
    refreshBtn.disabled = true;
  }

  try {
    let url = '/Uniguard/BackEnd/index.php?action=get_directives';

    // Get current logged in OIC user ID/email from session if available
    const sessionUser = sessionStorage.getItem("uniguard_user");
    if (sessionUser) {
      try {
        const u = JSON.parse(sessionUser);
        if (u.id) {
          url += `&oic_id=${encodeURIComponent(u.id)}`;
        }
        if (u.email) {
          url += `&oic_email=${encodeURIComponent(u.email)}`;
        }
      } catch (e) {}
    }

    const res = await fetch(url);
    if (!res.ok) throw new Error("Network response error");
    const json = await res.json();

    if (json.status === "success" && Array.isArray(json.data)) {
      const newDirectives = json.data;

      // Check for incoming new directives after initial load
      if (!isInitialLoad) {
        let hasNew = false;
        let latestNewTitle = '';
        newDirectives.forEach((d) => {
          if (!knownDirectiveIds.has(String(d.id))) {
            hasNew = true;
            latestNewTitle = d.title;
          }
        });

        if (hasNew) {
          showDirectiveToast(latestNewTitle);
        }
      }

      allDirectives = newDirectives;
      knownDirectiveIds = new Set(newDirectives.map((d) => String(d.id)));
      isInitialLoad = false;

      // Update Active Directives Metric Card
      const activeCountElem = document.getElementById("stat-active-count");
      if (activeCountElem) {
        activeCountElem.textContent = json.active_count !== undefined ? json.active_count : newDirectives.filter(d => d.status === 'Active').length;
      }

      renderDirectivesTable(allDirectives);
    }
  } catch (err) {
    console.error("Failed to load real-time directives:", err);
    if (isManual) {
      alert("Unable to fetch directives. Please verify network and server connection.");
    }
  } finally {
    if (isManual && refreshBtn) {
      refreshBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> Refresh';
      refreshBtn.disabled = false;
    }
  }
}

/**
 * Render directives in table
 */
function renderDirectivesTable(directives) {
  const tbody = document.getElementById("directivesTableBody");
  if (!tbody) return;

  if (!directives || directives.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 36px 20px; color: #94a3b8;">
          <i class="fa-solid fa-clipboard-check" style="font-size: 28px; margin-bottom: 10px; display: block; color: #cbd5e1;"></i>
          <span style="font-size: 14px; font-weight: 600;">No incoming CSO directives found.</span>
          <p style="font-size: 12px; margin-top: 4px; color: #94a3b8;">Directives dispatched by the Chief Security Officer will appear here in real time.</p>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = directives
    .map((d) => {
      // Priority Badge
      const prio = (d.priority || 'Routine').toLowerCase();
      let prioHtml = '';
      if (prio === 'urgent') {
        prioHtml = `<span style="padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; display: inline-flex; align-items: center; gap: 4px;"><i class="fa-solid fa-circle-exclamation"></i>Urgent</span>`;
      } else if (prio === 'high') {
        prioHtml = `<span style="padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #ffedd5; color: #c2410c; border: 1px solid #fed7aa; display: inline-flex; align-items: center; gap: 4px;"><i class="fa-solid fa-triangle-exclamation"></i>High</span>`;
      } else {
        prioHtml = `<span style="padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; display: inline-flex; align-items: center; gap: 4px;"><i class="fa-solid fa-info-circle"></i>Routine</span>`;
      }

      // Status Badge & Action
      const isActive = (d.status || 'Active').toLowerCase() === 'active';
      let statusHtml = '';
      if (isActive) {
        statusHtml = `
          <button type="button" class="btn-ack" onclick="acknowledgeDirective(${d.id})" title="Mark directive as acknowledged" style="padding: 4px 10px; border-radius: 6px; font-size: 11.5px; font-weight: 700; background: #0088ff; color: white; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: background 0.2s;">
            <i class="fa-solid fa-check"></i> Acknowledge
          </button>
        `;
      } else {
        statusHtml = `
          <span style="padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; display: inline-flex; align-items: center; gap: 4px;">
            <i class="fa-solid fa-circle-check"></i> ${escapeHtml(d.status)}
          </span>
        `;
      }

      // Format Date
      let formattedDate = 'Recent';
      if (d.created_at) {
        const dateObj = new Date(d.created_at.replace(/-/g, '/'));
        if (!isNaN(dateObj.getTime())) {
          formattedDate = dateObj.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }) + ', ' + dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        } else {
          formattedDate = d.created_at;
        }
      }

      return `
        <tr data-id="${d.id}">
          <td style="white-space: nowrap;">
            <strong style="color: #0f172a; font-family: monospace; font-size: 12.5px;">${escapeHtml(d.directive_code || ('DIR-' + d.id))}</strong>
          </td>
          <td>${prioHtml}</td>
          <td>
            <div style="font-weight: 700; color: #1e293b; font-size: 13.5px; margin-bottom: 3px;">
              ${escapeHtml(d.title)}
            </div>
            <div style="font-size: 12px; color: #64748b; line-height: 1.45; max-width: 480px;">
              ${escapeHtml(d.details)}
            </div>
            <div style="font-size: 11px; color: #0088ff; margin-top: 4px; font-weight: 600;">
              <i class="fa-solid fa-user-shield" style="margin-right: 4px;"></i> Issued by: ${escapeHtml(d.cso_name || 'Chief Security Officer')}
            </div>
          </td>
          <td style="font-size: 12.5px;">
            <strong style="color: #334155;">${escapeHtml(d.oic_name || 'All Officers')}</strong><br>
            <span style="font-size: 11px; color: #94a3b8;"><i class="fa-solid fa-location-dot" style="margin-right: 3px;"></i>${escapeHtml(d.oic_sector || 'General Sector')}</span>
          </td>
          <td style="white-space: nowrap; font-size: 12px; color: #64748b; font-weight: 600;">
            ${formattedDate}
          </td>
          <td style="white-space: nowrap;">
            ${statusHtml}
          </td>
        </tr>
      `;
    })
    .join("");
}

/**
 * Acknowledge Directive and update status in database
 */
async function acknowledgeDirective(id) {
  try {
    const res = await fetch('/Uniguard/BackEnd/index.php?action=update_directive_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: parseInt(id),
        status: 'Acknowledged'
      })
    });

    const result = await res.json();
    if (result.status === 'success') {
      // Instantly update status in local array
      const target = allDirectives.find((d) => String(d.id) === String(id));
      if (target) target.status = 'Acknowledged';

      renderDirectivesTable(allDirectives);

      // Decrement active count
      const activeCountElem = document.getElementById("stat-active-count");
      if (activeCountElem) {
        activeCountElem.textContent = allDirectives.filter((d) => d.status === 'Active').length;
      }
    } else {
      alert(result.message || 'Failed to update directive status.');
    }
  } catch (err) {
    console.error('Error acknowledging directive:', err);
    alert('Server communication error.');
  }
}

/**
 * Setup Real-time Directive Search Filter
 */
function setupDirectiveSearch() {
  const searchInput = document.getElementById("directiveSearchInput");
  if (!searchInput) return;

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase().trim();
    if (!query) {
      renderDirectivesTable(allDirectives);
      return;
    }

    const filtered = allDirectives.filter((d) => {
      const code = (d.directive_code || '').toLowerCase();
      const title = (d.title || '').toLowerCase();
      const details = (d.details || '').toLowerCase();
      const prio = (d.priority || '').toLowerCase();
      const oic = (d.oic_name || '').toLowerCase();
      const sector = (d.oic_sector || '').toLowerCase();
      const status = (d.status || '').toLowerCase();
      return (
        code.includes(query) ||
        title.includes(query) ||
        details.includes(query) ||
        prio.includes(query) ||
        oic.includes(query) ||
        sector.includes(query) ||
        status.includes(query)
      );
    });

    renderDirectivesTable(filtered);
  });
}

/**
 * Display real-time floating alert when new directive arrives
 */
function showDirectiveToast(title) {
  let toastContainer = document.getElementById("ugDirectiveToastContainer");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "ugDirectiveToastContainer";
    toastContainer.style.position = "fixed";
    toastContainer.style.top = "20px";
    toastContainer.style.right = "20px";
    toastContainer.style.zIndex = "99999";
    toastContainer.style.display = "flex";
    toastContainer.style.flexDirection = "column";
    toastContainer.style.gap = "10px";
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement("div");
  toast.style.background = "#0f172a";
  toast.style.color = "#ffffff";
  toast.style.padding = "12px 18px";
  toast.style.borderRadius = "10px";
  toast.style.boxShadow = "0 10px 25px rgba(0,0,0,0.25)";
  toast.style.display = "flex";
  toast.style.alignItems = "center";
  toast.style.gap = "12px";
  toast.style.fontSize = "13px";
  toast.style.fontWeight = "600";
  toast.style.borderLeft = "4px solid #0088ff";
  toast.style.animation = "slideIn 0.3s ease";

  toast.innerHTML = `
    <i class="fa-solid fa-bell" style="color: #38bdf8; font-size: 16px;"></i>
    <div>
      <div style="font-size: 11px; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.5px;">New CSO Directive Received</div>
      <div style="color: #ffffff; font-weight: 700; margin-top: 2px;">${escapeHtml(title || 'Incoming Security Directive')}</div>
    </div>
  `;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.4s ease";
    setTimeout(() => toast.remove(), 400);
  }, 6000);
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

/* Logout Button Helper */
const logoutBtn = document.querySelector('.sidebar-footer .btn-logout');
if (logoutBtn) {
  logoutBtn.addEventListener('click', function() {
    window.location.href = '../loginPage.html';
  });
}
