/* =====================================================
   FAQ CATEGORIES MANAGEMENT (MEMBER 4 - 4-CRUD ENGINE)
===================================================== */

document.addEventListener("DOMContentLoaded", function () {
    checkAuth();
    updateClock();
    setInterval(updateClock, 1000);
    displayCategories();
    setupCategoryForm();
});

let currentCategories = [];

async function checkAuth() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=check_auth');
        const data = await response.json();
        if (!response.ok || !data.authenticated) {
            window.location.href = "login.html";
        }
    } catch (e) {}
}

function updateClock() {
    const clockEl = document.getElementById("clock");
    if (clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString("en-US", { hour12: false });
    }
}

/* =====================================================
   READ: DISPLAY CATEGORIES FROM DATABASE
===================================================== */
async function displayCategories() {
    const searchText = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : '';

    try {
        const url = `/Uniguard/BackEnd/index.php?action=get_faq_categories&search=${encodeURIComponent(searchText)}`;
        const response = await fetch(url);
        const result = await response.json();

        if (result.status === 'success' && Array.isArray(result.data)) {
            currentCategories = result.data;
            renderCategoriesTable(currentCategories);
        }
    } catch (err) {
        console.error("Error loading categories", err);
    }
}

function renderCategoriesTable(categories) {
    const tableBody = document.getElementById("categoryTableBody");
    if (!tableBody) return;

    tableBody.innerHTML = "";

    if (categories.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; padding: 2rem; color: #64748b;">
                    📁 No categories found matching criteria.
                </td>
            </tr>
        `;
        updateCount(0, 0);
        return;
    }

    categories.forEach((cat, index) => {
        const createdDate = new Date(cat.created_at || Date.now()).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>#${index + 1}</td>
            <td><strong class="category-name">${escapeHTML(cat.name)}</strong></td>
            <td><span class="description">${escapeHTML(cat.description || 'N/A')}</span></td>
            <td>${createdDate}</td>
            <td>
                <div class="action-buttons" style="display: flex; gap: 6px; justify-content: flex-end;">
                    <button class="btn btn-secondary btn-sm" onclick="openEditModal(${cat.id})">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteCategory(${cat.id})">Delete</button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });

    updateCount(categories.length, categories.length);
}

function updateCount(displayedCount, totalCount) {
    const totalEl = document.getElementById("totalCategories");
    const countEl = document.getElementById("categoryCount");
    if (totalEl) totalEl.textContent = totalCount;
    if (countEl) countEl.textContent = `${displayedCount} categor${displayedCount === 1 ? 'y' : 'ies'}`;
}

function searchCategories() {
    displayCategories();
}

/* =====================================================
   CREATE & UPDATE CATEGORIES
===================================================== */
let selectedCategoryId = null;

function openAddModal() {
    selectedCategoryId = null;
    const modal = document.getElementById("categoryModal");
    if (document.getElementById("modalTitle")) document.getElementById("modalTitle").textContent = "Add Category";
    if (document.getElementById("categoryName")) document.getElementById("categoryName").value = "";
    if (document.getElementById("categoryDescription")) document.getElementById("categoryDescription").value = "";
    if (modal) modal.style.display = "flex";
}

function openEditModal(catId) {
    const cat = currentCategories.find(c => c.id == catId);
    if (!cat) return;

    selectedCategoryId = catId;
    const modal = document.getElementById("categoryModal");
    if (document.getElementById("modalTitle")) document.getElementById("modalTitle").textContent = "Edit Category";
    if (document.getElementById("categoryName")) document.getElementById("categoryName").value = cat.name;
    if (document.getElementById("categoryDescription")) document.getElementById("categoryDescription").value = cat.description || '';
    if (modal) modal.style.display = "flex";
}

function closeModal() {
    const modal = document.getElementById("categoryModal");
    if (modal) modal.style.display = "none";
}

function setupCategoryForm() {
    const form = document.getElementById("categoryForm");
    if (form) {
        form.addEventListener("submit", function(e) {
            e.preventDefault();
            submitCategory();
        });
    }
}

async function submitCategory() {
    const nameInput = document.getElementById("categoryName") || document.getElementById("catNameInput");
    const descInput = document.getElementById("categoryDescription") || document.getElementById("catDescInput");

    const name = nameInput ? nameInput.value.trim() : "";
    const description = descInput ? descInput.value.trim() : "";

    if (!name) {
        alert("Please enter a category name.");
        return;
    }

    const action = selectedCategoryId ? 'update_faq_category' : 'create_faq_category';
    const payload = { id: selectedCategoryId, name: name, description: description };

    try {
        const response = await fetch(`/Uniguard/BackEnd/index.php?action=${action}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        if (result.status === 'success') {
            alert(result.message || "Category saved successfully.");
            closeModal();
            displayCategories();
        } else {
            alert(result.message || "Failed to save category.");
        }
    } catch (err) {
        alert("Error saving category to database.");
    }
}

async function deleteCategory(catId) {
    if (!confirm("Are you sure you want to delete this FAQ category?")) return;

    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=delete_faq_category', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: catId })
        });

        const result = await response.json();
        if (result.status === 'success') {
            alert("Category deleted successfully.");
            displayCategories();
        } else {
            alert(result.message || "Failed to delete category.");
        }
    } catch (err) {
        alert("Error deleting category.");
    }
}

function createCategoryModalHTML() {
    let modal = document.getElementById("categoryModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "categoryModal";
    modal.className = "modal-overlay";
    modal.style.cssText = "display:none; position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; align-items:center; justify-content:center; padding:1rem;";

    modal.innerHTML = `
        <div style="background:#fff; border-radius:12px; width:100%; max-width:500px; padding:1.5rem; box-shadow:0 10px 25px rgba(0,0,0,0.2); font-family:sans-serif;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:0.75rem; margin-bottom:1rem;">
                <h3 id="modalCatTitle" style="margin:0; font-size:1.2rem; color:#1e293b;">Add Category</h3>
                <button onclick="closeCategoryModal()" style="background:none; border:none; font-size:1.5rem; cursor:pointer;">&times;</button>
            </div>
            <div style="margin-bottom:1rem;">
                <label style="display:block; font-size:0.85rem; font-weight:bold; margin-bottom:0.3rem;">Category Name *</label>
                <input type="text" id="catNameInput" style="width:100%; padding:0.6rem; border-radius:6px; border:1px solid #cbd5e1;" placeholder="e.g. Visitor Pass Inquiry" required>
            </div>
            <div style="margin-bottom:1.25rem;">
                <label style="display:block; font-size:0.85rem; font-weight:bold; margin-bottom:0.3rem;">Description</label>
                <textarea id="catDescInput" rows="3" style="width:100%; padding:0.6rem; border-radius:6px; border:1px solid #cbd5e1;" placeholder="Category summary..."></textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
                <button onclick="closeCategoryModal()" style="padding:0.5rem 1rem; border-radius:6px; border:1px solid #cbd5e1; background:#f1f5f9; cursor:pointer;">Cancel</button>
                <button onclick="submitCategory()" style="padding:0.5rem 1.25rem; border-radius:6px; border:none; background:#0284c7; color:white; font-weight:bold; cursor:pointer;">Save Category</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    return modal;
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}