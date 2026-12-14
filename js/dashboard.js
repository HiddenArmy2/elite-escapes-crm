const DashboardView = {
  salesPeriod: 'Month',
  liveTripTab: 'Live',

  init() {
    this.bindRoutes();
    if (!location.hash || location.hash === '#dashboard') {
      this.render();
    }
  },

  bindRoutes() {
    document.querySelectorAll('[data-route="dashboard"]').forEach(el => {
      el.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.nav-btn[data-route="dashboard"]')?.classList.add('active');
        this.render();
      });
    });
  },

  formatINR(num) {
    return 'INR ' + Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  },

  parseLocalDate(dateStr) {
    if (!dateStr) return null;
    const clean = dateStr.slice(0, 10);
    const d = new Date(clean + 'T00:00:00');
    return isNaN(d) ? null : d;
  },

  dayDiffFromToday(dateStr) {
    const target = this.parseLocalDate(dateStr);
    if (!target) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  },

  getEndDateStr(trip) {
    const start = this.parseLocalDate(trip.startDate);
    if (!start) return null;
    start.setDate(start.getDate() + Math.max(0, Number(trip.nights || 0)));
    return start.toISOString().slice(0, 10);
  },

  getSalesMetrics() {
    const trips = Store.getTrips();
    const maxAgeDays = this.salesPeriod === 'Today' ? 0 : (this.salesPeriod === 'Week' ? 7 : 30);

    const periodTrips = trips.filter(t => {
      if (!t.createdAt) return this.salesPeriod === 'Month';
      const diff = this.dayDiffFromToday(t.createdAt);
      if (diff === null) return this.salesPeriod === 'Month';
      return diff <= 0 && Math.abs(diff) <= maxAgeDays;
    });

    const revenue = periodTrips.reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
    const leads = periodTrips.length;
    const quotesMap = Store.state.quotations || {};
    const quotes = periodTrips.reduce((sum, t) => sum + (quotesMap[t.id]?.length || (t.totalAmount > 0 ? 1 : 0)), 0);
    const convertedCount = periodTrips.filter(t => ['Converted', 'On Trip', 'Past Trips'].includes(t.status)).length;
    const conversion = leads > 0 ? `${Math.round((convertedCount / leads) * 100)}%` : '0%';

    return { revenue, leads, quotes, conversion };
  },

  render() {
    Store.activeViewName = 'dashboard';
    const main = document.getElementById('app-main');
    if (!main) return;

    const sales = this.getSalesMetrics();
    const payments = Store.state.payments || [];
    const followups = Store.state.followups || [];
    const trips = Store.getTrips();

    const incomingToday = payments.filter(p => p.type === 'incoming' && p.status !== 'Paid' && p.dueDate === 'Today')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    const incomingOverdue = payments.filter(p => p.type === 'incoming' && p.status === 'Overdue')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    const outgoingDue = payments.filter(p => p.type === 'outgoing' && p.status !== 'Paid')
      .reduce((s, p) => s + Number(p.amount || 0), 0);

    const fuToday = followups.filter(f => !f.done && f.due === 'Today').length;
    const fuYesterday = followups.filter(f => !f.done && f.due === 'Yesterday').length;
    const fuNext7 = followups.filter(f => !f.done).length;

    // Real Date Calculations for Trips Starting & Ending
    const startingToday = trips.filter(t => this.dayDiffFromToday(t.startDate) === 0).length;
    const startingYesterday = trips.filter(t => this.dayDiffFromToday(t.startDate) === -1).length;
    const startingNext7 = trips.filter(t => {
      const d = this.dayDiffFromToday(t.startDate);
      return d !== null && d >= 1 && d <= 7;
    }).length;

    const endingToday = trips.filter(t => this.dayDiffFromToday(this.getEndDateStr(t)) === 0).length;
    const endingTomorrow = trips.filter(t => this.dayDiffFromToday(this.getEndDateStr(t)) === 1).length;
    const endingPrev7 = trips.filter(t => {
      const d = this.dayDiffFromToday(this.getEndDateStr(t));
      return d !== null && d <= -1 && d >= -7;
    }).length;

    // Real Date Filtering for Live Trips with Due Payments
    const filteredLiveTrips = trips.filter(t => {
      const startDiff = this.dayDiffFromToday(t.startDate);
      const endDiff = this.dayDiffFromToday(this.getEndDateStr(t));

      if (this.liveTripTab === 'Live') {
        return t.status === 'On Trip' || (startDiff !== null && endDiff !== null && startDiff <= 0 && endDiff >= 0);
      }
      if (this.liveTripTab === 'Ended Yesterday') {
        return endDiff === -1 || t.status === 'Past Trips';
      }
      // Starts in 7 Days
      return startDiff !== null && startDiff >= 1 && startDiff <= 7;
    });

    main.innerHTML = `
      <div class="dash-stack" style="display:flex;flex-direction:column;gap:18px;">
        
        <!-- Top Header Bar -->
        <div class="shell-header">
          <div>
            <span class="status-pill info">Executive Overview • ${Store.state.org.code}</span>
            <h1>Dashboard</h1>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <button class="nav-btn active" id="dashQuickAddBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
              + Add New Query
            </button>
          </div>
        </div>

        <!-- Row 1: Trip Sales Stats + Pending Follow-ups -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          
          <!-- Trip Sales Stats -->
          <section class="glass-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px;">
              <h2 style="font-size:16px;letter-spacing:-0.01em;">Trip Sales Stats →</h2>
              <div class="segmented-pills" id="salesPeriodTabs" style="min-width:190px;">
                ${['Today', 'Week', 'Month'].map(p => `
                  <button class="seg-btn ${this.salesPeriod === p ? 'active' : ''}" data-period="${p}">${p}</button>
                `).join('')}
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
              <div>
                <div class="muted-text" style="font-size:12px;">Revenue</div>
                <div style="font-size:18px;font-weight:700;margin-top:4px;">${this.formatINR(sales.revenue)}</div>
              </div>
              <div>
                <div class="muted-text" style="font-size:12px;">Leads</div>
                <div style="font-size:20px;font-weight:700;margin-top:4px;">${sales.leads}</div>
              </div>
              <div>
                <div class="muted-text" style="font-size:12px;">Quotes</div>
                <div style="font-size:20px;font-weight:700;margin-top:4px;">${sales.quotes}</div>
              </div>
              <div>
                <div class="muted-text" style="font-size:12px;">Conversion</div>
                <div style="font-size:20px;font-weight:700;color:var(--success);margin-top:4px;">${sales.conversion}</div>
              </div>
            </div>
          </section>

          <!-- Pending Follow-ups -->
          <section class="glass-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <h2 style="font-size:16px;letter-spacing:-0.01em;">Pending Follow-ups →</h2>
              <span class="status-pill warning">${fuNext7} Open</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;">
              <div class="mini-pill-stat">
                <div class="muted-text" style="font-size:11.5px;">Today</div>
                <div style="font-size:18px;font-weight:700;">${fuToday}</div>
              </div>
              <div class="mini-pill-stat">
                <div class="muted-text" style="font-size:11.5px;">Yesterday</div>
                <div style="font-size:18px;font-weight:700;color:var(--danger);">${fuYesterday}</div>
              </div>
              <div class="mini-pill-stat">
                <div class="muted-text" style="font-size:11.5px;">Next 7 Days</div>
                <div style="font-size:18px;font-weight:700;">${fuNext7}</div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${followups.filter(f => !f.done).map(f => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;background:var(--glass-elevated);border:1px solid var(--hairline);">
                  <div>
                    <div style="font-size:13px;font-weight:600;">#${f.tripId} • ${f.guest}</div>
                    <div class="muted-text" style="font-size:12px;">${f.note} (${f.due})</div>
                  </div>
                  <button class="seg-btn active" data-complete-fu="${f.id}" style="flex:none;padding:5px 10px;">✓ Done</button>
                </div>
              `).join('') || `<div class="muted-text">All follow-ups cleared!</div>`}
            </div>
          </section>
        </div>

        <!-- Row 2: Payments (Due Incoming / Due Outgoing) + Trip Starting & Endings -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          
          <!-- Payments -->
          <section class="glass-card">
            <h2 style="font-size:16px;letter-spacing:-0.01em;margin-bottom:14px;">Payments</h2>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="mini-pill-stat">
                <div style="font-size:13px;font-weight:600;margin-bottom:8px;">Due Incoming →</div>
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <div>
                    <div class="muted-text" style="font-size:11px;">Today</div>
                    <div style="font-size:15px;font-weight:700;color:var(--success);">${this.formatINR(incomingToday)}</div>
                  </div>
                  <div>
                    <div class="muted-text" style="font-size:11px;">Overdue</div>
                    <div style="font-size:15px;font-weight:700;color:var(--danger);">${this.formatINR(incomingOverdue)}</div>
                  </div>
                </div>
              </div>

              <div class="mini-pill-stat">
                <div style="font-size:13px;font-weight:600;margin-bottom:8px;">Due Outgoing →</div>
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <div>
                    <div class="muted-text" style="font-size:11px;">Today</div>
                    <div style="font-size:15px;font-weight:700;">✓ Clear</div>
                  </div>
                  <div>
                    <div class="muted-text" style="font-size:11px;">Payable</div>
                    <div style="font-size:15px;font-weight:700;color:var(--warning);">${outgoingDue > 0 ? this.formatINR(outgoingDue) : '✓ Clear'}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Trip Starting and Endings (Calculated Dynamically) -->
          <section class="glass-card">
            <h2 style="font-size:16px;letter-spacing:-0.01em;margin-bottom:14px;">Trip Starting and Endings</h2>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="mini-pill-stat">
                <div style="font-size:13px;font-weight:600;margin-bottom:8px;">Trips Starting →</div>
                <div style="display:flex;justify-content:space-between;text-align:center;">
                  <div><div class="muted-text" style="font-size:11px;">Today</div><strong>${startingToday}</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Yesterday</div><strong>${startingYesterday}</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Next 7 Days</div><strong>${startingNext7}</strong></div>
                </div>
              </div>

              <div class="mini-pill-stat">
                <div style="font-size:13px;font-weight:600;margin-bottom:8px;">Trips Ending →</div>
                <div style="display:flex;justify-content:space-between;text-align:center;">
                  <div><div class="muted-text" style="font-size:11px;">Today</div><strong>${endingToday}</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Tomorrow</div><strong>${endingTomorrow}</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Prev 7 Days</div><strong>${endingPrev7}</strong></div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Row 3: Live Trips with Due Payments -->
        <section class="glass-card">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
            <h2 style="font-size:16px;letter-spacing:-0.01em;">Live Trips with Due Payments →</h2>
            <div class="segmented-pills" id="liveTripTabs" style="min-width:270px;">
              ${['Live', 'Ended Yesterday', 'Starts in 7 Days'].map(tab => `
                <button class="seg-btn ${this.liveTripTab === tab ? 'active' : ''}" data-ltab="${tab}">${tab}</button>
              `).join('')}
            </div>
          </div>

          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
              <thead>
                <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;">
                  <th style="padding:10px 8px;">Guest & Trip ID</th>
                  <th style="padding:10px 8px;">Destination & Pax</th>
                  <th style="padding:10px 8px;">Status</th>
                  <th style="padding:10px 8px;text-align:right;">Paid / Total</th>
                </tr>
              </thead>
              <tbody>
                ${filteredLiveTrips.map(t => {
                  const due = (t.totalAmount || 0) - (t.paidAmount || 0);
                  return `
                    <tr style="border-bottom:1px solid var(--hairline);">
                      <td style="padding:12px 8px;" data-open-trip="${t.id}">
                        <div style="font-weight:600;cursor:pointer;">${t.guest}</div>
                        <div class="muted-text" style="font-size:12px;">${t.source} • #${t.id}</div>
                      </td>
                      <td style="padding:12px 8px;">
                        <div style="font-weight:600;">${t.destination}</div>
                        <div class="muted-text" style="font-size:12px;">${t.startDate} • ${t.nights}N • ${t.adults}A${t.children ? ', ' + t.children + 'C' : ''}</div>
                      </td>
                      <td style="padding:12px 8px;">
                        <span class="status-pill ${due > 0 ? 'danger' : 'success'}">${due > 0 ? 'Due: ' + this.formatINR(due) : 'Settled'}</span>
                      </td>
                      <td style="padding:12px 8px;text-align:right;font-weight:600;">
                        ${this.formatINR(t.paidAmount)} / <span class="muted-text">${this.formatINR(t.totalAmount)}</span>
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="4" class="muted-text" style="padding:16px;text-align:center;">No trips in "${this.liveTripTab}" window.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    `;

    main.querySelectorAll('#salesPeriodTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.salesPeriod = btn.dataset.period;
        this.render();
      });
    });

    main.querySelectorAll('#liveTripTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.liveTripTab = btn.dataset.ltab;
        this.render();
      });
    });

    main.querySelectorAll('[data-complete-fu]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fu = Store.state.followups.find(x => x.id === btn.dataset.completeFu);
        if (fu) { fu.done = true; Store.save(); this.render(); }
      });
    });

    document.getElementById('dashQuickAddBtn')?.addEventListener('click', () => {
      if (window.TripsView && typeof window.TripsView.openNewQueryDrawer === 'function') {
        window.TripsView.openNewQueryDrawer();
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => DashboardView.init());