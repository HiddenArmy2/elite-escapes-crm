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
        { id: 'tx_101', date: '2026-12-10', direction: 'CR', tripId: '4805181', party: 'Mrs. Neha Mishra', account: 'Kotak Mahindra Bank (Patna Main)', mode: 'NEFT / Bank Transfer', ref: 'UTR6349182201', amount: 120000, currency: 'INR', fxRate: 1 },
        { id: 'tx_102', date: '2026-12-11', direction: 'CR', tripId: '5010310', party: 'Mr. Jitendra Kishore Verma', account: 'Kotak Mahindra Bank (Patna Main)', mode: 'UPI', ref: 'UPI-998120441', amount: 100000, currency: 'INR', fxRate: 1 },
        { id: 'tx_103', date: '2026-12-12', direction: 'DR', tripId: '4805181', party: 'Global Visa Desk India', account: 'Kotak Mahindra Bank (Patna Main)', mode: 'IMPS', ref: 'IMPS-440192', amount: 12800, currency: 'INR', fxRate: 1 }
      ];
    }
    (Store.state.payments || []).forEach(p => {
      if (p.comment === undefined) p.comment = '';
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
                const cnt = st === 'All' ? list.length : list.filter(p => p.status === st).length;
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
            <input type="search" id="accountingSearchInput" value="${this.searchQuery}" placeholder="Search by Trip ID, guest, supplier, or UTR reference..." />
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

    // Bind Sub-Navigation
    main.querySelectorAll('#accountingRouteTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeRoute = btn.dataset.aroute;
        this.activeStatus = 'All';
        this.searchQuery = '';
        this.render();
      });
    });

    // Bind Status Filter Tabs
    main.querySelectorAll('#paymentStatusTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeStatus = btn.dataset.pstatus;
        this.render();
      });
    });

    // Bind Search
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

    // Bind Top Buttons
    document.getElementById('exportGstr1Btn')?.addEventListener('click', () => this.exportGstr1Csv());
    document.getElementById('openNewScheduleBtn')?.addEventListener('click', () => this.openAddEntryModal());

    // Bind Inline Comment Inputs
    main.querySelectorAll('[data-pay-comment]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const pay = (Store.state.payments || []).find(p => p.id === inp.dataset.payComment);
        if (pay) {
          pay.comment = e.target.value;
          Store.save();
        }
      });
    });

    // Bind Log Payment / Log Payout Buttons
    main.querySelectorAll('[data-log-pay-id]').forEach(btn => {
      btn.addEventListener('click', () => this.openLogPaymentModal(btn.dataset.logPayId));
    });
  },

  renderRouteContent() {
    const q = this.searchQuery.trim().toLowerCase();

    // 1. Incoming or Outgoing Payments
    if (this.activeRoute === 'incoming-payments' || this.activeRoute === 'outgoing-payments') {
      const kind = this.activeRoute === 'incoming-payments' ? 'incoming' : 'outgoing';
      const rows = (Store.state.payments || []).filter(p => {
        if (p.type !== kind) return false;
        if (this.activeStatus !== 'All' && p.status !== this.activeStatus) return false;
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
                    ${p.status !== 'Paid' ? `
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

    // 2. Trip Check In/Out & Margin MIS Report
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

    // 3. Bank & Cash Accounts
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

    // 4. Verified Transactions Ledger
    const txs = (Store.state.transactions || []).filter(tx =>
      !q || tx.tripId.includes(q) || tx.party.toLowerCase().includes(q) || (tx.ref || '').toLowerCase().includes(q)
    );
    return `
      <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
        <thead>
          <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
            <th style="padding:12px 16px;">Date & Ref</th>
            <th style="padding:12px 14px;">Trip & Party</th>
            <th style="padding:12px 14px;">Account & Mode</th>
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
                <div>${tx.account}</div>
                <div class="muted-text" style="font-size:11.5px;">${tx.mode}${tx.currency && tx.currency !== 'INR' ? ` • FX @ ${tx.fxRate}` : ''}</div>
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
      <div class="glass-surface hidden" id="logPaymentModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 id="logPayModalTitle">Log Payment Receipt</h3>
          <button class="icon-pill" id="closeLogPayBtn">✕</button>
        </div>
        <form id="logPaymentForm" style="display:flex;flex-direction:column;gap:11px;">
          <input type="hidden" name="paymentId" id="logPayIdInput" />
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Amount Settled (INR) *</label>
            <input type="number" step="0.01" name="amount" id="logPayAmountInput" required style="${inputStyle}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Payment Mode</label>
              <select name="mode" style="${inputStyle}">
                <option value="UPI">UPI</option>
                <option value="NEFT / Bank Transfer">NEFT / Bank Transfer</option>
                <option value="IMPS / RTGS">IMPS / RTGS</option>
                <option value="Cash">Cash</option>
                <option value="Credit/Debit Card">Credit/Debit Card</option>
              </select>
            </div>
            <div>
              <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Payment-Level FX Rate</label>
              <input type="number" step="0.01" name="fxRate" value="1" style="${inputStyle}" />
            </div>
          </div>
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Bank / Cash Account</label>
            <select name="account" id="logPayAccountSelect" style="${inputStyle}"></select>
          </div>
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">UTR / Transaction Reference *</label>
            <input type="text" name="ref" required placeholder="e.g. UTR634991820" style="${inputStyle}" />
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
            <input type="number" step="0.01" name="amount" required placeholder="Amount (INR) *" style="${inputStyle}" />
            <input type="date" name="dueDate" required style="${inputStyle}" />
          </div>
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

    // Handle Log Payment Submit
    document.getElementById('logPaymentForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payId = fd.get('paymentId').toString();
      const amount = Number(fd.get('amount') || 0);
      const mode = fd.get('mode').toString();
      const accountName = fd.get('account').toString();
      const ref = fd.get('ref').toString().trim();
      const fxRate = Number(fd.get('fxRate') || 1);

      const pay = (Store.state.payments || []).find(p => p.id === payId);
      if (!pay) return;

      pay.status = 'Paid';
      pay.amount = amount;

      const isIncoming = pay.type === 'incoming';
      const party = isIncoming ? (pay.guest || 'Guest') : (pay.supplier || 'Supplier');

      // Update Bank/Cash Account Balance
      const acc = (Store.state.accounts || []).find(a => a.name === accountName);
      if (acc) {
        acc.balance = Number(acc.balance || 0) + (isIncoming ? amount : -amount);
      }

      // Update Trip Paid Amount or Supplier Payable
      if (isIncoming) {
        const trip = Store.getTrips().find(t => t.id === pay.tripId);
        if (trip) {
          Store.updateTrip(trip.id, { paidAmount: Number(trip.paidAmount || 0) + amount });
        }
      } else {
        const sup = (Store.state.suppliers || []).find(s => s.name === pay.supplier);
        if (sup) {
          sup.payable = Math.max(0, Number(sup.payable || 0) - amount);
        }
      }

      // Append Verified Transaction
      Store.state.transactions.unshift({
        id: 'tx_' + Date.now(),
        date: new Date().toISOString().slice(0, 10),
        direction: isIncoming ? 'CR' : 'DR',
        tripId: pay.tripId,
        party,
        account: accountName,
        mode,
        ref,
        amount,
        currency: fxRate !== 1 ? 'FX' : 'INR',
        fxRate
      });

      Store.save();
      e.target.reset();
      closeAll();
      this.render();
    });

    // Handle Add Schedule Entry Submit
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
        comment: ''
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
    const gstin = Store.state.org.gstin || '10ACLPV6091P1ZW';
    const crTxs = (Store.state.transactions || []).filter(tx => tx.direction === 'CR');
    const headers = ['Invoice_Date', 'Trip_ID', 'Customer_Name', 'Supplier_GSTIN', 'Place_Of_Supply', 'Taxable_Value_INR', 'CGST_2.5_INR', 'SGST_2.5_INR', 'Total_Invoice_INR', 'Payment_Mode', 'UTR_Reference'];

    const rows = crTxs.map(tx => {
      const total = Number(tx.amount || 0);
      const taxable = +(total / 1.05).toFixed(2);
      const halfGst = +((total - taxable) / 2).toFixed(2);
      return [
        tx.date,
        tx.tripId,
        `"${tx.party.replace(/"/g, '""')}"`,
        gstin,
        '10-Bihar',
        taxable,
        halfGst,
        halfGst,
        total,
        `"${tx.mode}"`,
        `"${tx.ref || ''}"`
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