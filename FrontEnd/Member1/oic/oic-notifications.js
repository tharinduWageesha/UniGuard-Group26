/**
 * ========================================================
 * UNIGUARD OIC REAL-TIME NOTIFICATION SUBSYSTEM
 * Short, sweet real-time alerts for Officer in Charge (OIC).
 * Live-polls CSO directives, incidents, visitor passes,
 * night vehicle requests, and campus event assignments.
 * ========================================================
 */

const OicNotifications = {
  apiBase: '/Uniguard/BackEnd/index.php?action=get_oic_notifications',
  pollIntervalMs: 7000,
  notifications: [],
  readIds: new Set(),
  knownIds: new Set(),
  hasInitialLoaded: false,
  pollTimer: null,

  init() {
    this.loadReadState();
    this.ensureToastContainer();
    this.enhanceDropdownHeader();
    this.bindEvents();
    this.fetchNotifications();
    this.startPolling();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.fetchNotifications();
      }
    });
  },

  getEndpointUrl() {
    let url = this.apiBase;
    try {
      const raw =
        sessionStorage.getItem('uniguard_user') ||
        localStorage.getItem('uniguard_user') ||
        sessionStorage.getItem('user') ||
        localStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw);
        if (u && u.id) url += `&oic_id=${encodeURIComponent(u.id)}`;
        const sector = u?.assigned_sector || u?.meta_data?.assigned_sector || '';
        if (sector) url += `&sector=${encodeURIComponent(sector)}`;
      }
    } catch (e) {}
    return url;
  },

  loadReadState() {
    try {
      const storedRead = localStorage.getItem('uniguard_oic_read_notifs');
      if (storedRead) this.readIds = new Set(JSON.parse(storedRead));

      const storedKnown = sessionStorage.getItem('uniguard_oic_known_notifs');
      if (storedKnown) this.knownIds = new Set(JSON.parse(storedKnown));
    } catch (e) {
      this.readIds = new Set();
      this.knownIds = new Set();
    }
  },

  saveReadState() {
    try {
      localStorage.setItem('uniguard_oic_read_notifs', JSON.stringify(Array.from(this.readIds)));
      sessionStorage.setItem('uniguard_oic_known_notifs', JSON.stringify(Array.from(this.knownIds)));
    } catch (e) {}
  },

  ensureToastContainer() {
    if (!document.getElementById('ugOicToastContainer')) {
      const container = document.createElement('div');
      container.id = 'ugOicToastContainer';
      container.className = 'ug-oic-toast-container';
      document.body.appendChild(container);
    }
  },

  enhanceDropdownHeader() {
    const headerTitle = document.querySelector('#notifDropdown .notif-header h4');
    if (headerTitle && !headerTitle.querySelector('.notif-live-dot')) {
      headerTitle.innerHTML = `<span class="notif-live-dot" title="Live updates active"></span> Notifications`;
    }
    const footerLink = document.querySelector('#notifDropdown .notif-footer');
    if (footerLink) {
      footerLink.setAttribute('href', '/Uniguard/FrontEnd/Member1/oic/incidents/incidents.html');
      footerLink.textContent = 'View All Incident Alerts';
    }
  },

  bindEvents() {
    const bell = document.getElementById('notifBell') || document.querySelector('.notification-icon');
    const dropdown = document.getElementById('notifDropdown') || document.querySelector('.notification-dropdown');
    const markReadBtn = document.getElementById('notifMarkRead');

    if (bell && dropdown) {
      // Clone bell to strip any legacy inline toggle listeners cleanly
      const freshBell = bell.cloneNode(true);
      bell.parentNode.replaceChild(freshBell, bell);

      freshBell.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.contains('open') || dropdown.classList.contains('active');
        if (isOpen) {
          dropdown.classList.remove('open', 'active');
        } else {
          dropdown.classList.add('open');
        }
      });

      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !freshBell.contains(e.target)) {
          dropdown.classList.remove('open', 'active');
        }
      });
    }

    if (markReadBtn) {
      const freshBtn = markReadBtn.cloneNode(true);
      markReadBtn.parentNode.replaceChild(freshBtn, markReadBtn);
      freshBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.markAllAsRead();
      });
    }
  },

  async fetchNotifications() {
    try {
      const response = await fetch(this.getEndpointUrl());
      if (!response.ok) return;

      const result = await response.json();
      if (result.status === 'success' && Array.isArray(result.data)) {
        this.processNotifications(result.data);
      }
    } catch (err) {
      // Silent retry on transient network error
    }
  },

  processNotifications(newItems) {
    this.notifications = newItems;

    // Show crisp toast for brand-new alerts arriving after initial load
    if (this.hasInitialLoaded) {
      let shown = 0;
      newItems.forEach((item) => {
        if (!this.knownIds.has(item.id) && !this.readIds.has(item.id) && shown < 2) {
          this.showToast(item);
          shown++;
        }
      });
    }

    newItems.forEach((item) => this.knownIds.add(item.id));
    this.hasInitialLoaded = true;
    this.saveReadState();
    this.render();
  },

  render() {
    const badge = document.getElementById('notifBadge') || document.querySelector('.notification-icon .badge');
    const list = document.querySelector('#notifDropdown .notif-list') || document.querySelector('.notif-list');

    const unreadCount = this.notifications.filter((n) => !this.readIds.has(n.id)).length;

    if (badge) {
      if (unreadCount > 0) {
        const nextText = unreadCount > 99 ? '99+' : String(unreadCount);
        const changed = badge.textContent !== nextText || badge.style.display === 'none';
        badge.textContent = nextText;
        badge.style.display = 'flex';
        if (changed) {
          badge.classList.remove('bounce');
          void badge.offsetWidth;
          badge.classList.add('bounce');
        }
      } else {
        badge.style.display = 'none';
        badge.textContent = '0';
      }
    }

    if (!list) return;

    if (this.notifications.length === 0) {
      list.innerHTML = `
        <div class="notif-empty">
          <i class="fa-regular fa-bell-slash"></i>
          <span>All clear! No new OIC alerts.</span>
        </div>
      `;
      return;
    }

    list.innerHTML = this.notifications.map((item) => {
      const isRead = this.readIds.has(item.id);
      const typeClass = item.type || 'info';
      const iconClass = item.icon || 'fa-solid fa-bell';

      return `
        <div class="notif-item ${isRead ? '' : 'unread'}" data-id="${this.escapeHtml(item.id)}" data-url="${this.escapeHtml(item.url || '')}">
          <div class="notif-icon ${this.escapeHtml(typeClass)}">
            <i class="${this.escapeHtml(iconClass)}"></i>
          </div>
          <div class="notif-body">
            <p class="notif-title">${this.escapeHtml(item.title)}</p>
            <p class="notif-desc" title="${this.escapeHtml(item.desc || '')}">${this.escapeHtml(item.desc || '')}</p>
            <span class="notif-time">${this.escapeHtml(item.time || 'Just now')}</span>
          </div>
          ${!isRead ? '<span class="notif-unread-dot"></span>' : ''}
        </div>
      `;
    }).join('');

    list.querySelectorAll('.notif-item').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-id');
        const targetUrl = el.getAttribute('data-url');
        if (id) {
          this.readIds.add(id);
          this.saveReadState();
          this.render();
        }
        if (targetUrl && targetUrl !== '#') {
          window.location.href = targetUrl;
        }
      });
    });
  },

  markAllAsRead() {
    this.notifications.forEach((item) => this.readIds.add(item.id));
    this.saveReadState();
    this.render();
  },

  showToast(item) {
    const container = document.getElementById('ugOicToastContainer');
    if (!container) return;

    const typeClass = item.type || 'info';
    const iconClass = item.icon || 'fa-solid fa-bell';
    const toast = document.createElement('div');
    toast.className = `ug-oic-toast ${typeClass}`;

    toast.innerHTML = `
      <div class="ug-oic-toast-icon"><i class="${this.escapeHtml(iconClass)}"></i></div>
      <div class="ug-oic-toast-content">
        <div class="ug-oic-toast-title">${this.escapeHtml(item.title)}</div>
        <p class="ug-oic-toast-desc">${this.escapeHtml(item.desc || '')}</p>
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

    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(40px)';
        setTimeout(() => toast.remove(), 220);
      }
    }, 4500);
  },

  startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => this.fetchNotifications(), this.pollIntervalMs);
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, (tag) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag));
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => OicNotifications.init());
} else {
  OicNotifications.init();
}
