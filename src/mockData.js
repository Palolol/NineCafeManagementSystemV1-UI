export const EXCHANGE_RATE = 4000

export const DEMO_USER = {
  userId: 'demo-admin-id',
  username: 'admin',
  fullName: 'System Admin',
  role: 'Admin',
  permissions: [
    'dashboard.read',
    'debt.read',
    'debt.create',
    'debt.update',
    'debt.delete',
    'price.read',
    'price.create',
    'price.update',
    'price.delete',
    'expense.read',
    'expense.create',
    'expense.update',
    'expense.delete',
    'supplier.read',
    'supplier.create',
    'supplier.update',
    'supplier.delete',
    'report.read',
    'product.read',
    'product.create',
    'product.update',
    'product.delete',
    'rule.read',
    'rule.create',
    'rule.update',
    'rule.delete',
    'accounting.read',
    'accounting.create',
    'accounting.update',
    'accounting.delete',
    'user.read',
    'user.create',
    'user.update',
    'user.delete',
    'role.read',
    'role.update',
    'permission.read',
    'permission.update',
    'module.read',
    'module.update',
    'audit.read',
  ],
}

export const QUICK_PRICE_TIERS = [4000, 5000, 6000, 8000, 10000]

function pad2(n) {
  return String(n).padStart(2, '0')
}

export function todayIso() {
  const now = new Date()
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

function daysAgoIso(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function createSeedProducts() {
  const now = new Date().toISOString()
  return [
    { id: 1, sku: 'CF-001', name: 'Espresso', category: 'Coffee', price: 2.0, stock: 50, status: 'active', createdAt: now, updatedAt: now },
    { id: 2, sku: 'CF-002', name: 'Iced Latte', category: 'Coffee', price: 3.0, stock: 40, status: 'active', createdAt: now, updatedAt: now },
    { id: 3, sku: 'CF-003', name: 'Americano', category: 'Coffee', price: 2.5, stock: 45, status: 'active', createdAt: now, updatedAt: now },
    { id: 4, sku: 'TE-001', name: 'Matcha Latte', category: 'Tea', price: 3.5, stock: 30, status: 'active', createdAt: now, updatedAt: now },
    { id: 5, sku: 'BK-001', name: 'Butter Croissant', category: 'Bakery', price: 2.5, stock: 20, status: 'active', createdAt: now, updatedAt: now },
    { id: 6, sku: 'BK-002', name: 'Blueberry Muffin', category: 'Bakery', price: 2.75, stock: 15, status: 'active', createdAt: now, updatedAt: now },
    { id: 7, sku: 'BK-003', name: 'Chocolate Cookie', category: 'Bakery', price: 1.5, stock: 0, status: 'active', createdAt: now, updatedAt: now },
    { id: 8, sku: 'AD-001', name: 'Strawberry Jam', category: 'Add-on', price: 0.75, stock: 35, status: 'active', createdAt: now, updatedAt: now },
    { id: 9, sku: 'AD-002', name: 'Vanilla Syrup', category: 'Add-on', price: 0.5, stock: 60, status: 'active', createdAt: now, updatedAt: now },
    { id: 10, sku: 'AD-003', name: 'Oat Milk', category: 'Add-on', price: 1.0, stock: 25, status: 'inactive', createdAt: now, updatedAt: now },
  ]
}

export function createSeedRules() {
  const now = new Date().toISOString()
  return [
    { id: 1, ruleCode: 'REC-001', triggerSku: 'CF-001', targetSku: 'BK-001', priority: 10, reason: 'Espresso pairs classically with a fresh butter croissant.', status: 'active', createdAt: now, updatedAt: now },
    { id: 2, ruleCode: 'REC-002', triggerSku: 'BK-001', targetSku: 'AD-001', priority: 8, reason: 'Add strawberry jam to complement the warm butter croissant.', status: 'active', createdAt: now, updatedAt: now },
    { id: 3, ruleCode: 'REC-003', triggerSku: 'CF-001', targetSku: 'AD-002', priority: 10, reason: 'Vanilla syrup balances the bold taste of espresso.', status: 'active', createdAt: now, updatedAt: now },
    { id: 4, ruleCode: 'REC-004', triggerSku: 'CF-002', targetSku: 'BK-002', priority: 7, reason: 'Blueberry muffin is a popular sweet pairing with Iced Latte.', status: 'active', createdAt: now, updatedAt: now },
    { id: 5, ruleCode: 'REC-005', triggerSku: 'CF-003', targetSku: 'BK-003', priority: 9, reason: 'Chocolate cookie complements Americano.', status: 'active', createdAt: now, updatedAt: now },
    { id: 6, ruleCode: 'REC-006', triggerSku: 'TE-001', targetSku: 'AD-003', priority: 6, reason: 'Oat milk enhances creamy Matcha Latte.', status: 'active', createdAt: now, updatedAt: now },
    { id: 7, ruleCode: 'REC-007', triggerSku: 'TE-001', targetSku: 'BK-002', priority: 5, reason: 'Matcha Latte pairs gently with a blueberry muffin.', status: 'active', createdAt: now, updatedAt: now },
    { id: 8, ruleCode: 'REC-008', triggerSku: 'CF-002', targetSku: 'AD-002', priority: 12, reason: 'Seasonal promo rule (currently disabled).', status: 'inactive', createdAt: now, updatedAt: now },
  ]
}

export function createSeedAccountingEntries() {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  const daysInMonth = new Date(y, m, 0).getDate()
  const d = (day) => `${y}-${pad2(m)}-${pad2(Math.min(day, daysInMonth))}`
  const stamp = now.toISOString()
  const prefix = `ACC-${y}${pad2(m)}-`

  const rows = [
    { id: 1, referenceCode: `${prefix}001`, entryDate: d(1), entryType: 'income', category: 'Coffee Sales', description: 'Daily coffee sales (Espresso, Latte, Americano)', amountUsd: 145.5, paymentMethod: 'aba_khqr', note: 'ចំណូលលក់កាហ្វេប្រចាំថ្ងៃ' },
    { id: 2, referenceCode: `${prefix}002`, entryDate: d(1), entryType: 'income', category: 'Bakery Sales', description: 'Croissant and muffin counter sales', amountUsd: 52.0, paymentMethod: 'cash', note: 'ចំណូលលក់នំប៉័ង' },
    { id: 3, referenceCode: `${prefix}003`, entryDate: d(2), entryType: 'expense', category: 'Ingredients', description: 'Roasted coffee beans (10 kg)', amountUsd: 95.0, paymentMethod: 'cash', note: 'ទិញគ្រាប់កាហ្វេ' },
    { id: 4, referenceCode: `${prefix}004`, entryDate: d(3), entryType: 'income', category: 'Coffee Sales', description: 'Weekend coffee sales', amountUsd: 210.0, paymentMethod: 'aba_khqr', note: 'ចំណូលចុងសប្តាហ៍' },
    { id: 5, referenceCode: `${prefix}005`, entryDate: d(5), entryType: 'expense', category: 'Milk & Ice', description: 'Fresh milk cartons & daily ice supply', amountUsd: 48.0, paymentMethod: 'cash', note: 'ទិញទឹកដោះគោ និងទឹកកក' },
    { id: 6, referenceCode: `${prefix}006`, entryDate: d(8), entryType: 'income', category: 'Tea & Add-ons', description: 'Matcha Latte & syrup add-on sales', amountUsd: 98.25, paymentMethod: 'card', note: 'ចំណូលតែ និងបន្ថែមរសជាតិ' },
    { id: 7, referenceCode: `${prefix}007`, entryDate: d(10), entryType: 'expense', category: 'Utilities', description: 'Electricity & water bill (EDC/PPWSA)', amountUsd: 68.5, paymentMethod: 'bank', note: 'ថ្លៃភ្លើង និងទឹកប្រចាំខែ' },
    { id: 8, referenceCode: `${prefix}008`, entryDate: d(12), entryType: 'income', category: 'Coffee Sales', description: 'Mid-month coffee sales', amountUsd: 185.0, paymentMethod: 'aba_khqr', note: 'ចំណូលពាក់កណ្តាលខែ' },
    { id: 9, referenceCode: `${prefix}009`, entryDate: d(15), entryType: 'expense', category: 'Salary', description: 'Barista & cashier monthly salary advance', amountUsd: 180.0, paymentMethod: 'bank', note: 'ប្រាក់ខែបុគ្គលិក' },
    { id: 10, referenceCode: `${prefix}010`, entryDate: d(18), entryType: 'income', category: 'Bakery Sales', description: 'Bulk pastry order for local office', amountUsd: 120.0, paymentMethod: 'aba_khqr', note: 'ការបញ្ជាទិញនំសម្រាប់ក្រុមហ៊ុន' },
    { id: 11, referenceCode: `${prefix}011`, entryDate: d(20), entryType: 'withdrawal', category: 'Owner Withdrawal', description: 'Owner cash withdrawal', amountUsd: 100.0, paymentMethod: 'cash', note: 'ម្ចាស់ហាងដកប្រាក់' },
  ]

  return rows.map((row) => ({
    ...row,
    amountKhr: Math.round(row.amountUsd * EXCHANGE_RATE),
    createdByUsername: 'admin',
    createdAt: stamp,
    updatedAt: stamp,
  }))
}

export function createSeedDailySales() {
  const today = todayIso()
  const yest = daysAgoIso(1)
  return {
    [today]: {
      items: [
        { id: 1, priceKhr: 4000, cups: 3, label: 'Iced Coffee (4,000 ៛)' },
        { id: 2, priceKhr: 5000, cups: 4, label: 'Milk Coffee (5,000 ៛)' },
        { id: 3, priceKhr: 6000, cups: 5, label: 'Signature Latte (6,000 ៛)' },
        { id: 4, priceKhr: 8000, cups: 1, label: 'Matcha / Frappe (8,000 ៛)' },
      ],
      withdrawalKhr: 0,
    },
    [yest]: {
      items: [
        { id: 1, priceKhr: 4000, cups: 6, label: 'Iced Coffee (4,000 ៛)' },
        { id: 2, priceKhr: 5000, cups: 5, label: 'Milk Coffee (5,000 ៛)' },
        { id: 3, priceKhr: 6000, cups: 3, label: 'Signature Latte (6,000 ៛)' },
        { id: 4, priceKhr: 10000, cups: 2, label: 'Combo Drink + Pastry (10,000 ៛)' },
      ],
      withdrawalKhr: 20000,
    },
  }
}

export function createSeedDebts() {
  return [
    { id: 1, code: 'DBT-001', customerName: 'Sok Dara', phone: '012 345 678', description: '4 Iced Lattes + 2 Croissants (Office tab)', totalKhr: 48000, paidKhr: 20000, dueDate: daysAgoIso(-3), status: 'partial', createdAt: daysAgoIso(4) },
    { id: 2, code: 'DBT-002', customerName: 'Chan Sreypov', phone: '098 221 104', description: 'Daily morning coffee tab (Week 3)', totalKhr: 35000, paidKhr: 0, dueDate: daysAgoIso(1), status: 'unpaid', createdAt: daysAgoIso(6) },
    { id: 3, code: 'DBT-003', customerName: 'Rithy Pich', phone: '016 778 902', description: 'Team meeting matcha & bakery order', totalKhr: 64000, paidKhr: 64000, dueDate: daysAgoIso(5), status: 'paid', createdAt: daysAgoIso(10) },
    { id: 4, code: 'DBT-004', customerName: 'Vannak Kim', phone: '077 410 558', description: 'Afternoon espresso combo', totalKhr: 24000, paidKhr: 0, dueDate: daysAgoIso(-7), status: 'unpaid', createdAt: daysAgoIso(2) },
    { id: 5, code: 'DBT-005', customerName: 'Sopheak Lin', phone: '089 663 219', description: 'Bulk pastry box for birthday', totalKhr: 80000, paidKhr: 50000, dueDate: daysAgoIso(-2), status: 'partial', createdAt: daysAgoIso(5) },
  ]
}

export function createSeedExpenses() {
  return [
    { id: 1, code: 'EXP-001', date: todayIso(), title: 'Daily Ice Delivery', category: 'Milk & Ice', supplier: 'Phnom Penh Ice Co.', paymentMethod: 'cash', amountUsd: 12.5, note: '4 bags of tube ice' },
    { id: 2, code: 'EXP-002', date: daysAgoIso(1), title: 'Fresh Milk Cartons (12L)', category: 'Milk & Ice', supplier: 'Khmer Dairy Supply', paymentMethod: 'aba_khqr', amountUsd: 26.0, note: 'Full cream barista milk' },
    { id: 3, code: 'EXP-003', date: daysAgoIso(3), title: 'Arabica Roasted Beans (5kg)', category: 'Ingredients', supplier: 'Mondulkiri Roasters', paymentMethod: 'bank', amountUsd: 58.0, note: 'Medium-dark espresso blend' },
    { id: 4, code: 'EXP-004', date: daysAgoIso(6), title: 'Cups, Lids & Straws (1,000 sets)', category: 'Packaging', supplier: 'EcoCup Cambodia', paymentMethod: 'aba_khqr', amountUsd: 34.0, note: '16oz clear cold cups' },
    { id: 5, code: 'EXP-005', date: daysAgoIso(10), title: 'Electricity & Water Bill', category: 'Utilities', supplier: 'EDC / PPWSA', paymentMethod: 'bank', amountUsd: 68.5, note: 'Monthly shop utility' },
    { id: 6, code: 'EXP-006', date: daysAgoIso(14), title: 'Staff Uniform Aprons', category: 'Operations', supplier: 'Local Print Studio', paymentMethod: 'cash', amountUsd: 22.0, note: 'Logo embroidery included' },
  ]
}

export function createSeedSuppliers() {
  return [
    { id: 1, code: 'SUP-001', name: 'Mondulkiri Roasters', category: 'Coffee Beans', contactPerson: 'Bunna Heng', phone: '012 889 401', email: 'orders@mondulkiriroast.kh', address: 'St. 271, Toul Tum Poung, Phnom Penh', balanceUsd: 58.0, status: 'active', lastOrder: daysAgoIso(3) },
    { id: 2, code: 'SUP-002', name: 'Khmer Dairy Supply', category: 'Milk & Cream', contactPerson: 'Sreymom Keo', phone: '017 440 218', email: 'sales@khmerdairy.kh', address: 'Sen Sok, Phnom Penh', balanceUsd: 0, status: 'active', lastOrder: daysAgoIso(1) },
    { id: 3, code: 'SUP-003', name: 'Phnom Penh Ice Co.', category: 'Ice Supply', contactPerson: 'Visal Chhorn', phone: '093 512 009', email: 'dispatch@ppice.kh', address: 'Chbar Ampov, Phnom Penh', balanceUsd: 12.5, status: 'active', lastOrder: todayIso() },
    { id: 4, code: 'SUP-004', name: 'EcoCup Cambodia', category: 'Packaging', contactPerson: 'Davy Ly', phone: '088 730 112', email: 'hello@ecocup.kh', address: 'Meanchey, Phnom Penh', balanceUsd: 0, status: 'active', lastOrder: daysAgoIso(6) },
    { id: 5, code: 'SUP-005', name: 'SweetBite Bakery Wholesale', category: 'Bakery', contactPerson: 'Kosol Mao', phone: '015 901 664', email: 'bakery@sweetbite.kh', address: 'BKK1, Phnom Penh', balanceUsd: 35.0, status: 'inactive', lastOrder: daysAgoIso(22) },
  ]
}

export function createSeedUsers() {
  return [
    { id: 1, fullName: 'System Admin', username: 'admin', email: 'admin@ninecafe.local', phone: '012 345 678', role: 'Admin', status: 'active', lastLogin: todayIso() },
    { id: 2, fullName: 'Narith Sok', username: 'narith.mgr', email: 'narith@ninecafe.local', phone: '017 882 310', role: 'Manager', status: 'active', lastLogin: todayIso() },
    { id: 3, fullName: 'Sreyna Chea', username: 'sreyna.pos', email: 'sreyna@ninecafe.local', phone: '098 114 720', role: 'Cashier', status: 'active', lastLogin: daysAgoIso(1) },
    { id: 4, fullName: 'Bora Pich', username: 'bora.barista', email: 'bora@ninecafe.local', phone: '077 503 819', role: 'Barista', status: 'active', lastLogin: daysAgoIso(2) },
    { id: 5, fullName: 'Lina Ouk', username: 'lina.trainee', email: 'lina@ninecafe.local', phone: '089 240 116', role: 'Cashier', status: 'inactive', lastLogin: daysAgoIso(18) },
  ]
}

export function createSeedModules() {
  return [
    { id: 1, key: 'DASHBOARD', name: 'Dashboard', description: 'Daily cups sold, quick price buttons, income & withdrawal summary.', group: 'DASHBOARD', enabled: true, permissions: ['dashboard.read'] },
    { id: 2, key: 'DEBTS', name: 'Debts', description: 'Track customer/staff credit tabs, partial payments, and due dates.', group: 'MANAGEMENT', enabled: true, permissions: ['debt.read', 'debt.create', 'debt.update', 'debt.delete'] },
    { id: 3, key: 'PRICES', name: 'Prices & Products', description: 'Manage menu items, SKU pricing (USD & KHR), stock, and availability.', group: 'MANAGEMENT', enabled: true, permissions: ['product.read', 'product.create', 'product.update', 'product.delete'] },
    { id: 4, key: 'EXPENSES', name: 'Expenses', description: 'Log ingredients, milk/ice, utilities, packaging, and shop operations.', group: 'MANAGEMENT', enabled: true, permissions: ['expense.read', 'expense.create', 'expense.update', 'expense.delete'] },
    { id: 5, key: 'SUPPLIERS', name: 'Suppliers', description: 'Directory of cafe vendors, contact details, and open balances.', group: 'MANAGEMENT', enabled: true, permissions: ['supplier.read', 'supplier.create', 'supplier.update', 'supplier.delete'] },
    { id: 6, key: 'REPORTS', name: 'Reports & Accounting', description: 'Dual-currency P&L report, daily bar chart, print view, and CSV export.', group: 'MANAGEMENT', enabled: true, permissions: ['accounting.read', 'accounting.create', 'accounting.update', 'accounting.delete'] },
    { id: 7, key: 'AI_LAB', name: 'AI Inference Lab', description: 'Single-Level POS, Forward Chaining, and Backward Chaining sandbox.', group: 'AI & POS', enabled: true, permissions: ['rule.read', 'rule.create', 'rule.update', 'rule.delete'] },
    { id: 8, key: 'USERS', name: 'Users', description: 'Staff accounts, emails, phone numbers, and active status.', group: 'ACCESS CONTROL', enabled: true, permissions: ['user.read', 'user.create', 'user.update', 'user.delete'] },
    { id: 9, key: 'ROLES', name: 'Roles & Permissions', description: 'RBAC role definitions and fine-grained permission matrix.', group: 'ACCESS CONTROL', enabled: true, permissions: ['role.read', 'role.update', 'permission.read', 'permission.update'] },
    { id: 10, key: 'AUDIT', name: 'Audit Logs', description: 'Immutable trail of user actions across all management modules.', group: 'ACCESS CONTROL', enabled: true, permissions: ['audit.read'] },
  ]
}

export function createSeedRoles() {
  const allPerms = createSeedModules().flatMap((m) => m.permissions)
  return [
    {
      id: 1,
      name: 'Admin',
      description: 'Full access to all cafe operations, reports, AI rules, and access control.',
      userCount: 1,
      color: '#6d28d9',
      permissions: [...allPerms],
    },
    {
      id: 2,
      name: 'Manager',
      description: 'Manage daily sales, debts, prices, expenses, suppliers, and financial reports.',
      userCount: 1,
      color: '#0284c7',
      permissions: [
        'dashboard.read',
        'debt.read', 'debt.create', 'debt.update',
        'product.read', 'product.create', 'product.update',
        'expense.read', 'expense.create', 'expense.update',
        'supplier.read', 'supplier.create', 'supplier.update',
        'accounting.read', 'accounting.create',
        'rule.read', 'user.read', 'audit.read',
      ],
    },
    {
      id: 3,
      name: 'Cashier',
      description: 'Record daily cup sales, manage customer debts, and view product prices.',
      userCount: 2,
      color: '#10b981',
      permissions: [
        'dashboard.read',
        'debt.read', 'debt.create', 'debt.update',
        'product.read',
        'rule.read',
      ],
    },
    {
      id: 4,
      name: 'Barista',
      description: 'View dashboard orders, prices, stock levels, and pairing recommendations.',
      userCount: 1,
      color: '#d97706',
      permissions: ['dashboard.read', 'product.read', 'rule.read'],
    },
  ]
}

export function createSeedAuditLogs() {
  const now = new Date()
  const ts = (minsAgo) => new Date(now.getTime() - minsAgo * 60000).toISOString()
  return [
    { id: 1, timestamp: ts(6), actor: 'admin', action: 'AUTH', module: 'Users', target: 'admin', detail: 'Signed in to NineCafe Management System (UI Demo).' },
    { id: 2, timestamp: ts(28), actor: 'sreyna.pos', action: 'CREATE', module: 'Dashboard', target: '6,000 ៛', detail: 'Added 2 cups of Signature Latte to daily sales.' },
    { id: 3, timestamp: ts(74), actor: 'narith.mgr', action: 'UPDATE', module: 'Debts', target: 'DBT-001', detail: 'Recorded partial payment of 20,000 ៛ from Sok Dara.' },
    { id: 4, timestamp: ts(140), actor: 'narith.mgr', action: 'CREATE', module: 'Expenses', target: 'EXP-001', detail: 'Logged Daily Ice Delivery ($12.50, Cash).' },
    { id: 5, timestamp: ts(320), actor: 'admin', action: 'UPDATE', module: 'Roles', target: 'Manager', detail: 'Verified supplier & report permissions.' },
    { id: 6, timestamp: ts(680), actor: 'admin', action: 'DELETE', module: 'Prices', target: 'TEMP-01', detail: 'Removed discontinued seasonal drink placeholder.' },
  ]
}

export const POS_CATEGORIES = [
  { id: 'Favorites', label: 'Favorites', icon: '★' },
  { id: 'All', label: 'All Menu', icon: '☕' },
  { id: 'Hot Coffee', label: 'Hot Coffee', icon: '♨' },
  { id: 'Iced Coffee', label: 'Iced Coffee', icon: '🧊' },
  { id: 'Tea & Matcha', label: 'Tea & Matcha', icon: '🍵' },
  { id: 'Pastries & Bakery', label: 'Pastries & Bakery', icon: '🥐' },
  { id: 'Sandwiches & Snacks', label: 'Sandwiches & Snacks', icon: '🥪' },
  { id: 'Desserts', label: 'Desserts', icon: '🍰' },
  { id: 'Blended / Frappes', label: 'Blended / Frappes', icon: '🥤' },
]

export function createSeedPosMenu() {
  return [
    { id: 1, sku: 'POS-01', name: 'Espresso', category: 'Hot Coffee', price: 2.5, badge: 'Hot', badgeTone: 'hot', image: './assets/pos/espresso.svg', stock: 50, favorite: true },
    { id: 2, sku: 'POS-02', name: 'Americano', category: 'Hot Coffee', price: 3.25, badge: 'Hot', badgeTone: 'hot', image: './assets/pos/americano.svg', stock: 45, favorite: true },
    { id: 3, sku: 'POS-03', name: 'Caffè Latte', category: 'Hot Coffee', price: 3.95, badge: 'Best Seller', badgeTone: 'gold', image: './assets/pos/caffe-latte.svg', stock: 40, favorite: true },
    { id: 4, sku: 'POS-04', name: 'Cappuccino', category: 'Hot Coffee', price: 3.95, badge: 'Hot', badgeTone: 'hot', image: './assets/pos/cappuccino.svg', stock: 36, favorite: true },
    { id: 5, sku: 'POS-05', name: 'Caramel Macchiato', category: 'Iced Coffee', price: 4.5, badge: 'Popular', badgeTone: 'gold', image: './assets/pos/caramel-macchiato.svg', stock: 28, favorite: true },
    { id: 6, sku: 'POS-06', name: 'Flat White', category: 'Hot Coffee', price: 3.8, badge: 'Hot', badgeTone: 'hot', image: './assets/pos/flat-white.svg', stock: 30, favorite: false },
    { id: 7, sku: 'POS-07', name: 'Cold Brew', category: 'Iced Coffee', price: 3.75, badge: 'Cold', badgeTone: 'cold', image: './assets/pos/cold-brew.svg', stock: 22, favorite: true },
    { id: 8, sku: 'POS-08', name: 'Iced Matcha Latte', category: 'Tea & Matcha', price: 4.25, badge: 'Cold', badgeTone: 'cold', image: './assets/pos/iced-matcha.svg', stock: 24, favorite: true },
    { id: 9, sku: 'POS-09', name: 'Mocha Frappé', category: 'Blended / Frappes', price: 4.95, badge: 'Cold', badgeTone: 'cold', image: './assets/pos/mocha-frappe.svg', stock: 18, favorite: false },
    { id: 10, sku: 'POS-10', name: 'Iced Spanish Latte', category: 'Iced Coffee', price: 4.5, badge: 'Cold', badgeTone: 'cold', image: './assets/pos/spanish-latte.svg', stock: 26, favorite: true },
    { id: 11, sku: 'POS-11', name: 'Butter Croissant', category: 'Pastries & Bakery', price: 3.2, badge: 'Bakery', badgeTone: 'bakery', image: './assets/pos/butter-croissant.svg', stock: 16, favorite: true },
    { id: 12, sku: 'POS-12', name: 'Almond Croissant', category: 'Pastries & Bakery', price: 3.95, badge: 'Bakery', badgeTone: 'bakery', image: './assets/pos/almond-croissant.svg', stock: 3, favorite: true },
    { id: 13, sku: 'POS-13', name: 'Blueberry Muffin', category: 'Pastries & Bakery', price: 3.5, badge: 'Bakery', badgeTone: 'bakery', image: './assets/pos/blueberry-muffin.svg', stock: 14, favorite: true },
    { id: 14, sku: 'POS-14', name: 'Pain au Chocolat', category: 'Pastries & Bakery', price: 3.6, badge: 'Bakery', badgeTone: 'bakery', image: './assets/pos/pain-au-chocolat.svg', stock: 12, favorite: true },
    { id: 15, sku: 'POS-15', name: 'Avocado Toast', category: 'Sandwiches & Snacks', price: 6.5, badge: 'Food', badgeTone: 'food', image: './assets/pos/avocado-toast.svg', stock: 9, favorite: true },
    { id: 16, sku: 'POS-16', name: 'Cheesecake Slice', category: 'Desserts', price: 4.8, badge: 'Dessert', badgeTone: 'dessert', image: './assets/pos/cheesecake.svg', stock: 6, favorite: true },
  ]
}

export function createSeedInventory() {
  return [
    { id: 1, sku: 'INV-001', name: 'Arabica Espresso Beans', category: 'Coffee Beans', unit: 'kg', quantity: 14, reorderLevel: 8, unitCostUsd: 11.6, supplier: 'Mondulkiri Roasters', lastRestocked: daysAgoIso(3) },
    { id: 2, sku: 'INV-002', name: 'Fresh Full Cream Milk', category: 'Dairy & Milk', unit: 'L', quantity: 28, reorderLevel: 15, unitCostUsd: 2.15, supplier: 'Khmer Dairy Supply', lastRestocked: daysAgoIso(1) },
    { id: 3, sku: 'INV-003', name: 'Barista Oat Milk', category: 'Dairy & Milk', unit: 'L', quantity: 4, reorderLevel: 10, unitCostUsd: 3.4, supplier: 'Khmer Dairy Supply', lastRestocked: daysAgoIso(7) },
    { id: 4, sku: 'INV-004', name: 'Ceremonial Matcha Powder', category: 'Tea & Powder', unit: 'tin', quantity: 5, reorderLevel: 4, unitCostUsd: 18.0, supplier: 'Mondulkiri Roasters', lastRestocked: daysAgoIso(9) },
    { id: 5, sku: 'INV-005', name: 'Caramel Drizzle Sauce', category: 'Syrups', unit: 'bottle', quantity: 3, reorderLevel: 5, unitCostUsd: 6.5, supplier: 'Khmer Dairy Supply', lastRestocked: daysAgoIso(12) },
    { id: 6, sku: 'INV-006', name: '16oz Clear Cold Cups', category: 'Packaging', unit: 'pack', quantity: 12, reorderLevel: 6, unitCostUsd: 4.2, supplier: 'EcoCup Cambodia', lastRestocked: daysAgoIso(6) },
    { id: 7, sku: 'INV-007', name: 'Hot Paper Cups & Lids', category: 'Packaging', unit: 'pack', quantity: 0, reorderLevel: 5, unitCostUsd: 3.9, supplier: 'EcoCup Cambodia', lastRestocked: daysAgoIso(18) },
    { id: 8, sku: 'INV-008', name: 'Tube Ice Bags', category: 'Ice Supply', unit: 'bag', quantity: 18, reorderLevel: 8, unitCostUsd: 3.1, supplier: 'Phnom Penh Ice Co.', lastRestocked: todayIso() },
    { id: 9, sku: 'INV-009', name: 'Almond Croissants', category: 'Bakery Stock', unit: 'pcs', quantity: 3, reorderLevel: 8, unitCostUsd: 1.45, supplier: 'SweetBite Bakery Wholesale', lastRestocked: todayIso() },
    { id: 10, sku: 'INV-010', name: 'Butter Croissants', category: 'Bakery Stock', unit: 'pcs', quantity: 16, reorderLevel: 8, unitCostUsd: 1.1, supplier: 'SweetBite Bakery Wholesale', lastRestocked: todayIso() },
    { id: 11, sku: 'INV-011', name: 'Blueberry Muffins', category: 'Bakery Stock', unit: 'pcs', quantity: 14, reorderLevel: 6, unitCostUsd: 1.25, supplier: 'SweetBite Bakery Wholesale', lastRestocked: daysAgoIso(1) },
    { id: 12, sku: 'INV-012', name: 'Ripe Avocados', category: 'Kitchen Fresh', unit: 'kg', quantity: 2, reorderLevel: 5, unitCostUsd: 4.8, supplier: 'Phnom Penh Market', lastRestocked: daysAgoIso(2) },
  ]
}

export function createSeedPosMeta() {
  return {
    nextOrderNumber: 3041,
    shiftSalesUsd: 1428.5,
    todayOrders: 82,
    drawerCashUsd: 380.0,
    heldOrders: [],
    recentOrders: [],
  }
}
