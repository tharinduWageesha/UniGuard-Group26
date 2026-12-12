/**
 * ==========================================================
 * UNIGUARD OIC MY PROFILE CONTROLLER (REAL-TIME DB)
 * Loads real OIC profile data from `oics` table, allows
 * updating only Full Name, Official Email, Contact Phone Number,
 * and Password (verified against the old password).
 * ==========================================================
 */

const OIC_API_BASE = "/Uniguard/BackEnd/index.php";
let currentOicProfile = null;

document.addEventListener("DOMContentLoaded", async () => {
  initProfileClock();
  initProfileTabs();
  initPasswordToggles();
  initDetailsForm();
  initPasswordForm();
  await loadOicProfile();
});

/* ==========================================
   1. LIVE CLOCK & GREETING
   ========================================== */
function initProfileClock() {
  const tick = () => {
    const now = new Date();
    const timeEl = document.getElementById("current-time");
    const dateEl = document.getElementById("current-date");

    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      });
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }).toUpperCase();
    }
  };
  tick();
  setInterval(tick, 1000);
}

/* ==========================================
   2. TAB SWITCHING
   ========================================== */
function initProfileTabs() {
  const tabs = document.querySelectorAll(".profile-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      const target = document.getElementById("tab-" + tab.dataset.tab);
      if (target) target.classList.add("active");
    });
  });
}

/* ==========================================
   3. SHOW/HIDE PASSWORD EYE TOGGLES
   ========================================== */
function initPasswordToggles() {
  document.querySelectorAll(".toggle-pw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.innerHTML = isPassword
        ? '<i class="fa-regular fa-eye-slash"></i>'
        : '<i class="fa-regular fa-eye"></i>';
    });
  });
}

/* ==========================================
   4. NOTIFICATION DROPDOWN HANDLER
   ========================================== */
function initNotifDropdown() {
  const notifBell = document.getElementById("notifBell");
  const notifDropdown = document.getElementById("notifDropdown");
  const notifMarkRead = document.getElementById("notifMarkRead");
  const notifBadge = document.getElementById("notifBadge");

  if (notifBell && notifDropdown) {
    notifBell.addEventListener("click", (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle("open");
    });
    document.addEventListener("click", (e) => {
      if (!notifDropdown.contains(e.target) && !notifBell.contains(e.target)) {
        notifDropdown.classList.remove("open");
      }
    });
  }

  if (notifMarkRead) {
    notifMarkRead.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll("#notifDropdown .notif-item.unread").forEach((item) => {
        item.classList.remove("unread");
      });
      if (notifBadge) notifBadge.style.display = "none";
    });
  }
}

/* ==========================================
   5. LOAD REAL OIC PROFILE FROM DATABASE
   ========================================== */
async function loadOicProfile() {
  try {
    let url = `${OIC_API_BASE}?action=get_profile&role=OIC`;

    let cachedUser = null;
    try {
      const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
      if (raw) cachedUser = JSON.parse(raw);
    } catch (e) {}

    if (cachedUser && isOicRole(cachedUser.role)) {
      if (cachedUser.id) url += `&id=${encodeURIComponent(cachedUser.id)}`;
      else if (cachedUser.email) url += `&email=${encodeURIComponent(cachedUser.email)}`;
    }

    const res = await fetch(url);
    const json = await res.json();

    if (res.ok && json.status === "success" && json.data) {
      currentOicProfile = json.data;
      sessionStorage.setItem("uniguard_user", JSON.stringify(currentOicProfile));
      localStorage.setItem("uniguard_user", JSON.stringify(currentOicProfile));
      renderOicProfile(currentOicProfile);
      return;
    }

    if (cachedUser && isOicRole(cachedUser.role)) {
      currentOicProfile = cachedUser;
      renderOicProfile(currentOicProfile);
    } else {
      showAlert("detailsAlert", "error", json.message || "Could not load OIC profile from database.");
    }
  } catch (err) {
    console.error("Failed to fetch OIC profile:", err);
    showAlert("detailsAlert", "error", "Network error loading profile from database.");
  }
}

function isOicRole(role) {
  const r = String(role || "").toLowerCase().trim();
  return r === "oic" || r === "officer in charge";
}

/* ==========================================
   6. RENDER PROFILE TO DOM
   ========================================== */
function renderOicProfile(user) {
  if (!user) return;

  const fname = (user.fname || "").trim();
  const lname = (user.lname || "").trim();
  const fullName = [fname, lname].filter(Boolean).join(" ") || user.username || "Officer in Charge";
  const badgeId = user.badge_id || (user.id ? `OIC-${user.id}` : "OIC");
  const email = user.email || "";
  const phone = user.phone || (user.meta_data ? user.meta_data.phone : "") || "";
  const nic = user.nic || (user.meta_data ? user.meta_data.nic : "") || "Not Recorded";
  const sector = user.assigned_sector || (user.meta_data ? user.meta_data.assigned_sector : "") || "Main Gate Complex";
  const shift = user.shift_schedule || (user.meta_data ? user.meta_data.shift_schedule : "") || "Day Shift (06:00 AM - 06:00 PM)";
  const reportingCso = user.reporting_cso || (user.meta_data ? user.meta_data.reporting_cso : "") || "Chief Security Officer (CSO)";
  const status = (user.status || "Active").toUpperCase();
  const picUrl = (user.profile_picture || (user.meta_data ? user.meta_data.profile_picture : "") || "").trim();

  const initials = getInitials(fname, lname, fullName);

  // Format date joined
  let dateJoined = "N/A";
  if (user.created_at) {
    const d = new Date(String(user.created_at).replace(" ", "T"));
    if (!isNaN(d.getTime())) {
      dateJoined = d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
    } else {
      dateJoined = user.created_at;
    }
  }

  // Topbar sync
  const welcomeName = document.getElementById("topbar-welcome-name");
  const topbarUserName = document.getElementById("topbar-user-name");
  const topbarUserRole = document.getElementById("topbar-user-role");
  const topbarAvatar = document.getElementById("topbar-avatar");

  if (welcomeName) welcomeName.textContent = fname || fullName.split(" ")[0];
  if (topbarUserName) topbarUserName.textContent = fullName;
  if (topbarUserRole) {
    topbarUserRole.textContent = sector ? `OIC - ${sector.toUpperCase()}` : "OFFICER IN CHARGE";
  }
  if (topbarAvatar) {
    if (picUrl) {
      topbarAvatar.innerHTML = `<img src="${escapeAttr(picUrl)}" alt="Avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
      topbarAvatar.textContent = initials;
    }
  }

  // Left Hero Card
  const heroAvatar = document.getElementById("hero-avatar");
  const heroStatus = document.getElementById("hero-status");
  const heroFullName = document.getElementById("hero-fullname");
  const heroDesignation = document.getElementById("hero-designation");
  const heroEmpId = document.getElementById("hero-empid");

  if (heroAvatar) {
    if (picUrl) {
      heroAvatar.innerHTML = `<img src="${escapeAttr(picUrl)}" alt="${escapeAttr(fullName)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
      heroAvatar.textContent = initials;
    }
  }
  if (heroStatus) {
    heroStatus.textContent = status === "ACTIVE" ? "ON DUTY" : status;
    heroStatus.className = status === "ACTIVE" ? "status-badge active" : "status-badge inactive";
  }
  if (heroFullName) heroFullName.textContent = fullName;
  if (heroDesignation) heroDesignation.textContent = "Officer in Charge (OIC)";
  if (heroEmpId) heroEmpId.textContent = `ID: ${badgeId}`;

  // Details Form Fields
  setVal("oic-fullname", fullName);
  setVal("oic-service-id", badgeId);
  setVal("oic-nic", nic);
  setVal("oic-sector", sector);
  setVal("oic-shift", shift);
  setVal("oic-cso", reportingCso);
  setVal("oic-joined", dateJoined);
  setVal("oic-email", email);
  setVal("oic-phone", phone);
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val ?? "";
}

function getInitials(fname, lname, fallback) {
  const f = (fname || "").trim();
  const l = (lname || "").trim();
  if (f && l) return (f[0] + l[0]).toUpperCase();
  const parts = (fallback || "OI").trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] || "OI").slice(0, 2).toUpperCase();
}

/* ==========================================
   7. PROFILE DETAILS UPDATE FORM
      (Only Full Name, Official Email & Contact Phone Number)
   ========================================== */
function initDetailsForm() {
  const form = document.getElementById("oicDetailsForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSaveDetails");
    const origHtml = btn ? btn.innerHTML : "";

    const fullName = (document.getElementById("oic-fullname")?.value || "").trim();
    const email = (document.getElementById("oic-email")?.value || "").trim();
    const phone = (document.getElementById("oic-phone")?.value || "").trim();

    if (!fullName) {
      showAlert("detailsAlert", "error", "Full Name is required.");
      return;
    }
    if (!email) {
      showAlert("detailsAlert", "error", "Official Email address is required.");
      return;
    }
    if (!phone) {
      showAlert("detailsAlert", "error", "Contact Phone Number is required.");
      return;
    }

    const nameParts = fullName.split(/\s+/);
    const fname = nameParts[0] || "";
    const lname = nameParts.slice(1).join(" ");

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
    }

    try {
      const payload = {
        role: "OIC",
        id: currentOicProfile ? currentOicProfile.id : null,
        fullName: fullName,
        fname: fname,
        lname: lname,
        email: email,
        phone: phone
      };

      const res = await fetch(`${OIC_API_BASE}?action=update_profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (res.ok && result.status === "success") {
        if (result.user) {
          currentOicProfile = Object.assign({}, currentOicProfile || {}, result.user);
        } else if (currentOicProfile) {
          currentOicProfile.fname = fname;
          currentOicProfile.lname = lname;
          currentOicProfile.email = email;
          currentOicProfile.phone = phone;
        }
        sessionStorage.setItem("uniguard_user", JSON.stringify(currentOicProfile));
        localStorage.setItem("uniguard_user", JSON.stringify(currentOicProfile));
        renderOicProfile(currentOicProfile);
        showAlert("detailsAlert", "success", "Profile details saved to database successfully!");
      } else {
        showAlert("detailsAlert", "error", result.message || "Could not update profile details.");
      }
    } catch (err) {
      console.error("Profile update error:", err);
      showAlert("detailsAlert", "error", "Network error while saving profile details.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  });
}

/* ==========================================
   9. CHANGE PASSWORD FORM (VERIFIES OLD PW)
   ========================================== */
function initPasswordForm() {
  const form = document.getElementById("oicPasswordForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!currentPassword) {
      showAlert("passwordAlert", "error", "Please enter your current (old) password.");
      return;
    }
    if (newPassword.length < 8) {
      showAlert("passwordAlert", "error", "New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert("passwordAlert", "error", "New password and confirm password do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      showAlert("passwordAlert", "error", "New password must be different from your current password.");
      return;
    }

    const btn = document.getElementById("btnUpdatePassword");
    const origHtml = btn ? btn.innerHTML : "";
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying & Updating...';
    }

    try {
      const payload = {
        role: "OIC",
        id: currentOicProfile ? currentOicProfile.id : null,
        email: currentOicProfile ? currentOicProfile.email : null,
        currentPassword: currentPassword,
        newPassword: newPassword,
        confirmPassword: confirmPassword
      };

      const res = await fetch(`${OIC_API_BASE}?action=update_profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (res.ok && result.status === "success") {
        showAlert("passwordAlert", "success", result.message || "Password verified and updated successfully!");
        form.reset();
        ["currentPassword", "newPassword", "confirmPassword"].forEach((id) => {
          const inp = document.getElementById(id);
          if (inp) inp.type = "password";
        });
        document.querySelectorAll(".toggle-pw-btn").forEach((b) => {
          b.innerHTML = '<i class="fa-regular fa-eye"></i>';
        });
      } else {
        showAlert("passwordAlert", "error", result.message || "Failed to update password.");
      }
    } catch (err) {
      console.error("Password update error:", err);
      showAlert("passwordAlert", "error", "Network error while updating password.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  });
}

/* ==========================================
   UTILITIES
   ========================================== */
function showAlert(elementId, type, message) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.className = `form-alert ${type}`;
  const icon = type === "success"
    ? '<i class="fa-solid fa-circle-check" style="margin-right:6px;"></i>'
    : '<i class="fa-solid fa-triangle-exclamation" style="margin-right:6px;"></i>';
  el.innerHTML = icon + escapeHtml(message);
  el.style.display = "block";

  if (el._hideTimer) clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => {
    el.style.display = "none";
  }, 6000);
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>'"]/g, (tag) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  }[tag] || tag));
}

function escapeAttr(str) {
  return escapeHtml(str);
}
