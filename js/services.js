const ServicesView = {
  activeTab: 'hotels',
  searchQuery: '',

  tabs: [
    { id: 'hotels', label: 'Hotels' },
    { id: 'hotel-prices', label: 'Hotel Prices' },
    { id: 'transport', label: 'Transport' },
    { id: 'transport-prices', label: 'Transport Prices' },
    { id: 'activities', label: 'Travel Activities' },
    { id: 'activity-prices', label: 'Travel Activity Prices' },
    { id: 'visas', label: 'Visa' }
  ],

  init() {
    this.ensureStoreCollections();
    this.injectModalHTML();
    this.bindNavigation();
  },

  computeInclusiveBreakdown(netCost, sellPriceInclusive, gstRate = 18) {
    const net = Math.max(0, Number(netCost || 0));
    const sell = Math.max(0, Number(sellPriceInclusive || 0));
    const grossSpread = +(sell - net).toFixed(2);
    if (grossSpread <= 0) {
      return { net, sell, gst: 0, netMarkup: grossSpread, markupPercent: 0 };
    }
    const divisor = 1 + Number(gstRate || 0) / 100;
    const netMarkup = +(grossSpread / divisor).toFixed(2);
    const gst = +(grossSpread - netMarkup).toFixed(2);
    const markupPercent = net > 0 ? +((netMarkup / net) * 100).toFixed(2) : 0;
    return { net, sell, gst, netMarkup, markupPercent };
  },

  computeSellFromMarkup(netCost, markupPercent, gstRate = 18) {
    const net = Math.max(0, Number(netCost || 0));
    const pct = Math.max(0, Number(markupPercent || 0));
    const netMarkup = +(net * (pct / 100)).toFixed(2);
    const gst = +(netMarkup * (Number(gstRate || 0) / 100)).toFixed(2);
    const sell = +(net + netMarkup + gst).toFixed(2);
    return { net, sell, gst, netMarkup, markupPercent: pct };
  },

  ensureStoreCollections() {
    if (!Store.state.services) Store.state.services = {};
    Store.state.services.hotels = Store.state.services.hotels || [];
    Store.state.services.hotelPrices = Store.state.services.hotelPrices || [
      { id: 'hp1', hotelId: 'h1', hotelName: 'Zone Connect By The Park Katra', roomType: 'Standard Room', meal: 'CP', validFrom: '2026-10-01', validTo: '2027-03-31', netRate: 3800, sellRate: 4473, markupPercent: 15 },
      { id: 'hp2', hotelId: 'h2', hotelName: 'Grand Salween Pahalgam', roomType: 'Family Room', meal: 'MAP', validFrom: '2026-11-01', validTo: '2027-04-15', netRate: 6400, sellRate: 7533, markupPercent: 15 }
    ];
    Store.state.services.transport = Store.state.services.transport || [];
    Store.state.services.activities = Store.state.services.activities || [
      { id: 'a1', name: '1 Day 1 Park Access (Universal / Theme Park)', ticketType: 'Include', validTo: '2027-06-30', netRate: 6200, sellRate: 7078, markupPercent: 12 },
      { id: 'a2', name: 'Adventure Cove Waterpark', ticketType: 'Attraction Entry', validTo: '2027-06-30', netRate: 2850, sellRate: 3254, markupPercent: 12 }
    ];
    Store.state.services.visas = Store.state.services.visas || [];

    ['hotelPrices', 'transport', 'activities', 'visas'].forEach(key => {
      (Store.state.services[key] || []).forEach(item => {
        const net = Number(item.netRate ?? item.rate ?? 0);
        if (item.sellRate === undefined) {
          const pct = Number(item.markupPercent ?? 15);
          item.sellRate = this.computeSellFromMarkup(net, pct, 18).sell;
          item.markupPercent = pct;
        } else {
          item.markupPercent = this.computeInclusiveBreakdown(net, item.sellRate, 18).markupPercent;
        }
      });
    });
    Store.save();
  },

  bindNavigation() {
    this.tabs.forEach(t => {
      document.querySelectorAll(`[data-route="${t.id}"]`).forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
          document.querySelector('[data-menu="services"]')?.classList.add('active');
          this.activeTab = t.id;
          this.searchQuery = '';
          this.render();
        });
      });
    });
  },

  formatINR(num) {
    return 'INR ' + Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  },

  getActionLabel() {
    const map = {
      'hotels': '+ New Hotel',
      'hotel-prices': '+ Upload / Add Room Price',
      'transport': '+ New Transport Service',
      'transport-prices': '+ Add Transport Rate',
      'activities': '+ New Activity',
      'activity-prices': '+ Add Activity Price',
      'visas': '+ New Visa'
    };
    return map[this.activeTab] || '+ Add Service';
  },

  render() {
    Store.activeViewName = 'services';
    const main = document.getElementById('app-main');
    if (!main) return;

    const currentTabObj = this.tabs.find(t => t.id === this.activeTab) || this.tabs[0];

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <div class="shell-header">
          <div>
            <span class="status-pill info">Contract Drive & Mastersheet • ${Store.state.org.code}</span>
            <h1>${currentTabObj.label}</h1>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <button class="nav-btn active" id="servicePrimaryActionBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
              ${this.getActionLabel()}
            </button>
          </div>
        </div>

        <div class="glass-card" style="padding:12px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;" id="serviceSubTabs">
            ${this.tabs.map(t => `
              <button class="seg-btn ${this.activeTab === t.id ? 'active' : ''}" data-stab="${t.id}" style="flex:none;padding:7px 13px;border:1px solid var(--hairline);">
                ${t.label}
              </button>
            `).join('')}
          </div>

          <div class="search-pill" style="max-width:440px;">
            <span>🔍</span>
            <input type="search" id="servicesSearchInput" value="${this.searchQuery}" placeholder="Search ${currentTabObj.label.toLowerCase()}..." />
          </div>
        </div>

        <section class="glass-card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            ${this.renderActiveTable()}
          </div>
        </section>

      </div>
    `;

    main.querySelectorAll('#serviceSubTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.stab;
        this.searchQuery = '';
        this.render();
      });
    });

    const searchEl = document.getElementById('servicesSearchInput');
    searchEl?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
      const refocused = document.getElementById('servicesSearchInput');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    document.getElementById('servicePrimaryActionBtn')?.addEventListener('click', () => {
      this.openServiceModal();
    });

    // Inline Selling Price editor on Mastersheet rows (auto-updates Markup % & GST split)
    main.querySelectorAll('[data-srv-sell]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const [col, id] = inp.dataset.srvSell.split(':');
        const list = Store.state.services[col] || [];
        const target = list.find(x => x.id === id);
        if (target) {
          const net = Number(target.netRate ?? target.rate ?? 0);
          const newSell = Math.max(0, Number(e.target.value || 0));
          target.sellRate = newSell;
          target.markupPercent = this.computeInclusiveBreakdown(net, newSell, 18).markupPercent;
          Store.save();
          this.render();
        }
      });
    });
  },

  renderPriceCells(collectionKey, item) {
    const net = Number(item.netRate ?? item.rate ?? 0);
    const sell = Number(item.sellRate ?? net);
    const bd = this.computeInclusiveBreakdown(net, sell, 18);
    return `
      <td style="padding:13px 14px;text-align:right;font-weight:600;">${this.formatINR(net)}</td>
      <td style="padding:13px 14px;text-align:right;">
        <input type="number" step="1" min="0" data-srv-sell="${collectionKey}:${item.id}" value="${sell}" style="width:94px;padding:4px 8px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--success);text-align:right;font-weight:700;" />
      </td>
      <td style="padding:13px 16px;text-align:right;font-size:12px;">
        <span class="status-pill info">+${this.formatINR(bd.netMarkup)} (${bd.markupPercent}%)</span>
        <div class="muted-text" style="font-size:11px;margin-top:2px;">Incl. GST: ${this.formatINR(bd.gst)}</div>
      </td>
    `;
  },

  renderActiveTable() {
    const q = this.searchQuery.trim().toLowerCase();
    const srv = Store.state.services;

    if (this.activeTab === 'hotels') {
      const rows = srv.hotels.filter(h =>
        !q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)
      );
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Hotel Name</th>
              <th style="padding:12px 14px;">Meal Plans</th>
              <th style="padding:12px 14px;">Room Type</th>
              <th style="padding:12px 14px;">Check-In / Out</th>
              <th style="padding:12px 14px;">Child EB Age</th>
              <th style="padding:12px 16px;">Payment Pref</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(h => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:13px 16px;">
                  <div style="font-weight:600;">${h.name}</div>
                  <div class="muted-text" style="font-size:12px;">${h.city} • ${'★'.repeat(h.stars || 3)}</div>
                </td>
                <td style="padding:13px 14px;">${(h.meals || []).join(' • ')}</td>
                <td style="padding:13px 14px;">${h.roomType || 'Standard'}</td>
                <td style="padding:13px 14px;" class="muted-text">12:00 hrs - 11:00 hrs</td>
                <td style="padding:13px 14px;">${h.childAge || '6-12yo'}</td>
                <td style="padding:13px 16px;"><span class="status-pill info">${h.paymentPref || 'Advance / Credit'}</span></td>
              </tr>
            `).join('') || `<tr><td colspan="6" style="padding:24px;text-align:center;" class="muted-text">No hotels found.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    if (this.activeTab === 'hotel-prices') {
      const rows = srv.hotelPrices.filter(hp =>
        !q || hp.hotelName.toLowerCase().includes(q) || hp.roomType.toLowerCase().includes(q)
      );
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Hotel</th>
              <th style="padding:12px 14px;">Room & Meal</th>
              <th style="padding:12px 14px;text-align:right;">Net Cost</th>
              <th style="padding:12px 14px;text-align:right;">Selling Price (Incl. GST)</th>
              <th style="padding:12px 16px;text-align:right;">Net Markup & GST</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(hp => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:13px 16px;font-weight:600;">${hp.hotelName}</td>
                <td style="padding:13px 14px;">${hp.roomType} • <span class="status-pill warning">${hp.meal}</span></td>
                ${this.renderPriceCells('hotelPrices', hp)}
              </tr>
            `).join('') || `<tr><td colspan="5" style="padding:24px;text-align:center;" class="muted-text">No hotel room rates uploaded yet.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    if (this.activeTab === 'transport' || this.activeTab === 'transport-prices') {
      const rows = srv.transport.filter(tr =>
        !q || tr.from.toLowerCase().includes(q) || tr.to.toLowerCase().includes(q) || tr.service.toLowerCase().includes(q)
      );
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">From → To</th>
              <th style="padding:12px 14px;">Cab & Route</th>
              <th style="padding:12px 14px;text-align:right;">Net Cost</th>
              <th style="padding:12px 14px;text-align:right;">Selling Price (Incl. GST)</th>
              <th style="padding:12px 16px;text-align:right;">Net Markup & GST</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(tr => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:13px 16px;font-weight:600;">${tr.from} → ${tr.to}</td>
                <td style="padding:13px 14px;"><span class="status-pill info">${tr.cab || 'Innova Crysta'}</span> ${tr.service}</td>
                ${this.renderPriceCells('transport', tr)}
              </tr>
            `).join('') || `<tr><td colspan="5" style="padding:24px;text-align:center;" class="muted-text">No transport services found.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    if (this.activeTab === 'activities' || this.activeTab === 'activity-prices') {
      const rows = srv.activities.filter(ac =>
        !q || ac.name.toLowerCase().includes(q) || ac.ticketType.toLowerCase().includes(q)
      );
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Activity Name</th>
              <th style="padding:12px 14px;">Ticket Type</th>
              <th style="padding:12px 14px;text-align:right;">Net Cost</th>
              <th style="padding:12px 14px;text-align:right;">Selling Price (Incl. GST)</th>
              <th style="padding:12px 16px;text-align:right;">Net Markup & GST</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(ac => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:13px 16px;font-weight:600;">${ac.name}</td>
                <td style="padding:13px 14px;"><span class="status-pill warning">${ac.ticketType}</span></td>
                ${this.renderPriceCells('activities', ac)}
              </tr>
            `).join('') || `<tr><td colspan="5" style="padding:24px;text-align:center;" class="muted-text">No travel activities found.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    const visaRows = srv.visas.filter(v =>
      !q || v.country.toLowerCase().includes(q) || v.name.toLowerCase().includes(q) || v.type.toLowerCase().includes(q)
    );
    return `
      <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
        <thead>
          <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
            <th style="padding:12px 16px;">Country & Visa</th>
            <th style="padding:12px 14px;">Visa Type</th>
            <th style="padding:12px 14px;text-align:right;">Net Cost</th>
            <th style="padding:12px 14px;text-align:right;">Selling Price (Incl. GST)</th>
            <th style="padding:12px 16px;text-align:right;">Net Markup & GST</th>
          </tr>
        </thead>
        <tbody>
          ${visaRows.map(v => `
            <tr style="border-bottom:1px solid var(--hairline);">
              <td style="padding:13px 16px;font-weight:600;">${v.country} • ${v.name}</td>
              <td style="padding:13px 14px;"><span class="status-pill info">${v.type}</span></td>
              ${this.renderPriceCells('visas', v)}
            </tr>
          `).join('') || `<tr><td colspan="5" style="padding:24px;text-align:center;" class="muted-text">No visa entries found.</td></tr>`}
        </tbody>
      </table>
    `;
  },

  injectModalHTML() {
    if (document.getElementById('serviceEntryModal')) return;
    const div = document.createElement('div');
    div.innerHTML = `
      <div class="notif-backdrop hidden" id="serviceModalBackdrop"></div>
      <div class="glass-surface hidden" id="serviceEntryModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(450px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 id="serviceModalTitle">Add Service</h3>
          <button class="icon-pill" id="closeServiceModalBtn">✕</button>
        </div>
        <form id="serviceEntryForm" style="display:flex;flex-direction:column;gap:11px;"></form>
      </div>
    `;
    document.body.appendChild(div);

    document.getElementById('closeServiceModalBtn')?.addEventListener('click', () => this.closeServiceModal());
    document.getElementById('serviceModalBackdrop')?.addEventListener('click', () => this.closeServiceModal());

    document.getElementById('serviceEntryForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const srv = Store.state.services;
      const uid = 'srv_' + Date.now();
      const netCost = Number(fd.get('netRate') || 0);
      const sellRate = Number(fd.get('sellRate') || netCost);
      const markupPercent = this.computeInclusiveBreakdown(netCost, sellRate, 18).markupPercent;

      if (this.activeTab === 'hotels') {
        srv.hotels.unshift({
          id: uid,
          name: fd.get('name').toString().trim(),
          city: fd.get('city').toString().trim(),
          stars: Number(fd.get('stars') || 4),
          meals: ['EP', 'CP', 'MAP', 'AP'],
          roomType: fd.get('roomType').toString().trim() || 'Deluxe Room',
          childAge: '6-12yo',
          paymentPref: 'Advance'
        });
      } else if (this.activeTab === 'hotel-prices') {
        srv.hotelPrices.unshift({
          id: uid,
          hotelName: fd.get('hotelName').toString().trim(),
          roomType: fd.get('roomType').toString().trim(),
          meal: fd.get('meal').toString(),
          validFrom: fd.get('validFrom').toString(),
          validTo: fd.get('validTo').toString(),
          netRate: netCost,
          sellRate,
          markupPercent
        });
      } else if (this.activeTab === 'transport' || this.activeTab === 'transport-prices') {
        srv.transport.unshift({
          id: uid,
          from: fd.get('from').toString().trim(),
          to: fd.get('to').toString().trim(),
          service: fd.get('service').toString().trim(),
          cab: fd.get('cab').toString().trim(),
          validTo: fd.get('validTo').toString() || '2027-03-31',
          rate: netCost,
          sellRate,
          markupPercent
        });
      } else if (this.activeTab === 'activities' || this.activeTab === 'activity-prices') {
        srv.activities.unshift({
          id: uid,
          name: fd.get('name').toString().trim(),
          ticketType: fd.get('ticketType').toString(),
          validTo: fd.get('validTo').toString() || '2027-06-30',
          netRate: netCost,
          sellRate,
          markupPercent
        });
      } else {
        srv.visas.unshift({
          id: uid,
          country: fd.get('country').toString().trim(),
          name: fd.get('name').toString().trim(),
          type: fd.get('type').toString().trim(),
          validTo: fd.get('validTo').toString() || '2027-03-31',
          rate: netCost,
          sellRate,
          markupPercent
        });
      }

      Store.save();
      this.closeServiceModal();
      this.render();
    });
  },

  openServiceModal() {
    const titleEl = document.getElementById('serviceModalTitle');
    const formEl = document.getElementById('serviceEntryForm');
    if (!titleEl || !formEl) return;

    const inputStyle = 'width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;';
    titleEl.textContent = this.getActionLabel();

    const pricingInputsHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div>
          <label class="muted-text" style="font-size:11px;display:block;margin-bottom:3px;">Net Cost (INR) *</label>
          <input id="srvModalNetInput" name="netRate" type="number" step="0.01" required placeholder="3500" style="${inputStyle}" />
        </div>
        <div>
          <label class="muted-text" style="font-size:11px;display:block;margin-bottom:3px;">Selling Price (Incl. GST) *</label>
          <input id="srvModalSellInput" name="sellRate" type="number" step="0.01" required placeholder="5500" style="${inputStyle}" />
        </div>
      </div>
      <div id="srvModalSplitPreview" class="mini-pill-stat" style="font-size:12px;">
        Enter Net Cost & Selling Price to auto-calculate Net Markup & Inclusive GST.
      </div>
    `;

    if (this.activeTab === 'hotels') {
      formEl.innerHTML = `
        <input name="name" required placeholder="Hotel Name (e.g. Mayfair Gangtok)" style="${inputStyle}" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input name="city" required placeholder="City (e.g. Gangtok)" style="${inputStyle}" />
          <input name="stars" type="number" min="1" max="5" value="4" placeholder="Stars" style="${inputStyle}" />
        </div>
        <input name="roomType" required placeholder="Default Room Category (e.g. Deluxe Room)" style="${inputStyle}" />
        <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">Save Hotel</button>
      `;
    } else if (this.activeTab === 'hotel-prices') {
      formEl.innerHTML = `
        <input name="hotelName" required placeholder="Hotel Name" style="${inputStyle}" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input name="roomType" required placeholder="Room Type" style="${inputStyle}" />
          <select name="meal" style="${inputStyle}">
            <option value="CP">CP (Breakfast)</option>
            <option value="MAP">MAP (Breakfast + Dinner)</option>
            <option value="AP">AP (All Meals)</option>
            <option value="EP">EP (Room Only)</option>
          </select>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input name="validFrom" type="date" required style="${inputStyle}" />
          <input name="validTo" type="date" required style="${inputStyle}" />
        </div>
        ${pricingInputsHTML}
        <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">Save Room Price</button>
      `;
    } else if (this.activeTab === 'transport' || this.activeTab === 'transport-prices') {
      formEl.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input name="from" required placeholder="From City" style="${inputStyle}" />
          <input name="to" required placeholder="To City" style="${inputStyle}" />
        </div>
        <input name="service" required placeholder="Service / Sightseeing Description" style="${inputStyle}" />
        <input name="cab" required placeholder="Cab Type (Innova Crysta)" style="${inputStyle}" />
        ${pricingInputsHTML}
        <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">Save Transport Rate</button>
      `;
    } else if (this.activeTab === 'activities' || this.activeTab === 'activity-prices') {
      formEl.innerHTML = `
        <input name="name" required placeholder="Activity Name" style="${inputStyle}" />
        <select name="ticketType" style="${inputStyle}">
          <option value="Include">Include</option>
          <option value="Attraction Entry">Attraction Entry</option>
          <option value="Entry Ticket">Entry Ticket</option>
        </select>
        ${pricingInputsHTML}
        <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">Save Activity</button>
      `;
    } else {
      formEl.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input name="country" required placeholder="Country (e.g. Singapore)" style="${inputStyle}" />
          <input name="name" required placeholder="Visa Title (e.g. Singapore Visa)" style="${inputStyle}" />
        </div>
        <input name="type" required placeholder="Visa Type (Tourist e-Visa / Sticker)" style="${inputStyle}" />
        ${pricingInputsHTML}
        <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">Save Visa</button>
      `;
    }

    const netInp = document.getElementById('srvModalNetInput');
    const sellInp = document.getElementById('srvModalSellInput');
    const previewBox = document.getElementById('srvModalSplitPreview');
    const updateSplit = () => {
      if (!netInp || !sellInp || !previewBox) return;
      const bd = this.computeInclusiveBreakdown(netInp.value, sellInp.value, 18);
      previewBox.innerHTML = `Net Markup: <strong style="color:var(--success);">${this.formatINR(bd.netMarkup)}</strong> (${bd.markupPercent}%) • Incl. GST (18%): <strong>${this.formatINR(bd.gst)}</strong>`;
    };
    netInp?.addEventListener('input', updateSplit);
    sellInp?.addEventListener('input', updateSplit);

    document.getElementById('serviceModalBackdrop')?.classList.remove('hidden');
    document.getElementById('serviceEntryModal')?.classList.remove('hidden');
  },

  closeServiceModal() {
    document.getElementById('serviceModalBackdrop')?.classList.add('hidden');
    document.getElementById('serviceEntryModal')?.classList.add('hidden');
  }
};

window.ServicesView = ServicesView;
document.addEventListener('DOMContentLoaded', () => ServicesView.init());