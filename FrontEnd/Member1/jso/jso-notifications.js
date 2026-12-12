/**
 * ========================================================
 * UNIGUARD JSO REAL-TIME NOTIFICATION SUBSYSTEM
 * Short, simple, and clean real-time alerts for Junior Security Officers.
 * Automatically synchronizes with backend incidents, visitor passes,
 * vehicle check alerts, and lost & found claims.
 * ========================================================
 */

const JsoNotifications = {
  apiEndpoint: '/Uniguard/BackEnd/index.php?action=get_jso_notifications',
  pollIntervalMs: 7000,
  notifications: [],
  readIds: new Set(),
  knownIds: new Set(),
  hasInitialLoaded: false,
  pollTimer: null,

  init() {
    this.loadReadState();
    this.ensureToastContainer();
    this.bindEvents();
    this.fetchNotifications();
    this.startPolling();
  },

  loadReadState() {
    try {
      const storedRead = localStorage.getItem('uniguard_jso_read_notifs');
      if (storedRead) {
        this.readIds = new Set(JSON.parse(storedRead));
      }
      const storedKnown = sessionStorage.getItem('uniguard_jso_known_notifs');
      if (storedKnown) {
        this.knownIds = new Set(JSON.parse(storedKnown));
      }
    } catch (e) {
      this.readIds = new Set();
      this.knownIds = new Set();
    }
  },

  saveReadState() {
    try {
      localStorage.setItem('uniguard_jso_read_notifs', JSON.stringify(Array.from(this.readIds)));
      sessionStorage.setItem('uniguard_jso_known_notifs', JSON.stringify(Array.from(this.knownIds)));
    } catch (e) {}
  },

  ensureToastContainer() {
    if (!document.getElementById('ugJsoToastContainer')) {
      const container = document.createElement('div');
      container.id = 'ugJsoToastContainer';
      container.className = 'ug-jso-toast-container';
      document.body.appendChild(container);
    }
  },

  bindEvents() {
    const bell = document.getElementById('notifBell') || document.querySelector('.notification-icon');
    const dropdown = document.getElementById('notifDropdown') || document.querySelector('.notification-dropdown');
    const markReadBtn = document.getElementById('notifMarkRead');

    if (bell && dropdown) {
      // Toggle dropdown on bell click
      bell.onclick = (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.contains('open') || dropdown.classList.contains('active');
        if (isOpen) {
          dropdown.classList.remove('open', 'active');
        } else {
          dropdown.classList.add('open');
        }
      };

      // Close dropdown when clicking outside
      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !bell.contains(e.target)) {
          dropdown.classList.remove('open', 'active');
        }
      });
    }

    if (markReadBtn) {
      markReadBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.markAllAsRead();
      };
    }
  },

  async fetchNotifications() {
    try {
      const response = await fetch(this.apiEndpoint);
      if (!response.ok) return;

      const result = await response.json();
      if (result.status === 'success' && Array.isArray(result.data)) {
        this.processNotifications(result.data);
      }
    } catch (err) {
      // Quiet fail during network blip
    }
  },

  processNotifications(newItems) {
    this.notifications = newItems;

    // Detect new incoming notifications for live toast
    if (this.hasInitialLoaded) {
      newItems.forEach(item => {
        if (!this.knownIds.has(item.id) && !this.readIds.has(item.id)) {
          this.showToast(item);
        }
      });
    }

    // Update known set
    newItems.forEach(item => this.knownIds.add(item.id));
    this.hasInitialLoaded = true;
    this.saveReadState();

    this.render();
  },

  render() {
    const badge = document.getElementById('notifBadge') || document.querySelector('.notification-icon .badge');
    const list = document.querySelector('.notif-list') || document.querySelector('.notification-dropdown .notif-list');

    const unreadItems = this.notifications.filter(n => !this.readIds.has(n.id));
    const unreadCount = unreadItems.length;

    // Update Badge
    if (badge) {
      if (unreadCount > 0) {
        badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
        badge.style.display = 'flex';
        badge.classList.remove('bounce');
        void badge.offsetWidth; // trigger reflow
        badge.classList.add('bounce');
      } else {
        badge.style.display = 'none';
        badge.textContent = '0';
      }
    }

    // Render Dropdown List
    if (list) {
      if (this.notifications.length === 0) {
        list.innerHTML = `
          <div class="notif-empty">
            <i class="fa-regular fa-bell-slash"></i>
            <span>All caught up! No active security alerts.</span>
          </div>
        `;
        return;
      }

      list.innerHTML = this.notifications.map(item => {
        const isRead = this.readIds.has(item.id);
        const typeClass = item.type || 'info';
        const iconClass = item.icon || (typeClass === 'danger' ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-bell');

        return `
          <div class="notif-item ${isRead ? '' : 'unread'}" data-id="${item.id}" data-url="${item.url || ''}">
            <div class="notif-icon ${typeClass}">
              <i class="${iconClass}"></i>
            </div>
            <div class="notif-body">
              <p class="notif-title">
                ${this.escapeHtml(item.title)}
              </p>
              <p class="notif-desc">${this.escapeHtml(item.desc || item.message || '')}</p>
              <span class="notif-time">${this.escapeHtml(item.time || 'Recently')}</span>
            </div>
            ${!isRead ? '<span class="notif-unread-dot"></span>' : ''}
          </div>
        `;
      }).join('');

      // Attach click events on individual notification cards
      list.querySelectorAll('.notif-item').forEach(el => {
        el.addEventListener('click', () => {
          const id = el.getAttribute('data-id');
          const targetUrl = el.getAttribute('data-url');
          if (id) {
            this.readIds.add(id);
            this.saveReadState();
            this.render();
          }
          if (targetUrl && targetUrl !== '#' && targetUrl !== 'javascript:void(0)') {
            window.location.href = targetUrl;
          }
        });
      });
    }
  },

  markAllAsRead() {
    this.notifications.forEach(item => this.readIds.add(item.id));
    this.saveReadState();
    this.render();
  },

  showToast(item) {
    const container = document.getElementById('ugJsoToastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const typeClass = item.type || 'info';
    toast.className = `ug-jso-toast ${typeClass}`;
    const iconClass = item.icon || 'fa-solid fa-bell';

    toast.innerHTML = `
      <div class="ug-jso-toast-icon">
        <i class="${iconClass}"></i>
      </div>
      <div class="ug-jso-toast-content">
        <div class="ug-jso-toast-title">${this.escapeHtml(item.title)}</div>
        <p class="ug-jso-toast-desc">${this.escapeHtml(item.desc || item.message || '')}</p>
      </div>
    `;

    toast.onclick = () => {
      this.readIds.add(item.id);
      this.saveReadState();
      this.render();
      if (item.url) window.location.href = item.url;
      toast.remove();
    };

    container.appendChild(toast);

    // Auto-remove after 4.5 seconds
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(50px)';
        setTimeout(() => toast.remove(), 250);
      }
    }, 4500);
  },

  startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      this.fetchNotifications();
    }, this.pollIntervalMs);
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g,
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => JsoNotifications.init());
} else {
  JsoNotifications.init();
}
