const TripsView = {
  activeSubView: 'pipeline', // 'pipeline' | 'sales-reports' | 'trip-requests'
  activeStatus: 'New Query',
  searchQuery: '',
  selectedBookingTypes: ['Complete Package'],

  statuses: [
    'New Query',
    'In Progress',
    'Converted',
    'On Trip',
    'Past Trips',
    'Cancelled',
    'Dropped',
    'All'
  ],

  bookingTypeOptions: [
    'Complete Package',
    'Hotel Only',
    'Flight Only',
    'Rail / Train',
    'Cab / Transfer',
    'Visa Only'
  ],

  init() {
    this.injectDrawerHTML();
    this.bindNavigation();
  },

  bindNavigation() {
    document.querySelectorAll('[data-route="trips"]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-menu="trips"]')?.classList.add('active');
        this.activeSubView = 'pipeline';
        this.render();
      });
    });

    document.querySelectorAll('[data-route="sales-reports"]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-menu="trips"]')?.classList.add('active');
        this.activeSubView = 'sales-reports';
        this.render();
      });
    });

    document.querySelectorAll('[data-route="trip-requests"]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-menu="trips"]')?.classList.add('active');
        this.activeSubView = 'trip-requests';
        this.render();
      });
    });
  },

  formatDate(dateStr) {
    if (!dateStr) return 'TBD';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  formatINR(num) {
    return 'INR ' + Number(num || 0).toLocaleString('en-IN');
  },

  normalizeTypes(trip) {
    if (Array.isArray(trip.bookingTypes) && trip.bookingTypes.length) {
      return trip.bookingTypes;
    }
    if (trip.bookingType) {
      return [trip.bookingType];
    }
    return ['Complete Package'];
  },

  getFilteredTrips() {
    const q = this.searchQuery.trim().toLowerCase();
    return Store.getTrips().filter(t => {
      const statusOk = this.activeStatus === 'All' || t.status === this.activeStatus;
      if (!statusOk) return false;
      if (!q) return true;
      const types = this.normalizeTypes(t);
      return (
        t.id.toLowerCase().includes(q) ||
        t.guest.toLowerCase().includes(q) ||
        (t.phone || '').toLowerCase().includes(q) ||
        (t.destination || '').toLowerCase().includes(q) ||
        types.some(bt => bt.toLowerCase().includes(q)) ||
        (t.tags || []).some(tag => tag.toLowerCase().includes(q))
      );
    });
  },

  render() {
    Store.activeViewName = 'trips';
    if (this.activeSubView === 'sales-reports') {
      this.renderSalesReports();
      return;
    }
    if (this.activeSubView === 'trip-requests') {
      this.renderTripPlanRequests();
      return;
    }

    const main = document.getElementById('app-main');
    if (!main) return;

    const allTrips = Store.getTrips();
    const filtered = this.getFilteredTrips();

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <!-- Header & Primary Action -->
        <div class="shell-header">
          <div>
            <span class="status-pill info">CRM Pipeline • ${Store.state.org.code}</span>
            <h1>Trips & Queries</h1>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <button class="nav-btn active" id="tripsAddNewBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
              + Add New Query
            </button>
          </div>
        </div>

        <!-- 8 Status Tabs -->
        <div class="glass-card" style="padding:12px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;" id="tripStatusTabs">
            ${this.statuses.map(st => {
              const count = st === 'All' ? allTrips.length : allTrips.filter(t => t.status === st).length;
              const isActive = this.activeStatus === st;
              return `
                <button class="seg-btn ${isActive ? 'active' : ''}" data-status="${st}" style="flex:none;padding:7px 13px;border:1px solid var(--hairline);">
                  ${st} <span style="opacity:0.75;margin-left:4px;">(${count})</span>
                </button>
              `;
            }).join('')}
          </div>

          <!-- Search & Filter Toolbar -->
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <div class="search-pill" style="flex:1;min-width:250px;max-width:440px;">
              <span>🔍</span>
              <input type="search" id="tripsTableSearch" value="${this.searchQuery}" placeholder="Search by ID, guest, phone, destination, or tag..." />
            </div>
            <div class="muted-text">Showing <strong>${filtered.length}</strong> of ${allTrips.length} items</div>
          </div>
        </div>

        <!-- Trips Table -->
        <section class="glass-card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
              <thead>
                <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
                  <th style="padding:12px 16px;">ID</th>
                  <th style="padding:12px 14px;">Contact</th>
                  <th style="padding:12px 14px;">Details</th>
                  <th style="padding:12px 14px;">Team</th>
                  <th style="padding:12px 14px;">Booking Types & Tags</th>
                  <th style="padding:12px 16px;text-align:right;">Stage</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(t => {
                  const cleanPhone = (t.phone || '').replace(/[^0-9]/g, '');
                  const types = this.normalizeTypes(t);
                  return `
                    <tr style="border-bottom:1px solid var(--hairline);">
                      <td style="padding:14px 16px;font-weight:700;color:var(--accent);cursor:pointer;">#${t.id}</td>
                      <td style="padding:14px 14px;">
                        <div style="display:flex;align-items:center;gap:6px;">
                          <span class="status-pill info" style="font-size:10px;padding:2px 7px;">${t.source || 'DQ'}</span>
                          <span style="font-weight:600;">${t.guest}</span>
                        </div>
                        <div style="display:flex;gap:10px;margin-top:4px;font-size:12px;">
                          <a href="tel:${t.phone}" style="color:var(--text-muted);text-decoration:none;">📞 ${t.phone}</a>
                          ${cleanPhone ? `<a href="https://wa.me/${cleanPhone}" target="_blank" style="color:var(--success);text-decoration:none;font-weight:600;">💬 WhatsApp</a>` : ''}
                        </div>
                      </td>
                      <td style="padding:14px 14px;">
                        <div style="font-weight:600;">${t.destination}</div>
                        <div class="muted-text" style="font-size:12px;">
                          ${this.formatDate(t.startDate)} • ${t.nights}N • ${t.adults}A${t.children ? ', ' + t.children + 'C' : ''}
                        </div>
                      </td>
                      <td style="padding:14px 14px;">
                        <div style="font-weight:500;">${t.team}</div>
                        <div class="muted-text" style="font-size:11.5px;">${t.updatedAt || 'Just now'}</div>
                      </td>
                      <td style="padding:14px 14px;">
                        <div style="display:flex;flex-wrap:wrap;gap:4px;">
                          ${types.map(bt => `<span class="status-pill warning" style="font-size:10.5px;">${bt}</span>`).join('')}
                          ${(t.tags || []).map(tag => `<span class="status-pill success" style="font-size:10.5px;">${tag}</span>`).join('')}
                        </div>
                      </td>
                      <td style="padding:14px 16px;text-align:right;">
                        <select data-stage-select="${t.id}" style="padding:5px 8px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--text-primary);font-family:inherit;font-size:12px;">
                          ${this.statuses.filter(s => s !== 'All').map(s => `
                            <option value="${s}" ${t.status === s ? 'selected' : ''}>${s}</option>
                          `).join('')}
                        </select>
                      </td>
                    </tr>
                  `;
                }).join('') || `
                  <tr>
                    <td colspan="6" style="padding:28px;text-align:center;" class="muted-text">
                      No queries found in <strong>${this.activeStatus}</strong>. Click <strong>+ Add New Query</strong> to create one.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    main.querySelectorAll('#tripStatusTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeStatus = btn.dataset.status;
        this.render();
      });
    });

    const searchBox = document.getElementById('tripsTableSearch');
    searchBox?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
      const refocused = document.getElementById('tripsTableSearch');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    main.querySelectorAll('[data-stage-select]').forEach(sel => {
      sel.addEventListener('change', (e) => {
        Store.updateTrip(sel.dataset.stageSelect, { status: e.target.value, updatedAt: 'Just now' });
        this.render();
      });
    });

    document.getElementById('tripsAddNewBtn')?.addEventListener('click', () => this.openNewQueryDrawer());
  },

  renderSalesReports() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const trips = Store.getTrips();
    const totalPipeline = trips.reduce((s, t) => s + Number(t.totalAmount || 0), 0);
    const totalCollected = trips.reduce((s, t) => s + Number(t.paidAmount || 0), 0);
    const converted = trips.filter(t => ['Converted', 'On Trip', 'Past Trips'].includes(t.status));
    const convRate = trips.length ? Math.round((converted.length / trips.length) * 100) : 0;

    // Group by Destination & Team
    const byDest = {};
    const byTeam = {};
    trips.forEach(t => {
      const d = t.destination || 'Other';
      if (!byDest[d]) byDest[d] = { count: 0, value: 0 };
      byDest[d].count++;
      byDest[d].value += Number(t.totalAmount || 0);

      const rep = t.team || 'Unassigned';
      if (!byTeam[rep]) byTeam[rep] = { leads: 0, won: 0, revenue: 0 };
      byTeam[rep].leads++;
      if (['Converted', 'On Trip', 'Past Trips'].includes(t.status)) byTeam[rep].won++;
      byTeam[rep].revenue += Number(t.totalAmount || 0);
    });

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="shell-header">
          <div>
            <span class="status-pill info">Analytics & MIS • ${Store.state.org.code}</span>
            <h1>Sales Reports</h1>
          </div>
          <button class="seg-btn active" id="backToPipelineFromReports" style="flex:none;padding:8px 14px;">← Back to Trips Pipeline</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;">
          <div class="glass-card"><div class="muted-text" style="font-size:12px;">Total Pipeline Value</div><div style="font-size:20px;font-weight:700;margin-top:4px;">${this.formatINR(totalPipeline)}</div></div>
          <div class="glass-card"><div class="muted-text" style="font-size:12px;">Total Collected</div><div style="font-size:20px;font-weight:700;color:var(--success);margin-top:4px;">${this.formatINR(totalCollected)}</div></div>
          <div class="glass-card"><div class="muted-text" style="font-size:12px;">Converted Trips</div><div style="font-size:20px;font-weight:700;margin-top:4px;">${converted.length} / ${trips.length}</div></div>
          <div class="glass-card"><div class="muted-text" style="font-size:12px;">Win Conversion Rate</div><div style="font-size:20px;font-weight:700;color:var(--accent);margin-top:4px;">${convRate}%</div></div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          <section class="glass-card">
            <h2 style="font-size:16px;margin-bottom:12px;">Pipeline by Destination</h2>
            ${Object.entries(byDest).map(([dest, stat]) => `
              <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--hairline);font-size:13.5px;">
                <span><strong>${dest}</strong> <span class="muted-text">(${stat.count} queries)</span></span>
                <strong>${this.formatINR(stat.value)}</strong>
              </div>
            `).join('')}
          </section>

          <section class="glass-card">
            <h2 style="font-size:16px;margin-bottom:12px;">Team Performance Leaderboard</h2>
            ${Object.entries(byTeam).map(([rep, stat]) => `
              <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--hairline);font-size:13.5px;">
                <span><strong>${rep}</strong> <span class="muted-text">(${stat.won}/${stat.leads} won)</span></span>
                <strong style="color:var(--success);">${this.formatINR(stat.revenue)}</strong>
              </div>
            `).join('')}
          </section>
        </div>
      </div>
    `;

    document.getElementById('backToPipelineFromReports')?.addEventListener('click', () => {
      this.activeSubView = 'pipeline';
      this.render();
    });
  },

  renderTripPlanRequests() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const quotesMap = Store.state.quotations || {};
    const pendingRequests = Store.getTrips().filter(t =>
      t.status === 'New Query' || !(quotesMap[t.id] && quotesMap[t.id].length > 0)
    );

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="shell-header">
          <div>
            <span class="status-pill warning">Awaiting Itinerary / Quote • ${Store.state.org.code}</span>
            <h1>Trip Plan Requests (${pendingRequests.length})</h1>
          </div>
          <button class="nav-btn active" id="reqAddNewQueryBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
            + New Plan Request
          </button>
        </div>

        <section class="glass-card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
              <thead>
                <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
                  <th style="padding:12px 16px;">Trip ID</th>
                  <th style="padding:12px 14px;">Client & Contact</th>
                  <th style="padding:12px 14px;">Requested Destination & Dates</th>
                  <th style="padding:12px 14px;">Services Requested</th>
                  <th style="padding:12px 16px;text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${pendingRequests.map(t => `
                  <tr style="border-bottom:1px solid var(--hairline);">
                    <td style="padding:13px 16px;font-weight:700;color:var(--accent);">#${t.id}</td>
                    <td style="padding:13px 14px;">
                      <div style="font-weight:600;">${t.guest}</div>
                      <div class="muted-text" style="font-size:12px;">${t.phone} • ${t.team}</div>
                    </td>
                    <td style="padding:13px 14px;">
                      <div style="font-weight:600;">${t.destination}</div>
                      <div class="muted-text" style="font-size:12px;">${this.formatDate(t.startDate)} • ${t.nights}N • ${t.adults}A${t.children ? ', ' + t.children + 'C' : ''}</div>
                    </td>
                    <td style="padding:13px 14px;">
                      ${this.normalizeTypes(t).map(bt => `<span class="status-pill warning" style="font-size:10.5px;margin-right:4px;">${bt}</span>`).join('')}
                    </td>
                    <td style="padding:13px 16px;text-align:right;">
                      <button class="nav-btn active" data-open-trip="${t.id}" style="background:var(--accent);color:#fff;padding:6px 13px;font-size:12px;font-weight:600;">
                        Build Quote →
                      </button>
                    </td>
                  </tr>
                `).join('') || `<tr><td colspan="5" style="padding:26px;text-align:center;" class="muted-text">All incoming trip plan requests already have quotes!</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    document.getElementById('reqAddNewQueryBtn')?.addEventListener('click', () => this.openNewQueryDrawer());
  },

  addBookingTypeService(value) {
    if (!value) return;
    if (value === 'Complete Package') {
      this.selectedBookingTypes = ['Complete Package'];
    } else {
      this.selectedBookingTypes = this.selectedBookingTypes.filter(t => t !== 'Complete Package');
      if (!this.selectedBookingTypes.includes(value)) {
        this.selectedBookingTypes.push(value);
      }
    }
    this.renderSelectedBookingTypes();
  },

  removeBookingTypeService(value) {
    this.selectedBookingTypes = this.selectedBookingTypes.filter(t => t !== value);
    this.renderSelectedBookingTypes();
  },

  renderSelectedBookingTypes() {
    const container = document.getElementById('selectedServicesChips');
    if (!container) return;

    if (!this.selectedBookingTypes.length) {
      container.innerHTML = `<span class="muted-text" style="font-size:12px;">No service selected yet — choose from the dropdown above and click <strong>+ Add Service</strong>.</span>`;
      return;
    }

    container.innerHTML = this.selectedBookingTypes.map(bt => `
      <span class="status-pill info" style="display:inline-flex;align-items:center;gap:8px;padding:6px 12px;font-size:12.5px;">
        <span>${bt}</span>
        <button type="button" data-remove-bt="${bt}" style="border:none;background:none;color:inherit;font-weight:700;cursor:pointer;font-size:13px;line-height:1;" title="Remove ${bt}">✕</button>
      </span>
    `).join('');

    container.querySelectorAll('[data-remove-bt]').forEach(btn => {
      btn.addEventListener('click', () => this.removeBookingTypeService(btn.dataset.removeBt));
    });
  },

  injectDrawerHTML() {
    if (document.getElementById('newQueryDrawer')) return;
    const inputStyle = 'width:100%;padding:10px 13px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:14px;';

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="notif-backdrop hidden" id="queryDrawerBackdrop"></div>
      <aside class="glass-surface hidden" id="newQueryDrawer" style="position:fixed;inset:0;width:100vw;height:100vh;z-index:1000;padding:24px 20px 40px;overflow-y:auto;">
        <div style="max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:18px;">
          
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--hairline);padding-bottom:14px;">
            <div>
              <span class="status-pill info">New Lead • ${Store.state.org.code}</span>
              <h2 style="font-size:24px;margin-top:4px;">Add New Query</h2>
            </div>
            <button class="icon-pill" id="closeQueryDrawerBtn" aria-label="Close" title="Close (Esc)">✕</button>
          </div>

          <form id="newQueryForm" style="display:flex;flex-direction:column;gap:16px;">
            <div>
              <label class="muted-text" style="font-size:12.5px;font-weight:600;display:block;margin-bottom:6px;">
                Booking Type * <span style="font-weight:400;">(Select individual services one by one, or Complete Package)</span>
              </label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <select id="bookingTypeDropdown" style="${inputStyle};flex:1;min-width:220px;">
                  ${this.bookingTypeOptions.map(opt => `<option value="${opt}">${opt}</option>`).join('')}
                </select>
                <button type="button" id="addBookingTypeBtn" class="nav-btn active" style="background:var(--accent);color:#fff;padding:10px 18px;font-weight:600;white-space:nowrap;">
                  + Add Service
                </button>
              </div>
              <div id="selectedServicesChips" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;min-height:32px;align-items:center;"></div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Guest Name *</label>
                <input type="text" name="guest" required placeholder="e.g. Mr. Amit Sharma" style="${inputStyle}" />
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Phone / WhatsApp *</label>
                <input type="tel" name="phone" required placeholder="+91-98350XXXXX" style="${inputStyle}" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Destination *</label>
                <input type="text" name="destination" required placeholder="e.g. Sikkim & Darjeeling" style="${inputStyle}" />
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Lead Source</label>
                <select name="source" style="${inputStyle}">
                  <option value="DQ">Direct Query (DQ)</option>
                  <option value="REPEAT">Repeat Client (REPEAT)</option>
                  <option value="RQ">Reference Query (RQ)</option>
                  <option value="B2B">B2B Agent</option>
                  <option value="META">Meta / Instagram Ads</option>
                </select>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;">
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Travel Date *</label>
                <input type="date" name="startDate" required style="${inputStyle}" />
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Nights</label>
                <input type="number" name="nights" min="0" value="4" style="${inputStyle}" />
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Adults</label>
                <input type="number" name="adults" min="1" value="2" style="${inputStyle}" />
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Children</label>
                <input type="number" name="children" min="0" value="0" style="${inputStyle}" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Assign To</label>
                <select name="team" style="${inputStyle}">
                  ${Store.state.users.map(u => `<option value="${u.name}">${u.name}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Est. Budget (INR)</label>
                <input type="number" name="totalAmount" min="0" placeholder="85000" style="${inputStyle}" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Tags (comma-separated)</label>
                <input type="text" name="tags" placeholder="e.g. Package Customized, Honeymoon" style="${inputStyle}" />
              </div>
              <div>
                <label class="muted-text" style="font-size:12px;display:block;margin-bottom:5px;">Initial Requirement Notes</label>
                <input type="text" name="notes" placeholder="e.g. Need 4-star hotel near Mall Road + flight quote" style="${inputStyle}" />
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:8px;padding-top:14px;border-top:1px solid var(--hairline);">
              <button type="button" id="cancelQueryDrawerBtn" class="seg-btn active" style="flex:none;padding:11px 20px;">Cancel</button>
              <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;padding:11px 24px;font-weight:600;font-size:14px;">
                Save Query to Pipeline
              </button>
            </div>
          </form>
        </div>
      </aside>
    `;
    document.body.appendChild(wrapper);

    this.renderSelectedBookingTypes();

    const dropdown = document.getElementById('bookingTypeDropdown');
    dropdown?.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'Complete Package') {
        this.addBookingTypeService('Complete Package');
      } else if (this.selectedBookingTypes.length === 1 && this.selectedBookingTypes[0] === 'Complete Package') {
        this.addBookingTypeService(val);
      }
    });

    document.getElementById('addBookingTypeBtn')?.addEventListener('click', () => {
      if (dropdown) this.addBookingTypeService(dropdown.value);
    });

    document.getElementById('closeQueryDrawerBtn')?.addEventListener('click', () => this.closeNewQueryDrawer());
    document.getElementById('cancelQueryDrawerBtn')?.addEventListener('click', () => this.closeNewQueryDrawer());
    document.getElementById('queryDrawerBackdrop')?.addEventListener('click', () => this.closeNewQueryDrawer());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('newQueryDrawer')?.classList.contains('hidden')) {
        this.closeNewQueryDrawer();
      }
    });

    document.getElementById('newQueryForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.selectedBookingTypes.length) {
        alert('Please add at least one Booking Type.');
        return;
      }

      const fd = new FormData(e.target);
      const randomId = String(Math.floor(5100000 + Math.random() * 899999));
      const rawTags = (fd.get('tags') || '').toString().split(',').map(s => s.trim()).filter(Boolean);
      const finalTypes = [...this.selectedBookingTypes];
      const todayIso = new Date().toISOString().slice(0, 10);

      Store.addTrip({
        id: randomId,
        guest: fd.get('guest').toString().trim(),
        phone: fd.get('phone').toString().trim(),
        source: fd.get('source').toString(),
        bookingType: finalTypes.join(' + '),
        bookingTypes: finalTypes,
        destination: fd.get('destination').toString().trim(),
        startDate: fd.get('startDate').toString(),
        nights: Number(fd.get('nights') || 0),
        adults: Number(fd.get('adults') || 2),
        children: Number(fd.get('children') || 0),
        status: 'New Query',
        team: fd.get('team').toString(),
        createdAt: todayIso,
        updatedAt: 'Just now',
        tags: rawTags.length ? rawTags : ['New Lead'],
        notes: (fd.get('notes') || '').toString().trim(),
        totalAmount: Number(fd.get('totalAmount') || 0),
        paidAmount: 0
      });

      e.target.reset();
      this.selectedBookingTypes = ['Complete Package'];
      this.renderSelectedBookingTypes();

      this.closeNewQueryDrawer();
      this.activeSubView = 'pipeline';
      this.activeStatus = 'New Query';
      this.render();
    });
  },

  openNewQueryDrawer() {
    this.selectedBookingTypes = ['Complete Package'];
    const dropdown = document.getElementById('bookingTypeDropdown');
    if (dropdown) dropdown.value = 'Complete Package';
    this.renderSelectedBookingTypes();
    document.getElementById('queryDrawerBackdrop')?.classList.remove('hidden');
    document.getElementById('newQueryDrawer')?.classList.remove('hidden');
  },

  closeNewQueryDrawer() {
    document.getElementById('queryDrawerBackdrop')?.classList.add('hidden');
    document.getElementById('newQueryDrawer')?.classList.add('hidden');
  }
};

window.TripsView = TripsView;
document.addEventListener('DOMContentLoaded', () => TripsView.init());