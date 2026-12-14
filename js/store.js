/* ==========================================================================
   Elite Escapes Travel — Centralized Data Store & Shell Controller (Stage 1)
   ========================================================================== */

const STORAGE_KEY = 'elite_escapes_crm_v1';

const DEFAULT_DATA = {
  theme: 'light',
  org: {
    name: 'Elite Escapes Travel',
    code: 'EETEXM',
    prefix: 'EET',
    currency: 'INR',
    gstin: '10ACLPV6091P1ZW',
    address: 'M-2/27, Sri Krishnapuri, Boring Road, Patna, Bihar - 800001'
  },
  users: [
    { id: 'u1', name: 'Abhishek Kumar', email: 'patna@eliteescapes.in', roles: ['Admin', 'Sales Head', 'Operation Head'] },
    { id: 'u2', name: 'Krishna R.V.', email: 'ops@eliteescapes.in', roles: ['Admin', 'Reservation Head', 'Accountant'] }
  ],
  trips: [
    {
      id: '5090065',
      guest: 'Mr. Rajiv Ranjan Jha',
      phone: '+91-9835011220',
      source: 'DQ',
      bookingType: 'Complete Package',
      destination: 'United States of America',
      startDate: '2027-01-14',
      nights: 1,
      adults: 2,
      children: 0,
      status: 'New Query',
      team: 'Abhishek Kumar',
      updatedAt: 'a day ago',
      tags: ['Visa Booking'],
      totalAmount: 185000,
      paidAmount: 0
    },
    {
      id: '5010310',
      guest: 'Mr. Jitendra Kishore Verma',
      phone: '+91-9431022441',
      source: 'REPEAT',
      bookingType: 'Complete Package',
      destination: 'Kerala',
      startDate: '2026-12-25',
      nights: 5,
      adults: 8,
      children: 2,
      status: 'In Progress',
      team: 'Krishna R.V.',
      updatedAt: '10 days ago',
      tags: ['Package Customized', 'Flight Booking'],
      totalAmount: 245000,
      paidAmount: 100000
    },
    {
      id: '4805181',
      guest: 'Mrs. Neha Mishra',
      phone: '+91-9934567812',
      source: 'DQ',
      bookingType: 'Complete Package',
      destination: 'Singapore',
      startDate: '2027-01-09',
      nights: 6,
      adults: 2,
      children: 2,
      status: 'Converted',
      team: 'Krishna R.V.',
      updatedAt: 'on 5 Nov, 2026',
      tags: ['Package Customized', 'Visa Booking'],
      totalAmount: 192000,
      paidAmount: 120000
    },
    {
      id: '5095715',
      guest: 'Mr. Rahul Benipuri',
      phone: '+91-9123456780',
      source: 'DQ',
      bookingType: 'Complete Package',
      destination: 'Mumbai',
      startDate: '2026-12-12',
      nights: 1,
      adults: 2,
      children: 1,
      status: 'On Trip',
      team: 'Abhishek Kumar',
      updatedAt: 'Today',
      tags: ['Hotel Only'],
      totalAmount: 25485,
      paidAmount: 0
    }
  ],
  payments: [
    { id: 'p1', type: 'incoming', tripId: '5043246', guest: 'Ms. Henal Mehta', amount: 1242, dueDate: 'Today', status: 'Upcoming' },
    { id: 'p2', type: 'incoming', tripId: '5043246', guest: 'Ms. Henal Mehta', amount: 19050, dueDate: 'Today', status: 'Upcoming' },
    { id: 'p3', type: 'incoming', tripId: '4809296', guest: 'Mrs. Aradhya Singh', amount: 16500, dueDate: 'in 3 days', status: 'Upcoming' },
    { id: 'p4', type: 'incoming', tripId: '5095715', guest: 'Mr. Rahul Benipuri', amount: 25485, dueDate: 'Overdue', status: 'Overdue' },
    { id: 'p5', type: 'outgoing', tripId: '5010310', supplier: 'Harsh Travels', amount: 24414.86, dueDate: 'Yesterday', status: 'Overdue' }
  ],
  followups: [
    { id: 'f1', tripId: '5010310', guest: 'Mr. Jitendra Kishore Verma', note: 'Confirm Munnar resort room upgrade', due: 'Today', done: false },
    { id: 'f2', tripId: '5090065', guest: 'Mr. Rajiv Ranjan Jha', note: 'Collect US B1/B2 DS-160 details', due: 'Yesterday', done: false }
  ],
  services: {
    hotels: [
      { id: 'h1', name: 'Zone Connect By The Park Katra', city: 'Katra', stars: 4, meals: ['AP', 'CP', 'MAP', 'EP'], roomType: 'Standard Room', childAge: '6-12yo' },
      { id: 'h2', name: 'Grand Salween Pahalgam', city: 'Pahalgam', stars: 3, meals: ['CP', 'MAP', 'EP'], roomType: 'Family Room', childAge: '6-12yo' }
    ],
    transport: [
      { id: 't1', from: 'Darjeeling', to: 'Gangtok', service: 'Drive to Next Destination', cab: 'Innova Crysta', rate: 6500 },
      { id: 't2', from: 'Darjeeling', to: 'Pelling', service: 'Scenic Drive via Namchi', cab: 'Innova Crysta', rate: 7200 }
    ],
    activities: [],
    visas: [
      { id: 'v1', country: 'Singapore', name: 'Singapore Visa', type: 'Tourist Visa (Hotel Stay)', rate: 3200 },
      { id: 'v2', country: 'United States', name: 'US Visa', type: 'B1/B2', rate: 21610 }
    ]
  },
  suppliers: [
    { id: 's1', category: 'Transport', name: 'Harsh Travels', contact: 'Sanjeev Sharma', phone: '+91-9811002233', payable: 24414.86 },
    { id: 's2', category: 'Transport', name: 'Travel Da Gama', contact: 'Wasim', phone: '+91-9822003344', payable: 0 }
  ],
  notifications: [
    { id: 'n1', category: 'payments', title: 'Overdue Balance: INR 25,485', desc: 'Trip #5095715 (Mr. Rahul Benipuri • Mumbai)', time: '10m ago', unread: true },
    { id: 'n2', category: 'followups', title: 'Follow-up Due Today', desc: 'Mr. Jitendra Kishore Verma (#5010310 Kerala)', time: '1h ago', unread: true },
    { id: 'n3', category: 'leads', title: 'New Direct Query Assigned', desc: 'Mr. Rajiv Ranjan Jha (#5090065 USA Visa)', time: 'Yesterday', unread: true }
  ]
};

const Store = {
  state: null,

  init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    this.state = saved ? JSON.parse(saved) : structuredClone(DEFAULT_DATA);
    this.save();
    this.applyTheme(this.state.theme);
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  },

  applyTheme(theme) {
    this.state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const emojiEl = document.getElementById('themeEmoji');
    if (emojiEl) emojiEl.textContent = theme === 'dark' ? '🌙' : '☀️';
    this.save();
  },

  toggleTheme() {
    this.applyTheme(this.state.theme === 'dark' ? 'light' : 'dark');
  },

  getTrips() { return this.state.trips; },
  addTrip(trip) {
    this.state.trips.unshift(trip);
    this.save();
  },
  updateTrip(id, patch) {
    const idx = this.state.trips.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.state.trips[idx] = { ...this.state.trips[idx], ...patch };
      this.save();
    }
  }
};

/* ==========================================================================
   Shell UI Wiring (Theme, Dropdowns, Global Search, Notification Popover)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  Store.init();

  // 1. Theme Switcher (☀️ / 🌙)
  document.getElementById('themeToggle')?.addEventListener('click', () => Store.toggleTheme());

  // 2. Top Dropdown Menus & Mobile Drawer
  const navDropdowns = document.querySelectorAll('.nav-dropdown');
  navDropdowns.forEach(drop => {
    const btn = drop.querySelector('.nav-btn');
    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = drop.classList.contains('open');
      navDropdowns.forEach(d => d.classList.remove('open'));
      if (!wasOpen) drop.classList.add('open');
    });
  });

  document.getElementById('mobileMenuBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('primaryNav')?.classList.toggle('mobile-open');
  });

  document.addEventListener('click', () => {
    navDropdowns.forEach(d => d.classList.remove('open'));
    document.getElementById('globalSearchResults')?.classList.add('hidden');
  });

  // 3. Notification Popover Logic
  const bellBtn = document.getElementById('notifBellBtn');
  const popover = document.getElementById('notifPopover');
  const backdrop = document.getElementById('notifBackdrop');
  const notifList = document.getElementById('notifList');
  const badge = document.getElementById('notifUnreadBadge');
  const subtitle = document.getElementById('notifSubtitle');
  let activeFilter = 'all';

  function renderNotifications() {
    const items = Store.state.notifications;
    const unreadCount = items.filter(n => n.unread).length;
    badge.textContent = unreadCount;
    badge.classList.toggle('hidden', unreadCount === 0);
    subtitle.textContent = `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}`;

    const filtered = activeFilter === 'all' ? items : items.filter(n => n.category === activeFilter);
    notifList.innerHTML = filtered.length
      ? filtered.map(n => `
          <div class="notif-item ${n.unread ? 'unread' : ''}" data-id="${n.id}">
            <div class="notif-item-top">
              <span class="status-pill ${n.category === 'payments' ? 'danger' : 'info'}">${n.category.toUpperCase()}</span>
              <span class="muted-text">${n.time}</span>
            </div>
            <div class="notif-item-title">${n.title}</div>
            <div class="muted-text">${n.desc}</div>
          </div>
        `).join('')
      : `<p class="muted-text" style="text-align:center;padding:16px;">No notifications in this category.</p>`;

    notifList.querySelectorAll('.notif-item').forEach(el => {
      el.addEventListener('click', () => {
        const target = Store.state.notifications.find(x => x.id === el.dataset.id);
        if (target) { target.unread = false; Store.save(); renderNotifications(); }
      });
    });
  }

  function toggleNotif(forceClose = false) {
    const isHidden = popover.classList.contains('hidden');
    const shouldOpen = !forceClose && isHidden;
    popover.classList.toggle('hidden', !shouldOpen);
    backdrop.classList.toggle('hidden', !shouldOpen);
    bellBtn.setAttribute('aria-expanded', String(shouldOpen));
    if (shouldOpen) renderNotifications();
  }

  bellBtn?.addEventListener('click', (e) => { e.stopPropagation(); toggleNotif(); });
  backdrop?.addEventListener('click', () => toggleNotif(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleNotif(true); });

  document.getElementById('markAllReadBtn')?.addEventListener('click', () => {
    Store.state.notifications.forEach(n => n.unread = false);
    Store.save();
    renderNotifications();
  });

  document.querySelectorAll('#notifFilterTabs .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#notifFilterTabs .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderNotifications();
    });
  });

  renderNotifications();

  // 4. Global Trip Search
  const searchInput = document.getElementById('globalTripSearch');
  const searchBox = document.getElementById('globalSearchResults');
  searchInput?.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) { searchBox.classList.add('hidden'); return; }
    const matches = Store.getTrips().filter(t =>
      t.id.includes(q) || t.guest.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q) || t.phone.includes(q)
    );
    searchBox.innerHTML = matches.length
      ? matches.map(t => `
          <div class="notif-item" style="margin-bottom:6px;">
            <div class="notif-item-title">#${t.id} • ${t.guest}</div>
            <div class="muted-text">${t.destination} • ${t.status}</div>
          </div>
        `).join('')
      : `<div class="muted-text" style="padding:8px;">No matching trips found.</div>`;
    searchBox.classList.remove('hidden');
  });

  // 5. Render Stage 1 Quick Counters on Shell Preview
  const quickCounts = document.getElementById('shellQuickCounts');
  if (quickCounts) {
    quickCounts.innerHTML = `
      <div class="mini-pill-stat"><strong>${Store.getTrips().length}</strong> Trips</div>
      <div class="mini-pill-stat"><strong>${Store.state.payments.length}</strong> Payment Entries</div>
      <div class="mini-pill-stat"><strong>${Store.state.services.hotels.length}</strong> Hotels</div>
    `;
  }
});