// Notifications - Real-time Database Integration (University Management)
let allNotifications = [];
let activeCategory = "all";

document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("notifList");
    const searchInput = document.getElementById("notifSearch");
    const categoryFilter = document.getElementById("notifCategoryFilter");
    const emptyState = document.getElementById("notifEmptyState");
    const markAllReadBtn = document.getElementById("markAllReadBtn");

    await loadNotifications();

    // Event listeners
    searchInput?.addEventListener("input", applyFilters);
    categoryFilter?.addEventListener("change", (e) => {
        activeCategory = e.target.value;
        applyFilters();
    });

    markAllReadBtn?.addEventListener("click", () => {
        const items = list?.querySelectorAll(".notif-panel-item");
        items?.forEach((item) => (item.style.opacity = "0.5"));
        if (typeof showToast === "function") {
            showToast("All notifications marked as read.", "success");
        }
    });

    async function loadNotifications() {
        if (!list) return;

        try {
            const res = await fetch("/Uniguard/BackEnd/index.php?action=get_um_notifications");
            const result = await res.json();

            if (res.ok && result.status === "success" && Array.isArray(result.data)) {
                allNotifications = result.data;
                applyFilters();
            } else {
                renderNotifications([]);
            }
        } catch (err) {
            console.error("Failed to load notifications:", err);
            renderNotifications([]);
        }
    }

    function applyFilters() {
        const query = (searchInput?.value || "").toLowerCase().trim();

        const filtered = allNotifications.filter((n) => {
            // Category filter
            if (activeCategory !== "all" && n.category !== activeCategory) {
                return false;
            }

            // Search filter
            if (query) {
                const title = (n.title || "").toLowerCase();
                const msg = (n.message || "").toLowerCase();
                if (!title.includes(query) && !msg.includes(query)) {
                    return false;
                }
            }

            return true;
        });

        renderNotifications(filtered);
    }

    function renderNotifications(items) {
        if (!list) return;

        list.innerHTML = "";

        if (items.length === 0) {
            if (emptyState) emptyState.style.display = "block";
            return;
        }

        if (emptyState) emptyState.style.display = "none";

        items.forEach((n) => {
            const item = document.createElement("div");
            item.className = "notif-panel-item";
            item.dataset.category = n.category;
            item.style.alignItems = "flex-start";

            item.innerHTML = `
                <span class="dot" style="background:${n.color || '#2563eb'};"></span>
                <div style="flex:1;">
                    <p style="margin:0; font-weight:700; color:var(--color-text-dark);">${escapeHtml(n.title)}</p>
                    <p style="margin:2px 0 0; color:var(--color-text); font-size:13px;">${escapeHtml(n.message)}</p>
                    <span style="font-size:11px; color:var(--color-text-muted); display:inline-block; margin-top:4px;">${escapeHtml(n.time_ago)}</span>
                    ${n.url ? `<a href="${n.url}" style="font-size:11.5px; font-weight:600; color:#2563eb; margin-left:10px; text-decoration:none;">View &rarr;</a>` : ''}
                </div>
                <button class="icon-btn" title="Mark as read" data-mark-read style="color:var(--color-text-muted);">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><path d="M20 6 9 17l-5-5"/></svg>
                </button>
            `;

            const markBtn = item.querySelector("[data-mark-read]");
            markBtn?.addEventListener("click", () => {
                item.style.opacity = "0.5";
                markBtn.disabled = true;
                if (typeof showToast === "function") showToast("Notification marked as read.", "success");
            });

            list.appendChild(item);
        });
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
