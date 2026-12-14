/* ==========================================================================
   Elite Escapes Travel — Executive Dashboard Module (Stage 2)
   ========================================================================== */

const DashboardView = {
  salesPeriod: 'Today',
  liveTripTab: 'Live',

  init() {
    this.bindRoutes();
    if (!location.hash || location.hash === '#dashboard') {
      this.render();
    }
  },

  bindRoutes() {
    document.querySelectorAll('[data-route]').forEach(el => {
      el.addEventListener('click', () => {
        const route = el.dataset.route;
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        if (route === 'dashboard') {
          document.querySelector('.nav-btn[data-route="dashboard"]')?.classList.add('active');
          this.render();
        }
      });
    });
  },

  formatINR(num) {
    return 'INR ' + Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  },

  getSalesMetrics() {
    const trips = Store.getTrips();
    if (this.salesPeriod === 'Today') {
      return { revenue: 25485, leads: 1, quotes: 2, conversion: '33%' };
    }
    if (this.salesPeriod === 'Week') {
      return { revenue: 217485, leads: 4, quotes: 6, conversion: '42%' };
    }
    const totalRev = trips.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    return { revenue: totalRev, leads: trips.length, quotes: 9, conversion: '48%' };
  },

  render() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const sales = this.getSalesMetrics();
    const payments = Store.state.payments || [];
    const followups = Store.state.followups || [];
    const trips = Store.getTrips();

    const incomingToday = payments.filter(p => p.type === 'incoming' && p.dueDate === 'Today')
      .reduce((s, p) => s + p.amount, 0);
    const incomingOverdue = payments.filter(p => p.type === 'incoming' && p.status === 'Overdue')
      .reduce((s, p) => s + p.amount, 0);
    const outgoingDue = payments.filter(p => p.type === 'outgoing')
      .reduce((s, p) => s + p.amount, 0);

    const fuToday = followups.filter(f => !f.done && f.due === 'Today').length;
    const fuYesterday = followups.filter(f => !f.done && f.due === 'Yesterday').length;
    const fuNext7 = followups.filter(f => !f.done).length;

    const filteredLiveTrips = trips.filter(t => {
      if (this.liveTripTab === 'Live') return t.status === 'On Trip' || t.paidAmount < t.totalAmount;
      if (this.liveTripTab === 'Ended Yesterday') return t.status === 'Past Trips';
      return t.status === 'Converted';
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
                    <div class="muted-text" style="font-size:11px;">Yesterday</div>
                    <div style="font-size:15px;font-weight:700;color:var(--warning);">${this.formatINR(outgoingDue)}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Trip Starting and Endings -->
          <section class="glass-card">
            <h2 style="font-size:16px;letter-spacing:-0.01em;margin-bottom:14px;">Trip Starting and Endings</h2>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="mini-pill-stat">
                <div style="font-size:13px;font-weight:600;margin-bottom:8px;">Trips Starting →</div>
                <div style="display:flex;justify-content:space-between;text-align:center;">
                  <div><div class="muted-text" style="font-size:11px;">Today</div><strong>1</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Yesterday</div><strong>0</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Next 7 Days</div><strong>0</strong></div>
                </div>
              </div>

              <div class="mini-pill-stat">
                <div style="font-size:13px;font-weight:600;margin-bottom:8px;">Trips Ending →</div>
                <div style="display:flex;justify-content:space-between;text-align:center;">
                  <div><div class="muted-text" style="font-size:11px;">Today</div><strong>0</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Tomorrow</div><strong>1</strong></div>
                  <div><div class="muted-text" style="font-size:11px;">Prev 7 Days</div><strong>2</strong></div>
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
                      <td style="padding:12px 8px;">
                        <div style="font-weight:600;">${t.guest}</div>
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
                }).join('') || `<tr><td colspan="4" class="muted-text" style="padding:16px;text-align:center;">No trips in this filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    `;

    // Bind Dashboard Interactive Controls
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
      } else {
        alert('Stage 3 (js/trips.js) will hook up the + Add New Query drawer here!');
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => DashboardView.init());