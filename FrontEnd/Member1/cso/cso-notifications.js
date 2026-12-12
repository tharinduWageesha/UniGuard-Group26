/**
 * UniGuard CSO Real-Time Notification Subsystem (Simplified)
 * Displays straightforward notifications:
 *   - "You've received a new Critical Incident"
 *   - "You've received a new Visitor Request"
 *   - "You've received a new Event"
 *   - "You've received a new Report"
 */

const CsoNotifications = {
  apiEndpoint: '/Uniguard/BackEnd/index.php?action=get_cso_notifications',
  pollIntervalMs: 5000,
  notifications: [],
  knownIds: new Set(),
  readIds: new Set(),
  hasInitialLoaded: false,
  pollTimer: null,
  audioCtx: null,

  init() {
    this.loadReadState();
    this.ensureUiMounted();
    this.fetchNotifications();
    this.startPolling();
  },

  loadReadState() {
    try {
      const stored = localStorage.getItem('uniguard_cso_read_notifs');
      if (stored) {
        this.readIds = new Set(JSON.parse(stored));
      }
      const knownStored = sessionStorage.getItem('uniguard_cso_known_notifs');
      if (knownStored) {
        this.knownIds = new Set(JSON.parse(knownStored));
      }
    } catch (e) {
      this.readIds = new Set();
      this.knownIds = new Set();
    }
  },

  saveReadState() {
    try {
      localStorage.setItem('uniguard_cso_read_notifs', JSON.stringify(Array.from(this.readIds)));
      sessionStorage.setItem('uniguard_cso_known_notifs', JSON.stringify(Array.from(this.knownIds)));
    } catch (e) {}
  },

  ensureUiMounted() {
    // 1. Toast Container
    if (!document.getElementById('ugToastContainer')) {
      const toastContainer = document.createElement('div');
      toastContainer.id = 'ugToastContainer';
      toastContainer.className = 'ug-toast-container';
      document.body.appendChild(toastContainer);
    }

    // 2. Bell & Dropdown hookup
    const notifIcon = document.getElementById('notificationBtn') || document.querySelector('.notification-icon');
    if (!notifIcon) return;

    let wrapper = notifIcon.closest('.notification-wrapper');
    if (!wrapper) {
      wrapper = document.createElement('div');
      wrapper.className = 'notification-wrapper';
      notifIcon.parentNode.insertBefore(wrapper, notifIcon);
      wrapper.appendChild(notifIcon);
    }

    // Ensure Badge exists
    let badge = notifIcon.querySelector('.badge') || document.getElementById('notifBadge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'badge';
      badge.id = 'notifBadge';
      notifIcon.appendChild(badge);
    }

    // Ensure Dropdown exists
    let dropdown = document.getElementById('notificationDropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.id = 'notificationDropdown';
      dropdown.className = 'notification-dropdown';
      wrapper.appendChild(dropdown);
    }

    // Attach click listener to Bell Icon
    notifIcon.onclick = (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('active');
    };

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (dropdown && !dropdown.contains(e.target) && !notifIcon.contains(e.target)) {
        dropdown.classList.remove('active');
      }
    });
  },

  getSimpleMessage(category) {
    switch (category) {
      case 'incident':
        return "You've received a new Critical Incident";
      case 'visitor':
        return "You've received a new Visitor Request";
      case 'event':
        return "You've received a new Event";
      case 'report':
        return "You've received a new Report";
      default:
        return "You've received a new notification";
    }
  },

  async fetchNotifications() {
    try {
      const response = await fetch(this.apiEndpoint);
      if (!response.ok) return;

      const result = await response.json();
      if (result.status !== 'success' || !Array.isArray(result.data)) return;

      const incoming = result.data;

      // Detect brand new notifications for real-time Alert / Toast
      if (this.hasInitialLoaded) {
        incoming.forEach(item => {
          if (!this.knownIds.has(item.id)) {
            // New real-time arrival!
            this.playNotificationSound();
            this.showToast(item);
            this.triggerBellBounce();
          }
        });
      }

      // Update state
      incoming.forEach(item => this.knownIds.add(item.id));
      this.notifications = incoming;
      this.hasInitialLoaded = true;
      this.saveReadState();

      // Render updated UI
      this.renderDropdown();
      this.updateBadge();
    } catch (err) {
      // Quiet fail during background network hiccups
    }
  },

  startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      this.fetchNotifications();
    }, this.pollIntervalMs);
  },

  getUnreadCount() {
    return this.notifications.filter(n => !this.readIds.has(n.id)).length;
  },

  updateBadge() {
    const badge = document.getElementById('notifBadge') || document.querySelector('.notification-icon .badge');
    if (!badge) return;

    const unread = this.getUnreadCount();
    if (unread > 0) {
      badge.textContent = unread > 99 ? '99+' : unread;
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  },

  triggerBellBounce() {
    const badge = document.getElementById('notifBadge') || document.querySelector('.notification-icon .badge');
    if (badge) {
      badge.classList.remove('bounce');
      void badge.offsetWidth;
      badge.classList.add('bounce');
    }
  },

  playNotificationSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();

      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.12);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.41);
    } catch (e) {}
  },

  showToast(item) {
    const container = document.getElementById('ugToastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `ug-toast ${item.category}`;

    const simpleMsg = this.getSimpleMessage(item.category);

    toast.innerHTML = `
      <div class="ug-toast-icon" style="background: ${item.bg_color}; color: ${item.color};">
        <i class="${item.icon}"></i>
      </div>
      <div class="ug-toast-content">
        <div class="ug-toast-title">${this.escape(simpleMsg)}</div>
        <div class="ug-toast-actions">
          <span style="font-size: 0.72rem; color: #94a3b8;">${item.time_ago}</span>
          <a href="${item.url}" class="ug-toast-btn" onclick="CsoNotifications.markAsRead('${item.id}')">
            View <i class="fa-solid fa-arrow-right"></i>
          </a>
        </div>
      </div>
      <button type="button" class="ug-toast-close" title="Dismiss">&times;</button>
    `;

    const closeBtn = toast.querySelector('.ug-toast-close');
    closeBtn.onclick = () => this.dismissToast(toast);

    setTimeout(() => this.dismissToast(toast), 6000);

    toast.onclick = (e) => {
      if (e.target.closest('.ug-toast-close') || e.target.closest('.ug-toast-btn')) return;
      this.markAsRead(item.id);
      window.location.href = item.url;
    };

    container.appendChild(toast);
  },

  dismissToast(toast) {
    if (!toast || toast.classList.contains('dismissing')) return;
    toast.classList.add('dismissing');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  },

  markAsRead(id) {
    this.readIds.add(id);
    this.saveReadState();
    this.updateBadge();
    this.renderDropdown();
  },

  markAllAsRead() {
    this.notifications.forEach(n => this.readIds.add(n.id));
    this.saveReadState();
    this.updateBadge();
    this.renderDropdown();
  },

  renderDropdown() {
    const dropdown = document.getElementById('notificationDropdown');
    if (!dropdown) return;

    const unreadCount = this.getUnreadCount();

    let itemsHtml = '';
    if (this.notifications.length === 0) {
      itemsHtml = `
        <div class="notif-empty">
          <i class="fa-regular fa-bell-slash"></i>
          <p>No new notifications</p>
        </div>
      `;
    } else {
      itemsHtml = this.notifications.map(item => {
        const isRead = this.readIds.has(item.id);
        const unreadClass = isRead ? '' : 'unread';
        const simpleMsg = this.getSimpleMessage(item.category);

        return `
          <div class="notif-item ${unreadClass}" onclick="CsoNotifications.handleItemClick('${item.id}', '${item.url}')">
            <div class="notif-icon-box" style="background: ${item.bg_color}; color: ${item.color};">
              <i class="${item.icon}"></i>
            </div>
            <div class="notif-content-box">
              <div class="notif-item-title">${this.escape(simpleMsg)}</div>
              <div class="notif-time-text">${item.time_ago}</div>
            </div>
            ${!isRead ? '<span class="notif-unread-dot" title="Unread"></span>' : ''}
          </div>
        `;
      }).join('');
    }

    dropdown.innerHTML = `
      <div class="notif-header">
        <div class="notif-header-title">
          <i class="fa-solid fa-bell"></i>
          <span>Notifications</span>
          ${unreadCount > 0 ? `<span class="notif-unread-count-pill">${unreadCount}</span>` : ''}
        </div>
        ${unreadCount > 0 ? `<button type="button" class="btn-mark-read" onclick="CsoNotifications.markAllAsRead()">Mark all as read</button>` : ''}
      </div>

      <div class="notif-body">
        ${itemsHtml}
      </div>
    `;
  },

  handleItemClick(id, url) {
    this.markAsRead(id);
    const dropdown = document.getElementById('notificationDropdown');
    if (dropdown) dropdown.classList.remove('active');
    window.location.href = url;
  },

  escape(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
};

// Global accessor functions for backwards compatibility with inline event attributes
function toggleNotifications(event) {
  if (event) event.stopPropagation();
  const dropdown = document.getElementById('notificationDropdown');
  if (dropdown) dropdown.classList.toggle('active');
}

function markAllAsRead() {
  CsoNotifications.markAllAsRead();
}

// Auto-initialize when document is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => CsoNotifications.init());
} else {
  CsoNotifications.init();
}
