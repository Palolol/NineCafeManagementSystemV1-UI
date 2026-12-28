export const EXCHANGE_RATE = 4000

export const DEMO_USER = {
  userId: 'demo-admin-id',
  username: 'admin',
  fullName: 'System Admin',
  role: 'Admin',
  permissions: [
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
  ],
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

function pad2(n) {
  return String(n).padStart(2, '0')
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
