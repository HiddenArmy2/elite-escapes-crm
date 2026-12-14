const QuotationsView = {
  currentTripId: null,
  activeSubTab: 'quotations',
  displayMode: 'per_pax', // 'per_pax' | 'lump_sum'
  letterheadMode: 'branded', // 'branded' | 'white_label'
  draft: null,

  init() {
    this.ensureQuotationsStore();
    this.injectPrintStyles();
    this.injectCustomServiceModal();
    this.bindTripClicks();
  },

  ensureQuotationsStore() {
    if (!Store.state.quotations) Store.state.quotations = {};
    Store.save();
  },

  // Reverse-calculates Net Markup & Inclusive GST from (Selling Price - Net Cost)
  splitLinePricing(netUnitCost, sellUnitPrice, gstRate = 18) {
    const net = Math.max(0, Number(netUnitCost || 0));
    const sell = Math.max(0, Number(sellUnitPrice || 0));
    const spread = +(sell - net).toFixed(2);
    if (spread <= 0) {
      return { net, sell, netMarkup: spread, gst: 0, markupPercent: 0 };
    }
    const divisor = 1 + Number(gstRate || 0) / 100;
    const netMarkup = +(spread / divisor).toFixed(2);
    const gst = +(spread - netMarkup).toFixed(2);
    const markupPercent = net > 0 ? +((netMarkup / net) * 100).toFixed(2) : 0;
    return { net, sell, netMarkup, gst, markupPercent };
  },

  // Forward-calculates Selling Price from Net Cost + Markup % + GST on Markup
  sellFromMarkupPercent(netUnitCost, markupPercent, gstRate = 18) {
    const net = Math.max(0, Number(netUnitCost || 0));
    const pct = Math.max(0, Number(markupPercent || 0));
    const netMarkup = +(net * (pct / 100)).toFixed(2);
    const gst = +(netMarkup * (Number(gstRate || 0) / 100)).toFixed(2);
    const sell = +(net + netMarkup + gst).toFixed(2);
    return { net, sell, netMarkup, gst, markupPercent: pct };
  },

  injectPrintStyles() {
    if (document.getElementById('eetPrintIsolationStyles')) return;
    const style = document.createElement('style');
    style.id = 'eetPrintIsolationStyles';
    style.textContent = `
      @media print {
        body * {
          visibility: hidden !important;
        }
        #proposalSheetOnly, #proposalSheetOnly *,
        #voucherModalContent, #voucherModalContent * {
          visibility: visible !important;
        }
        #proposalSheetOnly, #voucherModalContent {
          position: fixed !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          background: #ffffff !important;
          color: #0f172a !important;
          border: none !important;
          box-shadow: none !important;
          padding: 24px !important;
          z-index: 99999 !important;
        }
      }
    `;
    document.head.appendChild(style);
  },

  bindTripClicks() {
    document.addEventListener('click', (e) => {
      const target = e.target.closest('td, [data-open-trip]');
      if (!target) return;

      if (target.dataset.openTrip) {
        this.openTrip(target.dataset.openTrip);
        return;
      }

      const text = (target.textContent || '').trim();
      if (/^#\d{5,8}$/.test(text)) {
        const id = text.replace('#', '');
        if (Store.getTrips().some(t => t.id === id)) {
          this.openTrip(id);
        }
      }
    });
  },

  openTrip(tripId) {
    const trip = Store.getTrips().find(t => t.id === tripId);
    if (!trip) return;
    this.currentTripId = tripId;
    this.activeSubTab = 'quotations';
    this.initDraftForTrip(trip);
    this.render();
  },

  initDraftForTrip(trip) {
    const existingQuotes = Store.state.quotations[trip.id] || [];
    const srv = Store.state.services || {};
    const repo = Store.state.repository || {};
    const defaultItems = [];

    if (srv.hotelPrices && srv.hotelPrices[0]) {
      const h = srv.hotelPrices[0];
      const net = Number(h.netRate || 4000);
      const sell = Number(h.sellRate ?? this.sellFromMarkupPercent(net, h.markupPercent ?? 15, 18).sell);
      const split = this.splitLinePricing(net, sell, 18);
      defaultItems.push({
        type: 'Hotel',
        title: `${h.hotelName} (${h.roomType} • ${h.meal})`,
        qty: trip.nights || 3,
        unitLabel: 'Nights',
        netCost: net,
        sellPrice: sell,
        markupPercent: split.markupPercent
      });
    }
    if (srv.transport && srv.transport[0]) {
      const t = srv.transport[0];
      const net = Number(t.rate || 6500);
      const sell = Number(t.sellRate ?? this.sellFromMarkupPercent(net, t.markupPercent ?? 15, 18).sell);
      const split = this.splitLinePricing(net, sell, 18);
      defaultItems.push({
        type: 'Transport',
        title: `${t.from} → ${t.to} (${t.cab})`,
        qty: 1,
        unitLabel: 'Vehicle',
        netCost: net,
        sellPrice: sell,
        markupPercent: split.markupPercent
      });
    }

    const defaultInc = repo.incExclusions?.inclusions ||
      'Accommodation on twin/double sharing, Daily Breakfast, Private AC transfers & sightseeing as per itinerary, Toll, Parking & Driver allowance.';
    const defaultExc = repo.incExclusions?.exclusions ||
      'Airfare / Rail tickets unless specified, Personal expenses, Room heater charges, Camera fees & Monument entry tickets.';

    this.draft = {
      version: existingQuotes.length + 1,
      title: `${trip.destination} ${trip.nights}N/${(trip.nights || 0) + 1}D Custom Itinerary`,
      currency: 'INR',
      fxRate: 1,
      gstPercent: 18, // Inclusive GST % inside the (Selling Price - Net Cost) spread
      tcsPercent: 0,
      inclusions: defaultInc,
      exclusions: defaultExc,
      items: defaultItems
    };
  },

  isSalesPersonRestricted() {
    return (Store.state.activeRole || 'Admin') === 'Sales Person';
  },

  formatMoney(inrAmount, currency = 'INR', fxRate = 1) {
    const rate = Number(fxRate) > 0 ? Number(fxRate) : 1;
    const val = currency === 'INR' ? inrAmount : inrAmount / rate;
    return `${currency} ${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: currency === 'INR' ? 0 : 2, maximumFractionDigits: 2 })}`;
  },

  calculateTotals(trip) {
    const d = this.draft;
    const gstRate = Number(d.gstPercent || 0);
    let netTotalINR = 0;
    let markupINR = 0;
    let gstINR = 0;
    let sellInclusiveTotalINR = 0;

    d.items.forEach(it => {
      const qty = Math.max(1, Number(it.qty || 1));
      const netUnit = Math.max(0, Number(it.netCost || 0));
      const sellUnit = Math.max(0, Number(it.sellPrice ?? netUnit));
      const split = this.splitLinePricing(netUnit, sellUnit, gstRate);

      netTotalINR += +(netUnit * qty).toFixed(2);
      markupINR += +(split.netMarkup * qty).toFixed(2);
      gstINR += +(split.gst * qty).toFixed(2);
      sellInclusiveTotalINR += +(sellUnit * qty).toFixed(2);
    });

    // Exact sum check so there is never a 1-paisa rounding drift
    sellInclusiveTotalINR = +(netTotalINR + markupINR + gstINR).toFixed(2);
    const tcsINR = +(sellInclusiveTotalINR * (Number(d.tcsPercent || 0) / 100)).toFixed(2);
    const grandTotalINR = +(sellInclusiveTotalINR + tcsINR).toFixed(2);

    const adults = Math.max(1, Number(trip.adults || 2));
    const children = Math.max(0, Number(trip.children || 0));
    const effectivePax = adults + children * 0.5;
    const perAdultINR = grandTotalINR / effectivePax;
    const perChildINR = perAdultINR * 0.5;

    return { netTotalINR, markupINR, gstINR, sellInclusiveTotalINR, tcsINR, grandTotalINR, perAdultINR, perChildINR };
  },

  render() {
    Store.activeViewName = 'quotations';
    const main = document.getElementById('app-main');
    const trip = Store.getTrips().find(t => t.id === this.currentTripId);
    if (!main || !trip) return;

    const savedQuotes = Store.state.quotations[trip.id] || [];
    const totals = this.calculateTotals(trip);
    const srv = Store.state.services || {};
    const restricted = this.isSalesPersonRestricted();
    const tripFollowups = (Store.state.followups || []).filter(f => f.tripId === trip.id);
    const tripBookings = (Store.state.bookings || []).filter(b => b.tripId === trip.id);
    const gstRate = Number(this.draft.gstPercent || 0);

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <!-- Top Trip Header -->
        <div class="shell-header">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button class="seg-btn active" id="backToTripsBtn" style="flex:none;padding:5px 12px;border:1px solid var(--hairline);">← All Trips</button>
              <span class="status-pill info">#${trip.id} • ${trip.source}</span>
              <span class="status-pill warning">${trip.status}</span>
            </div>
            <h1 style="margin-top:6px;">${trip.guest} — ${trip.destination}</h1>
            <p class="muted-text">${trip.startDate} • ${trip.nights}N • ${trip.adults} Adults${trip.children ? ', ' + trip.children + ' Children' : ''} • Assigned: <strong>${trip.team}</strong></p>
          </div>

          <div class="segmented-pills" id="tripWorkspaceTabs" style="min-width:320px;">
            <button class="seg-btn ${this.activeSubTab === 'quotations' ? 'active' : ''}" data-wtab="quotations">Quotations (${savedQuotes.length})</button>
            <button class="seg-btn ${this.activeSubTab === 'overview' ? 'active' : ''}" data-wtab="overview">Overview, Follow-ups (${tripFollowups.length}) & Bookings (${tripBookings.length})</button>
          </div>
        </div>

        ${this.activeSubTab === 'overview' ? this.renderOverviewTab(trip, tripFollowups, tripBookings) : `
          <!-- Two-Column Quotation Builder + Live Client Proposal -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:16px;align-items:start;">
            
            <!-- Left: Costing & Mastersheet Pull -->
            <section class="glass-card" style="display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <h2 style="font-size:16px;">Smart Quote Builder (v${this.draft.version})</h2>
                <span class="status-pill success">Mastersheet Connected</span>
              </div>

              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Package / Quote Title</label>
                <input type="text" id="quoteTitleInput" value="${this.draft.title}" style="width:100%;padding:8px 12px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
              </div>

              <!-- Quick Pull from Contract Drive + Custom Service Modal Trigger -->
              <div style="padding:10px;border-radius:12px;background:rgba(120,120,128,0.06);border:1px solid var(--hairline);">
                <div class="muted-text" style="font-size:11.5px;font-weight:600;margin-bottom:6px;">+ Pull from Contract Drive or Add New / Customer-Only Service</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <select id="mastersheetPicker" style="flex:1;min-width:180px;padding:7px 10px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--text-primary);font-family:inherit;font-size:12.5px;">
                    <optgroup label="Hotel Room Rates">
                      ${(srv.hotelPrices || []).map((h, i) => `<option value="hp:${i}">${h.hotelName} - ${h.roomType} (${h.meal}) • Sell INR ${h.sellRate ?? h.netRate}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Transport Services">
                      ${(srv.transport || []).map((t, i) => `<option value="tr:${i}">${t.from} → ${t.to} (${t.cab}) • Sell INR ${t.sellRate ?? t.rate}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Travel Activities">
                      ${(srv.activities || []).map((a, i) => `<option value="ac:${i}">${a.name} • Sell INR ${a.sellRate ?? a.netRate}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Visas">
                      ${(srv.visas || []).map((v, i) => `<option value="vs:${i}">${v.country} - ${v.type} • Sell INR ${v.sellRate ?? v.rate}</option>`).join('')}
                    </optgroup>
                  </select>
                  <button type="button" class="nav-btn active" id="addSelectedServiceBtn" style="background:var(--accent);color:#fff;padding:7px 12px;font-size:12.5px;">+ Add</button>
                  <button type="button" class="seg-btn active" id="openCustomServiceModalBtn" style="flex:none;padding:7px 11px;font-size:12px;">+ Custom / New</button>
                </div>
              </div>

              <!-- Line Items Table (Net Cost + Final Selling Price + Auto-Split Markup & GST) -->
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${this.draft.items.map((item, idx) => {
                  const split = this.splitLinePricing(item.netCost, item.sellPrice, gstRate);
                  return `
                    <div style="padding:10px;border-radius:12px;background:var(--glass-elevated);border:1px solid var(--hairline);display:flex;flex-direction:column;gap:6px;">
                      <div style="display:grid;grid-template-columns:1fr 52px ${restricted ? '86px 24px' : '82px 86px 64px 24px'};gap:6px;align-items:center;">
                        <div>
                          <div style="display:flex;align-items:center;gap:4px;">
                            <span class="status-pill info" style="font-size:9.5px;padding:1px 6px;">${item.type}</span>
                            ${item.customerOnly ? `<span class="status-pill warning" style="font-size:9px;padding:1px 5px;">Customer Only</span>` : ''}
                          </div>
                          <input type="text" data-item-title="${idx}" value="${item.title}" style="width:100%;margin-top:3px;border:none;background:transparent;color:var(--text-primary);font-weight:600;font-size:12.5px;outline:none;" />
                        </div>
                        <div>
                          <div class="muted-text" style="font-size:10px;">Qty</div>
                          <input type="number" min="1" data-item-qty="${idx}" value="${item.qty}" style="width:100%;padding:4px 5px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;" />
                        </div>
                        ${restricted ? '' : `
                          <div>
                            <div class="muted-text" style="font-size:10px;">Net Cost</div>
                            <input type="number" min="0" step="0.01" data-item-cost="${idx}" value="${item.netCost}" style="width:100%;padding:4px 5px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;" />
                          </div>
                        `}
                        <div>
                          <div class="muted-text" style="font-size:10px;">Sell Price</div>
                          <input type="number" min="0" step="0.01" data-item-sell="${idx}" value="${item.sellPrice}" style="width:100%;padding:4px 5px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--success);font-weight:700;font-size:12px;" />
                        </div>
                        ${restricted ? '' : `
                          <div>
                            <div class="muted-text" style="font-size:10px;">Markup %</div>
                            <input type="number" min="0" step="0.1" data-item-markup="${idx}" value="${split.markupPercent}" style="width:100%;padding:4px 5px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--accent);font-weight:700;font-size:12px;" />
                          </div>
                        `}
                        <button type="button" data-remove-item="${idx}" style="border:none;background:none;color:var(--danger);cursor:pointer;font-size:14px;" title="Remove">✕</button>
                      </div>
                      ${restricted ? '' : `
                        <div class="muted-text" style="font-size:11px;display:flex;justify-content:space-between;border-top:1px dashed var(--hairline);padding-top:4px;">
                          <span>Unit Markup: <strong style="color:var(--success);">INR ${split.netMarkup.toLocaleString('en-IN')}</strong> (${split.markupPercent}%)</span>
                          <span>Incl. GST (${gstRate}%): <strong>INR ${split.gst.toLocaleString('en-IN')}</strong></span>
                        </div>
                      `}
                    </div>
                  `;
                }).join('') || `<div class="muted-text" style="text-align:center;padding:12px;">No services added yet. Pull from Contract Drive or click <strong>+ Custom / New</strong>.</div>`}
              </div>

              <!-- Bulk Markup Override, Inclusive GST %, TCS & Currency -->
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">Set All Markup %</label>
                  <div style="display:flex;gap:4px;">
                    <input type="number" id="bulkMarkupInput" min="0" step="0.5" placeholder="15" style="width:100%;padding:7px 6px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;" />
                    <button type="button" id="applyBulkMarkupBtn" class="seg-btn active" style="flex:none;padding:0 8px;font-size:11px;" title="Apply to all rows">Set</button>
                  </div>
                </div>
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">Incl. GST on Margin</label>
                  <select id="quoteGstInput" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;">
                    <option value="0" ${this.draft.gstPercent === 0 ? 'selected' : ''}>0% GST</option>
                    <option value="5" ${this.draft.gstPercent === 5 ? 'selected' : ''}>5% (Incl. in Spread)</option>
                    <option value="18" ${this.draft.gstPercent === 18 ? 'selected' : ''}>18% (Incl. in Spread)</option>
                  </select>
                </div>
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">TCS %</label>
                  <select id="quoteTcsInput" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;">
                    <option value="0" ${this.draft.tcsPercent === 0 ? 'selected' : ''}>0% (Dom)</option>
                    <option value="5" ${this.draft.tcsPercent === 5 ? 'selected' : ''}>5% (Intl)</option>
                    <option value="20" ${this.draft.tcsPercent === 20 ? 'selected' : ''}>20%</option>
                  </select>
                </div>
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">Currency</label>
                  <select id="quoteCurrencyInput" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;">
                    ${['INR', 'USD', 'AED', 'SGD', 'THB'].map(c => `<option value="${c}" ${this.draft.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </div>
              </div>

              ${this.draft.currency !== 'INR' ? `
                <div>
                  <label class="muted-text" style="font-size:11.5px;">Exchange Rate (1 ${this.draft.currency} = ? INR)</label>
                  <input type="number" id="quoteFxInput" step="0.1" value="${this.draft.fxRate}" style="width:100%;margin-top:4px;padding:7px 10px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);" />
                </div>
              ` : ''}

              <!-- Internal Margin & Inclusive GST Summary (Omitted for Sales Person) -->
              ${restricted ? `
                <div class="mini-pill-stat muted-text" style="font-size:12px;">
                  🔒 Supplier net rates & profit margins are hidden for <strong>Sales Person</strong> role.
                </div>
              ` : `
                <div class="mini-pill-stat" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;">
                  <span>Net: <strong>INR ${totals.netTotalINR.toLocaleString('en-IN')}</strong></span>
                  <span style="color:var(--success);font-weight:700;">Net Markup: +INR ${totals.markupINR.toLocaleString('en-IN')}</span>
                  <span>Incl. GST (${this.draft.gstPercent}%): <strong>INR ${totals.gstINR.toLocaleString('en-IN')}</strong></span>
                </div>
              `}

              <button type="button" id="saveQuoteVersionBtn" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:11px;font-weight:600;">
                💾 Save Quotation v${this.draft.version} & Update Trip Value
              </button>
            </section>

            <!-- Right: Live Client Quotation Preview -->
            <section class="glass-card" id="printableQuoteCard" style="display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
                <div class="segmented-pills" id="quoteDisplayToggle">
                  <button class="seg-btn ${this.displayMode === 'per_pax' ? 'active' : ''}" data-dmode="per_pax">Per-Pax Breakdown</button>
                  <button class="seg-btn ${this.displayMode === 'lump_sum' ? 'active' : ''}" data-dmode="lump_sum">Lump-Sum Total</button>
                </div>

                <div style="display:flex;gap:6px;">
                  <button class="seg-btn active" id="toggleLetterheadBtn" style="flex:none;padding:6px 11px;">
                    ${this.letterheadMode === 'branded' ? '🏷️ Branded' : '📄 White-Label'}
                  </button>
                  <button class="seg-btn active" id="printQuoteBtn" style="flex:none;padding:6px 11px;">🖨️ Print / PDF</button>
                </div>
              </div>

              <!-- Proposal Sheet -->
              <div id="proposalSheetOnly" style="padding:18px;border-radius:16px;background:var(--glass-elevated);border:1px solid var(--hairline);display:flex;flex-direction:column;gap:12px;">
                ${this.letterheadMode === 'branded' ? `
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--hairline);padding-bottom:12px;">
                    <div>
                      <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:var(--accent);">ELITE ESCAPES TRAVEL</div>
                      <div class="muted-text" style="font-size:11.5px;">${Store.state.org.address}</div>
                      <div class="muted-text" style="font-size:11.5px;">GSTIN: ${Store.state.org.gstin} • ${Store.state.org.supportPhone || '+91-7360062678'}</div>
                    </div>
                    <span class="status-pill info">QUOTE #EET-${trip.id}-V${this.draft.version}</span>
                  </div>
                ` : `
                  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--hairline);padding-bottom:10px;">
                    <div style="font-weight:700;font-size:15px;">Travel Quotation Proposal</div>
                    <span class="muted-text" style="font-size:12px;">Ref: #${trip.id}-V${this.draft.version}</span>
                  </div>
                `}

                <div>
                  <div id="previewQuoteTitle" style="font-size:16px;font-weight:700;">${this.draft.title}</div>
                  <div class="muted-text" style="font-size:12.5px;">Prepared for <strong>${trip.guest}</strong> • ${trip.startDate} • ${trip.nights}N • ${trip.adults} Adults${trip.children ? ', ' + trip.children + ' Children' : ''}</div>
                </div>

                <div style="display:flex;flex-direction:column;gap:6px;">
                  <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Package Components</div>
                  ${this.draft.items.map(it => `
                    <div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px dashed var(--hairline);">
                      <span><strong>[${it.type}]</strong> ${it.title}</span>
                      <span class="muted-text">${it.qty} ${it.unitLabel}</span>
                    </div>
                  `).join('')}
                </div>

                <!-- Dynamic Per-Pax vs Lump-Sum Pricing Box -->
                <div style="padding:14px;border-radius:14px;background:var(--accent-soft);border:1px solid var(--hairline);">
                  ${this.displayMode === 'per_pax' ? `
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;">
                      <div>
                        <div class="muted-text" style="font-size:11.5px;">Per Adult (${trip.adults}A)</div>
                        <div style="font-size:18px;font-weight:800;color:var(--accent);">${this.formatMoney(totals.perAdultINR, this.draft.currency, this.draft.fxRate)}</div>
                      </div>
                      ${trip.children > 0 ? `
                        <div>
                          <div class="muted-text" style="font-size:11.5px;">Per Child (${trip.children}C)</div>
                          <div style="font-size:18px;font-weight:800;">${this.formatMoney(totals.perChildINR, this.draft.currency, this.draft.fxRate)}</div>
                        </div>
                      ` : ''}
                      <div>
                        <div class="muted-text" style="font-size:11.5px;">Grand Total (All-Inclusive)</div>
                        <div style="font-size:18px;font-weight:800;">${this.formatMoney(totals.grandTotalINR, this.draft.currency, this.draft.fxRate)}</div>
                      </div>
                    </div>
                  ` : `
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <div>
                        <div class="muted-text" style="font-size:12px;">Total Package Investment (All-Inclusive)</div>
                        <div class="muted-text" style="font-size:11px;">Includes applicable service taxes</div>
                      </div>
                      <div style="font-size:22px;font-weight:800;color:var(--accent);">${this.formatMoney(totals.grandTotalINR, this.draft.currency, this.draft.fxRate)}</div>
                    </div>
                  `}
                </div>

                <div style="font-size:12px;">
                  <strong>Inclusions:</strong> <span class="muted-text">${this.draft.inclusions}</span>
                </div>
                <div style="font-size:12px;">
                  <strong>Exclusions:</strong> <span class="muted-text">${this.draft.exclusions}</span>
                </div>
              </div>

              ${savedQuotes.length ? `
                <div>
                  <div class="muted-text" style="font-size:12px;font-weight:600;margin-bottom:6px;">Saved Quote Revisions</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${savedQuotes.map(sq => `
                      <span class="mini-pill-stat" style="font-size:12px;">
                        <strong>v${sq.version}</strong> • ${sq.currency} ${Math.round(sq.grandTotalDisplay).toLocaleString('en-IN')} (${sq.savedAt})
                      </span>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </section>

          </div>
        `}
      </div>
    `;

    this.bindWorkspaceEvents(trip, totals);
  },

  renderOverviewTab(trip, tripFollowups, tripBookings) {
    return `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 style="font-size:16px;">Trip Summary & Client Details</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            <div class="mini-pill-stat"><div class="muted-text" style="font-size:11px;">Client</div><strong>${trip.guest}</strong></div>
            <div class="mini-pill-stat"><div class="muted-text" style="font-size:11px;">Phone</div><strong>${trip.phone}</strong></div>
            <div class="mini-pill-stat"><div class="muted-text" style="font-size:11px;">Booking Types</div><strong>${trip.bookingType}</strong></div>
            <div class="mini-pill-stat"><div class="muted-text" style="font-size:11px;">Quoted / Paid</div><strong>INR ${(trip.totalAmount || 0).toLocaleString('en-IN')} / INR ${(trip.paidAmount || 0).toLocaleString('en-IN')}</strong></div>
          </div>
          ${trip.notes ? `<div class="mini-pill-stat" style="font-size:12.5px;"><strong>Requirement Notes:</strong> ${trip.notes}</div>` : ''}
        </section>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          <section class="glass-card" style="display:flex;flex-direction:column;gap:10px;">
            <h2 style="font-size:16px;">Follow-ups & Tasks</h2>
            <form id="tripAddFollowupForm" style="display:flex;gap:6px;">
              <input type="text" name="note" required placeholder="Add follow-up note..." style="flex:1;padding:7px 10px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:12.5px;" />
              <select name="due" style="padding:7px 8px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;">
                <option value="Today">Today</option>
                <option value="Tomorrow">Tomorrow</option>
                <option value="Next 7 Days">Next 7 Days</option>
              </select>
              <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;padding:7px 12px;font-size:12px;">+ Add</button>
            </form>
            ${tripFollowups.map(f => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:var(--glass-elevated);border:1px solid var(--hairline);">
                <div>
                  <div style="font-size:13px;font-weight:600;text-decoration:${f.done ? 'line-through' : 'none'};">${f.note}</div>
                  <div class="muted-text" style="font-size:11.5px;">Due: ${f.due}</div>
                </div>
                ${f.done ? `<span class="status-pill success">Done</span>` : `<button class="seg-btn active" data-ws-done-fu="${f.id}" style="flex:none;padding:4px 9px;">✓ Done</button>`}
              </div>
            `).join('') || `<div class="muted-text">No follow-ups logged for this trip yet.</div>`}
          </section>

          <section class="glass-card" style="display:flex;flex-direction:column;gap:10px;">
            <h2 style="font-size:16px;">Confirmed Bookings (${tripBookings.length})</h2>
            ${tripBookings.map(b => `
              <div style="padding:9px 11px;border-radius:10px;background:var(--glass-elevated);border:1px solid var(--hairline);">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="status-pill info" style="font-size:10px;">${b.category}</span>
                  <span class="status-pill success" style="font-size:10px;">${b.status}</span>
                </div>
                <div style="font-weight:600;font-size:13px;margin-top:4px;">${b.serviceTitle}</div>
                <div class="muted-text" style="font-size:11.5px;">${b.checkIn} → ${b.checkOut} • ${b.supplier}</div>
              </div>
            `).join('') || `<div class="muted-text">No bookings converted yet.</div>`}
          </section>
        </div>
      </div>
    `;
  },

  injectCustomServiceModal() {
    if (document.getElementById('quoteCustomServiceModal')) return;
    const inputStyle = 'width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:13.5px;';

    const div = document.createElement('div');
    div.innerHTML = `
      <div class="notif-backdrop hidden" id="quoteCustomBackdrop"></div>
      <div class="glass-surface hidden" id="quoteCustomServiceModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(480px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1060;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <div>
            <span class="status-pill info">Add Service Line</span>
            <h3 style="margin-top:3px;">New or Customer-Only Service</h3>
          </div>
          <button class="icon-pill" id="closeQuoteCustomBtn">✕</button>
        </div>

        <form id="quoteCustomServiceForm" style="display:flex;flex-direction:column;gap:11px;">
          <div>
            <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Service Category *</label>
            <select name="category" id="customSrvCatSelect" style="${inputStyle}">
              <option value="Visa">Visa (Country & Visa Type)</option>
              <option value="Flight">Flight / Air Ticket</option>
              <option value="Rail">Rail / Train Ticket</option>
              <option value="Hotel">Hotel / Stay</option>
              <option value="Transport">Cab / Transport</option>
              <option value="Activity">Sightseeing / Activity</option>
              <option value="Custom">Other Custom Charge</option>
            </select>
          </div>

          <div id="customSrvDynamicFields" style="display:flex;flex-direction:column;gap:10px;"></div>

          <div style="display:grid;grid-template-columns:0.8fr 1.1fr 1.1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11px;display:block;margin-bottom:4px;">Qty / Pax</label>
              <input type="number" name="qty" min="1" value="1" required style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11px;display:block;margin-bottom:4px;">Net Cost (INR) *</label>
              <input type="number" id="customModalNetInput" name="netCost" min="0" step="0.01" required placeholder="3500" style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11px;display:block;margin-bottom:4px;">Selling Price (INR) *</label>
              <input type="number" id="customModalSellInput" name="sellPrice" min="0" step="0.01" required placeholder="5500" style="${inputStyle}" />
            </div>
          </div>

          <div id="customModalSplitBanner" class="mini-pill-stat" style="font-size:12px;">
            Net Markup & Inclusive GST will auto-split from (Selling Price − Net Cost).
          </div>

          <label style="display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:12px;background:rgba(120,120,128,0.08);cursor:pointer;font-size:12.5px;">
            <input type="checkbox" name="saveToMastersheet" id="saveToMastersheetCheck" />
            <span>Also save this rate to <strong>Contract Drive (Services)</strong> for future quotes</span>
          </label>

          <button type="submit" class="nav-btn active" style="margin-top:4px;background:var(--accent);color:#fff;justify-content:center;padding:11px;font-weight:600;">
            + Add Service to Quote
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(div);

    const catSel = document.getElementById('customSrvCatSelect');
    const dynBox = document.getElementById('customSrvDynamicFields');

    const renderDynamicInputs = () => {
      const cat = catSel.value;
      if (cat === 'Visa') {
        dynBox.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11px;display:block;margin-bottom:4px;">Visa Country *</label>
              <input type="text" name="country" required placeholder="e.g. Singapore / Thailand" style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11px;display:block;margin-bottom:4px;">Visa Type *</label>
              <input type="text" name="subType" required placeholder="e.g. Tourist e-Visa" style="${inputStyle}" />
            </div>
          </div>
        `;
      } else if (cat === 'Transport') {
        dynBox.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input type="text" name="fromCity" required placeholder="From City (e.g. Bagdogra)" style="${inputStyle}" />
            <input type="text" name="toCity" required placeholder="To City (e.g. Gangtok)" style="${inputStyle}" />
          </div>
          <input type="text" name="subType" required placeholder="Cab Type & Route (e.g. Innova Crysta Drop)" style="${inputStyle}" />
        `;
      } else if (cat === 'Hotel') {
        dynBox.innerHTML = `
          <input type="text" name="title" required placeholder="Hotel Name & City (e.g. Taj Palace New Delhi)" style="${inputStyle}" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input type="text" name="roomType" required placeholder="Room Category (Deluxe)" style="${inputStyle}" />
            <select name="meal" style="${inputStyle}">
              <option value="CP">CP (Breakfast)</option>
              <option value="MAP">MAP (B'fast + Dinner)</option>
              <option value="AP">AP (All Meals)</option>
              <option value="EP">EP (Room Only)</option>
            </select>
          </div>
        `;
      } else {
        dynBox.innerHTML = `
          <input type="text" name="title" required placeholder="${cat === 'Flight' ? 'Sector & Airline (e.g. PAT → DEL Indigo)' : cat === 'Rail' ? 'Train & Class (e.g. Rajdhani 2AC)' : 'Service Description *'}" style="${inputStyle}" />
        `;
      }
    };

    renderDynamicInputs();
    catSel?.addEventListener('change', renderDynamicInputs);

    const netInp = document.getElementById('customModalNetInput');
    const sellInp = document.getElementById('customModalSellInput');
    const banner = document.getElementById('customModalSplitBanner');
    const refreshBanner = () => {
      if (!netInp || !sellInp || !banner) return;
      const gstRate = Number(this.draft?.gstPercent ?? 18);
      const split = this.splitLinePricing(netInp.value, sellInp.value, gstRate);
      banner.innerHTML = `Net Markup: <strong style="color:var(--success);">INR ${split.netMarkup.toLocaleString('en-IN')}</strong> (${split.markupPercent}%) • Incl. GST (${gstRate}%): <strong>INR ${split.gst.toLocaleString('en-IN')}</strong> • Total: <strong>INR ${split.sell.toLocaleString('en-IN')}</strong>`;
    };
    netInp?.addEventListener('input', refreshBanner);
    sellInp?.addEventListener('input', refreshBanner);

    const closeCustomModal = () => {
      document.getElementById('quoteCustomBackdrop')?.classList.add('hidden');
      document.getElementById('quoteCustomServiceModal')?.classList.add('hidden');
    };

    document.getElementById('quoteCustomBackdrop')?.addEventListener('click', closeCustomModal);
    document.getElementById('closeQuoteCustomBtn')?.addEventListener('click', closeCustomModal);

    document.getElementById('quoteCustomServiceForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.draft) return;

      const fd = new FormData(e.target);
      const cat = fd.get('category').toString();
      const qty = Math.max(1, Number(fd.get('qty') || 1));
      const netCost = Math.max(0, Number(fd.get('netCost') || 0));
      const sellPrice = Math.max(0, Number(fd.get('sellPrice') || netCost));
      const gstRate = Number(this.draft.gstPercent ?? 18);
      const split = this.splitLinePricing(netCost, sellPrice, gstRate);
      const saveToMastersheet = fd.get('saveToMastersheet') === 'on';

      let builtTitle = '';
      let unitLabel = 'Unit';

      if (cat === 'Visa') {
        const country = fd.get('country').toString().trim();
        const subType = fd.get('subType').toString().trim();
        builtTitle = `${country} — ${subType}`;
        unitLabel = 'Pax';
        if (saveToMastersheet) {
          Store.state.services.visas.unshift({
            id: 'vs_' + Date.now(),
            country,
            name: `${country} Visa`,
            type: subType,
            rate: netCost,
            sellRate: sellPrice,
            markupPercent: split.markupPercent
          });
        }
      } else if (cat === 'Transport') {
        const from = fd.get('fromCity').toString().trim();
        const to = fd.get('toCity').toString().trim();
        const subType = fd.get('subType').toString().trim();
        builtTitle = `${from} → ${to} (${subType})`;
        unitLabel = 'Vehicle';
        if (saveToMastersheet) {
          Store.state.services.transport.unshift({
            id: 'tr_' + Date.now(),
            from,
            to,
            service: subType,
            cab: subType,
            rate: netCost,
            sellRate: sellPrice,
            markupPercent: split.markupPercent
          });
        }
      } else if (cat === 'Hotel') {
        const hotelName = fd.get('title').toString().trim();
        const roomType = fd.get('roomType').toString().trim();
        const meal = fd.get('meal').toString();
        builtTitle = `${hotelName} (${roomType} • ${meal})`;
        unitLabel = 'Nights';
        if (saveToMastersheet) {
          Store.state.services.hotelPrices.unshift({
            id: 'hp_' + Date.now(),
            hotelName,
            roomType,
            meal,
            validFrom: new Date().toISOString().slice(0, 10),
            validTo: '2027-03-31',
            netRate: netCost,
            sellRate: sellPrice,
            markupPercent: split.markupPercent
          });
        }
      } else {
        builtTitle = fd.get('title').toString().trim();
        unitLabel = cat === 'Activity' ? 'Pax' : 'Ticket/Unit';
        if (saveToMastersheet && cat === 'Activity') {
          Store.state.services.activities.unshift({
            id: 'ac_' + Date.now(),
            name: builtTitle,
            ticketType: 'Attraction Entry',
            validTo: '2027-06-30',
            netRate: netCost,
            sellRate: sellPrice,
            markupPercent: split.markupPercent
          });
        }
      }

      if (saveToMastersheet) Store.save();

      this.draft.items.push({
        type: cat,
        title: builtTitle,
        qty,
        unitLabel,
        netCost,
        sellPrice,
        markupPercent: split.markupPercent,
        customerOnly: !saveToMastersheet
      });

      e.target.reset();
      renderDynamicInputs();
      closeCustomModal();
      this.render();
    });
  },

  openCustomServiceModal() {
    const trip = Store.getTrips().find(t => t.id === this.currentTripId);
    const catSel = document.getElementById('customSrvCatSelect');
    if (trip && catSel) {
      const bType = (trip.bookingType || '').toLowerCase();
      if (bType.includes('visa')) catSel.value = 'Visa';
      else if (bType.includes('flight')) catSel.value = 'Flight';
      else if (bType.includes('rail')) catSel.value = 'Rail';
      else if (bType.includes('cab')) catSel.value = 'Transport';
      else if (bType.includes('hotel')) catSel.value = 'Hotel';
      catSel.dispatchEvent(new Event('change'));
    }
    document.getElementById('quoteCustomBackdrop')?.classList.remove('hidden');
    document.getElementById('quoteCustomServiceModal')?.classList.remove('hidden');
  },

  bindWorkspaceEvents(trip, totals) {
    document.getElementById('backToTripsBtn')?.addEventListener('click', () => {
      if (window.TripsView) window.TripsView.render();
    });

    document.querySelectorAll('#tripWorkspaceTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeSubTab = btn.dataset.wtab;
        this.render();
      });
    });

    document.getElementById('quoteTitleInput')?.addEventListener('input', (e) => {
      this.draft.title = e.target.value;
      const previewTitle = document.getElementById('previewQuoteTitle');
      if (previewTitle) previewTitle.textContent = e.target.value;
    });

    document.getElementById('tripAddFollowupForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (!Store.state.followups) Store.state.followups = [];
      Store.state.followups.unshift({
        id: 'fu_' + Date.now(),
        tripId: trip.id,
        guest: trip.guest,
        note: fd.get('note').toString().trim(),
        due: fd.get('due').toString(),
        done: false
      });
      Store.save();
      this.render();
    });

    document.querySelectorAll('[data-ws-done-fu]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fu = (Store.state.followups || []).find(f => f.id === btn.dataset.wsDoneFu);
        if (fu) { fu.done = true; Store.save(); this.render(); }
      });
    });

    document.getElementById('addSelectedServiceBtn')?.addEventListener('click', () => {
      const val = document.getElementById('mastersheetPicker')?.value;
      if (!val) return;
      const [kind, idxStr] = val.split(':');
      const idx = Number(idxStr);
      const srv = Store.state.services;
      const gstRate = Number(this.draft.gstPercent ?? 18);

      if (kind === 'hp' && srv.hotelPrices[idx]) {
        const h = srv.hotelPrices[idx];
        const net = Number(h.netRate);
        const sell = Number(h.sellRate ?? this.sellFromMarkupPercent(net, h.markupPercent ?? 15, gstRate).sell);
        this.draft.items.push({ type: 'Hotel', title: `${h.hotelName} (${h.roomType} • ${h.meal})`, qty: trip.nights || 1, unitLabel: 'Nights', netCost: net, sellPrice: sell, markupPercent: this.splitLinePricing(net, sell, gstRate).markupPercent });
      } else if (kind === 'tr' && srv.transport[idx]) {
        const t = srv.transport[idx];
        const net = Number(t.rate);
        const sell = Number(t.sellRate ?? this.sellFromMarkupPercent(net, t.markupPercent ?? 15, gstRate).sell);
        this.draft.items.push({ type: 'Transport', title: `${t.from} → ${t.to} (${t.cab})`, qty: 1, unitLabel: 'Trip', netCost: net, sellPrice: sell, markupPercent: this.splitLinePricing(net, sell, gstRate).markupPercent });
      } else if (kind === 'ac' && srv.activities[idx]) {
        const a = srv.activities[idx];
        const net = Number(a.netRate);
        const sell = Number(a.sellRate ?? this.sellFromMarkupPercent(net, a.markupPercent ?? 15, gstRate).sell);
        this.draft.items.push({ type: 'Activity', title: a.name, qty: (trip.adults || 2) + (trip.children || 0), unitLabel: 'Pax', netCost: net, sellPrice: sell, markupPercent: this.splitLinePricing(net, sell, gstRate).markupPercent });
      } else if (kind === 'vs' && srv.visas[idx]) {
        const v = srv.visas[idx];
        const net = Number(v.rate);
        const sell = Number(v.sellRate ?? this.sellFromMarkupPercent(net, v.markupPercent ?? 15, gstRate).sell);
        this.draft.items.push({ type: 'Visa', title: `${v.country} (${v.type})`, qty: (trip.adults || 2) + (trip.children || 0), unitLabel: 'Pax', netCost: net, sellPrice: sell, markupPercent: this.splitLinePricing(net, sell, gstRate).markupPercent });
      }
      this.render();
    });

    document.getElementById('openCustomServiceModalBtn')?.addEventListener('click', () => {
      this.openCustomServiceModal();
    });

    document.querySelectorAll('[data-item-title]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        this.draft.items[Number(inp.dataset.itemTitle)].title = e.target.value;
        this.render();
      });
    });

    document.querySelectorAll('[data-item-qty]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        this.draft.items[Number(inp.dataset.itemQty)].qty = Math.max(1, Number(e.target.value || 1));
        this.render();
      });
    });

    // Editing Net Cost keeps Selling Price fixed and re-splits Markup & GST
    document.querySelectorAll('[data-item-cost]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const item = this.draft.items[Number(inp.dataset.itemCost)];
        item.netCost = Math.max(0, Number(e.target.value || 0));
        item.markupPercent = this.splitLinePricing(item.netCost, item.sellPrice, this.draft.gstPercent).markupPercent;
        this.render();
      });
    });

    // Editing Selling Price keeps Net Cost fixed and re-splits Markup & Inclusive GST
    document.querySelectorAll('[data-item-sell]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const item = this.draft.items[Number(inp.dataset.itemSell)];
        item.sellPrice = Math.max(0, Number(e.target.value || 0));
        item.markupPercent = this.splitLinePricing(item.netCost, item.sellPrice, this.draft.gstPercent).markupPercent;
        this.render();
      });
    });

    // Editing Markup % forward-calculates new Selling Price
    document.querySelectorAll('[data-item-markup]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const item = this.draft.items[Number(inp.dataset.itemMarkup)];
        const pct = Math.max(0, Number(e.target.value || 0));
        item.markupPercent = pct;
        item.sellPrice = this.sellFromMarkupPercent(item.netCost, pct, this.draft.gstPercent).sell;
        this.render();
      });
    });

    document.querySelectorAll('[data-remove-item]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.draft.items.splice(Number(btn.dataset.removeItem), 1);
        this.render();
      });
    });

    document.getElementById('applyBulkMarkupBtn')?.addEventListener('click', () => {
      const val = document.getElementById('bulkMarkupInput')?.value;
      if (val === '' || val === null) return;
      const pct = Math.max(0, Number(val));
      this.draft.items.forEach(it => {
        it.markupPercent = pct;
        it.sellPrice = this.sellFromMarkupPercent(it.netCost, pct, this.draft.gstPercent).sell;
      });
      this.render();
    });

    // Changing GST % keeps Selling Price locked and re-splits Net Markup vs Inclusive GST inside the spread
    document.getElementById('quoteGstInput')?.addEventListener('change', (e) => {
      this.draft.gstPercent = Number(e.target.value || 0);
      this.draft.items.forEach(it => {
        it.markupPercent = this.splitLinePricing(it.netCost, it.sellPrice, this.draft.gstPercent).markupPercent;
      });
      this.render();
    });

    document.getElementById('quoteTcsInput')?.addEventListener('change', (e) => {
      this.draft.tcsPercent = Number(e.target.value || 0);
      this.render();
    });

    document.getElementById('quoteCurrencyInput')?.addEventListener('change', (e) => {
      const cur = e.target.value;
      const defaultRates = { INR: 1, USD: 84.5, AED: 23.0, SGD: 63.0, THB: 2.5 };
      this.draft.currency = cur;
      this.draft.fxRate = defaultRates[cur] || 1;
      this.render();
    });

    document.getElementById('quoteFxInput')?.addEventListener('change', (e) => {
      this.draft.fxRate = Math.max(0.01, Number(e.target.value || 1));
      this.render();
    });

    document.querySelectorAll('#quoteDisplayToggle .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.displayMode = btn.dataset.dmode;
        this.render();
      });
    });

    document.getElementById('toggleLetterheadBtn')?.addEventListener('click', () => {
      this.letterheadMode = this.letterheadMode === 'branded' ? 'white_label' : 'branded';
      this.render();
    });

    document.getElementById('printQuoteBtn')?.addEventListener('click', () => window.print());

    document.getElementById('saveQuoteVersionBtn')?.addEventListener('click', () => {
      const list = Store.state.quotations[trip.id] || [];
      const rate = Number(this.draft.fxRate) > 0 ? Number(this.draft.fxRate) : 1;
      const grandTotalDisplay = this.draft.currency === 'INR' ? totals.grandTotalINR : totals.grandTotalINR / rate;

      list.push({
        version: this.draft.version,
        title: this.draft.title,
        currency: this.draft.currency,
        fxRate: rate,
        grandTotalINR: Math.round(totals.grandTotalINR),
        grandTotalDisplay,
        items: structuredClone(this.draft.items),
        savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      Store.state.quotations[trip.id] = list;
      Store.updateTrip(trip.id, {
        totalAmount: Math.round(totals.grandTotalINR),
        status: trip.status === 'New Query' ? 'In Progress' : trip.status,
        updatedAt: 'Just now'
      });
      this.draft.version = list.length + 1;
      this.render();
    });
  }
};

window.QuotationsView = QuotationsView;
document.addEventListener('DOMContentLoaded', () => QuotationsView.init());