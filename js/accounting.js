const AccountingView = {
  activeRoute: 'incoming-payments',
  activeStatus: 'All',
  searchQuery: '',

  incomingStatuses: ['Upcoming', 'Past 7 Days', 'Unverified', 'Paid', 'Overdue', 'All'],
  outgoingStatuses: ['Upcoming', 'Overdue', 'Paid', 'All'],

  routeMeta: {
    'incoming-payments': { title: 'Incoming Payments', subtitle: 'Customer Receivables & Instalment Tracker' },
    'outgoing-payments': { title: 'Outgoing Payments', subtitle: 'Supplier Payables & Vendor Settlements' },
    'check-in-report': { title: 'Trip Check In/Out Report', subtitle: 'Trip-Level Revenue, Cost & Net Margin MIS' },
    'accounts': { title: 'Accounts', subtitle: 'Company Bank & Cash Balances' },
    'transactions': { title: 'Transactions', subtitle: 'Verified Accounting Ledger' }
  },

  init() {
    this.ensureAccountingStore();
    this.injectModalsHTML();
    this.bindNavigation();
  },

  ensureAccountingStore() {
    if (!Store.state.accounts) {
      Store.state.accounts = [
        { id: 'acc_1', name: 'Kotak Mahindra Bank (Patna Main)', accountNo: '5448265172', ifsc: 'KKBK0005651', balance: 485200 },
        { id: 'acc_2', name: 'Elite Escapes Cash-in-Hand (Patna H.O.)', accountNo: 'CASH-PATNA', ifsc: '—', balance: 42500 },
        { id: 'acc_3', name: 'Online Payment Gateway (Razorpay/UPI)', accountNo: 'PG-SETTLE', ifsc: 'T+1 Auto', balance: 36800 }
      ];
    }
    if (!Store.state.transactions) {
      Store.state.transactions = [
        { id: 'tx_101', date: '2026-12-10', direction: 'CR', tripId: '4805181', party: 'Mrs. Neha Mishra', customerGstin: '', gstRate: 5, account: 'Kotak Mahindra Bank (Patna Main)', mode: 'NEFT / Bank Transfer', ref: 'UTR6349182201', comment: 'First instalment verified', amount: 120000, currency: 'INR', fxRate: 1 },
        { id: 'tx_102', date: '2026-12-11', direction: 'CR', tripId: '5010310', party: 'Mr. Jitendra Kishore Verma', customerGstin: '', gstRate: 5, account: 'Kotak Mahindra Bank (Patna Main)', mode: 'UPI', ref: 'UPI-998120441', comment: 'Advance received', amount: 100000, currency: 'INR', fxRate: 1 },
        { id: 'tx_103', date: '2026-12-12', direction: 'DR', tripId: '4805181', party: 'Global Visa Desk India', customerGstin: '', gstRate: 0, account: 'Kotak Mahindra Bank (Patna Main)', mode: 'IMPS', ref: 'IMPS-440192', comment: 'Visa fee payout', amount: 12800, currency: 'INR', fxRate: 1 }
      ];
    }
    (Store.state.payments || []).forEach(p => {
      if (p.comment === undefined) p.comment = '';
      if (p.verified === undefined) p.verified = p.status === 'Paid';
    });
    Store.save();
  },

  bindNavigation() {
    Object.keys(this.routeMeta).forEach(route => {
      document.querySelectorAll(`[data-route="${route}"]`).forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
          document.querySelector('[data-menu="accounting"]')?.classList.add('active');
          this.activeRoute = route;
          this.activeStatus = 'All';
          this.searchQuery = '';
          this.render();
        });
      });
    });
  },

  formatINR(num) {
    return 'INR ' + Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  },

  isWithinPast7Days(dateStr) {
    if (!dateStr) return false;
    const lower = dateStr.toLowerCase();
    if (lower === 'today' || lower === 'yesterday') return true;
    const parsed = new Date(dateStr);
    if (isNaN(parsed)) return false;
    const now = new Date();
    const diffDays = (now - parsed) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 7;
  },

  matchesPaymentTab(payment) {
    const tab = this.activeStatus;
    if (tab === 'All') return true;
    if (tab === 'Past 7 Days') {
      return this.isWithinPast7Days(payment.paidDate || payment.dueDate);
    }
    if (tab === 'Unverified') {
      return payment.status === 'Unverified' || (payment.status === 'Paid' && payment.verified === false);
    }
    return payment.status === tab;
  },

  render() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const meta = this.routeMeta[this.activeRoute] || this.routeMeta['incoming-payments'];

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <!-- Header -->
        <div class="shell-header">
          <div>
            <span class="status-pill info">${meta.subtitle} • ${Store.state.org.code}</span>
            <h1>${meta.title}</h1>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button class="seg-btn active" id="exportGstr1Btn" style="flex:none;padding:9px 14px;border:1px solid var(--hairline);">
              📊 Export GSTR-1 / Tally CSV
            </button>
            <button class="nav-btn active" id="openNewScheduleBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
              + Add Payment Entry
            </button>
          </div>
        </div>

        <!-- Sub-Navigation & Status Pills -->
        <div class="glass-card" style="padding:12px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;" id="accountingRouteTabs">
            ${Object.entries(this.routeMeta).map(([key, info]) => `
              <button class="seg-btn ${this.activeRoute === key ? 'active' : ''}" data-aroute="${key}" style="flex:none;padding:7px 13px;border:1px solid var(--hairline);">
                ${info.title}
              </button>
            `).join('')}
          </div>

          ${(this.activeRoute === 'incoming-payments' || this.activeRoute === 'outgoing-payments') ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;" id="paymentStatusTabs">
              ${(this.activeRoute === 'incoming-payments' ? this.incomingStatuses : this.outgoingStatuses).map(st => {
                const kind = this.activeRoute === 'incoming-payments' ? 'incoming' : 'outgoing';
                const list = (Store.state.payments || []).filter(p => p.type === kind);
                const prevTab = this.activeStatus;
                this.activeStatus = st;
                const cnt = list.filter(p => this.matchesPaymentTab(p)).length;
                this.activeStatus = prevTab;
                return `
                  <button class="seg-btn ${this.activeStatus === st ? 'active' : ''}" data-pstatus="${st}" style="flex:none;padding:5px 11px;font-size:11.5px;border:1px solid var(--hairline);">
                    ${st} (${cnt})
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          <div class="search-pill" style="max-width:440px;">
            <span>🔍</span>
            <input type="search" id="accountingSearchInput" value="${this.searchQuery}" placeholder="Search by Trip ID, guest, supplier, comment, or UTR..." />
          </div>
        </div>

        <!-- Body -->
        <section class="glass-card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            ${this.renderRouteContent()}
          </div>
        </section>

      </div>
    `;

    main.querySelectorAll('#accountingRouteTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeRoute = btn.dataset.aroute;
        this.activeStatus = 'All';
        this.searchQuery = '';
        this.render();
      });
    });

    main.querySelectorAll('#paymentStatusTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeStatus = btn.dataset.pstatus;
        this.render();
      });
    });

    const searchEl = document.getElementById('accountingSearchInput');
    searchEl?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
      const refocused = document.getElementById('accountingSearchInput');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    document.getElementById('exportGstr1Btn')?.addEventListener('click', () => this.exportGstr1Csv());
    document.getElementById('openNewScheduleBtn')?.addEventListener('click', () => this.openAddEntryModal());

    main.querySelectorAll('[data-pay-comment]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const pay = (Store.state.payments || []).find(p => p.id === inp.dataset.payComment);
        if (pay) {
          pay.comment = e.target.value;
          Store.save();
        }
      });
    });

    main.querySelectorAll('[data-log-pay-id]').forEach(btn => {
      btn.addEventListener('click', () => this.openLogPaymentModal(btn.dataset.logPayId));
    });

    main.querySelectorAll('[data-verify-pay-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pay = (Store.state.payments || []).find(p => p.id === btn.dataset.verifyPayId);
        if (pay) {
          pay.verified = true;
          pay.status = 'Paid';
          Store.save();
          this.render();
        }
      });
    });
  },

  renderRouteContent() {
    const q = this.searchQuery.trim().toLowerCase();

    if (this.activeRoute === 'incoming-payments' || this.activeRoute === 'outgoing-payments') {
      const kind = this.activeRoute === 'incoming-payments' ? 'incoming' : 'outgoing';
      const rows = (Store.state.payments || []).filter(p => {
        if (p.type !== kind) return false;
        if (!this.matchesPaymentTab(p)) return false;
        if (!q) return true;
        return (
          (p.tripId || '').toLowerCase().includes(q) ||
          (p.guest || '').toLowerCase().includes(q) ||
          (p.supplier || '').toLowerCase().includes(q) ||
          (p.comment || '').toLowerCase().includes(q)
        );
      });

      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Amount</th>
              <th style="padding:12px 14px;">Due Date</th>
              <th style="padding:12px 14px;">${kind === 'incoming' ? 'Contact & Trip' : 'Supplier & Trip'}</th>
              <th style="padding:12px 14px;">Comments</th>
              <th style="padding:12px 16px;text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(p => {
              const badgeCls = p.status === 'Paid' ? 'success' : (p.status === 'Overdue' ? 'danger' : 'warning');
              const partyName = kind === 'incoming' ? (p.guest || 'Guest') : (p.supplier || 'Supplier');
              return `
                <tr style="border-bottom:1px solid var(--hairline);">
                  <td style="padding:13px 16px;">
                    <div style="font-weight:700;font-size:14px;">${this.formatINR(p.amount)}</div>
                    <span class="status-pill ${badgeCls}" style="font-size:10px;margin-top:3px;">${p.status}</span>
                  </td>
                  <td style="padding:13px 14px;font-weight:600;color:${p.status === 'Overdue' ? 'var(--danger)' : 'var(--text-primary)'};">
                    ${p.dueDate}
                  </td>
                  <td style="padding:13px 14px;">
                    <div style="font-weight:600;">#${p.tripId} • ${partyName}</div>
                    <div class="muted-text" style="font-size:11.5px;">${kind === 'incoming' ? 'Customer Receivable' : 'Vendor Payable'}</div>
                  </td>
                  <td style="padding:13px 14px;">
                    <input type="text" data-pay-comment="${p.id}" value="${p.comment || ''}" placeholder="Add comment..." style="width:100%;min-width:150px;padding:6px 10px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-elevated);color:var(--text-primary);font-family:inherit;font-size:12.5px;" />
                  </td>
                  <td style="padding:13px 16px;text-align:right;">
                    ${p.status === 'Unverified' ? `
                      <button class="seg-btn active" data-verify-pay-id="${p.id}" style="flex:none;padding:6px 12px;">✓ Verify</button>
                    ` : p.status !== 'Paid' ? `
                      <button class="nav-btn active" data-log-pay-id="${p.id}" style="background:var(--accent);color:#fff;padding:6px 13px;font-size:12px;font-weight:600;">
                        ${kind === 'incoming' ? 'Log Payment' : 'Log Payout'}
                      </button>
                    ` : `<span class="muted-text" style="font-size:12px;">✓ Settled</span>`}
                  </td>
                </tr>
              `;
            }).join('') || `<tr><td colspan="5" style="padding:26px;text-align:center;" class="muted-text">No payment records in this filter.</td></tr>`}
          </tbody>
        </table>
      `;
    }

    if (this.activeRoute === 'check-in-report') {
      const trips = Store.getTrips().filter(t =>
        !q || t.id.includes(q) || t.guest.toLowerCase().includes(q) || t.destination.toLowerCase().includes(q)
      );
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Trip & Dates</th>
              <th style="padding:12px 14px;text-align:right;">Quoted Total</th>
              <th style="padding:12px 14px;text-align:right;">Collected</th>
              <th style="padding:12px 14px;text-align:right;">Supplier Cost</th>
              <th style="padding:12px 16px;text-align:right;">Net Margin</th>
            </tr>
          </thead>
          <tbody>
            ${trips.map(t => {
              const tripBookings = (Store.state.bookings || []).filter(b => b.tripId === t.id);
              const cost = tripBookings.reduce((s, b) => s + Number(b.bookedCost || 0), 0);
              const rev = Number(t.totalAmount || 0);
              const margin = rev - cost;
              const pct = rev > 0 ? Math.round((margin / rev) * 100) : 0;
              return `
                <tr style="border-bottom:1px solid var(--hairline);">
                  <td style="padding:13px 16px;">
                    <div style="font-weight:700;color:var(--accent);">#${t.id} • ${t.guest}</div>
                    <div class="muted-text" style="font-size:12px;">${t.destination} • ${t.startDate} (${t.nights}N)</div>
                  </td>
                  <td style="padding:13px 14px;text-align:right;font-weight:600;">${this.formatINR(rev)}</td>
                  <td style="padding:13px 14px;text-align:right;color:var(--success);font-weight:600;">${this.formatINR(t.paidAmount)}</td>
                  <td style="padding:13px 14px;text-align:right;color:var(--warning);">${this.formatINR(cost)}</td>
                  <td style="padding:13px 16px;text-align:right;">
                    <span class="status-pill ${margin >= 0 ? 'success' : 'danger'}">
                      ${this.formatINR(margin)} (${pct}%)
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    if (this.activeRoute === 'accounts') {
      const accounts = Store.state.accounts || [];
      return `
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
              <th style="padding:12px 16px;">Account Name</th>
              <th style="padding:12px 14px;">Account / Wallet No.</th>
              <th style="padding:12px 14px;">IFSC / Settlement</th>
              <th style="padding:12px 16px;text-align:right;">Current Ledger Balance</th>
            </tr>
          </thead>
          <tbody>
            ${accounts.map(a => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:14px 16px;font-weight:600;">${a.name}</td>
                <td style="padding:14px 14px;font-family:monospace;">${a.accountNo}</td>
                <td style="padding:14px 14px;" class="muted-text">${a.ifsc}</td>
                <td style="padding:14px 16px;text-align:right;font-weight:700;font-size:15px;color:var(--success);">${this.formatINR(a.balance)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    const txs = (Store.state.transactions || []).filter(tx =>
      !q || tx.tripId.includes(q) || tx.party.toLowerCase().includes(q) || (tx.ref || '').toLowerCase().includes(q) || (tx.comment || '').toLowerCase().includes(q)
    );
    return `
      <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
        <thead>
          <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
            <th style="padding:12px 16px;">Date & Ref</th>
            <th style="padding:12px 14px;">Trip & Party</th>
            <th style="padding:12px 14px;">Account, Mode & Audit Note</th>
            <th style="padding:12px 16px;text-align:right;">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          ${txs.map(tx => `
            <tr style="border-bottom:1px solid var(--hairline);">
              <td style="padding:13px 16px;">
                <div style="font-weight:600;">${tx.date}</div>
                <div class="muted-text" style="font-size:11.5px;">${tx.ref || '—'}</div>
              </td>
              <td style="padding:13px 14px;">
                <div style="font-weight:600;">#${tx.tripId} • ${tx.party}</div>
                <span class="status-pill ${tx.direction === 'CR' ? 'success' : 'warning'}" style="font-size:10px;">
                  ${tx.direction === 'CR' ? 'CREDIT (IN)' : 'DEBIT (OUT)'}
                </span>
              </td>
              <td style="padding:13px 14px;">
                <div>${tx.account} • <strong>${tx.mode}</strong></div>
                <div class="muted-text" style="font-size:11.5px;">${tx.comment ? `Note: ${tx.comment}` : 'Verified entry'}${tx.currency && tx.currency !== 'INR' ? ` • FX @ ${tx.fxRate}` : ''}</div>
              </td>
              <td style="padding:13px 16px;text-align:right;font-weight:700;color:${tx.direction === 'CR' ? 'var(--success)' : 'var(--danger)'};">
                ${tx.direction === 'CR' ? '+' : '-'}${this.formatINR(tx.amount)}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  injectModalsHTML() {
    if (document.getElementById('logPaymentModal')) return;
    const inputStyle = 'width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;';

    const div = document.createElement('div');
    div.innerHTML = `
      <div class="notif-backdrop hidden" id="accModalBackdrop"></div>

      <!-- Log Payment / Payout Modal -->
      <div class="glass-surface hidden" id="logPaymentModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(450px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 id="logPayModalTitle">Log Payment Receipt</h3>
          <button class="icon-pill" id="closeLogPayBtn">✕</button>
        </div>
        <form id="logPaymentForm" style="display:flex;flex-direction:column;gap:10px;">
          <input type="hidden" name="paymentId" id="logPayIdInput" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Amount Settled (INR) *</label>
              <input type="number" step="0.01" min="0.01" name="amount" id="logPayAmountInput" required style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Next Due Date (If Partial)</label>
              <input type="date" name="nextDueDate" id="logPayNextDueInput" style="${inputStyle}" />
            </div>
          </div>
          <div id="partialSplitNotice" class="status-pill warning hidden" style="font-size:11.5px;"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Payment Mode</label>
              <select name="mode" style="${inputStyle}">
                <option value="UPI">UPI</option>
                <option value="NEFT / Bank Transfer">NEFT / Bank Transfer</option>
                <option value="IMPS / RTGS">IMPS / RTGS</option>
                <option value="Cash">Cash</option>
                <option value="Credit/Debit Card">Credit/Debit Card</option>
              </select>
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Applicable GST %</label>
              <select name="gstRate" style="${inputStyle}">
                <option value="5">5% GST (Tour Package)</option>
                <option value="18">18% GST (Service Fee)</option>
                <option value="0">0% / Exempt</option>
              </select>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Bank / Cash Account</label>
              <select name="account" id="logPayAccountSelect" style="${inputStyle}"></select>
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Customer GSTIN (If B2B)</label>
              <input type="text" name="customerGstin" placeholder="Optional 15-char GSTIN" style="${inputStyle}" />
            </div>
          </div>
          <div>
            <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">UTR / Transaction Reference *</label>
            <input type="text" name="ref" required placeholder="e.g. UTR634991820" style="${inputStyle}" />
          </div>
          <div>
            <label class="muted-text" style="font-size:11.5px;display:block;margin-bottom:4px;">Audit Comment</label>
            <input type="text" name="comment" id="logPayCommentInput" placeholder="e.g. 1st tranche via UPI" style="${inputStyle}" />
          </div>
          <button type="submit" class="nav-btn active" style="margin-top:4px;background:var(--success);color:#fff;justify-content:center;padding:11px;font-weight:700;">
            ✓ Verify & Record Transaction
          </button>
        </form>
      </div>

      <!-- Add Payment Schedule Entry Modal -->
      <div class="glass-surface hidden" id="addScheduleModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3>Add Payment Schedule Entry</h3>
          <button class="icon-pill" id="closeAddSchedBtn">✕</button>
        </div>
        <form id="addScheduleForm" style="display:flex;flex-direction:column;gap:11px;">
          <select name="type" style="${inputStyle}">
            <option value="incoming">Incoming (Customer Receivable)</option>
            <option value="outgoing">Outgoing (Supplier Payable)</option>
          </select>
          <select name="tripId" id="schedTripSelect" style="${inputStyle}"></select>
          <input type="text" name="party" required placeholder="Guest or Supplier Name *" style="${inputStyle}" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input type="number" step="0.01" min="0.01" name="amount" required placeholder="Amount (INR) *" style="${inputStyle}" />
            <input type="date" name="dueDate" required style="${inputStyle}" />
          </div>
          <input type="text" name="comment" placeholder="Optional note / milestone" style="${inputStyle}" />
          <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">
            Save Schedule Entry
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(div);

    const closeAll = () => {
      document.getElementById('accModalBackdrop')?.classList.add('hidden');
      document.getElementById('logPaymentModal')?.classList.add('hidden');
      document.getElementById('addScheduleModal')?.classList.add('hidden');
    };

    document.getElementById('accModalBackdrop')?.addEventListener('click', closeAll);
    document.getElementById('closeLogPayBtn')?.addEventListener('click', closeAll);
    document.getElementById('closeAddSchedBtn')?.addEventListener('click', closeAll);

    // Live Partial Payment Indicator
    document.getElementById('logPayAmountInput')?.addEventListener('input', (e) => {
      const payId = document.getElementById('logPayIdInput')?.value;
      const pay = (Store.state.payments || []).find(p => p.id === payId);
      const notice = document.getElementById('partialSplitNotice');
      if (!pay || !notice) return;
      const entered = Number(e.target.value || 0);
      const remaining = +(Number(pay.amount || 0) - entered).toFixed(2);
      if (entered > 0 && remaining > 0) {
        notice.textContent = `Partial payment: Remaining ${this.formatINR(remaining)} will stay open as Upcoming.`;
        notice.classList.remove('hidden');
      } else {
        notice.classList.add('hidden');
      }
    });

    // Handle Log Payment Submit (Preserves Remaining Balance on Partial Payment)
    document.getElementById('logPaymentForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payId = fd.get('paymentId').toString();
      const settledAmount = Number(fd.get('amount') || 0);
      const nextDueDate = fd.get('nextDueDate').toString();
      const mode = fd.get('mode').toString();
      const gstRate = Number(fd.get('gstRate') || 5);
      const accountName = fd.get('account').toString();
      const customerGstin = fd.get('customerGstin').toString().trim().toUpperCase();
      const ref = fd.get('ref').toString().trim();
      const comment = fd.get('comment').toString().trim();

      const pay = (Store.state.payments || []).find(p => p.id === payId);
      if (!pay || settledAmount <= 0) return;

      const originalAmount = Number(pay.amount || 0);
      const remainingBalance = +(originalAmount - settledAmount).toFixed(2);
      const todayIso = new Date().toISOString().slice(0, 10);

      // Mark settled tranche as Paid
      pay.status = 'Paid';
      pay.verified = true;
      pay.amount = settledAmount;
      pay.paidDate = todayIso;
      if (comment) pay.comment = comment;

      // If partial payment, automatically spawn a new open schedule row for the remaining balance
      if (remainingBalance > 0) {
        Store.state.payments.unshift({
          id: 'pay_bal_' + Date.now(),
          type: pay.type,
          tripId: pay.tripId,
          guest: pay.guest,
          supplier: pay.supplier,
          amount: remainingBalance,
          dueDate: nextDueDate || 'Upcoming',
          status: 'Upcoming',
          verified: false,
          comment: `Remaining balance from #${pay.id}`
        });
      }

      const isIncoming = pay.type === 'incoming';
      const party = isIncoming ? (pay.guest || 'Guest') : (pay.supplier || 'Supplier');

      const acc = (Store.state.accounts || []).find(a => a.name === accountName);
      if (acc) {
        acc.balance = Number(acc.balance || 0) + (isIncoming ? settledAmount : -settledAmount);
      }

      if (isIncoming) {
        const trip = Store.getTrips().find(t => t.id === pay.tripId);
        if (trip) {
          Store.updateTrip(trip.id, { paidAmount: Number(trip.paidAmount || 0) + settledAmount });
        }
      } else {
        const sup = (Store.state.suppliers || []).find(s => s.name === pay.supplier);
        if (sup) {
          sup.payable = Math.max(0, Number(sup.payable || 0) - settledAmount);
        }
      }

      Store.state.transactions.unshift({
        id: 'tx_' + Date.now(),
        date: todayIso,
        direction: isIncoming ? 'CR' : 'DR',
        tripId: pay.tripId,
        party,
        customerGstin,
        gstRate: isIncoming ? gstRate : 0,
        account: accountName,
        mode,
        ref,
        comment: comment || pay.comment || '',
        amount: settledAmount,
        currency: 'INR',
        fxRate: 1
      });

      Store.save();
      e.target.reset();
      closeAll();
      this.render();
    });

    document.getElementById('addScheduleForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const type = fd.get('type').toString();
      const party = fd.get('party').toString().trim();

      Store.state.payments.unshift({
        id: 'pay_' + Date.now(),
        type,
        tripId: fd.get('tripId').toString(),
        guest: type === 'incoming' ? party : undefined,
        supplier: type === 'outgoing' ? party : undefined,
        amount: Number(fd.get('amount') || 0),
        dueDate: fd.get('dueDate').toString(),
        status: 'Upcoming',
        verified: false,
        comment: fd.get('comment').toString().trim()
      });

      Store.save();
      e.target.reset();
      closeAll();
      this.render();
    });
  },

  openLogPaymentModal(paymentId) {
    const pay = (Store.state.payments || []).find(p => p.id === paymentId);
    if (!pay) return;

    document.getElementById('logPayModalTitle').textContent =
      pay.type === 'incoming' ? `Log Receipt • #${pay.tripId}` : `Log Vendor Payout • #${pay.tripId}`;
    document.getElementById('logPayIdInput').value = pay.id;
    document.getElementById('logPayAmountInput').value = pay.amount;
    document.getElementById('logPayCommentInput').value = pay.comment || '';
    document.getElementById('partialSplitNotice')?.classList.add('hidden');

    const accSel = document.getElementById('logPayAccountSelect');
    if (accSel) {
      accSel.innerHTML = (Store.state.accounts || []).map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    }

    document.getElementById('accModalBackdrop')?.classList.remove('hidden');
    document.getElementById('logPaymentModal')?.classList.remove('hidden');
  },

  openAddEntryModal() {
    const tripSel = document.getElementById('schedTripSelect');
    if (tripSel) {
      tripSel.innerHTML = Store.getTrips().map(t => `<option value="${t.id}">#${t.id} • ${t.guest} (${t.destination})</option>`).join('');
    }
    document.getElementById('accModalBackdrop')?.classList.remove('hidden');
    document.getElementById('addScheduleModal')?.classList.remove('hidden');
  },

  exportGstr1Csv() {
    const companyGstin = Store.state.org.gstin || '10ACLPV6091P1ZW';
    const prefix = Store.state.org.prefix || 'EET';
    const crTxs = (Store.state.transactions || []).filter(tx => tx.direction === 'CR');
    const headers = [
      'Voucher_No',
      'Receipt_Date',
      'Trip_ID',
      'Customer_Name',
      'Customer_GSTIN',
      'Company_GSTIN',
      'Place_Of_Supply',
      'GST_Rate_Pct',
      'Taxable_Value_INR',
      'CGST_INR',
      'SGST_INR',
      'Total_Receipt_INR',
      'Payment_Mode',
      'UTR_Reference',
      'Audit_Comment'
    ];

    const rows = crTxs.map((tx, idx) => {
      const total = Number(tx.amount || 0);
      const rate = Number(tx.gstRate !== undefined ? tx.gstRate : 5);
      const divisor = 1 + rate / 100;
      const taxable = +(total / divisor).toFixed(2);
      const halfGst = +((total - taxable) / 2).toFixed(2);
      const voucherNo = `${prefix}/26-27/${String(idx + 1).padStart(4, '0')}`;

      return [
        voucherNo,
        tx.date,
        tx.tripId,
        `"${(tx.party || '').replace(/"/g, '""')}"`,
        `"${tx.customerGstin || 'URP (B2C)'}"`,
        companyGstin,
        '10-Bihar',
        rate,
        taxable,
        halfGst,
        halfGst,
        total,
        `"${tx.mode}"`,
        `"${tx.ref || ''}"`,
        `"${(tx.comment || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Elite_Escapes_GSTR1_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

window.AccountingView = AccountingView;
document.addEventListener('DOMContentLoaded', () => AccountingView.init());