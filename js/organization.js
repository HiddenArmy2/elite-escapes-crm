const OrganizationView = {
  activeRoute: 'org-repository',
  repoSubTab: 'destinations',

  routeMeta: {
    'org-repository': { title: 'Organization Repository', subtitle: 'Master Destinations, Sources, Cab Types & Templates' },
    'org-users': { title: 'Users & Roles (RBAC)', subtitle: 'Team Access Control & Live Role Preview' },
    'org-settings': { title: 'Brand, Billing & Bank Settings', subtitle: 'Elite Escapes Travel (EETEXM) Profile' }
  },

  repoTabs: [
    { id: 'destinations', label: 'Destinations' },
    { id: 'sources', label: 'Trip Sources' },
    { id: 'cabTypes', label: 'Cab Types' },
    { id: 'incExclusions', label: 'Inc / Exclusions' },
    { id: 'terms', label: 'T&C' }
  ],

  allRoles: [
    'Admin',
    'Sales Head',
    'Sales Person',
    'Operation Head',
    'Reservation Head',
    'Operation',
    'Reservation',
    'Accountant',
    'Data Operator'
  ],

  init() {
    this.ensureOrgStore();
    this.injectRoleBannerCSS();
    this.applyActiveRoleMask();
    this.bindNavigation();
  },

  ensureOrgStore() {
    if (!Store.state.activeRole) Store.state.activeRole = 'Admin';

    if (!Store.state.org.supportPhone) Store.state.org.supportPhone = '+91-7360062678';
    if (!Store.state.org.autoLockDays) Store.state.org.autoLockDays = 30;
    if (Store.state.org.minMarkup === undefined) Store.state.org.minMarkup = 10;
    if (!Store.state.org.bank) {
      Store.state.org.bank = {
        accountName: 'Elite Escapes',
        bankName: 'Kotak Mahindra Bank',
        branch: 'PATNA BRANCH',
        ifsc: 'KKBK0005651',
        accountNumber: '5448265172'
      };
    }

    if (!Store.state.repository) {
      Store.state.repository = {
        destinations: [
          { id: 'd1', name: 'Sikkim & Darjeeling', short: 'SKM', currency: 'INR', createdBy: 'Krishna R.V.' },
          { id: 'd2', name: 'Kerala', short: 'KL', currency: 'INR', createdBy: 'Krishna R.V.' },
          { id: 'd3', name: 'Bihar', short: 'BH', currency: 'INR', createdBy: 'Krishna R.V.' },
          { id: 'd4', name: 'Singapore', short: 'SG', currency: 'SGD', createdBy: 'Krishna R.V.' },
          { id: 'd5', name: 'Dubai (UAE)', short: 'DXB', currency: 'AED', createdBy: 'Abhishek Kumar' },
          { id: 'd6', name: 'United States', short: 'US', currency: 'USD', createdBy: 'Abhishek Kumar' }
        ],
        sources: [
          { id: 'src1', name: 'Direct Query (DQ)', code: 'DQ', type: 'B2C Direct', createdBy: 'Krishna R.V.' },
          { id: 'src2', name: 'Repeat Client (REPEAT)', code: 'REPEAT', type: 'B2C Loyalty', createdBy: 'Krishna R.V.' },
          { id: 'src3', name: 'Reference Query (RQ)', code: 'RQ', type: 'Referral', createdBy: 'Krishna R.V.' },
          { id: 'src4', name: 'ECOWIN TOURS & TRAVEL PVT. LTD', code: 'ECOWIN', type: 'B2B Agent', createdBy: 'Krishna R.V.' },
          { id: 'src5', name: 'Children Hospital & Research Centre', code: 'CHRC', type: 'Corporate', createdBy: 'Krishna R.V.' }
        ],
        cabTypes: [
          { id: 'cab1', name: 'Sedan (Dzire / Etios)', seats: '4 Pax + 2 Bags', category: 'Standard' },
          { id: 'cab2', name: 'Innova Crysta (6+1 / 7+1)', seats: '6-7 Pax + 4 Bags', category: 'SUV / MUV' },
          { id: 'cab3', name: 'Force Tempo Traveller (12 / 17 Seater)', seats: '12-17 Pax', category: 'Group Coach' },
          { id: 'cab4', name: 'Hill Bolero / Sumo Gold (Sikkim/Darjeeling)', seats: '7-8 Pax', category: 'Mountain Permit' }
        ],
        incExclusions: {
          inclusions: 'Accommodation in selected hotels, Daily Breakfast (CP/MAP), Private AC vehicle for transfers & sightseeing, Driver allowance, Toll, Parking & Fuel charges.',
          exclusions: '5% GST & applicable TCS, Airfare / Train tickets, Personal expenses (laundry, tips, room heater), Entry tickets & Guide fees unless mentioned.'
        },
        terms: '1. Booking confirmation requires 30% advance payment.\n2. Balance 70% must be cleared at least 15 days prior to departure.\n3. Standard hotel check-in is 12:00 PM and check-out is 11:00 AM.\n4. Cancellation charges apply as per hotel and airline policies.'
      };
    }
    Store.save();
  },

  injectRoleBannerCSS() {
    if (document.getElementById('rbacMaskStyles')) return;
    const style = document.createElement('style');
    style.id = 'rbacMaskStyles';
    style.textContent = `
      body.role-sales-person [data-bk-actual],
      body.role-sales-person [data-item-cost] {
        filter: blur(5px);
        pointer-events: none;
      }
    `;
    document.head.appendChild(style);
  },

  applyActiveRoleMask() {
    const role = Store.state.activeRole || 'Admin';
    document.body.classList.toggle('role-sales-person', role === 'Sales Person');

    const userChip = document.querySelector('.user-chip');
    if (userChip) {
      userChip.title = `Abhishek Kumar (${role})`;
      const nameSpan = userChip.querySelector('.user-name');
      if (nameSpan) {
        nameSpan.textContent = role === 'Admin' ? 'Abhishek' : `Abhishek (${role})`;
      }
    }
  },

  bindNavigation() {
    Object.keys(this.routeMeta).forEach(route => {
      document.querySelectorAll(`[data-route="${route}"]`).forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
          document.querySelector('[data-menu="org"]')?.classList.add('active');
          this.activeRoute = route;
          this.render();
        });
      });
    });
  },

  render() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const meta = this.routeMeta[this.activeRoute] || this.routeMeta['org-repository'];
    const currentRole = Store.state.activeRole || 'Admin';

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <!-- Organization Identity Banner -->
        <div class="glass-card" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="status-pill info">${Store.state.org.code}</span>
              <span class="status-pill success">${Store.state.org.currency} • Asia/Kolkata (GMT+05:30)</span>
            </div>
            <h1 style="font-size:22px;margin-top:6px;">${Store.state.org.name} — ${meta.title}</h1>
            <p class="muted-text">${meta.subtitle}</p>
          </div>

          <!-- Live RBAC Role Switcher -->
          <div class="mini-pill-stat" style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:12px;font-weight:600;">👁️ Preview As Role:</span>
            <select id="rbacRoleSwitcher" style="padding:5px 10px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:12.5px;font-weight:600;">
              ${this.allRoles.map(r => `<option value="${r}" ${currentRole === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Top Route Tabs -->
        <div class="segmented-pills" id="orgMainRouteTabs" style="max-width:540px;">
          ${Object.entries(this.routeMeta).map(([key, info]) => `
            <button class="seg-btn ${this.activeRoute === key ? 'active' : ''}" data-oroute="${key}">
              ${info.title.replace('Organization ', '')}
            </button>
          `).join('')}
        </div>

        <!-- Active Section Content -->
        ${this.activeRoute === 'org-repository' ? this.renderRepositorySection() : ''}
        ${this.activeRoute === 'org-users' ? this.renderUsersSection() : ''}
        ${this.activeRoute === 'org-settings' ? this.renderSettingsSection() : ''}

      </div>
    `;

    // Bind Top Route Tabs
    main.querySelectorAll('#orgMainRouteTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeRoute = btn.dataset.oroute;
        this.render();
      });
    });

    // Bind Role Switcher
    document.getElementById('rbacRoleSwitcher')?.addEventListener('change', (e) => {
      Store.state.activeRole = e.target.value;
      Store.save();
      this.applyActiveRoleMask();
      this.render();
    });

    this.bindSubViewEvents();
  },

  renderRepositorySection() {
    const repo = Store.state.repository;
    const inputStyle = 'padding:8px 11px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:13px;';

    let bodyHTML = '';

    if (this.repoSubTab === 'destinations') {
      bodyHTML = `
        <form id="addDestinationForm" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <input name="name" required placeholder="Destination Name (e.g. Rajasthan)" style="${inputStyle};flex:1;min-width:180px;" />
          <input name="short" required placeholder="Code (RJ)" maxlength="6" style="${inputStyle};width:100px;" />
          <select name="currency" style="${inputStyle};width:110px;">
            <option value="INR">INR</option>
            <option value="USD">USD</option>
            <option value="AED">AED</option>
            <option value="SGD">SGD</option>
            <option value="THB">THB</option>
          </select>
          <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;padding:8px 14px;font-weight:600;">+ New Destination</button>
        </form>
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;">
              <th style="padding:10px 8px;">Name</th>
              <th style="padding:10px 8px;">Short</th>
              <th style="padding:10px 8px;">Currency</th>
              <th style="padding:10px 8px;">Created By</th>
            </tr>
          </thead>
          <tbody>
            ${repo.destinations.map(d => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:11px 8px;font-weight:600;">${d.name}</td>
                <td style="padding:11px 8px;"><span class="status-pill info">${d.short}</span></td>
                <td style="padding:11px 8px;">${d.currency}</td>
                <td style="padding:11px 8px;" class="muted-text">${d.createdBy}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    } else if (this.repoSubTab === 'sources') {
      bodyHTML = `
        <form id="addSourceForm" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <input name="name" required placeholder="Source / B2B Agent Name" style="${inputStyle};flex:1;min-width:200px;" />
          <input name="code" required placeholder="Tag (B2B)" style="${inputStyle};width:110px;" />
          <select name="type" style="${inputStyle};width:140px;">
            <option value="B2C Direct">B2C Direct</option>
            <option value="B2B Agent">B2B Agent</option>
            <option value="Corporate">Corporate</option>
            <option value="Referral">Referral</option>
          </select>
          <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;padding:8px 14px;font-weight:600;">+ New Source</button>
        </form>
        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
          <thead>
            <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;">
              <th style="padding:10px 8px;">Source Name</th>
              <th style="padding:10px 8px;">Code</th>
              <th style="padding:10px 8px;">Channel Type</th>
              <th style="padding:10px 8px;">Created By</th>
            </tr>
          </thead>
          <tbody>
            ${repo.sources.map(s => `
              <tr style="border-bottom:1px solid var(--hairline);">
                <td style="padding:11px 8px;font-weight:600;">${s.name}</td>
                <td style="padding:11px 8px;"><span class="status-pill warning">${s.code}</span></td>
                <td style="padding:11px 8px;">${s.type}</td>
                <td style="padding:11px 8px;" class="muted-text">${s.createdBy}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    } else if (this.repoSubTab === 'cabTypes') {
      bodyHTML = `
        <form id="addCabForm" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <input name="name" required placeholder="Vehicle Model (e.g. Ertiga / Innova)" style="${inputStyle};flex:1;min-width:200px;" />
          <input name="seats" required placeholder="Capacity (6 Pax + 3 Bags)" style="${inputStyle};width:180px;" />
          <input name="category" placeholder="Segment (SUV)" style="${inputStyle};width:140px;" />
          <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;padding:8px 14px;font-weight:600;">+ New Cab Type</button>
        </form>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;">
          ${repo.cabTypes.map(c => `
            <div class="mini-pill-stat">
              <div style="font-weight:700;">${c.name}</div>
              <div class="muted-text" style="font-size:12px;margin-top:3px;">${c.seats} • <span class="status-pill info" style="font-size:10px;">${c.category}</span></div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (this.repoSubTab === 'incExclusions') {
      bodyHTML = `
        <form id="saveIncExcForm" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="muted-text" style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Default Package Inclusions</label>
            <textarea name="inclusions" rows="3" style="${inputStyle};width:100%;">${repo.incExclusions.inclusions}</textarea>
          </div>
          <div>
            <label class="muted-text" style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Default Package Exclusions</label>
            <textarea name="exclusions" rows="3" style="${inputStyle};width:100%;">${repo.incExclusions.exclusions}</textarea>
          </div>
          <button type="submit" class="nav-btn active" style="align-self:flex-start;background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
            💾 Save Inclusions & Exclusions
          </button>
        </form>
      `;
    } else {
      bodyHTML = `
        <form id="saveTermsForm" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="muted-text" style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Standard Quotation & Voucher Terms & Conditions</label>
            <textarea name="terms" rows="6" style="${inputStyle};width:100%;">${repo.terms}</textarea>
          </div>
          <button type="submit" class="nav-btn active" style="align-self:flex-start;background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
            💾 Save Terms & Conditions
          </button>
        </form>
      `;
    }

    return `
      <section class="glass-card" style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;flex-wrap:wrap;gap:6px;" id="repoSubTabs">
          ${this.repoTabs.map(t => `
            <button class="seg-btn ${this.repoSubTab === t.id ? 'active' : ''}" data-rtab="${t.id}" style="flex:none;padding:7px 13px;border:1px solid var(--hairline);">
              ${t.label}
            </button>
          `).join('')}
        </div>
        ${bodyHTML}
      </section>
    `;
  },

  renderUsersSection() {
    const users = Store.state.users || [];
    const inputStyle = 'padding:8px 11px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:13px;';

    return `
      <section class="glass-card" style="display:flex;flex-direction:column;gap:16px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <h2 style="font-size:16px;">Team Members & Assigned Roles</h2>
          <form id="inviteUserForm" style="display:flex;flex-wrap:wrap;gap:8px;">
            <input name="name" required placeholder="Staff Name" style="${inputStyle}" />
            <input name="email" type="email" required placeholder="staff@eliteescapes.in" style="${inputStyle}" />
            <select name="role" style="${inputStyle}">
              ${this.allRoles.map(r => `<option value="${r}">${r}</option>`).join('')}
            </select>
            <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;padding:8px 14px;font-weight:600;">+ Invite Member</button>
          </form>
        </div>

        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
            <thead>
              <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;">
                <th style="padding:10px 8px;">Name & Email</th>
                <th style="padding:10px 8px;">Assigned Roles</th>
                <th style="padding:10px 8px;text-align:right;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${users.map(u => `
                <tr style="border-bottom:1px solid var(--hairline);">
                  <td style="padding:12px 8px;">
                    <div style="font-weight:600;">${u.name}</div>
                    <div class="muted-text" style="font-size:12px;">${u.email}</div>
                  </td>
                  <td style="padding:12px 8px;">
                    <div style="display:flex;flex-wrap:wrap;gap:4px;">
                      ${(u.roles || []).map(r => `<span class="status-pill info" style="font-size:11px;">${r}</span>`).join('')}
                    </div>
                  </td>
                  <td style="padding:12px 8px;text-align:right;">
                    <span class="status-pill success">Active</span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  },

  renderSettingsSection() {
    const org = Store.state.org;
    const bank = org.bank || {};
    const inputStyle = 'width:100%;padding:8px 11px;border-radius:10px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;font-size:13px;';

    return `
      <form id="saveOrgSettingsForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;">
        
        <!-- Organization & Brand Controls -->
        <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 style="font-size:16px;">Organization Profile & Controls</h2>
          <div>
            <label class="muted-text" style="font-size:11.5px;">Official / Registered Name</label>
            <input name="name" value="${org.name}" required style="${inputStyle}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;">Brand Prefix Code</label>
              <input name="prefix" value="${org.prefix}" required style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;">Support Phone (24x7)</label>
              <input name="supportPhone" value="${org.supportPhone}" style="${inputStyle}" />
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;">Auto Lock Trip After (Days)</label>
              <input type="number" name="autoLockDays" value="${org.autoLockDays}" style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;">Minimum Markup %</label>
              <input type="number" name="minMarkup" value="${org.minMarkup}" style="${inputStyle}" />
            </div>
          </div>
          <div>
            <label class="muted-text" style="font-size:11.5px;">GSTIN (Bihar)</label>
            <input name="gstin" value="${org.gstin}" style="${inputStyle}" />
          </div>
          <div>
            <label class="muted-text" style="font-size:11.5px;">Head Office Billing Address</label>
            <textarea name="address" rows="2" style="${inputStyle}">${org.address}</textarea>
          </div>
        </section>

        <!-- Bank Account Details (For Client Invoices & Quotes) -->
        <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 style="font-size:16px;">Primary Bank Account Details</h2>
          <div>
            <label class="muted-text" style="font-size:11.5px;">Account Holder Name</label>
            <input name="accountName" value="${bank.accountName || ''}" style="${inputStyle}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;">Bank Name</label>
              <input name="bankName" value="${bank.bankName || ''}" style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;">Branch</label>
              <input name="branch" value="${bank.branch || ''}" style="${inputStyle}" />
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="muted-text" style="font-size:11.5px;">Account Number</label>
              <input name="accountNumber" value="${bank.accountNumber || ''}" style="${inputStyle}" />
            </div>
            <div>
              <label class="muted-text" style="font-size:11.5px;">IFSC Code</label>
              <input name="ifsc" value="${bank.ifsc || ''}" style="${inputStyle}" />
            </div>
          </div>

          <button type="submit" class="nav-btn active" style="margin-top:auto;background:var(--accent);color:#fff;justify-content:center;padding:11px;font-weight:600;">
            💾 Save Organization & Bank Settings
          </button>
        </section>

      </form>
    `;
  },

  bindSubViewEvents() {
    const main = document.getElementById('app-main');
    if (!main) return;

    main.querySelectorAll('#repoSubTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.repoSubTab = btn.dataset.rtab;
        this.render();
      });
    });

    document.getElementById('addDestinationForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.repository.destinations.unshift({
        id: 'dest_' + Date.now(),
        name: fd.get('name').toString().trim(),
        short: fd.get('short').toString().trim().toUpperCase(),
        currency: fd.get('currency').toString(),
        createdBy: 'Abhishek Kumar'
      });
      Store.save();
      this.render();
    });

    document.getElementById('addSourceForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.repository.sources.unshift({
        id: 'src_' + Date.now(),
        name: fd.get('name').toString().trim(),
        code: fd.get('code').toString().trim().toUpperCase(),
        type: fd.get('type').toString(),
        createdBy: 'Abhishek Kumar'
      });
      Store.save();
      this.render();
    });

    document.getElementById('addCabForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.repository.cabTypes.unshift({
        id: 'cab_' + Date.now(),
        name: fd.get('name').toString().trim(),
        seats: fd.get('seats').toString().trim(),
        category: fd.get('category').toString().trim() || 'Standard'
      });
      Store.save();
      this.render();
    });

    document.getElementById('saveIncExcForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.repository.incExclusions = {
        inclusions: fd.get('inclusions').toString(),
        exclusions: fd.get('exclusions').toString()
      };
      Store.save();
      alert('Default Inclusions & Exclusions updated.');
    });

    document.getElementById('saveTermsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.repository.terms = fd.get('terms').toString();
      Store.save();
      alert('Standard Terms & Conditions updated.');
    });

    document.getElementById('inviteUserForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.users.push({
        id: 'u_' + Date.now(),
        name: fd.get('name').toString().trim(),
        email: fd.get('email').toString().trim(),
        roles: [fd.get('role').toString()]
      });
      Store.save();
      this.render();
    });

    document.getElementById('saveOrgSettingsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.state.org.name = fd.get('name').toString().trim();
      Store.state.org.prefix = fd.get('prefix').toString().trim();
      Store.state.org.supportPhone = fd.get('supportPhone').toString().trim();
      Store.state.org.autoLockDays = Number(fd.get('autoLockDays') || 30);
      Store.state.org.minMarkup = Number(fd.get('minMarkup') || 10);
      Store.state.org.gstin = fd.get('gstin').toString().trim();
      Store.state.org.address = fd.get('address').toString().trim();
      Store.state.org.bank = {
        accountName: fd.get('accountName').toString().trim(),
        bankName: fd.get('bankName').toString().trim(),
        branch: fd.get('branch').toString().trim(),
        accountNumber: fd.get('accountNumber').toString().trim(),
        ifsc: fd.get('ifsc').toString().trim()
      };
      Store.save();
      alert('Organization & Bank Settings saved.');
      this.render();
    });
  }
};

window.OrganizationView = OrganizationView;
document.addEventListener('DOMContentLoaded', () => OrganizationView.init());