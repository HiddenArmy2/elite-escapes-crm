const SuppliersView = {
  activeCategory: 'Transport',
  searchQuery: '',

  categories: [
    { route: 'transport-suppliers', cat: 'Transport', label: 'Transport Suppliers' },
    { route: 'hotel-suppliers', cat: 'Hotel', label: 'Hotel Suppliers' },
    { route: 'activity-suppliers', cat: 'Activity', label: 'Activity Suppliers' },
    { route: 'visa-suppliers', cat: 'Visa', label: 'Visa Suppliers' }
  ],

  init() {
    this.ensureStoreSuppliers();
    this.injectModalsHTML();
    this.bindNavigation();
  },

  ensureStoreSuppliers() {
    if (!Store.state.suppliers) Store.state.suppliers = [];
    // Seed realistic defaults for Hotel/Activity/Visa if only Transport exists
    if (Store.state.suppliers.length <= 2) {
      const defaults = [
        { id: 's3', category: 'Hotel', name: 'Sikkim & Darjeeling DMC', contact: 'Roshan Pradhan', phone: '+91-9832011445', email: 'res@sikkimdmc.in', destinations: 'Gangtok, Pelling, Darjeeling', payable: 18500 },
        { id: 's4', category: 'Hotel', name: 'Kerala Backwater Holidays', contact: 'Mathew Thomas', phone: '+91-9847055667', email: 'bookings@keralabackwater.in', destinations: 'Munnar, Alleppey, Kochi', payable: 0 },
        { id: 's5', category: 'Activity', name: 'Singapore Attractions Direct', contact: 'Kelvin Tan', phone: '+65-91234567', email: 'b2b@sgattractions.sg', destinations: 'Singapore', payable: 12400 },
        { id: 's6', category: 'Visa', name: 'Global Visa Desk India', contact: 'Priya Nair', phone: '+91-9811223344', email: 'ops@globalvisadesk.in', destinations: 'UAE, Singapore, USA, Schengen', payable: 6400 }
      ];
      defaults.forEach(d => {
        if (!Store.state.suppliers.some(s => s.id === d.id)) {
          Store.state.suppliers.push(d);
        }
      });
      Store.save();
    }
  },

  bindNavigation() {
    this.categories.forEach(item => {
      document.querySelectorAll(`[data-route="${item.route}"]`).forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
          document.querySelector('[data-menu="suppliers"]')?.classList.add('active');
          this.activeCategory = item.cat;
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

    const allSuppliers = Store.state.suppliers || [];
    const q = this.searchQuery.trim().toLowerCase();

    const filtered = allSuppliers.filter(s => {
      if (s.category !== this.activeCategory) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.contact || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.destinations || '').toLowerCase().includes(q)
      );
    });

    const totalPayable = filtered.reduce((sum, s) => sum + Number(s.payable || 0), 0);

    main.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        
        <!-- Header & Actions -->
        <div class="shell-header">
          <div>
            <span class="status-pill info">Vendor Directory • ${Store.state.org.code}</span>
            <h1>${this.activeCategory} Suppliers</h1>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button class="seg-btn active" id="openMergeSupplierBtn" style="flex:none;padding:9px 14px;border:1px solid var(--hairline);">
              ⇄ Merge Suppliers
            </button>
            <button class="nav-btn active" id="openNewSupplierBtn" style="background:var(--accent);color:#fff;padding:9px 16px;font-weight:600;">
              + New Supplier
            </button>
          </div>
        </div>

        <!-- Category Tabs & Search -->
        <div class="glass-card" style="padding:12px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;" id="supplierCategoryTabs">
            ${this.categories.map(c => {
              const count = allSuppliers.filter(s => s.category === c.cat).length;
              return `
                <button class="seg-btn ${this.activeCategory === c.cat ? 'active' : ''}" data-scat="${c.cat}" style="flex:none;padding:7px 13px;border:1px solid var(--hairline);">
                  ${c.label} <span style="opacity:0.75;margin-left:4px;">(${count})</span>
                </button>
              `;
            }).join('')}
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <div class="search-pill" style="flex:1;min-width:250px;max-width:440px;">
              <span>🔍</span>
              <input type="search" id="supplierSearchInput" value="${this.searchQuery}" placeholder="Search supplier name, contact person, phone, or destination..." />
            </div>
            <div class="mini-pill-stat">
              Category Payable: <strong style="color:${totalPayable > 0 ? 'var(--warning)' : 'var(--success)'};">${this.formatINR(totalPayable)}</strong>
            </div>
          </div>
        </div>

        <!-- Suppliers Table -->
        <section class="glass-card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13.5px;">
              <thead>
                <tr style="border-bottom:1px solid var(--hairline);color:var(--text-muted);font-size:12px;background:rgba(120,120,128,0.05);">
                  <th style="padding:12px 16px;">Name</th>
                  <th style="padding:12px 14px;">Contacts</th>
                  <th style="padding:12px 14px;">Destinations Covered</th>
                  <th style="padding:12px 16px;text-align:right;">Balance Payable</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(s => {
                  const cleanPhone = (s.phone || '').replace(/[^0-9]/g, '');
                  return `
                    <tr style="border-bottom:1px solid var(--hairline);">
                      <td style="padding:14px 16px;">
                        <div style="font-weight:600;font-size:14px;">${s.name}</div>
                        <div class="muted-text" style="font-size:11.5px;">ID: ${s.id.toUpperCase()} • ${s.category}</div>
                      </td>
                      <td style="padding:14px 14px;">
                        <div style="font-weight:500;">${s.contact || '—'}</div>
                        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px;font-size:12px;">
                          ${s.phone ? `<a href="tel:${s.phone}" style="color:var(--text-muted);text-decoration:none;">📞 ${s.phone}</a>` : ''}
                          ${cleanPhone ? `<a href="https://wa.me/${cleanPhone}" target="_blank" style="color:var(--success);text-decoration:none;font-weight:600;">💬 WhatsApp</a>` : ''}
                          ${s.email ? `<a href="mailto:${s.email}" style="color:var(--accent);text-decoration:none;">✉️ Email</a>` : ''}
                        </div>
                      </td>
                      <td style="padding:14px 14px;" class="muted-text">
                        ${s.destinations || 'Pan India / International'}
                      </td>
                      <td style="padding:14px 16px;text-align:right;">
                        <span class="status-pill ${Number(s.payable) > 0 ? 'warning' : 'success'}">
                          ${Number(s.payable) > 0 ? this.formatINR(s.payable) : 'Settled (INR 0)'}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('') || `
                  <tr>
                    <td colspan="4" style="padding:26px;text-align:center;" class="muted-text">
                      No ${this.activeCategory.toLowerCase()} suppliers found. Click <strong>+ New Supplier</strong> to add one.
                    </td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    `;

    // Bind Category Tabs
    main.querySelectorAll('#supplierCategoryTabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.dataset.scat;
        this.searchQuery = '';
        this.render();
      });
    });

    // Bind Search
    const searchEl = document.getElementById('supplierSearchInput');
    searchEl?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
      const refocused = document.getElementById('supplierSearchInput');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    // Bind Modals
    document.getElementById('openNewSupplierBtn')?.addEventListener('click', () => this.openNewModal());
    document.getElementById('openMergeSupplierBtn')?.addEventListener('click', () => this.openMergeModal());
  },

  injectModalsHTML() {
    if (document.getElementById('supplierNewModal')) return;
    const inputStyle = 'width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--hairline);background:var(--glass-bg);color:var(--text-primary);font-family:inherit;';

    const div = document.createElement('div');
    div.innerHTML = `
      <div class="notif-backdrop hidden" id="supplierModalBackdrop"></div>

      <!-- New Supplier Modal -->
      <div class="glass-surface hidden" id="supplierNewModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3>Add New Supplier</h3>
          <button class="icon-pill" id="closeNewSupplierBtn">✕</button>
        </div>
        <form id="newSupplierForm" style="display:flex;flex-direction:column;gap:11px;">
          <select name="category" id="newSupplierCatSelect" style="${inputStyle}">
            <option value="Transport">Transport Supplier</option>
            <option value="Hotel">Hotel Supplier</option>
            <option value="Activity">Activity Supplier</option>
            <option value="Visa">Visa Supplier</option>
          </select>
          <input name="name" required placeholder="Supplier Agency Name *" style="${inputStyle}" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input name="contact" required placeholder="Contact Person *" style="${inputStyle}" />
            <input name="phone" required placeholder="Phone / WhatsApp *" style="${inputStyle}" />
          </div>
          <input name="email" type="email" placeholder="Email Address" style="${inputStyle}" />
          <input name="destinations" placeholder="Destinations Covered (e.g. Sikkim, Bhutan)" style="${inputStyle}" />
          <input name="payable" type="number" min="0" step="0.01" placeholder="Opening Balance Payable (INR)" style="${inputStyle}" />
          <button type="submit" class="nav-btn active" style="background:var(--accent);color:#fff;justify-content:center;padding:10px;font-weight:600;">
            Save Supplier
          </button>
        </form>
      </div>

      <!-- Merge Suppliers Modal -->
      <div class="glass-surface hidden" id="supplierMergeModal" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 24px));border-radius:20px;padding:22px;z-index:1050;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3>Merge Duplicate Suppliers</h3>
          <button class="icon-pill" id="closeMergeSupplierBtn">✕</button>
        </div>
        <p class="muted-text" style="font-size:12.5px;margin-bottom:14px;">
          Transfers any pending payable balance from the duplicate supplier into the primary record and removes the duplicate entry.
        </p>
        <form id="mergeSupplierForm" style="display:flex;flex-direction:column;gap:11px;">
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Primary Supplier (Keep)</label>
            <select name="primaryId" id="mergePrimarySelect" required style="${inputStyle}"></select>
          </div>
          <div>
            <label class="muted-text" style="font-size:12px;display:block;margin-bottom:4px;">Duplicate Supplier (Remove & Merge)</label>
            <select name="duplicateId" id="mergeDuplicateSelect" required style="${inputStyle}"></select>
          </div>
          <button type="submit" class="nav-btn active" style="background:var(--warning);color:#000;justify-content:center;padding:10px;font-weight:700;">
            Confirm Merge
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(div);

    const closeAll = () => {
      document.getElementById('supplierModalBackdrop')?.classList.add('hidden');
      document.getElementById('supplierNewModal')?.classList.add('hidden');
      document.getElementById('supplierMergeModal')?.classList.add('hidden');
    };

    document.getElementById('supplierModalBackdrop')?.addEventListener('click', closeAll);
    document.getElementById('closeNewSupplierBtn')?.addEventListener('click', closeAll);
    document.getElementById('closeMergeSupplierBtn')?.addEventListener('click', closeAll);

    // Handle New Supplier Submit
    document.getElementById('newSupplierForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const cat = fd.get('category').toString();
      Store.state.suppliers.unshift({
        id: 'sup_' + Date.now(),
        category: cat,
        name: fd.get('name').toString().trim(),
        contact: fd.get('contact').toString().trim(),
        phone: fd.get('phone').toString().trim(),
        email: fd.get('email').toString().trim(),
        destinations: fd.get('destinations').toString().trim() || 'Pan India',
        payable: Number(fd.get('payable') || 0)
      });
      Store.save();
      e.target.reset();
      closeAll();
      this.activeCategory = cat;
      this.render();
    });

    // Handle Merge Suppliers Submit
    document.getElementById('mergeSupplierForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const primaryId = fd.get('primaryId').toString();
      const duplicateId = fd.get('duplicateId').toString();

      if (primaryId === duplicateId) {
        alert('Please select two different suppliers to merge.');
        return;
      }

      const list = Store.state.suppliers;
      const primary = list.find(s => s.id === primaryId);
      const dupIdx = list.findIndex(s => s.id === duplicateId);

      if (primary && dupIdx !== -1) {
        primary.payable = Number(primary.payable || 0) + Number(list[dupIdx].payable || 0);
        list.splice(dupIdx, 1);
        Store.save();
      }
      closeAll();
      this.render();
    });
  },

  openNewModal() {
    const catSelect = document.getElementById('newSupplierCatSelect');
    if (catSelect) catSelect.value = this.activeCategory;
    document.getElementById('supplierModalBackdrop')?.classList.remove('hidden');
    document.getElementById('supplierNewModal')?.classList.remove('hidden');
  },

  openMergeModal() {
    const sameCat = (Store.state.suppliers || []).filter(s => s.category === this.activeCategory);
    if (sameCat.length < 2) {
      alert(`Add at least two ${this.activeCategory} suppliers before merging.`);
      return;
    }
    const opts = sameCat.map(s => `<option value="${s.id}">${s.name} (${this.formatINR(s.payable)})</option>`).join('');
    const pSel = document.getElementById('mergePrimarySelect');
    const dSel = document.getElementById('mergeDuplicateSelect');
    if (pSel && dSel) {
      pSel.innerHTML = opts;
      dSel.innerHTML = opts;
      dSel.selectedIndex = 1;
    }
    document.getElementById('supplierModalBackdrop')?.classList.remove('hidden');
    document.getElementById('supplierMergeModal')?.classList.remove('hidden');
  }
};

window.SuppliersView = SuppliersView;
document.addEventListener('DOMContentLoaded', () => SuppliersView.init());