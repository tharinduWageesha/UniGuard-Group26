// ==========================================
// VISITOR REGISTRATION - FORM VALIDATION & AUTOFILL
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("registerVisitorForm");

  // Form input elements
  const fields = {
    fullName: document.getElementById("fullName"),
    nic: document.getElementById("nic"),
    contact: document.getElementById("contact"),
    email: document.getElementById("email"),
    purpose: document.getElementById("purpose"),
    hostDept: document.getElementById("hostDept"),
    visitDate: document.getElementById("visitDate"),
    visitTime: document.getElementById("visitTime"),
    vehicleNo: document.getElementById("vehicleNo"),
    notes: document.getElementById("notes")
  };

  // 1. Validation Rules
  const Validators = {
    fullName(value) {
      if (!value || !value.trim()) {
        return "Full name is required.";
      }
      const val = value.trim();
      if (val.length < 3) {
        return "Full name must be at least 3 characters long.";
      }
      if (!/^[a-zA-Z\s\.\-']+$/.test(val)) {
        return "Full name can only contain letters, spaces, dots, and hyphens.";
      }
      return null;
    },

    nic(value) {
      if (!value || !value.trim()) {
        return "NIC or Passport number is required.";
      }
      const val = value.trim();
      const oldNicRegex = /^[0-9]{9}[vVxX]$/;
      const newNicRegex = /^[0-9]{12}$/;
      const passportRegex = /^[a-zA-Z]{1,2}[0-9]{6,9}$/;

      if (!oldNicRegex.test(val) && !newNicRegex.test(val) && !passportRegex.test(val)) {
        return "Please enter a valid NIC (9 digits+V/X or 12 digits) or Passport number.";
      }
      return null;
    },

    contact(value) {
      if (!value || !value.trim()) {
        return "A valid contact number is required.";
      }
      // Remove spaces, hyphens, and brackets for evaluation
      const cleanPhone = value.replace(/[\s\-\(\)]/g, "");
      const slPhoneRegex = /^(?:\+94|0)[0-9]{9}$/;
      if (!slPhoneRegex.test(cleanPhone)) {
        return "Please enter a valid 10-digit phone number (e.g. 077 123 4567).";
      }
      return null;
    },

    email(value) {
      if (!value || !value.trim()) {
        return "A valid email address is required.";
      }
      const val = value.trim();
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(val)) {
        return "Please enter a valid email address (e.g., name@example.com).";
      }
      return null;
    },

    purpose(value) {
      if (!value || !value.trim()) {
        return "Please select a purpose of visit.";
      }
      return null;
    },

    hostDept(value) {
      if (!value || !value.trim()) {
        return "Please select a department to visit.";
      }
      return null;
    },

    visitDate(value) {
      if (!value || !value.trim()) {
        return "Please choose a visit date.";
      }
      const selected = new Date(value + "T00:00:00");
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (isNaN(selected.getTime())) {
        return "Please choose a valid visit date.";
      }
      if (selected < today) {
        return "Visit date cannot be in the past.";
      }
      return null;
    },

    visitTime(value) {
      if (!value || !value.trim()) {
        return "Please choose a visit time.";
      }

      // If visit date is today, check if time has already passed
      const dateVal = fields.visitDate?.value;
      if (dateVal) {
        const today = new Date();
        const todayStr = today.toISOString().split("T")[0];
        if (dateVal === todayStr) {
          const parts = value.split(":").map(Number);
          if (parts.length >= 2) {
            const [hours, minutes] = parts;
            const currentHours = today.getHours();
            const currentMinutes = today.getMinutes();

            if (hours < currentHours || (hours === currentHours && minutes < currentMinutes)) {
              return "Visit time cannot be earlier than the current time today.";
            }
          }
        }
      }
      return null;
    },

    vehicleNo(value) {
      if (!value || !value.trim()) {
        return null; // Optional
      }
      const val = value.trim();
      // Allow letters, numbers, hyphens, and spaces between 3 and 15 chars
      if (!/^[a-zA-Z0-9\s\-]{3,15}$/.test(val)) {
        return "Please enter a valid vehicle plate (e.g., WP CAB-1234).";
      }
      return null;
    },

    notes(value) {
      if (!value) return null; // Optional
      if (value.length > 500) {
        return "Additional notes cannot exceed 500 characters.";
      }
      return null;
    }
  };

  /**
   * Validate a specific field and update its UI error state
   * @param {string} fieldName 
   * @returns {boolean} isValid
   */
  function validateField(fieldName) {
    const input = fields[fieldName];
    if (!input || !Validators[fieldName]) return true;

    const group = input.closest(".form-group");
    const errorSpan = group?.querySelector(".field-error");
    const errorMsg = Validators[fieldName](input.value);

    if (errorMsg) {
      if (group) group.classList.add("invalid");
      if (errorSpan) {
        errorSpan.textContent = errorMsg;
        errorSpan.style.display = "block";
      }
      return false;
    } else {
      if (group) group.classList.remove("invalid");
      if (errorSpan) {
        errorSpan.style.display = "none";
      }
      return true;
    }
  }

  /**
   * Validate all form fields
   * @returns {{isValid: boolean, firstInvalidField: HTMLElement|null}}
   */
  function validateAllFields() {
    let isValid = true;
    let firstInvalidField = null;

    const fieldOrder = [
      "fullName",
      "nic",
      "contact",
      "email",
      "purpose",
      "hostDept",
      "visitDate",
      "visitTime",
      "vehicleNo",
      "notes"
    ];

    fieldOrder.forEach((name) => {
      const fieldValid = validateField(name);
      if (!fieldValid) {
        isValid = false;
        if (!firstInvalidField && fields[name]) {
          firstInvalidField = fields[name];
        }
      }
    });

    return { isValid, firstInvalidField };
  }

  // 2. Real-time Event Listeners
  Object.keys(fields).forEach((name) => {
    const el = fields[name];
    if (!el) return;

    // Validate on blur (user finishes typing and leaves field)
    el.addEventListener("blur", () => {
      validateField(name);
    });

    // On input / change: clear error immediately once corrected
    const eventName = el.tagName === "SELECT" || el.type === "date" || el.type === "time" ? "change" : "input";
    el.addEventListener(eventName, () => {
      const group = el.closest(".form-group");
      if (group && group.classList.contains("invalid")) {
        validateField(name);
      }
      // If date changes, re-validate time as well
      if (name === "visitDate") {
        validateField("visitTime");
      }
    });
  });

  // 3. Auto-fill profile details from database
  await autofillVisitorProfile();

  // 4. Handle Reset Form
  if (form) {
    form.addEventListener("reset", () => {
      // Clear all error states
      Object.keys(fields).forEach((name) => {
        const group = fields[name]?.closest(".form-group");
        if (group) group.classList.remove("invalid");
        const span = group?.querySelector(".field-error");
        if (span) span.style.display = "none";
      });
      setTimeout(autofillVisitorProfile, 50);
    });
  }

  // 5. Handle Form Submission
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const { isValid, firstInvalidField } = validateAllFields();

      if (!isValid) {
        if (typeof showToast === "function") {
          showToast("Please correct the highlighted fields before submitting.", "error");
        } else {
          alert("Please correct the highlighted fields before submitting.");
        }

        if (firstInvalidField) {
          firstInvalidField.scrollIntoView({ behavior: "smooth", block: "center" });
          firstInvalidField.focus();
        }
        return;
      }

      // Gather validated payload
      const fullName = (fields.fullName?.value || "").trim();
      const nic = (fields.nic?.value || "").trim().toUpperCase();
      const contact = (fields.contact?.value || "").trim();
      const email = (fields.email?.value || "").trim().toLowerCase();
      const purpose = fields.purpose?.value || "";
      const hostDept = fields.hostDept?.value || "";
      const visitDate = fields.visitDate?.value || "";
      const visitTime = fields.visitTime?.value || "";
      const vehicleNo = (fields.vehicleNo?.value || "").trim().toUpperCase();
      const notes = (fields.notes?.value || "").trim();

      let currentUserId = null;
      if (window.Auth && typeof window.Auth.getCurrentUser === "function") {
        const u = window.Auth.getCurrentUser();
        if (u && u.id) currentUserId = u.id;
      }

      const submitBtn = form.querySelector("button[type='submit']");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Submitting...`;
      }

      const payload = {
        fullName,
        nic,
        contact,
        email,
        purpose,
        hostDept,
        visitDate,
        visitTime,
        vehicleNo,
        notes,
        user_id: currentUserId
      };

      try {
        const response = await fetch("/Uniguard/BackEnd/index.php?action=create_visitor_request", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.ok && data.status === "success") {
          const successMsg = `Visitor Request Submitted! Ref: ${data.ref_no || "Success"}. Redirecting to status...`;
          if (typeof showToast === "function") {
            showToast(successMsg, "success");
          } else {
            alert(successMsg);
          }
          form.reset();
          setTimeout(() => {
            window.location.href = "../approvalStatus/approvalStatus.html";
          }, 1500);
        } else {
          const errorMsg = data.message || "Failed to submit visitor request.";
          if (typeof showToast === "function") {
            showToast(errorMsg, "error");
          } else {
            alert(errorMsg);
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M20 6 9 17l-5-5"/></svg>Submit Request`;
          }
        }
      } catch (err) {
        console.error("Submission error:", err);
        if (typeof showToast === "function") {
          showToast("Server connection error. Please try again.", "error");
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M20 6 9 17l-5-5"/></svg>Submit Request`;
        }
      }
    });
  }
});

/**
 * Fetch and autofill current visitor profile details into form
 */
async function autofillVisitorProfile() {
  let profile = null;

  // 1. Try fetching live profile from database
  try {
    const res = await fetch("/Uniguard/BackEnd/index.php?action=get_profile&role=visitor");
    const data = await res.json();
    if (res.ok && data.status === "success" && data.data) {
      profile = data.data;
    }
  } catch (err) {
    console.warn("Could not fetch live visitor profile from API:", err);
  }

  // 2. Fallback to cached Auth / Session storage if needed
  if (!profile && window.Auth) {
    profile = window.Auth.getCurrentUser();
    if (!profile && typeof window.Auth.checkAuth === "function") {
      profile = await window.Auth.checkAuth();
    }
  }

  if (!profile) {
    try {
      const raw = sessionStorage.getItem("uniguard_user") || localStorage.getItem("uniguard_user");
      if (raw) profile = JSON.parse(raw);
    } catch (e) {}
  }

  // 3. Populate form fields
  if (profile) {
    const fullNameEl = document.getElementById("fullName");
    const emailEl = document.getElementById("email");
    const contactEl = document.getElementById("contact");
    const nicEl = document.getElementById("nic");
    const vehicleEl = document.getElementById("vehicleNo");

    const fname = profile.fname || "";
    const lname = profile.lname || "";
    const fullName = profile.full_name || [fname, lname].filter(Boolean).join(" ") || profile.name || profile.username || "";
    const email = profile.email || "";
    const nic = profile.nic || profile.nic_passport || (profile.meta_data ? (profile.meta_data.nic || profile.meta_data.nic_passport) : "") || "";
    const phone = profile.contact_phone || profile.phone || (profile.meta_data ? (profile.meta_data.contact_phone || profile.meta_data.phone) : "") || "";
    const vehicle = profile.vehicle_number || profile.vehicle_no || (profile.meta_data ? (profile.meta_data.vehicle_number || profile.meta_data.vehicle_no) : "") || "";

    if (fullNameEl && fullName) fullNameEl.value = fullName;
    if (emailEl && email) emailEl.value = email;
    if (contactEl && phone) contactEl.value = phone;
    if (nicEl && nic) nicEl.value = nic;
    if (vehicleEl && vehicle && !vehicleEl.value) vehicleEl.value = vehicle;

    // Update topbar greetings and user info
    const welcomeName = document.querySelector(".welcome-name");
    if (welcomeName && (fname || fullName)) {
      welcomeName.textContent = fname || fullName.split(" ")[0];
    }

    const topbarUser = document.querySelector(".topbar-user .user-name");
    if (topbarUser && fullName) {
      topbarUser.textContent = fullName;
    }

    const topbarAvatar = document.querySelector(".topbar-user img");
    const avatarSrc = profile.profile_picture || (profile.meta_data ? profile.meta_data.profile_picture : null) || profile.avatar;
    if (topbarAvatar && avatarSrc) {
      topbarAvatar.src = avatarSrc;
    }
  }

  // 4. Default visit date to today if empty, set minimum to today
  const visitDateEl = document.getElementById("visitDate");
  if (visitDateEl) {
    const today = new Date().toISOString().split("T")[0];
    visitDateEl.min = today;
    if (!visitDateEl.value) {
      visitDateEl.value = today;
    }
  }

  // 5. Default visit time to current or upcoming hour if empty
  const visitTimeEl = document.getElementById("visitTime");
  if (visitTimeEl && !visitTimeEl.value) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    visitTimeEl.value = `${hh}:${mm}`;
  }
}
