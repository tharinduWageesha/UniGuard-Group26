// Profile - Real-time Database Integration (University Management)
let currentUser = null;

document.addEventListener("DOMContentLoaded", async () => {
    // 1. Tab switching
    initTabs();

    // 2. Load live profile from database
    await loadProfileData();

    // 3. Setup Avatar upload
    initAvatarUpload();

    // 4. Setup Form submissions
    setupFormSubmissions();
});

function initTabs() {
    const tabs = document.querySelectorAll(".profile-tab");
    const contents = document.querySelectorAll(".profile-tab-content");

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((t) => t.classList.remove("active"));
            contents.forEach((c) => c.classList.remove("active"));
            tab.classList.add("active");
            const target = document.querySelector(`[data-tab-content="${tab.dataset.tab}"]`);
            if (target) target.classList.add("active");
        });
    });
}

async function loadProfileData() {
    try {
        // Try getting profile from backend
        let url = "/Uniguard/BackEnd/index.php?action=get_profile&role=University+Management";
        if (window.Auth && typeof window.Auth.getCurrentUser === "function") {
            const u = window.Auth.getCurrentUser();
            if (u && u.id) {
                url += `&id=${encodeURIComponent(u.id)}`;
            }
        }

        const res = await fetch(url);
        const result = await res.json();

        if (res.ok && result.status === "success" && result.data) {
            currentUser = result.data;
            sessionStorage.setItem("uniguard_user", JSON.stringify(currentUser));
            populateProfileUI(currentUser);
        } else {
            // Fallback from session cache
            const cached = sessionStorage.getItem("uniguard_user");
            if (cached) {
                currentUser = JSON.parse(cached);
                populateProfileUI(currentUser);
            }
        }
    } catch (err) {
        console.error("Failed to load profile data:", err);
        const cached = sessionStorage.getItem("uniguard_user");
        if (cached) {
            currentUser = JSON.parse(cached);
            populateProfileUI(currentUser);
        }
    }
}

function populateProfileUI(user) {
    if (!user) return;

    const fname = user.fname || "";
    const lname = user.lname || "";
    const fullName = (fname || lname) ? `${fname} ${lname}`.trim() : (user.username || "University Management");
    const department = user.department || (user.meta_data && user.meta_data.department) || "Registrar's Office, University of Colombo";
    const designation = user.designation || (user.meta_data && user.meta_data.designation) || "Management Officer";
    const phone = user.phone || user.office_phone || (user.meta_data && user.meta_data.phone) || "";
    const email = user.email || "";

    // Header & Welcome greeting
    const h3El = document.getElementById("profileHeaderName");
    const pEl = document.getElementById("profileHeaderRole");
    const welcomeName = document.querySelector(".welcome-name");
    const topbarUserName = document.querySelector(".topbar-user .user-name");

    if (h3El) h3El.textContent = fullName;
    if (pEl) pEl.textContent = `${designation} • ${department}`;
    if (welcomeName) welcomeName.textContent = fname || fullName;
    if (topbarUserName) topbarUserName.textContent = fullName;

    // Profile Pictures
    const profilePic = user.profile_picture || (user.meta_data && user.meta_data.profile_picture);
    if (profilePic) {
        const avatarImgs = document.querySelectorAll("#profileAvatarImg, .profile-avatar-wrap img, .topbar-user img");
        avatarImgs.forEach(img => {
            img.src = profilePic;
        });
    }

    // Form Fields
    const pFullName = document.getElementById("pFullName");
    const pStaffId = document.getElementById("pStaffId");
    const pEmail = document.getElementById("pEmail");
    const pContact = document.getElementById("pContact");
    const pDept = document.getElementById("pDept");

    if (pFullName) pFullName.value = fullName;
    if (pStaffId) pStaffId.value = designation;
    if (pEmail) pEmail.value = email;
    if (pContact) pContact.value = phone;
    if (pDept) pDept.value = department;
}

function initAvatarUpload() {
    const avatarWrap = document.getElementById("avatarWrap");
    const fileInput = document.getElementById("avatarFileInput");

    if (!avatarWrap || !fileInput) return;

    avatarWrap.addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate image type & size (5MB max)
        const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
        if (!allowedTypes.includes(file.type)) {
            if (typeof showToast === "function") {
                showToast("Please choose a valid image file (JPG, PNG, or WEBP).", "error");
            } else {
                alert("Please choose a valid image file (JPG, PNG, or WEBP).");
            }
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            if (typeof showToast === "function") {
                showToast("Profile image must be less than 5MB.", "error");
            } else {
                alert("Profile image must be less than 5MB.");
            }
            return;
        }

        // Preview immediately for instant UI feedback
        const reader = new FileReader();
        reader.onload = function (evt) {
            const avatarImgs = document.querySelectorAll("#profileAvatarImg, .profile-avatar-wrap img, .topbar-user img");
            avatarImgs.forEach(img => {
                img.src = evt.target.result;
            });
        };
        reader.readAsDataURL(file);

        // Upload to server
        const formData = new FormData();
        formData.append("profile_picture", file);
        if (currentUser && currentUser.id) {
            formData.append("id", currentUser.id);
        }
        formData.append("role", "University Management");

        try {
            const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
                method: "POST",
                body: formData
            });

            const result = await res.json();
            if (res.ok && result.status === "success") {
                if (typeof showToast === "function") {
                    showToast("Profile picture updated successfully!", "success");
                } else {
                    alert("Profile picture updated successfully!");
                }
                await loadProfileData();
            } else {
                const msg = result.message || "Failed to upload profile picture.";
                if (typeof showToast === "function") showToast(msg, "error");
                else alert(msg);
            }
        } catch (err) {
            console.error("Avatar upload error:", err);
            if (typeof showToast === "function") {
                showToast("Server error while uploading profile picture.", "error");
            } else {
                alert("Server error while uploading profile picture.");
            }
        } finally {
            fileInput.value = "";
        }
    });
}

function setupFormSubmissions() {
    // 1. Personal Information Form
    const personalForm = document.getElementById("personalInfoForm");
    if (personalForm) {
        personalForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const fullNameVal = (document.getElementById("pFullName")?.value || "").trim();
            const designationVal = (document.getElementById("pStaffId")?.value || "").trim();
            const emailVal = (document.getElementById("pEmail")?.value || "").trim();
            const contactVal = (document.getElementById("pContact")?.value || "").trim();
            const deptVal = (document.getElementById("pDept")?.value || "").trim();

            if (!fullNameVal || !emailVal) {
                if (typeof showToast === "function") {
                    showToast("Full Name and Email are required.", "error");
                } else {
                    alert("Full Name and Email are required.");
                }
                return;
            }

            const nameParts = fullNameVal.split(" ");
            const fname = nameParts[0] || "";
            const lname = nameParts.slice(1).join(" ") || "";

            const payload = {
                id: currentUser ? currentUser.id : undefined,
                role: "University Management",
                fname: fname,
                lname: lname,
                email: emailVal,
                phone: contactVal,
                pContact: contactVal,
                designation: designationVal,
                pDesignation: designationVal,
                department: deptVal,
                pDept: deptVal
            };

            try {
                const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const result = await res.json();

                if (res.ok && result.status === "success") {
                    if (typeof showToast === "function") {
                        showToast("Personal details updated successfully!", "success");
                    } else {
                        alert("Personal details updated successfully!");
                    }
                    await loadProfileData();
                } else {
                    const msg = result.message || "Failed to update profile details.";
                    if (typeof showToast === "function") showToast(msg, "error");
                    else alert(msg);
                }
            } catch (err) {
                console.error("Profile update error:", err);
                if (typeof showToast === "function") {
                    showToast("Network error while updating profile.", "error");
                } else {
                    alert("Network error while updating profile.");
                }
            }
        });
    }

    // 2. Change Password Form with Verification
    const securityForm = document.getElementById("securityForm");
    if (securityForm) {
        securityForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const currentPass = (document.getElementById("currentPassword")?.value || "").trim();
            const newPass = (document.getElementById("newPassword")?.value || "").trim();
            const confirmPass = (document.getElementById("confirmPassword")?.value || "").trim();

            if (!currentPass) {
                if (typeof showToast === "function") {
                    showToast("Please enter your current password.", "error");
                } else {
                    alert("Please enter your current password.");
                }
                return;
            }

            if (newPass.length < 8) {
                if (typeof showToast === "function") {
                    showToast("New password must be at least 8 characters long.", "error");
                } else {
                    alert("New password must be at least 8 characters long.");
                }
                return;
            }

            if (newPass !== confirmPass) {
                if (typeof showToast === "function") {
                    showToast("New passwords do not match. Please verify.", "error");
                } else {
                    alert("New passwords do not match. Please verify.");
                }
                return;
            }

            const payload = {
                id: currentUser ? currentUser.id : undefined,
                role: "University Management",
                currentPassword: currentPass,
                newPassword: newPass
            };

            try {
                const res = await fetch("/Uniguard/BackEnd/index.php?action=update_profile", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const result = await res.json();

                if (res.ok && result.status === "success") {
                    if (typeof showToast === "function") {
                        showToast("Password updated successfully!", "success");
                    } else {
                        alert("Password updated successfully!");
                    }
                    securityForm.reset();
                } else {
                    const msg = result.message || "Failed to update password.";
                    if (typeof showToast === "function") showToast(msg, "error");
                    else alert(msg);
                }
            } catch (err) {
                console.error("Password update error:", err);
                if (typeof showToast === "function") {
                    showToast("Network error while changing password.", "error");
                } else {
                    alert("Network error while changing password.");
                }
            }
        });
    }
}
