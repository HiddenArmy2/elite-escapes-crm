const TripsView = {
  activeStatus: 'New Query',
  searchQuery: '',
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

  init() {
    this.injectDrawerHTML();
    this.bindNavigation();
  },

  bindNavigation() {
    document.querySelectorAll('[data-route="trips"]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-menu="trips"]')?.classList.add('active');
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

  getFilteredTrips() {
    const q = this.searchQuery.trim().toLowerCase();
    return Store.getTrips().filter(t => {
      const statusOk = this.activeStatus === 'All' || t.status === this.activeStatus;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.guest.toLowerCase().includes(q) ||
        (t.phone || '').toLowerCase().includes(q) ||
        (t.destination || '').toLowerCase().includes(q) ||
        (t.bookingType || '').toLowerCase().includes(q) ||
        (t.tags || []).some(tag => tag.toLowerCase().includes(q))
      );
    });
  },

  render() {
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
                  <th style="padding:12px 14px;">Tags & Type</th>
                  <th style="padding:12px 16px;text-align:right;">Stage</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(t => {
                  const cleanPhone = (t.phone || '').replace(/[^0-9]/g, '');
                  return `
                    <tr style="border-bottom:1px solid var(--hairline);">
                      <td style="padding:14px 16px;font-weight:700;color:var(--accent);">#${t.id}</td>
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
                          <span class="status-pill warning" style="font-size:10.5px;">${t.bookingType || 'Complete Package'}</span>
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

    // Bind Events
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

  injectDrawerHTML() {
    if (document.getElementById('newQueryDrawer')) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="notif-backdrop hidden" id="queryDrawerBackdrop"></div>
      <aside class="glass-surface hidden" id="newQueryDrawer" style="position:fixed;top:0;right:0;bottom:0;width:min(460px,100vw);z-index:1000;padding:22px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <span class="status-pill info">New Lead</span>
            <h2 style="font-size:19px;margin-top:4px;">Add New Query</h2>
          </div>
          <button class="icon-pill" id="closeQueryDrawerBtn" aria-label="Close">✕</button>
        </div>

        <form id="newQueryForm" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Booking Type *</label>
            <select name="bookingType" required style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;">
              <option value="Complete Package">Complete Package</option>
              <option value="Hotel Only">Hotel Only</option>
              <option value="Flight Only">Flight Only</option>
              <option value="Rail/Train">Rail / Train</option>
              <option value="Cab/Transfer">Cab / Transfer</option>
              <option value="Visa">Visa Only</option>
            </select>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Guest Name *</label>
              <input type="text" name="guest" required placeholder="e.g. Mr. Amit Sharma" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Phone / WhatsApp *</label>
              <input type="tel" name="phone" required placeholder="+91-98350XXXXX" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Destination *</label>
              <input type="text" name="destination" required placeholder="e.g. Sikkim & Darjeeling" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Lead Source</label>
              <select name="source" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;">
                <option value="DQ">Direct Query (DQ)</option>
                <option value="REPEAT">Repeat Client (REPEAT)</option>
                <option value="RQ">Reference Query (RQ)</option>
                <option value="B2B">B2B Agent</option>
                <option value="META">Meta / Instagram Ads</option>
              </select>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1.2fr 0.8fr 0.8fr 0.8fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Travel Date *</label>
              <input type="date" name="startDate" required style="width:100%;padding:9px 8px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Nights</label>
              <input type="number" name="nights" min="0" value="4" style="width:100%;padding:9px 8px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Adults</label>
              <input type="number" name="adults" min="1" value="2" style="width:100%;padding:9px 8px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Children</label>
              <input type="number" name="children" min="0" value="0" style="width:100%;padding:9px 8px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Assign To</label>
              <select name="team" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;">
                ${Store.state.users.map(u => `<option value="${u.name}">${u.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Est. Budget (INR)</label>
              <input type="number" name="totalAmount" min="0" placeholder="85000" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
            </div>
          </div>

          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Tags (comma-separated)</label>
            <input type="text" name="tags" placeholder="e.g. Package Customized, Flight Booking" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;" />
          </div>

          <button type="submit" class="nav-btn active" style="margin-top:6px;background:var(--accent);color:#fff;justify-content:center;padding:11px;font-weight:600;">
            Save Query to Pipeline
          </button>
        </form>
      </aside>
    `;
    document.body.appendChild(wrapper);

    document.getElementById('closeQueryDrawerBtn')?.addEventListener('click', () => this.closeNewQueryDrawer());
    document.getElementById('queryDrawerBackdrop')?.addEventListener('click', () => this.closeNewQueryDrawer());

    document.getElementById('newQueryForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const randomId = String(Math.floor(5100000 + Math.random() * 899999));
      const rawTags = (fd.get('tags') || '').toString().split(',').map(s => s.trim()).filter(Boolean);

      Store.addTrip({
        id: randomId,
        guest: fd.get('guest').toString().trim(),
        phone: fd.get('phone').toString().trim(),
        source: fd.get('source').toString(),
        bookingType: fd.get('bookingType').toString(),
        destination: fd.get('destination').toString().trim(),
        startDate: fd.get('startDate').toString(),
        nights: Number(fd.get('nights') || 0),
        adults: Number(fd.get('adults') || 2),
        children: Number(fd.get('children') || 0),
        status: 'New Query',
        team: fd.get('team').toString(),
        updatedAt: 'Just now',
        tags: rawTags.length ? rawTags : ['New Lead'],
        totalAmount: Number(fd.get('totalAmount') || 0),
        paidAmount: 0
      });

      e.target.reset();
      this.closeNewQueryDrawer();
      this.activeStatus = 'New Query';
      this.render();
    });
  },

  openNewQueryDrawer() {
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