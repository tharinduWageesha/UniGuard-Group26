/* =====================================================
   FAQ MANAGEMENT (MEMBER 4 - 4-CRUD ENGINE)
===================================================== */

document.addEventListener("DOMContentLoaded", function () {
    checkAuth();
    fetchCategories();
    displayFAQs();
    setupFormSubmit();
});

let currentFaqs = [];

async function checkAuth() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=check_auth');
        const data = await response.json();
        if (!response.ok || !data.authenticated) {
            window.location.href = "login.html";
        }
    } catch (e) {}
}

async function fetchCategories() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=get_faq_categories');
        const result = await response.json();
        if (result.status === 'success' && Array.isArray(result.data)) {
            populateCategoryDropdowns(result.data);
        }
    } catch (e) {}
}

function populateCategoryDropdowns(categories) {
    const filterSelect = document.getElementById("categoryFilter");
    const modalSelect = document.getElementById("category");

    if (filterSelect) {
        filterSelect.innerHTML = `<option value="All">All Categories</option>`;
        categories.forEach(cat => {
            filterSelect.innerHTML += `<option value="${escapeHTML(cat.name)}">${escapeHTML(cat.name)}</option>`;
        });
    }

    if (modalSelect) {
        modalSelect.innerHTML = `<option value="">Select Category</option>`;
        categories.forEach(cat => {
            modalSelect.innerHTML += `<option value="${escapeHTML(cat.name)}">${escapeHTML(cat.name)}</option>`;
        });
    }
}

/* =========================================
   READ: DISPLAY FAQs FROM DATABASE
========================================= */
async function displayFAQs() {
    const tableBody = document.getElementById("faqTableBody");
    const searchText = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : '';
    const selectedCategory = document.getElementById("categoryFilter") ? document.getElementById("categoryFilter").value : 'All';

    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_faqs&search=${encodeURIComponent(searchText)}&category=${encodeURIComponent(selectedCategory)}`;
        const response = await fetch(url);
        const result = await response.json();

        if (result.status === 'success' && Array.isArray(result.data)) {
            currentFaqs = result.data;
            renderFaqTable(currentFaqs);
        }
    } catch (err) {
        console.error("Error loading FAQs", err);
    }
}

function renderFaqTable(faqs) {
    const tableBody = document.getElementById("faqTableBody");
    if (!tableBody) return;

    tableBody.innerHTML = "";

    if (faqs.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-row" style="text-align:center; padding: 2rem; color: #64748b;">
                    No FAQs found matching search criteria.
                </td>
            </tr>
        `;
        const countEl = document.getElementById("faqCount");
        if (countEl) countEl.textContent = "0 FAQs";
        return;
    }

    faqs.forEach(faq => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>#${faq.id}</td>
            <td><div class="question-text"><strong>${escapeHTML(faq.question)}</strong></div></td>
            <td><span class="category-badge">${escapeHTML(faq.category_name || 'General')}</span></td>
            <td><div class="answer-text" title="${escapeHTML(faq.answer)}">${escapeHTML(faq.answer)}</div></td>
            <td>
                <div class="action-buttons" style="display: flex; gap: 6px; justify-content: flex-end;">
                    <button class="btn btn-secondary btn-sm" onclick="openEditModal(${faq.id})">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteFAQ(${faq.id})">Delete</button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });

    const countEl = document.getElementById("faqCount");
    if (countEl) countEl.textContent = `${faqs.length} FAQ${faqs.length === 1 ? '' : 's'}`;
}

/* =========================================
   CREATE & UPDATE HANDLERS
========================================= */
function openAddModal() {
    document.getElementById("modalTitle").textContent = "Add FAQ";
    document.getElementById("faqId").value = "";
    document.getElementById("question").value = "";
    document.getElementById("answer").value = "";
    if (document.getElementById("category")) document.getElementById("category").value = "";

    const modal = document.getElementById("faqModal");
    if (modal) modal.style.display = "flex";
}

function openEditModal(faqId) {
    const faq = currentFaqs.find(f => f.id == faqId);
    if (!faq) return;

    document.getElementById("modalTitle").textContent = "Edit FAQ";
    document.getElementById("faqId").value = faq.id;
    document.getElementById("question").value = faq.question;
    document.getElementById("answer").value = faq.answer;
    if (document.getElementById("category")) document.getElementById("category").value = faq.category_name;

    const modal = document.getElementById("faqModal");
    if (modal) modal.style.display = "flex";
}

function closeModal() {
    const modal = document.getElementById("faqModal");
    if (modal) modal.style.display = "none";
}

function setupFormSubmit() {
    const form = document.getElementById("faqForm");
    if (!form) return;

    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const id = document.getElementById("faqId").value;
        const question = document.getElementById("question").value.trim();
        const category_name = document.getElementById("category").value;
        const answer = document.getElementById("answer").value.trim();

        if (!question || !answer || !category_name) {
            alert("Please fill in all fields.");
            return;
        }

        const action = id ? 'update_faq' : 'create_faq';
        const payload = { id, question, answer, category_name };

        try {
            const response = await fetch(`/Uniguard/BackEnd/index.php?action=${action}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            if (result.status === 'success') {
                alert(result.message || "FAQ saved successfully.");
                closeModal();
                displayFAQs();
            } else {
                alert(result.message || "Operation failed.");
            }
        } catch (err) {
            alert("Error saving FAQ to database.");
        }
    });
}

/* =========================================
   DELETE HANDLER
========================================= */
async function deleteFAQ(faqId) {
    if (!confirm("Are you sure you want to delete this FAQ?")) return;

    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=delete_faq', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: faqId })
        });

        const result = await response.json();
        if (result.status === 'success') {
            alert("FAQ deleted successfully.");
            displayFAQs();
        } else {
            alert(result.message || "Failed to delete FAQ.");
        }
    } catch (err) {
        alert("Error deleting FAQ.");
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
