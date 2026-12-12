/**
 * ==========================================================
 * UNIGUARD — UNIVERSITY MANAGEMENT: STUDENT REGISTRATION
 * 100% Real-Time Database Integration & Bulk Import
 * ==========================================================
 */

const API_BASE = "/Uniguard/BackEnd/index.php";

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("studentRegistrationForm");
    const clearFormBtn = document.getElementById("clearFormBtn");
    const studentCountEl = document.getElementById("studentCount");
    const studentNicSearch = document.getElementById("studentNicSearch");
    const studentSearchBtn = document.getElementById("studentSearchBtn");
    const bulkImportBtn = document.getElementById("bulkImportBtn");
    const bulkImportFile = document.getElementById("bulkImportFile");

    // Load initial student count from DB
    loadStudentCount();

    /* =========================================
       1. REAL-TIME STUDENT COUNT
    ========================================= */
    async function loadStudentCount() {
        if (!studentCountEl) return;
        try {
            const res = await fetch(`${API_BASE}?action=get_student_count`);
            const data = await res.json();
            if (data.status === "success" && data.count !== undefined) {
                studentCountEl.textContent = Number(data.count).toLocaleString();
            }
        } catch (err) {
            console.error("Failed to load student count:", err);
        }
    }

    /* =========================================
       2. SEARCH STUDENT BY NIC / ID / EMAIL
    ========================================= */
    async function searchStudent(query) {
        const cleanQuery = (query || "").trim();
        if (!cleanQuery) {
            alert("Please enter a student NIC, Student ID, or Email to search.");
            return;
        }

        const originalBtnText = studentSearchBtn ? studentSearchBtn.innerHTML : "";
        if (studentSearchBtn) {
            studentSearchBtn.disabled = true;
            studentSearchBtn.innerHTML = "Searching...";
        }

        try {
            const res = await fetch(`${API_BASE}?action=search_student&query=${encodeURIComponent(cleanQuery)}`);
            const data = await res.json();

            if (data.status === "success" && data.data) {
                const s = data.data;

                // Populate form fields
                setVal("studentId", s.index_number || "");
                setVal("nic", s.nic || "");
                setVal("firstName", s.fname || "");
                setVal("lastName", s.lname || "");
                setVal("dob", s.dob || "");
                setVal("gender", s.gender || "");
                setVal("email", s.email || "");
                setVal("phone", s.phone || "");
                setVal("faculty", s.faculty || "");
                setVal("department", s.department || "");
                setVal("programme", s.programme || "");
                setVal("academicYear", s.academic_year || "");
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

                alert(`Student record found:\nName: ${s.fname} ${s.lname}\nStudent ID: ${s.index_number || "N/A"}\nNIC: ${s.nic || "N/A"}\nFaculty: ${s.faculty || "N/A"}\n\nDetails loaded into the registration form.`);
            } else {
                alert(data.message || `No registered student found matching "${cleanQuery}".`);
            }
        } catch (err) {
            console.error("Search failed:", err);
            alert("Connection error while searching for student.");
        } finally {
            if (studentSearchBtn) {
                studentSearchBtn.disabled = false;
                studentSearchBtn.innerHTML = originalBtnText;
            }
        }
    }

    if (studentSearchBtn) {
        studentSearchBtn.addEventListener("click", () => {
            searchStudent(studentNicSearch.value);
        });
    }

    if (studentNicSearch) {
        studentNicSearch.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                searchStudent(studentNicSearch.value);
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
       4. REGISTER STUDENT FORM SUBMISSION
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
                alert("Please correct the highlighted fields before registering the student.");
                return;
            }

            const studentData = {
                studentId: document.getElementById("studentId").value.trim(),
                nic: document.getElementById("nic").value.trim(),
                firstName: document.getElementById("firstName").value.trim(),
                lastName: document.getElementById("lastName").value.trim(),
                dob: document.getElementById("dob").value,
                gender: document.getElementById("gender").value,
                email: document.getElementById("email").value.trim(),
                phone: document.getElementById("phone").value.trim(),
                faculty: document.getElementById("faculty").value,
                department: document.getElementById("department").value.trim(),
                programme: document.getElementById("programme").value.trim(),
                academicYear: document.getElementById("academicYear").value,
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
                const res = await fetch(`${API_BASE}?action=register_student`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(studentData)
                });

                const result = await res.json();

                if (res.status === 201 || result.status === "success") {
                    alert(result.message || "Student registered successfully in the database.");
                    form.reset();
                    clearValidationErrors();
                    if (result.total_count !== undefined && studentCountEl) {
                        studentCountEl.textContent = Number(result.total_count).toLocaleString();
                    } else {
                        loadStudentCount();
                    }
                } else {
                    alert(result.message || "Registration failed. Please check the details and try again.");
                }
            } catch (err) {
                console.error("Student registration error:", err);
                alert("Network error: Could not reach the server to register the student.");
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
       5. BULK IMPORT STUDENTS FROM CSV
    ========================================= */
    const downloadTemplateBtn = document.getElementById("downloadTemplateBtn");
    if (downloadTemplateBtn) {
        downloadTemplateBtn.addEventListener("click", function () {
            const csvContent = "Student ID,First Name,Last Name,NIC,Email,Phone,Date of Birth,Gender,Faculty,Department,Degree Programme,Academic Year,Address,City,District,Emergency Contact Name,Relationship,Emergency Phone\n" +
                "2023/CS/101,Kasun,Perera,200212345678,kasun.p@stu.cmb.ac.lk,0771234567,2002-05-14,Male,Computing,Computer Science,BSc in Computer Science,3rd Year,No. 12 Reid Avenue,Colombo 07,Colombo,Nimal Perera,Father,0712345678\n" +
                "2023/IS/045,Dilani,Silva,200356789012,dilani.s@stu.cmb.ac.lk,0719876543,2003-08-22,Female,Computing,Information Systems,BSc in Information Systems,2nd Year,45 Galle Road,Moratuwa,Colombo,Sunil Silva,Father,0779876543\n";

            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "student_registration_template.csv");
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
                importStudentsFromCSV(csvText);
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

    async function importStudentsFromCSV(csvText) {
        if (!csvText || csvText.trim() === "") {
            alert("The CSV file is empty.");
            return;
        }

        const rows = parseCSV(csvText);
        if (rows.length < 2) {
            alert("The CSV file must contain a header row and at least one student record.");
            return;
        }

        // Header mapping helper (supports multiple casing/formats)
        const headerMap = {
            "studentid": "studentId",
            "student_id": "studentId",
            "index_number": "studentId",
            "indexnumber": "studentId",
            "index no": "studentId",
            "student id": "studentId",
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
            "faculty": "faculty",
            "department": "department",
            "programme": "programme",
            "degree": "programme",
            "academicyear": "academicYear",
            "academic_year": "academicYear",
            "academic year": "academicYear",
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

        // Check required fields: studentId, firstName, email
        const hasStudentId = normalizedHeaders.includes("studentId");
        const hasFirstName = normalizedHeaders.includes("firstName");
        const hasEmail = normalizedHeaders.includes("email");

        if (!hasStudentId || !hasFirstName || !hasEmail) {
            alert("Invalid CSV format.\nThe CSV must contain headers for Student ID (or index_number), First Name, and Email.");
            return;
        }

        const studentsList = [];
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (row.length === 0 || row.every(val => val.trim() === "")) continue;

            const student = {};
            normalizedHeaders.forEach((key, idx) => {
                student[key] = row[idx] !== undefined ? row[idx].trim().replace(/^"|"$/g, "") : "";
            });
            studentsList.push(student);
        }

        if (studentsList.length === 0) {
            alert("No student records found in CSV to import.");
            return;
        }

        const originalBtnText = bulkImportBtn ? bulkImportBtn.innerHTML : "";
        if (bulkImportBtn) {
            bulkImportBtn.disabled = true;
            bulkImportBtn.innerHTML = "Importing to DB...";
        }

        try {
            const res = await fetch(`${API_BASE}?action=bulk_import_students`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ students: studentsList })
            });

            const result = await res.json();

            if (result.status === "success") {
                let msg = `Bulk Import Completed!\n\n` +
                          `Successfully imported: ${result.imported_count}\n` +
                          `Duplicates skipped: ${result.duplicate_count}\n` +
                          `Invalid rows skipped: ${result.invalid_count}\n\n` +
                          `Total students now in database: ${result.total_count}`;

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

                if (result.total_count !== undefined && studentCountEl) {
                    studentCountEl.textContent = Number(result.total_count).toLocaleString();
                } else {
                    loadStudentCount();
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
