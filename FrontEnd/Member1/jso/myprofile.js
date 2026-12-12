/**
 * ==========================================================
 * UNIGUARD JSO MY PROFILE CONTROLLER (REAL-TIME DB)
 * Loads real JSO profile data from `jsos` table, supports
 * profile picture upload, contact detail updates, and
 * secure password updates verified against the old password.
 * ==========================================================
 */

const JSO_API_BASE = "/Uniguard/BackEnd/index.php";
let currentJsoProfile = null;

document.addEventListener("DOMContentLoaded", async () => {
  initProfileClock();
  initProfileTabs();
  initPasswordToggles();
  initAvatarUpload();
  initDetailsForm();
  initPasswordForm();
  await loadJsoProfile();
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
   4. LOAD REAL JSO PROFILE FROM DATABASE
   ========================================== */
async function loadJsoProfile() {
  try {
    let url = `${JSO_API_BASE}?action=get_profile&role=JSO`;

    // Check active auth session / cached user — only pass ID if role is JSO
    let cachedUser = null;
    try {
      const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
      if (raw) cachedUser = JSON.parse(raw);
    } catch (e) {}

    if (cachedUser && isJsoRole(cachedUser.role)) {
      if (cachedUser.id) url += `&id=${encodeURIComponent(cachedUser.id)}`;
      else if (cachedUser.email) url += `&email=${encodeURIComponent(cachedUser.email)}`;
    }

    const res = await fetch(url);
    const json = await res.json();

    if (res.ok && json.status === "success" && json.data) {
      currentJsoProfile = json.data;
      sessionStorage.setItem("uniguard_user", JSON.stringify(currentJsoProfile));
      localStorage.setItem("uniguard_user", JSON.stringify(currentJsoProfile));
      renderJsoProfile(currentJsoProfile);
      return;
    }

    if (cachedUser && isJsoRole(cachedUser.role)) {
      currentJsoProfile = cachedUser;
      renderJsoProfile(currentJsoProfile);
    } else {
      showAlert("detailsAlert", "error", json.message || "Could not load officer profile from database.");
    }
  } catch (err) {
    console.error("Failed to fetch JSO profile:", err);
    showAlert("detailsAlert", "error", "Network error loading profile from database.");
  }
}

function isJsoRole(role) {
  const r = String(role || "").toLowerCase().trim();
  return r === "jso" || r === "junior security officer" || r === "security officer";
}

/* ==========================================
   5. RENDER PROFILE TO DOM
   ========================================== */
function renderJsoProfile(user) {
  if (!user) return;

  const fname = (user.fname || "").trim();
  const lname = (user.lname || "").trim();
  const fullName = [fname, lname].filter(Boolean).join(" ") || user.username || "Junior Security Officer";
  const badgeId = user.badge_id || (user.id ? `JSO-${user.id}` : "JSO");
  const email = user.email || "";
  const phone = user.phone || (user.meta_data ? user.meta_data.phone : "") || "";
  const nic = user.nic || (user.meta_data ? user.meta_data.nic : "") || "Not Recorded";
  const sector = user.assigned_sector || (user.meta_data ? user.meta_data.assigned_sector : "") || "Unassigned Sector";
  const reportingOic = user.reporting_oic || user.supervisor_oic || "Assigned Sector OIC";
  const status = (user.status || "Active").toUpperCase();
  const picUrl = (user.profile_picture || (user.meta_data ? user.meta_data.profile_picture : "") || "").trim();

  const initials = getInitials(fname, lname, fullName);

  // Format date joined
  let dateJoined = "N/A";
  if (user.created_at) {
    const d = new Date(user.created_at.replace(" ", "T"));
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
    topbarUserRole.textContent = sector && sector !== "Unassigned Sector"
      ? `JSO - ${sector.toUpperCase()}`
      : "JUNIOR SECURITY OFFICER";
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
  if (heroDesignation) heroDesignation.textContent = "Junior Security Officer (JSO)";
  if (heroEmpId) heroEmpId.textContent = `ID: ${badgeId}`;

  // Details Form Fields
  setVal("jso-fullname", fullName);
  setVal("jso-service-id", badgeId);
  setVal("jso-nic", nic);
  setVal("jso-email", email);
  setVal("jso-phone", phone);
  setVal("jso-sector", sector);
  setVal("jso-oic", reportingOic);
  setVal("jso-joined", dateJoined);
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val ?? "";
}

function getInitials(fname, lname, fallback) {
  const f = (fname || "").trim();
  const l = (lname || "").trim();
  if (f && l) return (f[0] + l[0]).toUpperCase();
  const parts = (fallback || "JS").trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] || "JS").slice(0, 2).toUpperCase();
}

/* ==========================================
   6. PROFILE PICTURE UPLOAD
   ========================================== */
function initAvatarUpload() {
  const trigger = document.getElementById("avatarUploadTrigger");
  const fileInput = document.getElementById("avatarFileInput");
  if (!trigger || !fileInput) return;

  trigger.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type)) {
      showAlert("detailsAlert", "error", "Please select a valid image (JPG, PNG, WEBP, or GIF).");
      fileInput.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showAlert("detailsAlert", "error", "Profile picture must be smaller than 5MB.");
      fileInput.value = "";
      return;
    }

    // Immediate preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const heroAvatar = document.getElementById("hero-avatar");
      const topbarAvatar = document.getElementById("topbar-avatar");
      if (heroAvatar) {
        heroAvatar.innerHTML = `<img src="${e.target.result}" alt="Preview" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
      }
      if (topbarAvatar) {
        topbarAvatar.innerHTML = `<img src="${e.target.result}" alt="Preview" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
      }
    };
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append("action", "update_profile");
      formData.append("role", "JSO");
      if (currentJsoProfile && currentJsoProfile.id) {
        formData.append("id", currentJsoProfile.id);
      }
      formData.append("profile_picture", file);

      const res = await fetch(`${JSO_API_BASE}?action=update_profile`, {
        method: "POST",
        body: formData
      });
      const result = await res.json();

      if (res.ok && result.status === "success") {
        if (result.user) {
          currentJsoProfile = Object.assign({}, currentJsoProfile || {}, result.user);
        } else if (currentJsoProfile && result.profile_picture) {
          currentJsoProfile.profile_picture = result.profile_picture;
        }
        sessionStorage.setItem("uniguard_user", JSON.stringify(currentJsoProfile));
        localStorage.setItem("uniguard_user", JSON.stringify(currentJsoProfile));
        renderJsoProfile(currentJsoProfile);
        showAlert("detailsAlert", "success", "Profile picture updated successfully!");
      } else {
        showAlert("detailsAlert", "error", result.message || "Failed to upload profile picture.");
        if (currentJsoProfile) renderJsoProfile(currentJsoProfile);
      }
    } catch (err) {
      console.error("Avatar upload error:", err);
      showAlert("detailsAlert", "error", "Network error uploading profile picture.");
    } finally {
      fileInput.value = "";
    }
  });
}

/* ==========================================
   7. CONTACT DETAILS UPDATE FORM
   ========================================== */
function initDetailsForm() {
  const form = document.getElementById("jsoDetailsForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSaveDetails");
    const origHtml = btn ? btn.innerHTML : "";

    const email = (document.getElementById("jso-email")?.value || "").trim();
    const phone = (document.getElementById("jso-phone")?.value || "").trim();

    if (!email) {
      showAlert("detailsAlert", "error", "Official email address is required.");
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
    }

    try {
      const payload = {
        role: "JSO",
        id: currentJsoProfile ? currentJsoProfile.id : null,
        email: email,
        phone: phone
      };

      const res = await fetch(`${JSO_API_BASE}?action=update_profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (res.ok && result.status === "success") {
        if (result.user) {
          currentJsoProfile = Object.assign({}, currentJsoProfile || {}, result.user);
        } else if (currentJsoProfile) {
          currentJsoProfile.email = email;
          currentJsoProfile.phone = phone;
        }
        sessionStorage.setItem("uniguard_user", JSON.stringify(currentJsoProfile));
        localStorage.setItem("uniguard_user", JSON.stringify(currentJsoProfile));
        renderJsoProfile(currentJsoProfile);
        showAlert("detailsAlert", "success", "Contact details saved to database successfully!");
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
   8. CHANGE PASSWORD FORM (VERIFIES OLD PW)
   ========================================== */
function initPasswordForm() {
  const form = document.getElementById("jsoPasswordForm");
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
        role: "JSO",
        id: currentJsoProfile ? currentJsoProfile.id : null,
        email: currentJsoProfile ? currentJsoProfile.email : null,
        currentPassword: currentPassword,
        newPassword: newPassword,
        confirmPassword: confirmPassword
      };

      const res = await fetch(`${JSO_API_BASE}?action=update_profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (res.ok && result.status === "success") {
        showAlert("passwordAlert", "success", result.message || "Password verified and updated successfully!");
        form.reset();
        // Reset password visibility back to hidden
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
