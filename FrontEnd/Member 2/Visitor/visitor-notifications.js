/**
 * UniGuard Visitor Real-Time Notification Subsystem
 * Simple, Clean Dropdown Notification System (Matching CSO Style)
 */

const VisitorNotifications = {
  apiEndpoint: '/Uniguard/BackEnd/index.php?action=get_visitor_notifications',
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
      const stored = localStorage.getItem('uniguard_visitor_read_notifs');
      if (stored) {
        this.readIds = new Set(JSON.parse(stored));
      }
      const knownStored = sessionStorage.getItem('uniguard_visitor_known_notifs');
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
      localStorage.setItem('uniguard_visitor_read_notifs', JSON.stringify(Array.from(this.readIds)));
      sessionStorage.setItem('uniguard_visitor_known_notifs', JSON.stringify(Array.from(this.knownIds)));
    } catch (e) {}
  },

  ensureUiMounted() {
    // 1. Toast Container
    if (!document.getElementById('ugVisitorToastContainer')) {
      const toastContainer = document.createElement('div');
      toastContainer.id = 'ugVisitorToastContainer';
      toastContainer.className = 'ug-toast-container';
      document.body.appendChild(toastContainer);
    }

    // 2. Bell & Dropdown hookup
    const notifBtn = document.querySelector('[data-notif-btn]') || document.querySelector('.notif-btn');
    if (!notifBtn) return;

    let wrapper = notifBtn.closest('.topbar-notif');
    if (!wrapper) {
      wrapper = document.createElement('div');
      wrapper.className = 'topbar-notif';
      notifBtn.parentNode.insertBefore(wrapper, notifBtn);
      wrapper.appendChild(notifBtn);
    }

    // Ensure Badge exists
    let badge = notifBtn.querySelector('.notif-badge') || document.getElementById('notifCountBadge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'notif-badge';
      badge.id = 'notifCountBadge';
      notifBtn.appendChild(badge);
    }

    // Ensure Dropdown exists
    let dropdown = document.querySelector('[data-notif-dropdown]') || document.getElementById('notifDropdown') || wrapper.querySelector('.notif-dropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.id = 'notifDropdown';
      dropdown.className = 'notif-dropdown';
      dropdown.setAttribute('data-notif-dropdown', '');
      wrapper.appendChild(dropdown);
    }

    // Attach click listener to Bell Icon
    notifBtn.onclick = (e) => {
      e.stopPropagation();
      const isActive = dropdown.classList.contains('active');
      if (!isActive) {
        this.renderDropdown();
        dropdown.classList.add('active');
      } else {
        dropdown.classList.remove('active');
      }
    };

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (dropdown && !dropdown.contains(e.target) && !notifBtn.contains(e.target)) {
        dropdown.classList.remove('active');
      }
    });
  },

  async fetchNotifications() {
    try {
      let queryParams = '';
      if (window.Auth && typeof window.Auth.getCurrentUser === 'function') {
        const u = window.Auth.getCurrentUser();
        if (u) {
          if (u.id) queryParams += `&user_id=${encodeURIComponent(u.id)}`;
          if (u.email) queryParams += `&email=${encodeURIComponent(u.email)}`;
        }
      }

      const res = await fetch(`${this.apiEndpoint}${queryParams}`);
      const data = await res.json();

      if (res.ok && data.status === 'success' && Array.isArray(data.data)) {
        const incoming = data.data;

        // Check for new notifications to trigger live toast & sound chime
        if (this.hasInitialLoaded) {
          incoming.forEach((item) => {
            if (!this.knownIds.has(item.id)) {
              this.showToast(item);
              this.playNotificationSound();
              this.triggerBellBounce();
            }
          });
        }

        // Update state
        incoming.forEach((item) => this.knownIds.add(item.id));
        this.notifications = incoming;
        this.hasInitialLoaded = true;
        this.saveReadState();

        // Render updated UI
        this.renderDropdown();
        this.updateBadge();
      }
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
    return this.notifications.filter((n) => !this.readIds.has(n.id)).length;
  },

  updateBadge() {
    const badges = document.querySelectorAll('.notif-badge, #notifCountBadge');
    const unread = this.getUnreadCount();
    badges.forEach((b) => {
      if (unread > 0) {
        b.textContent = unread > 99 ? '99+' : unread;
        b.style.display = 'flex';
      } else {
        b.style.display = 'none';
      }
    });
  },

  triggerBellBounce() {
    const badge = document.getElementById('notifCountBadge') || document.querySelector('.notif-badge');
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
      osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.12);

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
    const container = document.getElementById('ugVisitorToastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'ug-toast';

    const bgColor = item.bg_color || '#ede9fe';
    const iconColor = item.color || '#7c3aed';
    const iconClass = item.icon || 'fa-solid fa-id-card';

    toast.innerHTML = `
      <div class="ug-toast-icon" style="background: ${bgColor}; color: ${iconColor};">
        <i class="${iconClass}"></i>
      </div>
      <div class="ug-toast-content">
        <div class="ug-toast-title">${this.escape(item.title)}</div>
        <div class="ug-toast-actions">
          <span style="font-size: 0.74rem; color: #94a3b8;">${item.time_ago || 'Just now'}</span>
          <a href="${item.url || '#'}" class="ug-toast-btn" onclick="VisitorNotifications.handleItemClick('${item.id}', '${item.url || '#'}')">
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
      this.handleItemClick(item.id, item.url || '#');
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

  markAllAsRead(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    this.notifications.forEach((n) => this.readIds.add(n.id));
    this.saveReadState();
    this.updateBadge();
    this.renderDropdown();
  },

  renderDropdown() {
    const dropdown = document.querySelector('[data-notif-dropdown]') || document.getElementById('notifDropdown');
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
      itemsHtml = this.notifications
        .map((item) => {
          const isRead = this.readIds.has(item.id);
          const unreadClass = isRead ? '' : 'unread';
          const bgColor = item.bg_color || '#ede9fe';
          const iconColor = item.color || '#7c3aed';
          const iconClass = item.icon || 'fa-solid fa-id-card';
          const targetUrl = item.url || '../approvalStatus/approvalStatus.html';

          return `
            <div class="notif-item ${unreadClass}" onclick="VisitorNotifications.handleItemClick('${item.id}', '${targetUrl}')">
              <div class="notif-icon-box" style="background: ${bgColor}; color: ${iconColor};">
                <i class="${iconClass}"></i>
              </div>
              <div class="notif-content-box">
                <div class="notif-item-title">${this.escape(item.title)}</div>
                <div class="notif-time-text">${item.time_ago || 'Just now'}</div>
              </div>
              ${!isRead ? '<span class="notif-unread-dot" title="Unread"></span>' : ''}
            </div>
          `;
        })
        .join('');
    }

    dropdown.innerHTML = `
      <div class="notif-header">
        <div class="notif-header-title">
          <i class="fa-solid fa-bell"></i>
          <span>Notifications</span>
          ${unreadCount > 0 ? `<span class="notif-unread-count-pill">${unreadCount}</span>` : ''}
        </div>
        ${unreadCount > 0 ? `<button type="button" class="btn-mark-read" onclick="VisitorNotifications.markAllAsRead(event)">Mark all as read</button>` : ''}
      </div>

      <div class="notif-body">
        ${itemsHtml}
      </div>
    `;
  },

  handleItemClick(id, url) {
    this.markAsRead(id);
    const dropdown = document.querySelector('[data-notif-dropdown]') || document.getElementById('notifDropdown');
    if (dropdown) dropdown.classList.remove('active');
    if (url && url !== '#') {
      window.location.href = url;
    }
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

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => VisitorNotifications.init());
} else {
  VisitorNotifications.init();
}
