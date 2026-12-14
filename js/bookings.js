const BookingsView = {
  activeRoute: 'hotel-bookings',
  activeStatus: 'All',
  searchQuery: '',

  statuses: ['New', 'In Progress', 'Booked', 'On Trip', 'Past', 'Dropped', 'All'],

  routeMeta: {
    'hotel-bookings': { title: 'Hotel Bookings', subtitle: 'Reservations & Room-Night Ledger' },
    'check-in-outs': { title: 'Hotel Check-In / Outs', subtitle: 'Daily Property Movement Schedule' },
    'ops-bookings': { title: 'Operational Bookings', subtitle: 'Cab, Driver, Flight & Activity Dispatch' },
    'quote-diff': { title: 'Quote Bookings Diff', subtitle: 'Quoted Net Cost vs. Actual Supplier Cost Audit' },
    'visa-bookings': { title: 'Visa Bookings', subtitle: 'Country-Wise Visa Processing & Status' }
  },

  init() {
    this.ensureBookingsStore();
    this.injectModalsHTML();
    this.bindNavigation();
  },

  ensureBookingsStore() {
    if (!Store.state.bookings) {
      Store.state.bookings = [
        {
          id: 'bk_101',
          tripId: '4805181',
          guest: 'Mrs. Neha Mishra',
          destination: 'Singapore',
          category: 'Hotel',
          serviceTitle: 'Marina Bay / Orchard 4-Star Deluxe Room (CP)',
          supplier: 'Singapore Attractions Direct',
          checkIn: '2027-01-09',
          checkOut: '2027-01-15',
          nights: 6,
          pax: '2A, 2C',
          quotedCost: 96000,
          bookedCost: 94500,
          status: 'Booked',
          driverOrRef: 'Conf #SG-88412'
        },
        {
          id: 'bk_102',
          tripId: '4805181',
          guest: 'Mrs. Neha Mishra',
          destination: 'Singapore',
          category: 'Visa',
          serviceTitle: 'Singapore Tourist Visa (4 Pax)',
          supplier: 'Global Visa Desk India',
          checkIn: '2027-01-09',
          checkOut: '2027-01-09',
          nights: 0,
          pax: '2A, 2C',
          quotedCost: 12800,
          bookedCost: 12800,
          status: 'Booked',
          driverOrRef: 'e-Visa Approved'
        },
        {
          id: 'bk_103',
          tripId: '5095715',
          guest: 'Mr. Rahul Benipuri',
          destination: 'Mumbai',
          category: 'Hotel',
          serviceTitle: 'Suba International Mumbai (Executive Room)',
          supplier: 'Direct Hotel Contract',
          checkIn: '2026-12-12',
          checkOut: '2026-12-13',
          nights: 1,
          pax: '2A, 1C',
          quotedCost: 18500,
          bookedCost: 19200,
          status: 'On Trip',
          driverOrRef: 'Conf #BOM-4410'
        },
        {
          id: 'bk_104',
          tripId: '5010310',
          guest: 'Mr. Jitendra Kishore Verma',
          destination: 'Kerala',
          category: 'Transport',
          serviceTitle: 'Cochin → Munnar → Thekkady → Alleppey (Tempo Traveller)',
          supplier: 'Harsh Travels',
          checkIn: '2026-12-25',
          checkOut: '2026-12-30',
          nights: 5,
          pax: '8A, 2C',
          quotedCost: 32000,
          bookedCost: 32000,
          status: 'In Progress',
          driverOrRef: 'Driver: Rajesh • KL-07-CD-4921'
        }
      ];
      Store.save();
    }
  },

  bindNavigation() {
    Object.keys(this.routeMeta).forEach(route => {
      document.querySelectorAll(`[data-route="${route}"]`).forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
          document.querySelector('[data-menu="bookings"]')?.classList.add('active');
          this.activeRoute = route;
          this.activeStatus = 'All';
          this.searchQuery = '';
          this.render();
        });
      });
    });
  },

  formatINR(num) {
    return 'INR ' + Number(num || 0).toLocaleString('en-IN');
  },

  computeCheckOutDate(startDateStr, nights) {
    if (!startDateStr) return '';
    const d = new Date(startDateStr + 'T00:00:00');
    if (isNaN(d)) return startDateStr;
    const n = Math.max(0, Number(nights || 0));
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  },

  mapItemTypeToCategory(rawType) {
    const t = (rawType || '').toLowerCase();
    if (t.includes('hotel')) return 'Hotel';
    if (t.includes('visa')) return 'Visa';
    if (t.includes('activity') || t.includes('sightseeing')) return 'Activity';
    if (t.includes('flight') || t.includes('rail') || t.includes('train')) return 'Flight/Rail';
    return 'Transport';
  },

  mapBookingTypesToCategories(trip) {
    const types = Array.isArray(trip.bookingTypes) && trip.bookingTypes.length
      ? trip.bookingTypes
      : [trip.bookingType || 'Complete Package'];

    if (types.includes('Complete Package')) {
      return ['Hotel', 'Transport'];
    }

    const cats = new Set();
    types.forEach(bt => {
      const lower = bt.toLowerCase();
      if (lower.includes('hotel')) cats.add('Hotel');
      else if (lower.includes('visa')) cats.add('Visa');
      else if (lower.includes('flight') || lower.includes('rail')) cats.add('Flight/Rail');
      else if (lower.includes('cab') || lower.includes('transport')) cats.add('Transport');
      else cats.add('Activity');
    });
    return cats.size ? Array.from(cats) : ['Hotel'];
  },

  render() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const meta = this.routeMeta[this.activeRoute] || this.routeMeta['hotel-bookings'];

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <!-- Top Header -->
        <div class="shell-header">
          <div>
            <span class="status-pill info">${meta.subtitle} • ${Store.state.org.code}</span>
            <h1>${meta.title}</h1>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button class="nav-btn active" id="openConvertTripModalBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
              ⚡ Convert Trip / Quote to Bookings
            </button>
          </div>
        </div>

        <!-- Sub-Navigation & Search -->
        <div class="glass-card" style="padding:12px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;" id="bookingRouteTabs">
            ${Object.entries(this.routeMeta).map(([key, info]) => `
              <button class="seg-btn ${this.activeRoute === key ? 'active' : ''}" data-broute="${key}" style="flex:none;padding:7px 13px;border:1px solid var(--hairline);">
                ${info.title}
              </button>
            `).join('')}
          </div>

          ${this.activeRoute === 'hotel-bookings' ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;" id="hotelBookingStatusTabs">
              ${this.statuses.map(st => {
                const hotelRows = (Store.state.bookings || []).filter(b => b.category === 'Hotel');
                const cnt = st === 'All' ? hotelRows.length : hotelRows.filter(b => b.status === st).length;
                return `
                  <button class="seg-btn ${this.activeStatus === st ? 'active' : ''}" data-bstatus="${st}" style="flex:none;padding:5px 11px;font-size:11.5px;border:1px solid var(--hairline);">
                    ${st} (${cnt})
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          <div class="search-pill" style="max-width:440px;">
            <span>🔍</span>
            <input type="search" id="bookingsSearchInput" value="${this.searchQuery}" placeholder="Search by Trip ID, guest, destination, supplier, or ref..." />
          </div>
        </div>

        <!-- Dynamic Route View -->
        <section class="glass-card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            ${this.renderRouteBody()}
          </div>
        </section>

      </div>
    `;

    main.querySelectorAll('#bookingRouteTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeRoute = btn.dataset.broute;
        this.activeStatus = 'All';
        this.render();
      });
    });

    main.querySelectorAll('#hotelBookingStatusTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeStatus = btn.dataset.bstatus;
        this.render();
      });
    });

    const searchEl = document.getElementById('bookingsSearchInput');
    searchEl?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
      const refocused = document.getElementById('bookingsSearchInput');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    document.getElementById('openConvertTripModalBtn')?.addEventListener('click', () => this.openConvertModal());

    main.querySelectorAll('[data-bk-status]').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const bk = (Store.state.bookings || []).find(b => b.id === sel.dataset.bkStatus);
        if (bk) {
          bk.status = e.target.value;
          Store.save();
          this.render();
        }
      });
    });

    main.querySelectorAll('[data-bk-actual]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const bk = (Store.state.bookings || []).find(b => b.id === inp.dataset.bkActual);
        if (bk) {
          bk.bookedCost = Math.max(0, Number(e.target.value || 0));
          Store.save();
          this.render();
        }
      });
    });

    main.querySelectorAll('[data-voucher-id]').forEach(btn => {
      btn.addEventListener('click', () => this.openVoucherModal(btn.dataset.voucherId));
    });
  },

  filterBookings(allowedCategories = null) {
    const q = this.searchQuery.trim().toLowerCase();
    return (Store.state.bookings || []).filter(b => {
      if (Array.isArray(allowedCategories) && !allowedCategories.includes(b.category)) return false;
      if (this.activeRoute === 'hotel-bookings' && this.activeStatus !== 'All' && b.status !== this.activeStatus) {
        return false;
      }
      if (!q) return true;
      return (
        b.tripId.toLowerCase().includes(q) ||
        b.guest.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        b.serviceTitle.toLowerCase().includes(q) ||
        (b.supplier || '').toLowerCase().includes(q) ||
        (b.driverOrRef || '').toLowerCase().includes(q)
      );
    });
  },

  renderRouteBody() {
    // 1. Quote Bookings Diff View
    if (this.activeRoute === 'quote-diff') {
      const rows = this.filterBookings(null);
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Trip & Guest</th>
              <th style="padding:12px 14px;">Service Component</th>
              <th style="padding:12px 14px;text-align:right;">Quoted Net (Sales)</th>
              <th style="padding:12px 14px;text-align:right;">Actual Booked (Ops)</th>
              <th style="padding:12px 16px;text-align:right;">Margin Variance</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(b => {
              const diff = Number(b.quotedCost || 0) - Number(b.bookedCost || 0);
              const badgeClass = diff > 0 ? 'success' : (diff < 0 ? 'danger' : 'info');
              const diffLabel = diff > 0 ? `+${this.formatINR(diff)} Saved` : (diff < 0 ? `-${this.formatINR(Math.abs(diff))} Over` : 'Exact Match');
              return `
                <tr style="border-bottom:1px solid var(--hairline);">
                  <td style="padding:13px 16px;">
                    <div style="font-weight:700;color:var(--accent);">#${b.tripId}</div>
                    <div class="muted-text" style="font-size:12px;">${b.guest}</div>
                  </td>
                  <td style="padding:13px 14px;">
                    <span class="status-pill info" style="font-size:10px;padding:1px 6px;">${b.category}</span>
                    <div style="font-weight:600;margin-top:3px;">${b.serviceTitle}</div>
                  </td>
                  <td style="padding:13px 14px;text-align:right;font-weight:600;">${this.formatINR(b.quotedCost)}</td>
                  <td style="padding:13px 14px;text-align:right;">
                    <input type="number" data-bk-actual="${b.id}" value="${b.bookedCost}" style="width:110px;padding:5px 8px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--text-primary);text-align:right;font-weight:600;" />
                  </td>
                  <td style="padding:13px 16px;text-align:right;">
                    <span class="status-pill ${badgeClass}">${diffLabel}</span>
                  </td>
                </tr>
              `;
            }).join('') || `<tr><td colspan="5" style="padding:24px;text-align:center;" class="muted-text">No bookings to compare yet.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    // 2. Hotel Check-In / Outs Movement Chart
    if (this.activeRoute === 'check-in-outs') {
      const rows = this.filterBookings(['Hotel']).sort((a, b) => (a.checkIn || '').localeCompare(b.checkIn || ''));
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Check-In → Check-Out</th>
              <th style="padding:12px 14px;">Guest & Trip</th>
              <th style="padding:12px 14px;">Property & Room</th>
              <th style="padding:12px 14px;">Confirmation Ref</th>
              <th style="padding:12px 16px;text-align:right;">Voucher</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(b => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:13px 16px;">
                  <div style="font-weight:700;color:var(--success);">IN: ${b.checkIn}</div>
                  <div class="muted-text" style="font-size:12px;">OUT: ${b.checkOut} (${b.nights}N)</div>
                </td>
                <td style="padding:13px 14px;">
                  <div style="font-weight:600;">${b.guest}</div>
                  <div class="muted-text" style="font-size:12px;">#${b.tripId} • ${b.pax}</div>
                </td>
                <td style="padding:13px 14px;font-weight:500;">${b.serviceTitle}</td>
                <td style="padding:13px 14px;"><span class="status-pill info">${b.driverOrRef || 'Pending'}</span></td>
                <td style="padding:13px 16px;text-align:right;">
                  <button class="seg-btn active" data-voucher-id="${b.id}" style="flex:none;padding:6px 12px;">🎫 Voucher</button>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="5" style="padding:24px;text-align:center;" class="muted-text">No hotel check-ins scheduled.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    // 3. Standard Bookings Table (Hotel, Operational [Transport/Activity/Flight], or Visa)
    const catMap = {
      'hotel-bookings': ['Hotel'],
      'ops-bookings': ['Transport', 'Activity', 'Flight/Rail'],
      'visa-bookings': ['Visa']
    };
    const rows = this.filterBookings(catMap[this.activeRoute]);

    return `
      <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
        <thead>
          <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
            <th style="padding:12px 16px;">Trip & Guest</th>
            <th style="padding:12px 14px;">Service & Dates</th>
            <th style="padding:12px 14px;">Supplier & Dispatch Ref</th>
            <th style="padding:12px 14px;">Status</th>
            <th style="padding:12px 16px;text-align:right;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(b => `
            <tr style="border-bottom:1px solid var(--hairline);">
              <td style="padding:13px 16px;">
                <div style="font-weight:700;color:var(--accent);">#${b.tripId}</div>
                <div style="font-weight:600;">${b.guest}</div>
                <div class="muted-text" style="font-size:12px;">${b.destination} • ${b.pax}</div>
              </td>
              <td style="padding:13px 14px;">
                <span class="status-pill info" style="font-size:9.5px;padding:1px 6px;">${b.category}</span>
                <div style="font-weight:600;margin-top:2px;">${b.serviceTitle}</div>
                <div class="muted-text" style="font-size:12px;">${b.checkIn} → ${b.checkOut}${b.nights ? ` (${b.nights}N)` : ''}</div>
              </td>
              <td style="padding:13px 14px;">
                <div style="font-weight:500;">${b.supplier || 'Unassigned'}</div>
                <div class="muted-text" style="font-size:12px;">${b.driverOrRef || 'Awaiting Ref'}</div>
              </td>
              <td style="padding:13px 14px;">
                <select data-bk-status="${b.id}" style="padding:5px 8px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--text-primary);font-family:inherit;font-size:12px;">
                  ${this.statuses.filter(s => s !== 'All').map(s => `
                    <option value="${s}" ${b.status === s ? 'selected' : ''}>${s}</option>
                  `).join('')}
                </select>
              </td>
              <td style="padding:13px 16px;text-align:right;">
                <button class="seg-btn active" data-voucher-id="${b.id}" style="flex:none;padding:6px 12px;">🎫 Voucher</button>
              </td>
            </tr>
          `).join('') || `
            <tr>
              <td colspan="5" style="padding:26px;text-align:center;" class="muted-text">
                No records found here. Click <strong>⚡ Convert Trip / Quote to Bookings</strong> to generate bookings from any query.
              </td>
            </tr>
          `}
        </tbody>
      </table>
    `;
  },

  injectModalsHTML() {
    if (document.getElementById('bookingConvertModal')) return;
    const inputStyle = 'width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;';

    const div = document.createElement('div');
    div.innerHTML = `
      <div class="notif-backdrop hidden" id="bookingModalBackdrop"></div>

      <!-- Convert Trip / Quote Modal -->
      <div class="glass-surface hidden" id="bookingConvertModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3>Convert Query & Lock Bookings</h3>
          <button class="icon-pill" id="closeBookingConvertBtn">✕</button>
        </div>
        <div id="alreadyConvertedNotice" class="status-pill warning hidden" style="margin-bottom:10px;display:block;font-size:11.5px;"></div>
        <form id="convertTripForm" style="display:flex;flex-direction:column;gap:11px;">
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Select Trip / Query *</label>
            <select name="tripId" id="convertTripSelect" required style="${inputStyle}"></select>
          </div>
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Assign Primary Supplier</label>
            <select name="supplier" id="convertSupplierSelect" style="${inputStyle}"></select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Advance Received Now (INR)</label>
              <input type="number" name="advancePaid" id="convertAdvanceInput" min="0" value="0" style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Balance Due Date</label>
              <input type="date" name="balanceDueDate" required style="${inputStyle}" />
            </div>
          </div>
          <button type="submit" class="nav-btn active" style="margin-top:4px;background:var(--accent);color:#fff;justify-content:center;padding:11px;font-weight:600;">
            Confirm Conversion & Create Vouchers
          </button>
        </form>
      </div>

      <!-- 1-Click Printable Voucher Modal -->
      <div class="glass-surface hidden" id="voucherPreviewModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(540px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1060;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="status-pill success">Official Confirmation Voucher</span>
          <div style="display:flex;gap:8px;">
            <button class="seg-btn active" id="printVoucherNowBtn" style="flex:none;padding:6px 12px;">🖨️ Print / Save PDF</button>
            <button class="icon-pill" id="closeVoucherModalBtn">✕</button>
          </div>
        </div>
        <div id="voucherModalContent" class="printable-sheet" style="padding:18px;border-radius:14px;background:var(--glass-elevated);border:1px solid var(--hairline);"></div>
      </div>
    `;
    document.body.appendChild(div);

    const closeAll = () => {
      document.getElementById('bookingModalBackdrop')?.classList.add('hidden');
      document.getElementById('bookingConvertModal')?.classList.add('hidden');
      document.getElementById('voucherPreviewModal')?.classList.add('hidden');
    };

    document.getElementById('bookingModalBackdrop')?.addEventListener('click', closeAll);
    document.getElementById('closeBookingConvertBtn')?.addEventListener('click', closeAll);
    document.getElementById('closeVoucherModalBtn')?.addEventListener('click', closeAll);
    document.getElementById('printVoucherNowBtn')?.addEventListener('click', () => window.print());

    document.getElementById('convertTripSelect')?.addEventListener('change', (e) => {
      this.checkAlreadyConvertedWarning(e.target.value);
    });

    document.getElementById('convertTripForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const tripId = fd.get('tripId').toString();
      const supplier = fd.get('supplier').toString();
      const advancePaid = Math.max(0, Number(fd.get('advancePaid') || 0));
      const dueDate = fd.get('balanceDueDate').toString();

      const trip = Store.getTrips().find(t => t.id === tripId);
      if (!trip) return;

      const existingBookings = (Store.state.bookings || []).filter(b => b.tripId === trip.id);
      if (existingBookings.length > 0) {
        const proceed = confirm(
          `Trip #${trip.id} (${trip.guest}) already has ${existingBookings.length} booking(s) locked.\n\nClick OK to append only new items without duplicating existing bookings or balance schedules.`
        );
        if (!proceed) return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const newPaid = Number(trip.paidAmount || 0) + advancePaid;
      Store.updateTrip(trip.id, {
        status: 'Converted',
        paidAmount: newPaid,
        updatedAt: 'Just now'
      });

      // Record advance in Accounting Ledger if > 0
      if (advancePaid > 0 && Store.state.transactions) {
        Store.state.transactions.unshift({
          id: 'tx_conv_' + Date.now(),
          date: todayIso,
          direction: 'CR',
          tripId: trip.id,
          party: trip.guest,
          customerGstin: '',
          gstRate: 5,
          account: (Store.state.accounts && Store.state.accounts[0]?.name) || 'Kotak Mahindra Bank (Patna Main)',
          mode: 'Booking Advance',
          ref: `CONV-${trip.id}`,
          comment: 'Advance logged during trip conversion',
          amount: advancePaid,
          currency: 'INR',
          fxRate: 1
        });
      }

      const quotes = (Store.state.quotations && Store.state.quotations[trip.id]) || [];
      const latestQuote = quotes[quotes.length - 1];
      const paxLabel = `${trip.adults}A${trip.children ? ', ' + trip.children + 'C' : ''}`;
      const computedCheckOut = this.computeCheckOutDate(trip.startDate, trip.nights);

      if (latestQuote && latestQuote.items && latestQuote.items.length) {
        latestQuote.items.forEach((it, idx) => {
          const alreadyExists = existingBookings.some(eb => eb.serviceTitle === it.title);
          if (alreadyExists) return;

          const cat = this.mapItemTypeToCategory(it.type);
          const itemNights = cat === 'Hotel' ? (trip.nights || 1) : 0;
          Store.state.bookings.unshift({
            id: 'bk_' + Date.now() + '_' + idx,
            tripId: trip.id,
            guest: trip.guest,
            destination: trip.destination,
            category: cat,
            serviceTitle: it.title,
            supplier,
            checkIn: trip.startDate,
            checkOut: cat === 'Hotel' ? computedCheckOut : trip.startDate,
            nights: itemNights,
            pax: paxLabel,
            quotedCost: Number(it.netCost || 0) * Number(it.qty || 1),
            bookedCost: Number(it.netCost || 0) * Number(it.qty || 1),
            status: 'New',
            driverOrRef: 'Pending Conf'
          });
        });
      } else {
        const categories = this.mapBookingTypesToCategories(trip);
        const estCostEach = Math.round(((trip.totalAmount || 50000) * 0.82) / categories.length);

        categories.forEach((cat, idx) => {
          const title = `${trip.destination} — ${cat} Service (${trip.nights}N)`;
          if (existingBookings.some(eb => eb.serviceTitle === title)) return;

          Store.state.bookings.unshift({
            id: 'bk_' + Date.now() + '_' + idx,
            tripId: trip.id,
            guest: trip.guest,
            destination: trip.destination,
            category: cat,
            serviceTitle: title,
            supplier,
            checkIn: trip.startDate,
            checkOut: cat === 'Hotel' ? computedCheckOut : trip.startDate,
            nights: cat === 'Hotel' ? (trip.nights || 1) : 0,
            pax: paxLabel,
            quotedCost: estCostEach,
            bookedCost: estCostEach,
            status: 'New',
            driverOrRef: 'Pending Conf'
          });
        });
      }

      // Only create an open balance instalment if one doesn't already exist for this trip
      const remaining = Math.max(0, Number(trip.totalAmount || 0) - newPaid);
      const hasOpenSchedule = (Store.state.payments || []).some(
        p => p.type === 'incoming' && p.tripId === trip.id && p.status !== 'Paid'
      );

      if (remaining > 0 && !hasOpenSchedule) {
        Store.state.payments.unshift({
          id: 'pay_' + Date.now(),
          type: 'incoming',
          tripId: trip.id,
          guest: trip.guest,
          amount: remaining,
          dueDate: dueDate || 'Upcoming',
          status: 'Upcoming',
          verified: false,
          comment: 'Balance receivable after conversion'
        });
      }

      Store.save();
      closeAll();
      this.render();
    });
  },

  checkAlreadyConvertedWarning(tripId) {
    const notice = document.getElementById('alreadyConvertedNotice');
    if (!notice) return;
    const count = (Store.state.bookings || []).filter(b => b.tripId === tripId).length;
    if (count > 0) {
      notice.textContent = `Note: Trip #${tripId} already has ${count} booking(s). Duplicate items will be skipped automatically.`;
      notice.classList.remove('hidden');
    } else {
      notice.classList.add('hidden');
    }
  },

  openConvertModal() {
    const tripSel = document.getElementById('convertTripSelect');
    const supSel = document.getElementById('convertSupplierSelect');
    const trips = Store.getTrips();
    if (tripSel) {
      tripSel.innerHTML = trips.map(t =>
        `<option value="${t.id}">#${t.id} • ${t.guest} (${t.destination} - ${t.status})</option>`
      ).join('');
      if (trips[0]) this.checkAlreadyConvertedWarning(trips[0].id);
    }
    if (supSel) {
      supSel.innerHTML = (Store.state.suppliers || []).map(s =>
        `<option value="${s.name}">${s.name} (${s.category})</option>`
      ).join('');
    }
    document.getElementById('bookingModalBackdrop')?.classList.remove('hidden');
    document.getElementById('bookingConvertModal')?.classList.remove('hidden');
  },

  openVoucherModal(bookingId) {
    const bk = (Store.state.bookings || []).find(b => b.id === bookingId);
    const box = document.getElementById('voucherModalContent');
    if (!bk || !box) return;

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--hairline);padding-bottom:10px;margin-bottom:12px;">
        <div>
          <div style="font-size:17px;font-weight:800;color:var(--accent);">ELITE ESCAPES TRAVEL</div>
          <div class="muted-text" style="font-size:11px;">${Store.state.org.address}</div>
          <div class="muted-text" style="font-size:11px;">24x7 Ops Helpline: ${Store.state.org.supportPhone || '+91-7360062678'}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:700;font-size:13px;">SERVICE VOUCHER</div>
          <div class="muted-text" style="font-size:11.5px;">Trip #${bk.tripId}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;margin-bottom:12px;">
        <div><span class="muted-text">Lead Guest:</span><br/><strong>${bk.guest}</strong></div>
        <div><span class="muted-text">Occupancy / Pax:</span><br/><strong>${bk.pax}</strong></div>
        <div><span class="muted-text">Check-In / Start:</span><br/><strong>${bk.checkIn}</strong></div>
        <div><span class="muted-text">Check-Out / Duration:</span><br/><strong>${bk.checkOut}${bk.nights ? ` (${bk.nights}N)` : ''}</strong></div>
      </div>

      <div style="padding:12px;border-radius:10px;background:var(--accent-soft);margin-bottom:12px;">
        <div class="muted-text" style="font-size:11px;">Confirmed ${bk.category} Service</div>
        <div style="font-weight:700;font-size:14px;margin-top:2px;">${bk.serviceTitle}</div>
        <div style="font-size:12px;margin-top:4px;">Supplier / Dispatch Ref: <strong>${bk.supplier} • ${bk.driverOrRef}</strong></div>
      </div>

      <div class="muted-text" style="font-size:11px;">
        Standard Check-In: 12:00 Hrs | Check-Out: 11:00 Hrs. Please carry valid government photo ID / passport for all travellers.
      </div>
    `;

    document.getElementById('bookingModalBackdrop')?.classList.remove('hidden');
    document.getElementById('voucherPreviewModal')?.classList.remove('hidden');
  }
};

window.BookingsView = BookingsView;
document.addEventListener('DOMContentLoaded', () => BookingsView.init());