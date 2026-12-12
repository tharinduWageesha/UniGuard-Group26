/**
 * ==========================================================
 * UNIGUARD — UNIVERSITY MANAGEMENT: STAFF REGISTRATION
 * 100% Real-Time Database Integration & Bulk Import
 * ==========================================================
 */

const API_BASE = "/Uniguard/BackEnd/index.php";

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("staffRegistrationForm");
    const clearFormBtn = document.getElementById("clearFormBtn");
    const staffCountEl = document.getElementById("staffCount");
    const staffNicSearch = document.getElementById("staffNicSearch");
    const staffSearchBtn = document.getElementById("staffSearchBtn");
    const bulkImportBtn = document.getElementById("bulkImportBtn");
    const bulkImportFile = document.getElementById("bulkImportFile");

    // Load initial staff count from DB
    loadStaffCount();

    /* =========================================
       1. REAL-TIME STAFF COUNT
    ========================================= */
    async function loadStaffCount() {
        if (!staffCountEl) return;
        try {
            const res = await fetch(`${API_BASE}?action=get_staff_count`);
            const data = await res.json();
            if (data.status === "success" && data.count !== undefined) {
                staffCountEl.textContent = Number(data.count).toLocaleString();
            }
        } catch (err) {
            console.error("Failed to load staff count:", err);
        }
    }

    /* =========================================
       2. SEARCH STAFF BY NIC / EMPLOYEE ID / EMAIL
    ========================================= */
    async function searchStaff(query) {
        const cleanQuery = (query || "").trim();
        if (!cleanQuery) {
            alert("Please enter a staff NIC, Employee ID, or Email to search.");
            return;
        }

        const originalBtnText = staffSearchBtn ? staffSearchBtn.innerHTML : "";
        if (staffSearchBtn) {
            staffSearchBtn.disabled = true;
            staffSearchBtn.innerHTML = "Searching...";
        }

        try {
            const res = await fetch(`${API_BASE}?action=search_staff&query=${encodeURIComponent(cleanQuery)}`);
            const data = await res.json();

            if (data.status === "success" && data.data) {
                const s = data.data;

                // Populate form fields
                setVal("staffId", s.employee_id || "");
                setVal("nic", s.nic || "");
                setVal("firstName", s.fname || "");
                setVal("lastName", s.lname || "");
                setVal("dob", s.dob || "");
                setVal("gender", s.gender || "");
                setVal("email", s.email || "");
                setVal("phone", s.phone || "");
                setVal("employeeType", s.employee_type || "");
                setVal("designation", s.designation || "");
                setVal("faculty", s.faculty || "");
                setVal("department", s.department || "");
                setVal("joiningDate", s.joining_date || "");
                setVal("employmentStatus", s.employment_status || "");
                setVal("address", s.address || "");
                setVal("city", s.city || "");
                setVal("district", s.district || "");
                setVal("emergencyName", s.emergency_name || "");
                setVal("relationship", s.emergency_relation || "");
                setVal("emergencyPhone", s.emergency_phone || "");

                // Clear any previous validation errors
                clearValidationErrors();

                // Scroll to form smoothly
                form.scrollIntoView({ behavior: "smooth", block: "start" });

                alert(`Staff record found:\nName: ${s.fname} ${s.lname}\nEmployee ID: ${s.employee_id || "N/A"}\nNIC: ${s.nic || "N/A"}\nDesignation: ${s.designation || "N/A"}\nDepartment: ${s.department || "N/A"}\n\nDetails loaded into the registration form.`);
            } else {
                alert(data.message || `No registered staff member found matching "${cleanQuery}".`);
            }
        } catch (err) {
            console.error("Search failed:", err);
            alert("Connection error while searching for staff member.");
        } finally {
            if (staffSearchBtn) {
                staffSearchBtn.disabled = false;
                staffSearchBtn.innerHTML = originalBtnText;
            }
        }
    }

    if (staffSearchBtn) {
        staffSearchBtn.addEventListener("click", () => {
            searchStaff(staffNicSearch.value);
        });
    }

    if (staffNicSearch) {
        staffNicSearch.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                searchStaff(staffNicSearch.value);
            }
        });
    }

    function setVal(id, val) {
        const el = document.getElementById(id);
        if (!el) return;
        const v = val || "";
        if (el.tagName === "SELECT") {
            let matched = false;
            for (let i = 0; i < el.options.length; i++) {
                const optVal = el.options[i].value;
                const optText = el.options[i].text;
                if (optVal.toLowerCase() === v.toLowerCase() || optText.toLowerCase() === v.toLowerCase()) {
                    el.selectedIndex = i;
                    matched = true;
                    break;
                }
            }
            if (!matched && v) {
                for (let i = 0; i < el.options.length; i++) {
                    const optVal = el.options[i].value.toLowerCase();
                    const optText = el.options[i].text.toLowerCase();
                    const vLower = v.toLowerCase();
                    if (optVal.includes(vLower) || vLower.includes(optVal) || optText.includes(vLower)) {
                        el.selectedIndex = i;
                        matched = true;
                        break;
                    }
                }
            }
            if (!matched) {
                el.value = v;
            }
        } else {
            el.value = v;
        }
    }

    function clearValidationErrors() {
        if (!form) return;
        form.querySelectorAll(".form-group.invalid").forEach(fg => fg.classList.remove("invalid"));
    }

    /* =========================================
       3. FORM VALIDATION
    ========================================= */
    function validateField(field) {
        const formGroup = field.closest(".form-group");
        if (!formGroup) return true;

        const value = field.value.trim();
        let isValid = true;

        if (field.hasAttribute("required") && value === "") {
            isValid = false;
        }

        if (isValid && field.type === "email" && value !== "") {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(value)) {
                isValid = false;
            }
        }

        if (isValid && field.type === "tel" && value !== "") {
            const phone = value.replace(/[\s-]/g, "");
            const phonePattern = /^(?:\+94|94|0)?7[0-9]{8}$/;
            if (!phonePattern.test(phone)) {
                isValid = false;
            }
        }

        if (isValid) {
            formGroup.classList.remove("invalid");
        } else {
            formGroup.classList.add("invalid");
        }

        return isValid;
    }

    function validateForm() {
        const fields = form.querySelectorAll("input[required], select[required], textarea[required]");
        let formIsValid = true;

        fields.forEach(function (field) {
            const fieldIsValid = validateField(field);
            if (!fieldIsValid) {
                formIsValid = false;
            }
        });

        return formIsValid;
    }

    const formFields = form ? form.querySelectorAll("input, select, textarea") : [];
    formFields.forEach(function (field) {
        const eventType = field.tagName === "SELECT" ? "change" : "input";
        field.addEventListener(eventType, function () {
            if (field.value.trim() !== "") {
                validateField(field);
            }
        });
    });

    /* =========================================
       4. REGISTER STAFF FORM SUBMISSION
    ========================================= */
    if (form) {
        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            const isValid = validateForm();
            if (!isValid) {
                const firstInvalidField = form.querySelector(".form-group.invalid");
                if (firstInvalidField) {
                    firstInvalidField.scrollIntoView({ behavior: "smooth", block: "center" });
                    const input = firstInvalidField.querySelector("input, select, textarea");
                    if (input) input.focus();
                }
                alert("Please correct the highlighted fields before registering the staff member.");
                return;
            }

            const staffData = {
                staffId: document.getElementById("staffId").value.trim(),
                nic: document.getElementById("nic").value.trim(),
                firstName: document.getElementById("firstName").value.trim(),
                lastName: document.getElementById("lastName").value.trim(),
                dob: document.getElementById("dob").value,
                gender: document.getElementById("gender").value,
                email: document.getElementById("email").value.trim(),
                phone: document.getElementById("phone").value.trim(),
                employeeType: document.getElementById("employeeType").value,
                designation: document.getElementById("designation").value.trim(),
                faculty: document.getElementById("faculty").value,
                department: document.getElementById("department").value.trim(),
                joiningDate: document.getElementById("joiningDate").value,
                employmentStatus: document.getElementById("employmentStatus").value,
                address: document.getElementById("address").value.trim(),
                city: document.getElementById("city").value.trim(),
                district: document.getElementById("district").value.trim(),
                emergencyName: document.getElementById("emergencyName").value.trim(),
                relationship: document.getElementById("relationship").value.trim(),
                emergencyPhone: document.getElementById("emergencyPhone").value.trim()
            };

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalSubmitHtml = submitBtn ? submitBtn.innerHTML : "";
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = "Registering...";
            }

            try {
                const res = await fetch(`${API_BASE}?action=register_staff`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(staffData)
                });

                const result = await res.json();

                if (res.status === 201 || result.status === "success") {
                    alert(result.message || "Staff member registered successfully in the database.");
                    form.reset();
                    clearValidationErrors();
                    if (result.total_count !== undefined && staffCountEl) {
                        staffCountEl.textContent = Number(result.total_count).toLocaleString();
                    } else {
                        loadStaffCount();
                    }
                } else {
                    alert(result.message || "Registration failed. Please check the details and try again.");
                }
            } catch (err) {
                console.error("Staff registration error:", err);
                alert("Network error: Could not reach the server to register the staff member.");
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalSubmitHtml;
                }
            }
        });
    }

    if (clearFormBtn) {
        clearFormBtn.addEventListener("click", function () {
            clearValidationErrors();
        });
    }

    /* =========================================
       5. BULK IMPORT STAFF FROM CSV
    ========================================= */
    const downloadTemplateBtn = document.getElementById("downloadTemplateBtn");
    if (downloadTemplateBtn) {
        downloadTemplateBtn.addEventListener("click", function () {
            const csvContent = "Staff ID,First Name,Last Name,NIC,Email,Phone,Date of Birth,Gender,Employee Type,Designation,Faculty,Department,Joining Date,Employment Status,Address,City,District,Emergency Contact Name,Relationship,Emergency Phone\n" +
                "STF-UOC-105,Kamal,Perera,198012345678,kamal.p@admin.cmb.ac.lk,0771122334,1980-03-12,Male,Academic,Senior Lecturer,Science,Physics,2015-06-01,Permanent,10 Temple Road,Nugegoda,Colombo,Sita Perera,Spouse,0775566778\n" +
                "STF-UOC-106,Anoma,Silva,198856789012,anoma.s@admin.cmb.ac.lk,0714455667,1988-11-20,Female,Non-Academic,Assistant Registrar,Computing,Dean's Office,2018-09-15,Permanent,25 Havelock Road,Colombo 05,Colombo,Bandula Silva,Spouse,0718899001\n";

            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "staff_registration_template.csv");
            link.style.visibility = "hidden";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        });
    }

    if (bulkImportBtn && bulkImportFile) {
        bulkImportBtn.addEventListener("click", function () {
            bulkImportFile.click();
        });

        bulkImportFile.addEventListener("change", function (event) {
            const file = event.target.files[0];
            if (!file) return;

            if (!file.name.toLowerCase().endsWith(".csv")) {
                alert("Please select a valid CSV file.");
                bulkImportFile.value = "";
                return;
            }

            const reader = new FileReader();
            reader.onload = function (e) {
                const csvText = e.target.result;
                importStaffFromCSV(csvText);
            };
            reader.onerror = function () {
                alert("Unable to read the selected CSV file.");
            };
            reader.readAsText(file);
            bulkImportFile.value = "";
        });
    }

    function parseCSV(csvText) {
        const rows = [];
        let currentRow = [];
        let currentValue = "";
        let insideQuotes = false;

        for (let i = 0; i < csvText.length; i++) {
            const char = csvText[i];
            const nextChar = csvText[i + 1];

            if (char === '"') {
                if (insideQuotes && nextChar === '"') {
                    currentValue += '"';
                    i++;
                } else {
                    insideQuotes = !insideQuotes;
                }
                continue;
            }

            if (char === "," && !insideQuotes) {
                currentRow.push(currentValue);
                currentValue = "";
                continue;
            }

            if ((char === "\n" || char === "\r") && !insideQuotes) {
                if (char === "\r" && nextChar === "\n") {
                    i++;
                }
                currentRow.push(currentValue);
                rows.push(currentRow);
                currentRow = [];
                currentValue = "";
                continue;
            }

            currentValue += char;
        }

        if (currentValue !== "" || currentRow.length > 0) {
            currentRow.push(currentValue);
            rows.push(currentRow);
        }

        return rows;
    }

    async function importStaffFromCSV(csvText) {
        if (!csvText || csvText.trim() === "") {
            alert("The CSV file is empty.");
            return;
        }

        const rows = parseCSV(csvText);
        if (rows.length < 2) {
            alert("The CSV file must contain a header row and at least one staff record.");
            return;
        }

        // Header mapping helper
        const headerMap = {
            "staffid": "staffId",
            "staff_id": "staffId",
            "employee_id": "staffId",
            "employeeid": "staffId",
            "emp_id": "staffId",
            "empid": "staffId",
            "staff id": "staffId",
            "employee id": "staffId",
            "nic": "nic",
            "nic_number": "nic",
            "firstname": "firstName",
            "first_name": "firstName",
            "first name": "firstName",
            "fname": "firstName",
            "lastname": "lastName",
            "last_name": "lastName",
            "last name": "lastName",
            "lname": "lastName",
            "dob": "dob",
            "date of birth": "dob",
            "birth_date": "dob",
            "gender": "gender",
            "email": "email",
            "email address": "email",
            "phone": "phone",
            "contact": "phone",
            "employeetype": "employeeType",
            "employee_type": "employeeType",
            "employee type": "employeeType",
            "designation": "designation",
            "role": "designation",
            "faculty": "faculty",
            "department": "department",
            "joiningdate": "joiningDate",
            "joining_date": "joiningDate",
            "date of joining": "joiningDate",
            "employmentstatus": "employmentStatus",
            "employment_status": "employmentStatus",
            "status": "employmentStatus",
            "address": "address",
            "city": "city",
            "district": "district",
            "emergencyname": "emergencyName",
            "emergency_name": "emergencyName",
            "relationship": "relationship",
            "emergency_relation": "relationship",
            "emergencyphone": "emergencyPhone",
            "emergency_phone": "emergencyPhone"
        };

        const rawHeaders = rows[0].map(h => h.trim().replace(/^"|"$/g, ""));
        const normalizedHeaders = rawHeaders.map(h => {
            const clean = h.toLowerCase().replace(/[\s_\-]+/g, "");
            return headerMap[clean] || h;
        });

        // Check required fields: staffId, firstName, email
        const hasStaffId = normalizedHeaders.includes("staffId");
        const hasFirstName = normalizedHeaders.includes("firstName");
        const hasEmail = normalizedHeaders.includes("email");

        if (!hasStaffId || !hasFirstName || !hasEmail) {
            alert("Invalid CSV format.\nThe CSV must contain headers for Staff ID (or employee_id), First Name, and Email.");
            return;
        }

        const staffList = [];
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (row.length === 0 || row.every(val => val.trim() === "")) continue;

            const member = {};
            normalizedHeaders.forEach((key, idx) => {
                member[key] = row[idx] !== undefined ? row[idx].trim().replace(/^"|"$/g, "") : "";
            });
            staffList.push(member);
        }

        if (staffList.length === 0) {
            alert("No staff records found in CSV to import.");
            return;
        }

        const originalBtnText = bulkImportBtn ? bulkImportBtn.innerHTML : "";
        if (bulkImportBtn) {
            bulkImportBtn.disabled = true;
            bulkImportBtn.innerHTML = "Importing to DB...";
        }

        try {
            const res = await fetch(`${API_BASE}?action=bulk_import_staff`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ staff: staffList })
            });

            const result = await res.json();

            if (result.status === "success") {
                let msg = `Bulk Import Completed!\n\n` +
                          `Successfully imported: ${result.imported_count}\n` +
                          `Duplicates skipped: ${result.duplicate_count}\n` +
                          `Invalid rows skipped: ${result.invalid_count}\n\n` +
                          `Total staff members now in database: ${result.total_count}`;

                if (result.duplicates && result.duplicates.length > 0) {
                    msg += `\n\n--- Duplicates Found (${result.duplicates.length}) ---\n` +
                           result.duplicates.slice(0, 10).join("\n") +
                           (result.duplicates.length > 10 ? `\n...and ${result.duplicates.length - 10} more` : "");
                }

                if (result.invalid_rows && result.invalid_rows.length > 0) {
                    msg += `\n\n--- Invalid Rows (${result.invalid_rows.length}) ---\n` +
                           result.invalid_rows.slice(0, 10).join("\n") +
                           (result.invalid_rows.length > 10 ? `\n...and ${result.invalid_rows.length - 10} more` : "");
                }

                alert(msg);

                if (result.total_count !== undefined && staffCountEl) {
                    staffCountEl.textContent = Number(result.total_count).toLocaleString();
                } else {
                    loadStaffCount();
                }
            } else {
                alert(`Bulk import error: ${result.message || "Failed to process import."}`);
            }
        } catch (err) {
            console.error("Bulk import failed:", err);
            alert("Network error: Could not complete bulk import.");
        } finally {
            if (bulkImportBtn) {
                bulkImportBtn.disabled = false;
                bulkImportBtn.innerHTML = originalBtnText;
            }
        }
    }

    /* =========================================
       6. MOBILE SIDEBAR
    ========================================= */
    const sidebar = document.getElementById("sidebar");
    const navItems = document.querySelectorAll(".sidebar-nav .nav-item");
    navItems.forEach(function (item) {
        item.addEventListener("click", function () {
            if (sidebar && window.innerWidth <= 768) {
                sidebar.classList.remove("open");
            }
        });
    });

});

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
