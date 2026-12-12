// ==========================================
// VISITOR PROFILE - REAL DATABASE INTEGRATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  loadVisitorProfile();
  initFormSubmissions();
  initAvatarUpload();
});

let currentVisitor = null;

/**
 * Tab switching logic
 */
function initTabs() {
  const tabs = document.querySelectorAll(".profile-tab");
  const contents = document.querySelectorAll(".profile-tab-content");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-tab");

      tabs.forEach((t) => t.classList.remove("active"));
      contents.forEach((c) => c.classList.remove("active"));

      tab.classList.add("active");
      const activeContent = document.querySelector(`.profile-tab-content[data-tab-content="${target}"]`);
      if (activeContent) {
        activeContent.classList.add("active");
      }
    });
  });
}

/**
 * Load visitor profile data from database
 */
async function loadVisitorProfile() {
  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_profile&role=visitor");
    const data = await res.json();

    if (res.ok && data.status === "success" && data.data) {
      currentVisitor = data.data;
      populateProfileFields(currentVisitor);
    } else {
      // Fallback: check localStorage or Auth session
      let cached = null;
      try {
        const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
        if (raw) cached = JSON.parse(raw);
      } catch (e) {}

      if (cached) {
        currentVisitor = cached;
        populateProfileFields(cached);
      }
    }
  } catch (err) {
    console.error("Error loading visitor profile:", err);
  }
}

/**
 * Populate input fields and headings with loaded visitor profile
 */
function populateProfileFields(user) {
  if (!user) return;

  const fname = user.fname || "";
  const lname = user.lname || "";
  const fullName = user.full_name || `${fname} ${lname}`.trim() || user.username || "Visitor";
  const email = user.email || "";
  const nic = user.nic || (user.meta_data ? user.meta_data.nic : "") || "";
  const phone = user.contact_phone || user.phone || (user.meta_data ? user.meta_data.phone : "") || "";
  const address = user.address || (user.meta_data ? user.meta_data.address : "") || "";

  // Emergency contact data
  const eName = user.emergency_name || (user.meta_data ? user.meta_data.emergency_name : "") || "";
  const eRelation = (user.emergency_relation || (user.meta_data ? user.meta_data.emergency_relation : "") || "parent").toLowerCase();
  const ePhone = user.emergency_phone || (user.meta_data ? user.meta_data.emergency_phone : "") || "";

  // Headings & Text
  const headingEl = document.getElementById("profileFullNameHeading");
  if (headingEl) headingEl.textContent = fullName;

  const topbarName = document.getElementById("topbarUserName");
  if (topbarName) topbarName.textContent = fullName;

  const topbarGreet = document.getElementById("topbarWelcomeName");
  if (topbarGreet) topbarGreet.textContent = fname || fullName.split(" ")[0];

  const subHeading = document.getElementById("profileSubHeading");
  if (subHeading) {
    let regDateText = "Registered";
    if (user.created_at) {
      try {
        const d = new Date(user.created_at);
        regDateText = `Registered since ${d.toLocaleString("en-US", { month: "short", year: "numeric" })}`;
      } catch (e) {}
    }
    subHeading.innerHTML = `Visitor &middot; ${regDateText}`;
  }

  // Avatar
  const avatar = user.profile_picture || (user.meta_data ? user.meta_data.profile_picture : null) || user.avatar || "https://i.pravatar.cc/160?img=12";
  const profileAvatar = document.getElementById("profileAvatarImg");
  if (profileAvatar) profileAvatar.src = avatar;

  const topbarAvatar = document.getElementById("topbarUserAvatar");
  if (topbarAvatar) topbarAvatar.src = avatar;

  // Personal Info Form
  const fFullName = document.getElementById("pFullName");
  if (fFullName) fFullName.value = fullName;

  const fNic = document.getElementById("pNic");
  if (fNic) fNic.value = nic;

  const fEmail = document.getElementById("pEmail");
  if (fEmail) fEmail.value = email;

  const fContact = document.getElementById("pContact");
  if (fContact) fContact.value = phone;

  const fAddress = document.getElementById("pAddress");
  if (fAddress) fAddress.value = address;

  // Emergency Contact Form
  const feName = document.getElementById("eName");
  if (feName) feName.value = eName;

  const feRelation = document.getElementById("eRelation");
  if (feRelation) {
    for (let opt of feRelation.options) {
      if (opt.value.toLowerCase() === eRelation) {
        opt.selected = true;
        break;
      }
    }
  }

  const fePhone = document.getElementById("ePhone");
  if (fePhone) fePhone.value = ePhone;
}

/**
 * Handle form submissions (Personal Info, Security, Emergency)
 */
function initFormSubmissions() {
  // 1. Personal Information Form
  const personalForm = document.getElementById("personalInfoForm");
  if (personalForm) {
    personalForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const fullName = document.getElementById("pFullName").value.trim();
      const nic = document.getElementById("pNic").value.trim();
      const email = document.getElementById("pEmail").value.trim();
      const contact = document.getElementById("pContact").value.trim();
      const address = document.getElementById("pAddress").value.trim();

      if (!fullName || !nic || !email || !contact) {
        showToast("Please fill in all required fields.", "error");
        return;
      }

      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role: "visitor",
            id: currentVisitor ? currentVisitor.id : null,
            pFullName: fullName,
            pNic: nic,
            pEmail: email,
            pContact: contact,
            pAddress: address
          })
        });

        const data = await res.json();
        if (res.ok && data.status === "success") {
          showToast("Personal information updated successfully!", "success");
          // Update cached user
          syncCachedUser({
            full_name: fullName,
            fname: fullName.split(" ")[0],
            lname: fullName.split(" ").slice(1).join(" "),
            email: email,
            nic: nic,
            contact_phone: contact,
            address: address
          });
          loadVisitorProfile();
        } else {
          showToast(data.message || "Failed to update profile.", "error");
        }
      } catch (err) {
        console.error("Update profile error:", err);
        showToast("Connection error while saving changes.", "error");
      }
    });
  }

  // 2. Security / Password Update Form
  const securityForm = document.getElementById("securityForm");
  if (securityForm) {
    securityForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const currentPassword = document.getElementById("currentPassword").value;
      const newPassword = document.getElementById("newPassword").value;
      const confirmPassword = document.getElementById("confirmPassword").value;

      if (!currentPassword) {
        showToast("Please enter your current password.", "error");
        return;
      }

      if (!newPassword || newPassword.length < 8) {
        showToast("New password must be at least 8 characters long.", "error");
        return;
      }

      if (newPassword !== confirmPassword) {
        showToast("New passwords do not match.", "error");
        return;
      }

      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role: "visitor",
            id: currentVisitor ? currentVisitor.id : null,
            currentPassword: currentPassword,
            newPassword: newPassword
          })
        });

        const data = await res.json();
        if (res.ok && data.status === "success") {
          showToast("Password updated successfully!", "success");
          securityForm.reset();
        } else {
          showToast(data.message || "Failed to update password. Verify your current password.", "error");
        }
      } catch (err) {
        console.error("Update password error:", err);
        showToast("Connection error while updating password.", "error");
      }
    });
  }

  // 3. Emergency Contact Form
  const emergencyForm = document.getElementById("emergencyForm");
  if (emergencyForm) {
    emergencyForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const eName = document.getElementById("eName").value.trim();
      const eRelation = document.getElementById("eRelation").value;
      const ePhone = document.getElementById("ePhone").value.trim();

      if (!eName || !ePhone) {
        showToast("Please provide both an emergency contact name and phone number.", "error");
        return;
      }

      try {
        const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role: "visitor",
            id: currentVisitor ? currentVisitor.id : null,
            eName: eName,
            eRelation: eRelation,
            ePhone: ePhone
          })
        });

        const data = await res.json();
        if (res.ok && data.status === "success") {
          showToast("Emergency contact details saved successfully!", "success");
          syncCachedUser({
            emergency_name: eName,
            emergency_relation: eRelation,
            emergency_phone: ePhone
          });
          loadVisitorProfile();
        } else {
          showToast(data.message || "Failed to save emergency contact.", "error");
        }
      } catch (err) {
        console.error("Update emergency contact error:", err);
        showToast("Connection error while saving emergency contact.", "error");
      }
    });
  }
}

/**
 * Avatar image upload (supports FormData multipart upload and Base64 fallback)
 */
function initAvatarUpload() {
  const editBtn = document.getElementById("btnEditAvatar");
  const avatarImg = document.getElementById("profileAvatarImg");
  const fileInput = document.getElementById("avatarFileInput");

  if (!fileInput) return;

  const triggerUpload = () => fileInput.click();
  if (editBtn) editBtn.addEventListener("click", triggerUpload);
  if (avatarImg) {
    avatarImg.style.cursor = "pointer";
    avatarImg.title = "Click to change profile picture";
    avatarImg.addEventListener("click", triggerUpload);
  }

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file (PNG, JPG, JPEG, WEBP).", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("Image file size should not exceed 5MB.", "error");
      return;
    }

    // 1. Immediate local preview
    const previewUrl = URL.createObjectURL(file);
    const previewImg = document.getElementById("profileAvatarImg");
    if (previewImg) previewImg.src = previewUrl;

    const topbarAvatar = document.getElementById("topbarUserAvatar");
    if (topbarAvatar) topbarAvatar.src = previewUrl;

    // 2. Upload via FormData (native file upload)
    const formData = new FormData();
    formData.append("role", "visitor");
    if (currentVisitor && currentVisitor.id) {
      formData.append("id", currentVisitor.id);
    }
    formData.append("profile_picture", file);

    try {
      showToast("Saving profile picture...", "info");
      const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
        method: "POST",
        body: formData
      });

      const data = await res.json();
      if (res.ok && data.status === "success") {
        const savedUrl = data.profile_picture || (data.user && data.user.profile_picture) || previewUrl;
        if (previewImg) previewImg.src = savedUrl;
        if (topbarAvatar) topbarAvatar.src = savedUrl;
        showToast("Profile picture saved successfully!", "success");
        syncCachedUser({ profile_picture: savedUrl });
        loadVisitorProfile();
      } else {
        // Fallback: Try base64 upload
        uploadBase64Fallback(file);
      }
    } catch (err) {
      console.warn("FormData upload error, attempting base64 fallback:", err);
      uploadBase64Fallback(file);
    }
  });
}

function uploadBase64Fallback(file) {
  const reader = new FileReader();
  reader.onload = async (e) => {
    const base64Data = e.target.result;
    try {
      const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "visitor",
          id: currentVisitor ? currentVisitor.id : null,
          profile_picture: base64Data,
          profile_picture_base64: base64Data
        })
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        const savedUrl = data.profile_picture || base64Data;
        const previewImg = document.getElementById("profileAvatarImg");
        if (previewImg) previewImg.src = savedUrl;
        const topbarAvatar = document.getElementById("topbarUserAvatar");
        if (topbarAvatar) topbarAvatar.src = savedUrl;
        showToast("Profile picture saved successfully!", "success");
        syncCachedUser({ profile_picture: savedUrl });
        loadVisitorProfile();
      } else {
        showToast(data.message || "Failed to update profile photo on server.", "error");
      }
    } catch (err) {
      console.error("Base64 upload error:", err);
      showToast("Error uploading profile photo.", "error");
    }
  };
  reader.readAsDataURL(file);
}

/**
 * Sync updated attributes into browser storage
 */
function syncCachedUser(updates) {
  try {
    ["uniguard_user"].forEach((k) => {
      const raw = sessionStorage.getItem(k) || localStorage.getItem(k);
      if (raw) {
        const u = Object.assign({}, JSON.parse(raw), updates);
        sessionStorage.setItem(k, JSON.stringify(u));
        localStorage.setItem(k, JSON.stringify(u));
      }
    });
  } catch (e) {}
}

/**
 * Simple Toast Notification
 */
function showToast(message, type = "info") {
  // If window.showToast or base toast exists
  const existing = document.querySelector(".uniguard-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `uniguard-toast toast-${type}`;
  toast.style.position = "fixed";
  toast.style.bottom = "24px";
  toast.style.right = "24px";
  toast.style.zIndex = "9999";
  toast.style.padding = "12px 20px";
  toast.style.borderRadius = "8px";
  toast.style.fontWeight = "600";
  toast.style.fontSize = "14px";
  toast.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
  toast.style.display = "flex";
  toast.style.alignItems = "center";
  toast.style.gap = "8px";
  toast.style.transition = "all 0.3s ease";

  if (type === "success") {
    toast.style.background = "#10b981";
    toast.style.color = "#ffffff";
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M20 6 9 17l-5-5"/></svg> ${message}`;
  } else if (type === "error") {
    toast.style.background = "#ef4444";
    toast.style.color = "#ffffff";
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg> ${message}`;
  } else {
    toast.style.background = "#2563eb";
    toast.style.color = "#ffffff";
    toast.innerHTML = `<span>ℹ️</span> ${message}`;
  }

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
