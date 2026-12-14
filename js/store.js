const STORAGE_KEY = 'elite_escapes_crm_v1';

// Paste your Supabase Project URL & Anon Public Key here:
const SUPABASE_URL = '';      // e.g. 'https://xyzcompany.supabase.co'
const SUPABASE_ANON_KEY = ''; // e.g. 'eyJhbGciOiJIUzI1NiIsInR5cCI6...'

function relIsoDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_DATA = {
  theme: 'light',
  activeRole: 'Admin',
  org: {
    name: 'Elite Escapes Travel',
    code: 'EETEXM',
    prefix: 'EET',
    currency: 'INR',
    gstin: '10ACLPV6091P1ZW',
    supportPhone: '+91-7360062678',
    autoLockDays: 30,
    minMarkup: 10,
    address: 'M-2/27, Sri Krishnapuri, Boring Road, Patna, Bihar - 800001',
    bank: {
      accountName: 'Elite Escapes',
      bankName: 'Kotak Mahindra Bank',
      branch: 'PATNA BRANCH',
      ifsc: 'KKBK0005651',
      accountNumber: '5448265172'
    }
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
      bookingType: 'Visa Only',
      bookingTypes: ['Visa Only'],
      destination: 'United States of America',
      startDate: relIsoDate(18),
      nights: 10,
      adults: 2,
      children: 0,
      status: 'New Query',
      team: 'Abhishek Kumar',
      createdAt: relIsoDate(0),
      updatedAt: 'Today',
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
      bookingTypes: ['Complete Package'],
      destination: 'Kerala',
      startDate: relIsoDate(4),
      nights: 5,
      adults: 8,
      children: 2,
      status: 'In Progress',
      team: 'Krishna R.V.',
      createdAt: relIsoDate(-3),
      updatedAt: '3 days ago',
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
      bookingTypes: ['Complete Package'],
      destination: 'Singapore',
      startDate: relIsoDate(2),
      nights: 6,
      adults: 2,
      children: 2,
      status: 'Converted',
      team: 'Krishna R.V.',
      createdAt: relIsoDate(-10),
      updatedAt: 'Yesterday',
      tags: ['Package Customized', 'Visa Booking'],
      totalAmount: 192000,
      paidAmount: 120000
    },
    {
      id: '5095715',
      guest: 'Mr. Rahul Benipuri',
      phone: '+91-9123456780',
      source: 'DQ',
      bookingType: 'Hotel Only',
      bookingTypes: ['Hotel Only'],
      destination: 'Mumbai',
      startDate: relIsoDate(0),
      nights: 1,
      adults: 2,
      children: 1,
      status: 'On Trip',
      team: 'Abhishek Kumar',
      createdAt: relIsoDate(-2),
      updatedAt: 'Today',
      tags: ['Hotel Only'],
      totalAmount: 25485,
      paidAmount: 0
    }
  ],
  payments: [
    { id: 'p1', type: 'incoming', tripId: '5043246', guest: 'Ms. Henal Mehta', amount: 1242, dueDate: 'Today', status: 'Upcoming', verified: false, comment: '' },
    { id: 'p2', type: 'incoming', tripId: '5043246', guest: 'Ms. Henal Mehta', amount: 19050, dueDate: 'Today', status: 'Upcoming', verified: false, comment: '' },
    { id: 'p3', type: 'incoming', tripId: '4809296', guest: 'Mrs. Aradhya Singh', amount: 16500, dueDate: 'in 3 days', status: 'Upcoming', verified: false, comment: '' },
    { id: 'p4', type: 'incoming', tripId: '5095715', guest: 'Mr. Rahul Benipuri', amount: 25485, dueDate: 'Overdue', status: 'Overdue', verified: false, comment: '' },
    { id: 'p5', type: 'outgoing', tripId: '5010310', supplier: 'Harsh Travels', amount: 24414.86, dueDate: 'Yesterday', status: 'Overdue', verified: false, comment: '' }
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
  supabase: null,
  syncTimer: null,
  isApplyingRemote: false,
  isInitialCloudSyncing: false,
  activeViewName: 'dashboard',

  init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    this.state = saved ? JSON.parse(saved) : structuredClone(DEFAULT_DATA);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    this.applyTheme(this.state.theme);
    this.initCloudSync();
  },

  rerenderActiveView() {
    const map = {
      dashboard: () => window.DashboardView?.render(),
      trips: () => window.TripsView?.render(),
      bookings: () => window.BookingsView?.render(),
      accounting: () => window.AccountingView?.render(),
      services: () => window.ServicesView?.render(),
      suppliers: () => window.SuppliersView?.render(),
      quotations: () => window.QuotationsView?.render(),
      organization: () => window.OrganizationView?.render()
    };
    const fn = map[this.activeViewName] || map.dashboard;
    fn();
  },

  async initCloudSync() {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !window.supabase) return;

    this.isInitialCloudSyncing = true;
    try {
      this.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const orgCode = this.state.org?.code || 'EETEXM';

      const { data, error } = await this.supabase
        .from('eet_workspace_state')
        .select('payload')
        .eq('org_code', orgCode)
        .maybeSingle();

      if (!error && data && data.payload) {
        this.isApplyingRemote = true;
        const localTheme = this.state.theme;
        this.state = { ...data.payload, theme: localTheme };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        this.rerenderActiveView();
        this.isApplyingRemote = false;
      } else if (!error && !data) {
        await this.pushToCloudNow();
      }

      this.supabase
        .channel('eet-live-sync')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'eet_workspace_state', filter: `org_code=eq.${orgCode}` },
          (payload) => {
            if (!payload.new?.payload) return;
            this.isApplyingRemote = true;
            const localTheme = this.state.theme;
            this.state = { ...payload.new.payload, theme: localTheme };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
            this.rerenderActiveView();
            this.isApplyingRemote = false;
          }
        )
        .subscribe();
    } catch (err) {
      console.warn('Supabase offline fallback active:', err.message);
    } finally {
      this.isInitialCloudSyncing = false;
    }
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    if (!this.supabase || this.isApplyingRemote || this.isInitialCloudSyncing) return;

    clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => this.pushToCloudNow(), 400);
  },

  async pushToCloudNow() {
    if (!this.supabase || this.isInitialCloudSyncing) return;
    const orgCode = this.state.org?.code || 'EETEXM';
    await this.supabase.from('eet_workspace_state').upsert({
      org_code: orgCode,
      payload: this.state,
      updated_at: new Date().toISOString()
    });
  },

  applyTheme(theme) {
    this.state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const emojiEl = document.getElementById('themeEmoji');
    if (emojiEl) emojiEl.textContent = theme === 'dark' ? '🌙' : '☀️';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  },

  toggleTheme() {
    this.applyTheme(this.state.theme === 'dark' ? 'light' : 'dark');
  },

  getTrips() { return this.state.trips; },

  addTrip(trip) {
    this.state.trips.unshift(trip);
    this.save();
    if (this.supabase && !this.isInitialCloudSyncing) {
      this.supabase.from('eet_trips').upsert({
        id: trip.id,
        org_code: 'EETEXM',
        guest: trip.guest,
        phone: trip.phone,
        source: trip.source,
        booking_type: trip.bookingType,
        destination: trip.destination,
        start_date: trip.startDate || null,
        nights: trip.nights,
        adults: trip.adults,
        children: trip.children,
        status: trip.status,
        team: trip.team,
        tags: trip.tags || [],
        total_amount: trip.totalAmount || 0,
        paid_amount: trip.paidAmount || 0
      });
    }
  },

  updateTrip(id, patch) {
    const idx = this.state.trips.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.state.trips[idx] = { ...this.state.trips[idx], ...patch };
      this.save();
      if (this.supabase && !this.isInitialCloudSyncing) {
        const t = this.state.trips[idx];
        this.supabase.from('eet_trips').upsert({
          id: t.id,
          org_code: 'EETEXM',
          guest: t.guest,
          phone: t.phone,
          source: t.source,
          booking_type: t.bookingType,
          destination: t.destination,
          start_date: t.startDate || null,
          nights: t.nights,
          adults: t.adults,
          children: t.children,
          status: t.status,
          team: t.team,
          tags: t.tags || [],
          total_amount: t.totalAmount || 0,
          paid_amount: t.paidAmount || 0
        });
      }
    }
  }
};

/* ==========================================================================
   Shell UI Wiring (Theme, Dropdowns, Mobile Drawer, Global Search, Notifs)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  Store.init();

  // 1. Theme Switcher (☀️ / 🌙)
  document.getElementById('themeToggle')?.addEventListener('click', () => Store.toggleTheme());

  // 2. Top Dropdown Menus & Mobile Drawer
  const primaryNav = document.getElementById('primaryNav');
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

  // Close mobile nav & dropdowns automatically whenever any route is chosen
  document.querySelectorAll('[data-route]').forEach(routeEl => {
    routeEl.addEventListener('click', () => {
      primaryNav?.classList.remove('mobile-open');
      navDropdowns.forEach(d => d.classList.remove('open'));
    });
  });

  document.getElementById('mobileMenuBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    primaryNav?.classList.toggle('mobile-open');
  });

  document.addEventListener('click', () => {
    navDropdowns.forEach(d => d.classList.remove('open'));
    primaryNav?.classList.remove('mobile-open');
    document.getElementById('globalSearchResults')?.classList.add('hidden');
  });

  primaryNav?.addEventListener('click', (e) => e.stopPropagation());

  // 3. Notification Popover Logic
  const bellBtn = document.getElementById('notifBellBtn');
  const popover = document.getElementById('notifPopover');
  const backdrop = document.getElementById('notifBackdrop');
  const notifList = document.getElementById('notifList');
  const badge = document.getElementById('notifUnreadBadge');
  const subtitle = document.getElementById('notifSubtitle');
  let activeFilter = 'all';

  function renderNotifications() {
    const items = Store.state.notifications || [];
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
          <div class="notif-item" data-open-trip="${t.id}" style="margin-bottom:6px;">
            <div class="notif-item-title">#${t.id} • ${t.guest}</div>
            <div class="muted-text">${t.destination} • ${t.status}</div>
          </div>
        `).join('')
      : `<div class="muted-text" style="padding:8px;">No matching trips found.</div>`;
    searchBox.classList.remove('hidden');
  });
});