// ==================== OWNER CREDENTIALS & DEFAULT MENU ====================

const OWNER_CREDENTIALS = {
  id: 'admin',
  password: '1234'
};

const FALLBACK_FOOD_PHOTO = 'https://placehold.co/400x260/e2e8f0/334155?text=Food+Item';

const DEFAULT_MENU_ITEMS = [
  {
    id: 1,
    name: 'Chiys / Masala Tea',
    desc: 'Spiced Nepali milk tea brewed fresh',
    price: 60,
    photo: 'https://placehold.co/400x260/fef3c7/92400e?text=Masala+Tea'
  },
  {
    id: 2,
    name: 'Chicken Momo (10 pcs)',
    desc: 'Steamed dumplings with spicy sesame chutney',
    price: 220,
    photo: 'https://placehold.co/400x260/fee2e2/991b1b?text=Chicken+Momo'
  },
  {
    id: 3,
    name: 'Margherita Pizza',
    desc: 'Classic tomato sauce, mozzarella & fresh basil',
    price: 550,
    photo: 'https://placehold.co/400x260/dcfce7/166534?text=Pizza'
  },
  {
    id: 4,
    name: 'Club Sandwich',
    desc: 'Grilled chicken, egg, cheese & fries',
    price: 320,
    photo: 'https://placehold.co/400x260/e0f2fe/075985?text=Sandwich'
  },
  {
    id: 5,
    name: 'Iced Americano',
    desc: 'Chilled double shot espresso over ice',
    price: 180,
    photo: 'https://placehold.co/400x260/f3e8ff/6b21a8?text=Iced+Americano'
  },
  {
    id: 6,
    name: 'Chocolate Brownie',
    desc: 'Warm fudge brownie with vanilla ice cream',
    price: 240,
    photo: 'https://placehold.co/400x260/fce7f3/9d174d?text=Brownie'
  }
];

const TOTAL_TABLES = 6;
let currentTable = 1;
let cart = [];
let menuItems = JSON.parse(localStorage.getItem('cafeMenuItems')) || DEFAULT_MENU_ITEMS;
let isOwnerAuthenticated = sessionStorage.getItem('ownerLoggedIn') === 'true';

let restaurantState = JSON.parse(localStorage.getItem('restaurantState')) || {
  tables: {
    1: { status: 'empty', order: null },
    2: { status: 'empty', order: null },
    3: { status: 'empty', order: null },
    4: { status: 'empty', order: null },
    5: { status: 'empty', order: null },
    6: { status: 'empty', order: null }
  }
};

function saveState() {
  localStorage.setItem('restaurantState', JSON.stringify(restaurantState));
}

function saveMenuItems() {
  localStorage.setItem('cafeMenuItems', JSON.stringify(menuItems));
}

function formatRs(amount) {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function $(id) {
  return document.getElementById(id);
}

function readAndResizeImage(file, maxWidth = 500, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Sync changes across browser tabs/pages
window.addEventListener('storage', (e) => {
  if (e.key === 'restaurantState' && e.newValue) {
    restaurantState = JSON.parse(e.newValue);
    renderCustomerActiveBill();
    if (isOwnerAuthenticated) {
      renderOwnerDashboard();
    }
  }

  if (e.key === 'cafeMenuItems' && e.newValue) {
    menuItems = JSON.parse(e.newValue);
    renderMenu();
    if (isOwnerAuthenticated) {
      renderOwnerMenuList();
    }
  }
});

// ==================== INITIALIZATION ====================

function init() {
  const page = document.body.dataset.page || 'customer';

  if (page === 'customer') {
    const urlParams = new URLSearchParams(window.location.search);
    const tableParam = parseInt(urlParams.get('table'), 10);
    if (tableParam >= 1 && tableParam <= TOTAL_TABLES) {
      currentTable = tableParam;
      const selectEl = $('table-select');
      if (selectEl) selectEl.value = currentTable;
    }

    const displayNum = $('display-table-num');
    if (displayNum) displayNum.innerText = currentTable;

    renderMenu();
    renderCart();
    renderCustomerActiveBill();
  }

  if (page === 'owner') {
    updateOwnerPageVisibility();
    initAnalyticsAndLedger();
  }
}

// ==================== OWNER LOGIN & LOGOUT (owner.html) ====================

function updateOwnerPageVisibility() {
  const loginSection = $('owner-login-section');
  const ownerView = $('owner-view');
  const btnLogout = $('btn-owner-logout');

  if (isOwnerAuthenticated) {
    if (loginSection) loginSection.classList.add('hidden');
    if (ownerView) ownerView.classList.remove('hidden');
    if (btnLogout) btnLogout.classList.remove('hidden');
    renderOwnerMenuList();
    renderOwnerDashboard();
    renderFinanceLedger();
    renderTopOrderedItems();
  } else {
    if (ownerView) ownerView.classList.add('hidden');
    if (loginSection) loginSection.classList.remove('hidden');
    if (btnLogout) btnLogout.classList.add('hidden');
  }
}

function handleOwnerLogin(event) {
  event.preventDefault();
  const enteredId = $('owner-login-id') ? $('owner-login-id').value.trim() : '';
  const enteredPass = $('owner-login-pass') ? $('owner-login-pass').value : '';
  const errorEl = $('owner-login-error');

  if (enteredId === OWNER_CREDENTIALS.id && enteredPass === OWNER_CREDENTIALS.password) {
    isOwnerAuthenticated = true;
    sessionStorage.setItem('ownerLoggedIn', 'true');
    if (errorEl) errorEl.classList.add('hidden');
    updateOwnerPageVisibility();
  } else {
    isOwnerAuthenticated = false;
    sessionStorage.removeItem('ownerLoggedIn');
    if (errorEl) {
      errorEl.innerText = 'Invalid Owner ID or Password. Try ID: admin, Pass: 1234';
      errorEl.classList.remove('hidden');
    }
  }
}

function logoutOwner() {
  isOwnerAuthenticated = false;
  sessionStorage.removeItem('ownerLoggedIn');
  if ($('owner-login-id')) $('owner-login-id').value = '';
  if ($('owner-login-pass')) $('owner-login-pass').value = '';
  updateOwnerPageVisibility();
}

// ==================== MENU MANAGEMENT (OWNER) ====================

async function handleAddMenuItem(event) {
  event.preventDefault();
  if (!isOwnerAuthenticated) return;

  const nameEl = $('new-menu-name');
  const descEl = $('new-menu-desc');
  const priceEl = $('new-menu-price');
  const fileEl = $('new-menu-photo-file');
  const urlEl = $('new-menu-photo-url');

  const name = nameEl ? nameEl.value.trim() : '';
  const desc = descEl ? descEl.value.trim() : '';
  const price = priceEl ? parseFloat(priceEl.value) : NaN;
  const typedUrl = urlEl ? urlEl.value.trim() : '';
  const file = fileEl && fileEl.files && fileEl.files[0] ? fileEl.files[0] : null;

  if (!name || !desc || isNaN(price) || price <= 0) return;

  let photo = typedUrl || FALLBACK_FOOD_PHOTO;
  if (file) {
    try {
      photo = await readAndResizeImage(file);
    } catch {
      photo = typedUrl || FALLBACK_FOOD_PHOTO;
    }
  }

  const nextId = menuItems.length > 0 ? Math.max(...menuItems.map((i) => i.id)) + 1 : 1;
  menuItems.push({ id: nextId, name, desc, price, photo });
  saveMenuItems();

  if (nameEl) nameEl.value = '';
  if (descEl) descEl.value = '';
  if (priceEl) priceEl.value = '';
  if (fileEl) fileEl.value = '';
  if (urlEl) urlEl.value = '';

  renderOwnerMenuList();
}

function deleteMenuItem(itemId) {
  if (!isOwnerAuthenticated) return;
  menuItems = menuItems.filter((item) => item.id !== Number(itemId));
  saveMenuItems();
  renderOwnerMenuList();
}

function renderOwnerMenuList() {
  const tbody = $('owner-menu-list-body');
  if (!tbody) return;

  if (menuItems.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#64748b;">No menu items added yet.</td></tr>';
    return;
  }

  tbody.innerHTML = menuItems
    .map(
      (item) => `
      <tr>
        <td><img class="owner-menu-thumb" src="${item.photo || FALLBACK_FOOD_PHOTO}" alt="${item.name}"></td>
        <td><strong>${item.name}</strong></td>
        <td>${item.desc}</td>
        <td><strong>${formatRs(item.price)}</strong></td>
        <td>
          <button type="button" class="action-btn btn-clear" onclick="deleteMenuItem(${item.id})">Remove</button>
        </td>
      </tr>
    `
    )
    .join('');
}

// ==================== CUSTOMER FUNCTIONS (index.html) ====================

function changeCustomerTable() {
  const selectEl = $('table-select');
  currentTable = selectEl ? parseInt(selectEl.value, 10) : 1;
  const displayNum = $('display-table-num');
  if (displayNum) displayNum.innerText = currentTable;
  cart = [];
  renderCart();
  renderCustomerActiveBill();
}

function renderMenu() {
  const menuGrid = $('menu-grid');
  if (!menuGrid) return;

  if (menuItems.length === 0) {
    menuGrid.innerHTML = '<p class="empty-msg">No menu items available right now.</p>';
    return;
  }

  menuGrid.innerHTML = menuItems
    .map(
      (item) => `
      <div class="menu-card">
        <div>
          <img class="menu-photo" src="${item.photo || FALLBACK_FOOD_PHOTO}" alt="${item.name}">
          <h4>${item.name}</h4>
          <p>${item.desc}</p>
        </div>
        <div class="menu-footer">
          <span class="price">${formatRs(item.price)}</span>
          <button type="button" class="btn-add" onclick="addToCart(${item.id})">+ Add</button>
        </div>
      </div>
    `
    )
    .join('');
}

function addToCart(itemId) {
  const item = menuItems.find((i) => i.id === Number(itemId));
  if (!item) return;

  const existing = cart.find((c) => c.id === Number(itemId));
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...item, qty: 1 });
  }
  renderCart();
}

function updateQty(itemId, change) {
  const index = cart.findIndex((c) => c.id === Number(itemId));
  if (index !== -1) {
    cart[index].qty += change;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    }
  }
  renderCart();
}

function renderCart() {
  const cartContainer = $('cart-items');
  const placeOrderBtn = $('place-order-btn');
  if (!cartContainer || !placeOrderBtn) return;

  if (cart.length === 0) {
    cartContainer.innerHTML = '<p class="empty-msg">Your cart is empty.</p>';
    $('subtotal-price').innerText = formatRs(0);
    $('tax-price').innerText = formatRs(0);
    $('total-price').innerText = formatRs(0);
    placeOrderBtn.disabled = true;
    return;
  }

  let subtotal = 0;
  cartContainer.innerHTML = cart
    .map((item) => {
      const itemTotal = item.price * item.qty;
      subtotal += itemTotal;
      return `
        <div class="cart-item">
          <div>
            <strong>${item.name}</strong><br>
            <small>${formatRs(item.price)} x ${item.qty}</small>
          </div>
          <div class="qty-controls">
            <button type="button" onclick="updateQty(${item.id}, -1)">-</button>
            <span>${item.qty}</span>
            <button type="button" onclick="updateQty(${item.id}, 1)">+</button>
          </div>
        </div>
      `;
    })
    .join('');

  const tax = subtotal * 0.10;
  const total = subtotal + tax;

  $('subtotal-price').innerText = formatRs(subtotal);
  $('tax-price').innerText = formatRs(tax);
  $('total-price').innerText = formatRs(total);
  placeOrderBtn.disabled = false;
}

function placeOrder() {
  if (cart.length === 0) return;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const total = subtotal * 1.10;

  const existingOrder = restaurantState.tables[currentTable].order;
  let mergedItems = [...cart];
  let finalTotal = total;

  if (existingOrder && existingOrder.paymentStatus === 'Unpaid') {
    mergedItems = [...existingOrder.items];
    cart.forEach((newItem) => {
      const found = mergedItems.find((i) => i.id === newItem.id);
      if (found) found.qty += newItem.qty;
      else mergedItems.push(newItem);
    });
    finalTotal = existingOrder.total + total;
  }

  restaurantState.tables[currentTable] = {
    status: 'packed',
    order: {
      tableNumber: currentTable,
      items: mergedItems,
      total: finalTotal,
      orderStatus: 'Pending',
      paymentStatus: 'Unpaid'
    }
  };

  saveState();
  cart = [];
  renderCart();
  renderCustomerActiveBill();
  alert(`Order placed for Table ${currentTable}! Total Bill: ${formatRs(finalTotal)}`);
}

function renderCustomerActiveBill() {
  const displayNum = $('display-table-num');
  if (displayNum) displayNum.innerText = currentTable;

  const tableData = restaurantState.tables[currentTable];
  const billBox = $('active-bill-box');
  if (!billBox) return;

  if (!tableData || !tableData.order) {
    billBox.classList.add('hidden');
    return;
  }

  billBox.classList.remove('hidden');
  const order = tableData.order;

  const statusBadge = $('customer-order-status');
  if (statusBadge) {
    statusBadge.innerText = order.orderStatus;
    statusBadge.className = `badge ${order.orderStatus.toLowerCase()}`;
  }

  const dueEl = $('active-due-amount');
  if (dueEl) dueEl.innerText = formatRs(order.total);

  const payText = $('payment-status-text');
  if (payText) {
    if (order.paymentStatus === 'Paid') {
      payText.innerText = 'Bill Status: PAID ✅';
      payText.style.color = '#10b981';
      payText.style.fontWeight = 'bold';
    } else {
      payText.innerText = 'Bill Status: Unpaid';
      payText.style.color = '#ef4444';
      payText.style.fontWeight = 'normal';
    }
  }
}

// ==================== OWNER DASHBOARD FUNCTIONS (owner.html) ====================

function renderOwnerDashboard() {
  if (!isOwnerAuthenticated) return;

  const tablesGrid = $('tables-grid');
  if (tablesGrid) {
    let tablesHTML = '';
    for (let i = 1; i <= TOTAL_TABLES; i++) {
      const table = restaurantState.tables[i];
      const isPacked = table.status === 'packed';
      tablesHTML += `
        <div class="table-card ${isPacked ? 'packed' : 'empty'}">
          <h4>Table ${i}</h4>
          <strong>${isPacked ? '🔴 PACKED' : '🟢 EMPTY'}</strong>
          <p style="font-size: 0.8rem; margin-top: 5px;">
            ${isPacked && table.order ? `Bill: ${formatRs(table.order.total)}` : 'Available'}
          </p>
        </div>
      `;
    }
    tablesGrid.innerHTML = tablesHTML;
  }

  const ordersBody = $('owner-orders-body');
  if (ordersBody) {
    let ordersHTML = '';
    let hasOrders = false;

    for (let i = 1; i <= TOTAL_TABLES; i++) {
      const order = restaurantState.tables[i].order;
      if (order) {
        hasOrders = true;
        const itemsList = order.items.map((item) => `${item.name} (x${item.qty})`).join(', ');

        ordersHTML += `
          <tr>
            <td><strong>Table ${order.tableNumber}</strong></td>
            <td>${itemsList}</td>
            <td><strong>${formatRs(order.total)}</strong></td>
            <td>
              <span class="badge ${order.orderStatus.toLowerCase()}">
                ${order.orderStatus}
              </span>
            </td>
            <td>
              <span class="badge ${order.paymentStatus.toLowerCase()}">
                ${order.paymentStatus}
              </span>
            </td>
            <td>
              ${
                order.orderStatus === 'Pending'
                  ? `<button type="button" class="action-btn btn-complete" onclick="markOrderCompleted(${i})">✔ Mark Served</button>`
                  : ''
              }
              ${
                order.paymentStatus === 'Unpaid'
                  ? `<button type="button" class="action-btn btn-paid" onclick="markOrderPaid(${i})">✔ Mark Paid</button>`
                  : ''
              }
              <button type="button" class="action-btn btn-clear" onclick="clearTable(${i})">Clear Table</button>
            </td>
          </tr>
        `;
      }
    }

    if (!hasOrders) {
      ordersHTML = '<tr><td colspan="6" style="text-align:center; color:#64748b;">No active orders right now.</td></tr>';
    }

    ordersBody.innerHTML = ordersHTML;
  }
}

function markOrderCompleted(tableNum) {
  if (!isOwnerAuthenticated) return;
  if (restaurantState.tables[tableNum].order) {
    restaurantState.tables[tableNum].order.orderStatus = 'Completed';
    saveState();
    renderOwnerDashboard();
  }
}

async function markOrderPaid(tableNum) {
  if (!isOwnerAuthenticated) return;
  const order = restaurantState.tables[tableNum].order;
  if (order && order.paymentStatus !== 'Paid') {
    order.paymentStatus = 'Paid';
    saveState();
    await recordPaidOrderToArchive(order);
    renderOwnerDashboard();
    await renderFinanceLedger();
    await renderTopOrderedItems();
  }
}

function clearTable(tableNum) {
  if (!isOwnerAuthenticated) return;
  const order = restaurantState.tables[tableNum].order;
  if (order && order.paymentStatus === 'Unpaid') {
    const confirmClear = confirm(`Table ${tableNum} has NOT paid yet! Are you sure you want to mark it empty?`);
    if (!confirmClear) return;
  }

  restaurantState.tables[tableNum] = {
    status: 'empty',
    order: null
  };
  saveState();
  renderOwnerDashboard();
}

function resetSystem() {
  if (!isOwnerAuthenticated) return;
  localStorage.removeItem('restaurantState');
  location.reload();
}

// ==================== PERMANENT LEDGER & TOP ITEMS (INDEXEDDB) ====================

const ARCHIVE_DB_NAME = 'CafeArchiveDB';
const ARCHIVE_DB_VERSION = 1;
let archiveDb = null;
let selectedTopPeriod = 'day';

function openArchiveDB() {
  return new Promise((resolve, reject) => {
    if (archiveDb) return resolve(archiveDb);

    const request = indexedDB.open(ARCHIVE_DB_NAME, ARCHIVE_DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('ledger')) {
        db.createObjectStore('ledger', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('sales')) {
        db.createObjectStore('sales', { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = (event) => {
      archiveDb = event.target.result;
      resolve(archiveDb);
    };
    request.onerror = (event) => reject(event.target.error);
  });
}

function getLocalDateStr(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function initAnalyticsAndLedger() {
  await openArchiveDB();

  const now = new Date();
  const monthSelect = $('ledger-month-select');
  const yearSelect = $('ledger-year-select');
  const dateInput = $('entry-date');

  if (monthSelect) monthSelect.value = String(now.getMonth());
  if (dateInput) dateInput.value = getLocalDateStr(now);

  if (yearSelect) {
    const startYear = 2024;
    const endYear = Math.max(now.getFullYear() + 1, 2027);
    let yearOptions = '';
    for (let y = endYear; y >= startYear; y--) {
      yearOptions += `<option value="${y}">${y}</option>`;
    }
    yearSelect.innerHTML = yearOptions;
    yearSelect.value = String(now.getFullYear());
  }

  if (isOwnerAuthenticated) {
    await renderFinanceLedger();
    await renderTopOrderedItems();
  }
}

async function recordPaidOrderToArchive(order) {
  if (!order) return;
  const db = await openArchiveDB();
  const timestamp = Date.now();
  const dateStr = getLocalDateStr(new Date(timestamp));

  const ledgerTx = db.transaction('ledger', 'readwrite');
  ledgerTx.objectStore('ledger').add({
    type: 'income',
    date: dateStr,
    timestamp,
    title: `Table ${order.tableNumber} Food Bill`,
    amount: Number(order.total)
  });

  const salesTx = db.transaction('sales', 'readwrite');
  const salesStore = salesTx.objectStore('sales');
  order.items.forEach((item) => {
    salesStore.add({
      itemId: item.id,
      name: item.name,
      qty: Number(item.qty),
      revenue: Number(item.price) * Number(item.qty),
      date: dateStr,
      timestamp
    });
  });

  await Promise.all([
    new Promise((res) => (ledgerTx.oncomplete = res)),
    new Promise((res) => (salesTx.oncomplete = res))
  ]);
}

async function handleLedgerSubmit(event) {
  event.preventDefault();
  if (!isOwnerAuthenticated) return;

  const type = $('entry-type').value;
  const date = $('entry-date').value;
  const title = $('entry-title').value.trim();
  const amount = parseFloat($('entry-amount').value);

  if (!date || !title || isNaN(amount) || amount <= 0) return;

  const db = await openArchiveDB();
  const parts = date.split('-').map(Number);
  const entryTs = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();

  const tx = db.transaction('ledger', 'readwrite');
  tx.objectStore('ledger').add({
    type,
    date,
    timestamp: entryTs,
    title,
    amount
  });

  tx.oncomplete = async () => {
    $('entry-title').value = '';
    $('entry-amount').value = '';
    const selectedDate = new Date(entryTs);
    $('ledger-month-select').value = String(selectedDate.getMonth());
    $('ledger-year-select').value = String(selectedDate.getFullYear());
    await renderFinanceLedger();
  };
}

async function deleteLedgerEntry(id) {
  if (!isOwnerAuthenticated) return;
  const db = await openArchiveDB();
  const tx = db.transaction('ledger', 'readwrite');
  tx.objectStore('ledger').delete(Number(id));
  tx.oncomplete = () => renderFinanceLedger();
}

function getAllFromStore(storeName) {
  return new Promise(async (resolve) => {
    const db = await openArchiveDB();
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
  });
}

async function renderFinanceLedger() {
  const monthSelect = $('ledger-month-select');
  const yearSelect = $('ledger-year-select');
  const tbody = $('ledger-records-body');
  if (!monthSelect || !yearSelect || !tbody) return;

  const targetMonth = parseInt(monthSelect.value, 10);
  const targetYear = parseInt(yearSelect.value, 10);

  const allEntries = await getAllFromStore('ledger');

  const filtered = allEntries
    .filter((entry) => {
      const d = new Date(entry.timestamp || entry.date + 'T12:00:00');
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  let monthIncome = 0;
  let monthExpense = 0;

  filtered.forEach((entry) => {
    if (entry.type === 'income') monthIncome += Number(entry.amount);
    else monthExpense += Number(entry.amount);
  });

  const netTotal = monthIncome - monthExpense;

  $('month-income-total').innerText = formatRs(monthIncome);
  $('month-expense-total').innerText = formatRs(monthExpense);
  const netEl = $('month-net-total');
  netEl.innerText = `${netTotal < 0 ? '-' : ''}${formatRs(Math.abs(netTotal))}`;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#64748b;">No income or expense records for this month.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (entry) => `
      <tr>
        <td>${entry.date}</td>
        <td>
          <span class="badge ${entry.type === 'income' ? 'paid' : 'unpaid'}">
            ${entry.type === 'income' ? 'Income' : 'Expense'}
          </span>
        </td>
        <td>${entry.title}</td>
        <td><strong>${formatRs(entry.amount)}</strong></td>
        <td>
          <button type="button" class="action-btn btn-clear" onclick="deleteLedgerEntry(${entry.id})">Delete</button>
        </td>
      </tr>
    `
    )
    .join('');
}

async function setTopItemsPeriod(period) {
  selectedTopPeriod = period;
  ['day', 'week', 'month'].forEach((p) => {
    const btn = $(`tab-${p}`);
    if (btn) btn.classList.toggle('active', p === period);
  });
  await renderTopOrderedItems();
}

async function renderTopOrderedItems() {
  const tbody = $('top-items-body');
  if (!tbody) return;

  const sales = await getAllFromStore('sales');
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const cutoff =
    selectedTopPeriod === 'day'
      ? startOfToday
      : selectedTopPeriod === 'week'
        ? startOfWeek
        : startOfMonth;

  const totalsByItem = {};

  sales.forEach((sale) => {
    const ts = sale.timestamp || new Date(sale.date + 'T12:00:00').getTime();
    if (ts >= cutoff) {
      if (!totalsByItem[sale.name]) {
        totalsByItem[sale.name] = { name: sale.name, qty: 0, revenue: 0 };
      }
      totalsByItem[sale.name].qty += Number(sale.qty);
      totalsByItem[sale.name].revenue += Number(sale.revenue);
    }
  });

  const ranked = Object.values(totalsByItem).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);

  if (ranked.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#64748b;">No completed payments in this ${selectedTopPeriod} yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = ranked
    .map(
      (item, index) => `
      <tr>
        <td><strong>#${index + 1}</strong></td>
        <td>${item.name}</td>
        <td><strong>${item.qty}</strong></td>
        <td>${formatRs(item.revenue)}</td>
      </tr>
    `
    )
    .join('');
}

init();