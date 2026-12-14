const QuotationsView = {
  currentTripId: null,
  activeSubTab: 'quotations',
  displayMode: 'per_pax', // 'per_pax' | 'lump_sum'
  letterheadMode: 'branded', // 'branded' | 'white_label'
  draft: null,

  init() {
    this.ensureQuotationsStore();
    this.injectPrintStyles();
    this.bindTripClicks();
  },

  ensureQuotationsStore() {
    if (!Store.state.quotations) Store.state.quotations = {};
    Store.save();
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
      defaultItems.push({
        type: 'Hotel',
        title: `${srv.hotelPrices[0].hotelName} (${srv.hotelPrices[0].roomType} • ${srv.hotelPrices[0].meal})`,
        qty: trip.nights || 3,
        unitLabel: 'Nights',
        netCost: Number(srv.hotelPrices[0].netRate || 4000)
      });
    }
    if (srv.transport && srv.transport[0]) {
      defaultItems.push({
        type: 'Transport',
        title: `${srv.transport[0].from} → ${srv.transport[0].to} (${srv.transport[0].cab})`,
        qty: 1,
        unitLabel: 'Vehicle',
        netCost: Number(srv.transport[0].rate || 6500)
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
      markupPercent: 15,
      gstPercent: 5,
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
    const netTotalINR = d.items.reduce((sum, it) => sum + (Number(it.netCost || 0) * Number(it.qty || 1)), 0);
    const markupINR = netTotalINR * (Number(d.markupPercent || 0) / 100);
    const sellBeforeTaxINR = netTotalINR + markupINR;
    const gstINR = sellBeforeTaxINR * (Number(d.gstPercent || 0) / 100);
    const tcsINR = (sellBeforeTaxINR + gstINR) * (Number(d.tcsPercent || 0) / 100);
    const grandTotalINR = sellBeforeTaxINR + gstINR + tcsINR;

    const adults = Math.max(1, Number(trip.adults || 2));
    const children = Math.max(0, Number(trip.children || 0));
    const effectivePax = adults + children * 0.5;
    const perAdultINR = grandTotalINR / effectivePax;
    const perChildINR = perAdultINR * 0.5;

    return { netTotalINR, markupINR, sellBeforeTaxINR, gstINR, tcsINR, grandTotalINR, perAdultINR, perChildINR };
  },

  render() {
    const main = document.getElementById('app-main');
    const trip = Store.getTrips().find(t => t.id === this.currentTripId);
    if (!main || !trip) return;

    const savedQuotes = Store.state.quotations[trip.id] || [];
    const totals = this.calculateTotals(trip);
    const srv = Store.state.services || {};
    const restricted = this.isSalesPersonRestricted();
    const tripFollowups = (Store.state.followups || []).filter(f => f.tripId === trip.id);
    const tripBookings = (Store.state.bookings || []).filter(b => b.tripId === trip.id);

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
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:16px;align-items:start;">
            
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

              <!-- Quick Pull from Contract Drive -->
              <div style="padding:10px;border-radius:12px;background:rgba(120,120,128,0.06);border:1px solid var(--hairline);">
                <div class="muted-text" style="font-size:11.5px;font-weight:600;margin-bottom:6px;">+ Quick Pull from Contract Drive (Services)</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <select id="mastersheetPicker" style="flex:1;min-width:190px;padding:7px 10px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--text-primary);font-family:inherit;font-size:12.5px;">
                    <optgroup label="Hotel Room Rates">
                      ${(srv.hotelPrices || []).map((h, i) => `<option value="hp:${i}">${h.hotelName} - ${h.roomType} (${h.meal})${restricted ? '' : ' @ INR ' + h.netRate}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Transport Services">
                      ${(srv.transport || []).map((t, i) => `<option value="tr:${i}">${t.from} → ${t.to} (${t.cab})${restricted ? '' : ' @ INR ' + t.rate}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Travel Activities">
                      ${(srv.activities || []).map((a, i) => `<option value="ac:${i}">${a.name}${restricted ? '' : ' @ INR ' + a.netRate}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Visas">
                      ${(srv.visas || []).map((v, i) => `<option value="vs:${i}">${v.country} - ${v.type}${restricted ? '' : ' @ INR ' + v.rate}</option>`).join('')}
                    </optgroup>
                  </select>
                  <button type="button" class="nav-btn active" id="addSelectedServiceBtn" style="background:var(--accent);color:#fff;padding:7px 12px;font-size:12.5px;">+ Add</button>
                  <button type="button" class="seg-btn active" id="addCustomLineBtn" style="flex:none;padding:7px 10px;font-size:12px;">+ Custom</button>
                </div>
              </div>

              <!-- Line Items Table -->
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${this.draft.items.map((item, idx) => `
                  <div style="padding:10px;border-radius:12px;background:var(--glass-elevated);border:1px solid var(--hairline);display:grid;grid-template-columns:1fr 64px ${restricted ? '28px' : '96px 28px'};gap:6px;align-items:center;">
                    <div>
                      <span class="status-pill info" style="font-size:9.5px;padding:1px 6px;">${item.type}</span>
                      <input type="text" data-item-title="${idx}" value="${item.title}" style="width:100%;margin-top:3px;border:none;background:transparent;color:var(--text-primary);font-weight:600;font-size:12.5px;outline:none;" />
                    </div>
                    <div>
                      <div class="muted-text" style="font-size:10px;">Qty</div>
                      <input type="number" min="1" data-item-qty="${idx}" value="${item.qty}" style="width:100%;padding:4px 6px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;" />
                    </div>
                    ${restricted ? '' : `
                      <div>
                        <div class="muted-text" style="font-size:10px;">Net (INR)</div>
                        <input type="number" min="0" data-item-cost="${idx}" value="${item.netCost}" style="width:100%;padding:4px 6px;border-radius:8px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-size:12px;" />
                      </div>
                    `}
                    <button type="button" data-remove-item="${idx}" style="border:none;background:none;color:var(--danger);cursor:pointer;font-size:14px;" title="Remove">✕</button>
                  </div>
                `).join('') || `<div class="muted-text" style="text-align:center;padding:12px;">No services added yet. Pick from Contract Drive above.</div>`}
              </div>

              <!-- Markup, Currency & Tax Controls -->
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">Markup %</label>
                  <input type="number" id="quoteMarkupInput" min="0" step="0.5" value="${this.draft.markupPercent}" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);" />
                </div>
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">GST %</label>
                  <select id="quoteGstInput" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);">
                    <option value="0" ${this.draft.gstPercent === 0 ? 'selected' : ''}>0%</option>
                    <option value="5" ${this.draft.gstPercent === 5 ? 'selected' : ''}>5% (Tour)</option>
                    <option value="18" ${this.draft.gstPercent === 18 ? 'selected' : ''}>18%</option>
                  </select>
                </div>
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">TCS %</label>
                  <select id="quoteTcsInput" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);">
                    <option value="0" ${this.draft.tcsPercent === 0 ? 'selected' : ''}>0% (Dom)</option>
                    <option value="5" ${this.draft.tcsPercent === 5 ? 'selected' : ''}>5% (Intl)</option>
                    <option value="20" ${this.draft.tcsPercent === 20 ? 'selected' : ''}>20%</option>
                  </select>
                </div>
                <div>
                  <label class="muted-text" style="font-size:11px;display:block;">Currency</label>
                  <select id="quoteCurrencyInput" style="width:100%;padding:7px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);">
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

              <!-- Internal Margin Summary (Completely omitted for Sales Person role) -->
              ${restricted ? `
                <div class="mini-pill-stat muted-text" style="font-size:12px;">
                  🔒 Supplier net rates & profit margins are hidden for <strong>Sales Person</strong> role.
                </div>
              ` : `
                <div class="mini-pill-stat" style="display:flex;justify-content:space-between;align-items:center;">
                  <span>Internal Net: <strong>INR ${totals.netTotalINR.toLocaleString('en-IN')}</strong></span>
                  <span style="color:var(--success);font-weight:700;">Profit Margin: +INR ${Math.round(totals.markupINR).toLocaleString('en-IN')}</span>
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

              <!-- Proposal Sheet (Isolated cleanly during Print/PDF) -->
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

                <!-- Included Services List (Without Net Cost or Markup) -->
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
                        <div class="muted-text" style="font-size:11.5px;">Grand Total (Incl. Taxes)</div>
                        <div style="font-size:18px;font-weight:800;">${this.formatMoney(totals.grandTotalINR, this.draft.currency, this.draft.fxRate)}</div>
                      </div>
                    </div>
                  ` : `
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <div>
                        <div class="muted-text" style="font-size:12px;">Total Package Investment (All-Inclusive)</div>
                        <div class="muted-text" style="font-size:11px;">Includes GST (${this.draft.gstPercent}%) & TCS (${this.draft.tcsPercent}%)</div>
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

              <!-- Saved Versions History -->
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
          <!-- Linked Follow-ups -->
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

          <!-- Linked Confirmed Bookings -->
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
            `).join('') || `<div class="muted-text">No bookings converted yet. Use <strong>Bookings → Convert Trip</strong> once the quote is approved.</div>`}
          </section>
        </div>
      </div>
    `;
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

      if (kind === 'hp' && srv.hotelPrices[idx]) {
        const h = srv.hotelPrices[idx];
        this.draft.items.push({ type: 'Hotel', title: `${h.hotelName} (${h.roomType} • ${h.meal})`, qty: trip.nights || 1, unitLabel: 'Nights', netCost: Number(h.netRate) });
      } else if (kind === 'tr' && srv.transport[idx]) {
        const t = srv.transport[idx];
        this.draft.items.push({ type: 'Transport', title: `${t.from} → ${t.to} (${t.cab})`, qty: 1, unitLabel: 'Trip', netCost: Number(t.rate) });
      } else if (kind === 'ac' && srv.activities[idx]) {
        const a = srv.activities[idx];
        this.draft.items.push({ type: 'Activity', title: a.name, qty: (trip.adults || 2) + (trip.children || 0), unitLabel: 'Pax', netCost: Number(a.netRate) });
      } else if (kind === 'vs' && srv.visas[idx]) {
        const v = srv.visas[idx];
        this.draft.items.push({ type: 'Visa', title: `${v.country} (${v.type})`, qty: (trip.adults || 2) + (trip.children || 0), unitLabel: 'Pax', netCost: Number(v.rate) });
      }
      this.render();
    });

    document.getElementById('addCustomLineBtn')?.addEventListener('click', () => {
      this.draft.items.push({ type: 'Custom', title: 'Flight / Rail / Custom Component', qty: 1, unitLabel: 'Unit', netCost: 5000 });
      this.render();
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

    document.querySelectorAll('[data-item-cost]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        this.draft.items[Number(inp.dataset.itemCost)].netCost = Math.max(0, Number(e.target.value || 0));
        this.render();
      });
    });

    document.querySelectorAll('[data-remove-item]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.draft.items.splice(Number(btn.dataset.removeItem), 1);
        this.render();
      });
    });

    document.getElementById('quoteMarkupInput')?.addEventListener('change', (e) => {
      this.draft.markupPercent = Number(e.target.value || 0);
      this.render();
    });

    document.getElementById('quoteGstInput')?.addEventListener('change', (e) => {
      this.draft.gstPercent = Number(e.target.value || 0);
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