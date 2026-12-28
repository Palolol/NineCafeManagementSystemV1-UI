import { useMemo, useState } from 'react'
import { loadStore, nextId, recordAudit, saveStore, updateStoreSection } from '../api.js'
import { EXCHANGE_RATE, POS_CATEGORIES, todayIso } from '../mockData.js'

const SERVICE_TYPES = ['DINE-IN', 'TAKE-AWAY', 'DELIVERY']
const PAYMENT_METHODS = [
  { id: 'cash', label: 'CASH' },
  { id: 'card', label: 'CARD / VISA' },
  { id: 'qr', label: 'QR / MOBILE PAY' },
  { id: 'split', label: 'SPLIT BILL' },
]

const BADGE_STYLE_MAP = {
  hot: 'pos-badge-hot',
  cold: 'pos-badge-cold',
  gold: 'pos-badge-gold',
  bakery: 'pos-badge-bakery',
  food: 'pos-badge-food',
  dessert: 'pos-badge-dessert',
  low: 'pos-badge-low',
}

const INITIAL_ORDER = [
  { uid: 'init-1', menuId: 3, name: 'Caffè Latte', basePrice: 3.95, extraPrice: 1.25, qty: 2, note: 'Medium, Oat Milk, Extra Shot' },
  { uid: 'init-2', menuId: 12, name: 'Almond Croissant', basePrice: 3.95, extraPrice: 0, qty: 1, note: 'Warmed' },
  { uid: 'init-3', menuId: 8, name: 'Iced Matcha Latte', basePrice: 4.25, extraPrice: 0.5, qty: 1, note: 'Large, Oat Milk, 50% Sweet' },
  { uid: 'init-4', menuId: 14, name: 'Pain au Chocolat', basePrice: 3.6, extraPrice: 0, qty: 1, note: '' },
  { uid: 'init-5', menuId: 13, name: 'Blueberry Muffin', basePrice: 3.5, extraPrice: 0, qty: 1, note: '' },
]

function fmtUsd(val) {
  return `$${Number(val || 0).toFixed(2)}`
}

function fmtKhr(usd) {
  return `${Math.round((Number(usd) || 0) * EXCHANGE_RATE).toLocaleString('en-US')} ៛`
}

export default function CashierPage({
  posMenu = [],
  posMeta = {},
  currentUser,
  onStoreUpdate,
  onNavigate,
}) {
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('Favorites')
  const [serviceType, setServiceType] = useState('DINE-IN')
  const [tableLabel, setTableLabel] = useState('T-06 · 4 Guests')
  const [orderItems, setOrderItems] = useState(INITIAL_ORDER)
  const [loyaltyApplied, setLoyaltyApplied] = useState(true)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [tenderAmount, setTenderAmount] = useState('')
  const [orderNote, setOrderNote] = useState('')
  const [toast, setToast] = useState('')

  const [editingLine, setEditingLine] = useState(null)
  const [showDebtModal, setShowDebtModal] = useState(false)
  const [debtCustomer, setDebtCustomer] = useState('Marcus V.')
  const [debtPhone, setDebtPhone] = useState('+1 202-555-0143')
  const [showReceiptModal, setShowReceiptModal] = useState(null)
  const [showNoteModal, setShowNoteModal] = useState(false)
  const [showHeldModal, setShowHeldModal] = useState(false)

  const orderNumber = posMeta?.nextOrderNumber || 3041
  const heldOrders = posMeta?.heldOrders || []
  const shiftSales = Number(posMeta?.shiftSalesUsd || 0)
  const todayOrders = Number(posMeta?.todayOrders || 0)
  const drawerCash = Number(posMeta?.drawerCashUsd || 0)

  const nowText = useMemo(() => {
    const d = new Date()
    return d.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).replace(',', ' ·')
  }, [])

  const filteredMenu = posMenu.filter((item) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q)
    const matchesCat =
      activeCat === 'All' ||
      (activeCat === 'Favorites' ? item.favorite : item.category === activeCat)
    return matchesSearch && matchesCat
  })

  const activeMenuIds = new Set(orderItems.map((l) => l.menuId))

  const subtotal = orderItems.reduce(
    (sum, line) => sum + (Number(line.basePrice) + Number(line.extraPrice || 0)) * Number(line.qty),
    0
  )
  const vat = subtotal * 0.1
  const discount = loyaltyApplied ? subtotal * 0.1 : 0
  const totalDue = Math.max(0, subtotal + vat - discount)
  const tenderedNum = tenderAmount === '' ? totalDue : Number(tenderAmount) || 0
  const changeDue = Math.max(0, tenderedNum - totalDue)

  function showBanner(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3200)
  }

  function handleAddMenuItem(item) {
    if (Number(item.stock) <= 0) {
      showBanner(`${item.name} is out of stock. Restock in Stock & Inventory.`)
      return
    }
    setOrderItems((prev) => {
      const existing = prev.find((l) => l.menuId === item.id && !l.note && !l.extraPrice)
      if (existing) {
        return prev.map((l) => (l.uid === existing.uid ? { ...l, qty: l.qty + 1 } : l))
      }
      return [
        ...prev,
        {
          uid: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          menuId: item.id,
          name: item.name,
          basePrice: item.price,
          extraPrice: 0,
          qty: 1,
          note: '',
        },
      ]
    })
  }

  function handleUpdateLine(updated) {
    if (updated.qty <= 0) {
      setOrderItems((prev) => prev.filter((l) => l.uid !== updated.uid))
    } else {
      setOrderItems((prev) => prev.map((l) => (l.uid === updated.uid ? updated : l)))
    }
    setEditingLine(null)
  }

  function handleQuickTender(val) {
    if (val === 'exact') {
      setTenderAmount(totalDue.toFixed(2))
    } else {
      setTenderAmount(String(val))
    }
  }

  function handlePayAndPrint() {
    if (orderItems.length === 0) {
      showBanner('Order is empty — add items from the menu first.')
      return
    }
    const store = loadStore()
    const nextMenu = (store.posMenu || []).map((m) => {
      const orderedQty = orderItems
        .filter((l) => l.menuId === m.id)
        .reduce((s, l) => s + Number(l.qty || 0), 0)
      if (orderedQty === 0) return m
      return { ...m, stock: Math.max(0, Number(m.stock || 0) - orderedQty) }
    })
    const completedOrder = {
      orderNumber: `ORD-${orderNumber}`,
      serviceType,
      tableLabel,
      paymentMethod,
      items: orderItems,
      subtotal,
      vat,
      discount,
      totalDue,
      tendered: paymentMethod === 'cash' ? tenderedNum : totalDue,
      changeDue: paymentMethod === 'cash' ? changeDue : 0,
      note: orderNote,
      paidAt: new Date().toISOString(),
    }
    store.posMenu = nextMenu
    store.posMeta = {
      ...(store.posMeta || {}),
      nextOrderNumber: orderNumber + 1,
      shiftSalesUsd: Number((shiftSales + totalDue).toFixed(2)),
      todayOrders: todayOrders + 1,
      drawerCashUsd: paymentMethod === 'cash' ? Number((drawerCash + totalDue).toFixed(2)) : drawerCash,
      recentOrders: [completedOrder, ...(store.posMeta?.recentOrders || [])].slice(0, 30),
    }
    saveStore(store)
    recordAudit(
      'CREATE',
      'Cashier POS',
      `#ORD-${orderNumber}`,
      `Paid ${fmtUsd(totalDue)} (${paymentMethod.toUpperCase()}, ${serviceType}) — ${orderItems.reduce((s, l) => s + l.qty, 0)} item(s).`
    )
    onStoreUpdate(loadStore())
    setShowReceiptModal(completedOrder)
    setOrderItems([])
    setOrderNote('')
    setTenderAmount('')
  }

  function handleRecordDebt(e) {
    e.preventDefault()
    if (orderItems.length === 0) return
    const totalKhr = Math.round(totalDue * EXCHANGE_RATE)
    const itemSummary = orderItems.map((l) => `${l.qty}x ${l.name}`).join(', ')
    const nextStore = updateStoreSection(
      'debts',
      (prev) => [
        {
          id: nextId(prev),
          code: `DBT-${String(nextId(prev)).padStart(3, '0')}`,
          customerName: debtCustomer.trim() || 'Walk-in Guest',
          phone: debtPhone.trim(),
          description: `#ORD-${orderNumber}: ${itemSummary}`,
          totalKhr,
          paidKhr: 0,
          dueDate: todayIso(),
          status: 'unpaid',
          createdAt: todayIso(),
        },
        ...(prev || []),
      ],
      {
        action: 'CREATE',
        module: 'Cashier POS',
        target: `#ORD-${orderNumber}`,
        detail: `Recorded order as debt for ${debtCustomer.trim()} (${fmtUsd(totalDue)} / ${fmtKhr(totalDue)}).`,
      }
    )
    nextStore.posMeta = {
      ...(nextStore.posMeta || {}),
      nextOrderNumber: orderNumber + 1,
    }
    saveStore(nextStore)
    onStoreUpdate(loadStore())
    setShowDebtModal(false)
    setOrderItems([])
    setOrderNote('')
    showBanner(`Recorded #ORD-${orderNumber} as Debt (${fmtKhr(totalDue)}) in Debts ledger.`)
  }

  function handleHoldOrder() {
    if (orderItems.length === 0) {
      showBanner('Add items before holding an order.')
      return
    }
    const store = loadStore()
    const held = {
      id: Date.now(),
      orderNumber: `ORD-${orderNumber}`,
      serviceType,
      tableLabel,
      items: orderItems,
      note: orderNote,
      totalDue,
      heldAt: new Date().toLocaleTimeString(),
    }
    store.posMeta = {
      ...(store.posMeta || {}),
      nextOrderNumber: orderNumber + 1,
      heldOrders: [held, ...(store.posMeta?.heldOrders || [])],
    }
    saveStore(store)
    recordAudit('UPDATE', 'Cashier POS', `#ORD-${orderNumber}`, `Held order (${fmtUsd(totalDue)}) for ${tableLabel}.`)
    onStoreUpdate(loadStore())
    setOrderItems([])
    setOrderNote('')
    showBanner(`Order #${held.orderNumber} moved to Hold Orders.`)
  }

  function handleResumeHeld(held) {
    const store = loadStore()
    store.posMeta = {
      ...(store.posMeta || {}),
      heldOrders: (store.posMeta?.heldOrders || []).filter((h) => h.id !== held.id),
    }
    saveStore(store)
    onStoreUpdate(loadStore())
    setOrderItems(held.items)
    setServiceType(held.serviceType)
    setTableLabel(held.tableLabel)
    setOrderNote(held.note || '')
    setShowHeldModal(false)
  }

  const cashierName = currentUser?.fullName || 'System Admin'
  const initials = cashierName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <section className="pos-shell">
      {/* Warm Espresso Top Status Header */}
      <div className="pos-header">
        <div className="pos-brand">
          <img src="./assets/logo.svg" alt="Nine Café" className="pos-brand-logo" />
          <div>
            <div className="pos-brand-title">NINE CAFÉ</div>
            <div className="pos-brand-sub">MANAGEMENT SYSTEM V2</div>
            <span className="pos-terminal-tag">v2.2.0 · CASHIER TERMINAL #01</span>
          </div>
        </div>

        <div className="pos-status-cluster">
          <div className="pos-status-row">
            <span className="pos-stat-pill">🍽 DINE-IN: 18 Tables</span>
            <span className="pos-stat-pill">🛍 TAKEAWAY: {6 + heldOrders.length} Active</span>
            <span className="pos-stat-pill">🛵 DELIVERY: 2 Pending</span>
            <span className="pos-stat-pill">🍳 KITCHEN: 3 Preparing</span>
          </div>
          <div className="pos-status-row">
            <span className="pos-stat-pill">👤 CASHIER: {cashierName} · SHIFT: AM-01 (07:00–16:00)</span>
          </div>
        </div>

        <div className="pos-meta-right">
          <div className="pos-clock-row">
            <span>{nowText}</span>
            <span className="pos-online-dot">● ONLINE</span>
          </div>
          <div className="pos-hw-row">
            <span>🖨 Printer: KOT-80mm</span>
            <span>💵 Drawer: {fmtUsd(drawerCash)}</span>
          </div>
        </div>

        <div className="pos-user-badge">
          <button
            type="button"
            className="pos-bell"
            onClick={() => setShowHeldModal(true)}
            title="Held Orders"
          >
            🔔<span>{heldOrders.length}</span>
          </button>
          <span className="pos-avatar">{initials}</span>
        </div>
      </div>

      {/* Sub-Navigation Bar */}
      <div className="pos-subnav">
        <div className="pos-subnav-tabs">
          <button type="button" className="pos-subtab active">CASHIER (POS)</button>
          <button type="button" className="pos-subtab" onClick={() => setShowHeldModal(true)}>
            Live / Held ({heldOrders.length})
          </button>
          <button type="button" className="pos-subtab" onClick={() => onNavigate('prices')}>
            Menu &amp; Pricing
          </button>
          <button type="button" className="pos-subtab" onClick={() => onNavigate('inventory')}>
            Stock &amp; Inventory
          </button>
          <button type="button" className="pos-subtab" onClick={() => onNavigate('debts')}>
            Debts
          </button>
          <button type="button" className="pos-subtab" onClick={() => onNavigate('reports')}>
            Reports
          </button>
        </div>
        <div className="pos-next-pill">
          Next Order: #ORD-{orderNumber + 1} · {tableLabel}
        </div>
      </div>

      {toast && <div className="pos-toast">{toast}</div>}

      {/* Main Split Workspace */}
      <div className="pos-workspace">
        {/* LEFT: Search + Categories + 4-Column Product Grid */}
        <div className="pos-left">
          <div className="pos-search-panel">
            <div className="pos-search-wrap">
              <span className="pos-search-icon">⌕</span>
              <input
                type="search"
                className="pos-search-input"
                placeholder="Search menu items, SKU, or category (F1)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="pos-cat-row">
              {POS_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`pos-cat-pill ${activeCat === cat.id ? 'active' : ''}`}
                  onClick={() => setActiveCat(cat.id)}
                >
                  <span>{cat.icon}</span> {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pos-menu-grid">
            {filteredMenu.map((item) => {
              const inOrder = activeMenuIds.has(item.id)
              const isOut = Number(item.stock) <= 0
              const isLow = !isOut && Number(item.stock) <= 5
              const badgeText = isOut ? 'Out of Stock' : isLow ? `Low Stock: ${item.stock}` : item.badge
              const badgeClass = isOut || isLow ? BADGE_STYLE_MAP.low : BADGE_STYLE_MAP[item.badgeTone] || 'pos-badge-bakery'

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pos-item-card ${inOrder ? 'selected' : ''} ${isOut ? 'out' : ''}`}
                  onClick={() => handleAddMenuItem(item)}
                >
                  <img src={item.image} alt={item.name} className="pos-item-thumb" />
                  <div className="pos-item-body">
                    <div className="pos-item-name">{item.name}</div>
                    <div className="pos-item-price">{fmtUsd(item.price)}</div>
                    <div className="pos-item-bottom">
                      <span className={`pos-item-badge ${badgeClass}`}>{badgeText}</span>
                      <span className="pos-item-plus">+</span>
                    </div>
                  </div>
                </button>
              )
            })}
            {filteredMenu.length === 0 && (
              <div className="pos-empty-grid">No menu items match your search or category.</div>
            )}
          </div>
        </div>

        {/* RIGHT: Current Order Ticket Panel */}
        <aside className="pos-ticket">
          <div className="pos-ticket-head">
            <h3>CURRENT ORDER · #ORD-{orderNumber}</h3>
            {orderNote && <span className="pos-note-dot" title={orderNote}>📝 Note</span>}
          </div>

          <div className="pos-service-tabs">
            {SERVICE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`pos-service-btn ${serviceType === type ? 'active' : ''}`}
                onClick={() => setServiceType(type)}
              >
                {type === 'DINE-IN' ? '🍽' : type === 'TAKE-AWAY' ? '🛍' : '🛵'} {type}
              </button>
            ))}
          </div>

          <div className="pos-customer-meta">
            <div className="pos-meta-line">
              <span>🪑</span>
              <input
                className="pos-inline-input"
                value={tableLabel}
                onChange={(e) => setTableLabel(e.target.value)}
                aria-label="Table or guest label"
              />
            </div>
            <div className="pos-meta-line">
              <span>👤 Loyalty Member:</span>
              <button
                type="button"
                className={`pos-loyalty-toggle ${loyaltyApplied ? 'on' : ''}`}
                onClick={() => setLoyaltyApplied((v) => !v)}
              >
                Marcus V. (Gold · 340 pts) {loyaltyApplied ? '✓ 10%' : 'Off'}
              </button>
            </div>
          </div>

          <div className="pos-order-list">
            {orderItems.map((line) => {
              const unitTotal = Number(line.basePrice) + Number(line.extraPrice || 0)
              const lineTotal = unitTotal * Number(line.qty)
              return (
                <div className="pos-order-line" key={line.uid}>
                  <span className="pos-line-qty">{line.qty}×</span>
                  <div className="pos-line-info">
                    <div className="pos-line-name">{line.name}</div>
                    {line.note && <div className="pos-line-note">{line.note}</div>}
                  </div>
                  <div className="pos-line-price">
                    <span className="pos-line-unit">
                      {fmtUsd(line.basePrice)}
                      {line.extraPrice > 0 ? ` (+${fmtUsd(line.extraPrice)})` : ''} →
                    </span>
                    <strong>{fmtUsd(lineTotal)}</strong>
                  </div>
                  <button
                    type="button"
                    className="pos-line-edit"
                    title="Edit item"
                    onClick={() => setEditingLine({ ...line })}
                  >
                    ✎
                  </button>
                </div>
              )
            })}
            {orderItems.length === 0 && (
              <div className="pos-empty-ticket">
                Tap any drink or pastry on the left to start order #ORD-{orderNumber}.
              </div>
            )}
          </div>

          <div className="pos-totals">
            <div className="pos-total-row">
              <span>Subtotal</span>
              <span>{fmtUsd(subtotal)}</span>
            </div>
            <div className="pos-total-row">
              <span>VAT / Sales Tax (10%)</span>
              <span>{fmtUsd(vat)}</span>
            </div>
            <div className="pos-total-row pos-discount">
              <span>Loyalty Discount ({loyaltyApplied ? '10% Member' : 'Disabled'})</span>
              <span>−{fmtUsd(discount)}</span>
            </div>
            <div className="pos-total-due">
              <span>Total Due</span>
              <div className="pos-due-right">
                <strong>{fmtUsd(totalDue)}</strong>
                <small>{fmtKhr(totalDue)}</small>
              </div>
            </div>
          </div>

          <div className="pos-tender-row">
            <span className="pos-tender-label">Quick Tender Cash:</span>
            <div className="pos-tender-pills">
              {[20, 30, 50, 100, 'exact'].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`pos-tender-pill ${tenderAmount === (amt === 'exact' ? totalDue.toFixed(2) : String(amt)) ? 'active' : ''}`}
                  onClick={() => handleQuickTender(amt)}
                >
                  {amt === 'exact' ? 'Exact' : `$${amt}`}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'cash' && tenderAmount !== '' && (
            <div className="pos-change-bar">
              Tendered: <strong>{fmtUsd(tenderedNum)}</strong> · Change Due: <strong>{fmtUsd(changeDue)}</strong>
            </div>
          )}

          <div className="pos-pay-methods">
            {PAYMENT_METHODS.map((pm) => (
              <button
                key={pm.id}
                type="button"
                className={`pos-pm-btn ${paymentMethod === pm.id ? 'active' : ''}`}
                onClick={() => setPaymentMethod(pm.id)}
              >
                {pm.label}
              </button>
            ))}
          </div>

          <div className="pos-primary-actions">
            <button type="button" className="pos-btn-pay" onClick={handlePayAndPrint}>
              ✓ PAY &amp; PRINT ({fmtUsd(totalDue)})
            </button>
            <button
              type="button"
              className="pos-btn-debt"
              disabled={orderItems.length === 0}
              onClick={() => setShowDebtModal(true)}
            >
              ▤ RECORD AS DEBT
            </button>
          </div>

          <div className="pos-util-actions">
            <button type="button" className="pos-util-btn" onClick={handleHoldOrder}>Hold Order</button>
            <button type="button" className="pos-util-btn" onClick={() => showBanner(`Sent KOT ticket for #ORD-${orderNumber} to barista printer.`)}>
              Kitchen Ticket
            </button>
            <button type="button" className="pos-util-btn" onClick={() => setShowNoteModal(true)}>
              Note / Discount
            </button>
            <button
              type="button"
              className="pos-util-btn danger"
              onClick={() => {
                if (orderItems.length === 0) return
                setOrderItems([])
                setOrderNote('')
                showBanner('Cleared current order.')
              }}
            >
              Void / Clear
            </button>
          </div>

          <div className="pos-shift-footer">
            Shift Sales: <strong>{fmtUsd(shiftSales)}</strong> · Today&apos;s Orders: <strong>{todayOrders}</strong>
          </div>
        </aside>
      </div>

      {/* Edit Order Line Modal */}
      {editingLine && (
        <div className="modal-backdrop" onClick={() => setEditingLine(null)}>
          <form
            className="modal pos-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              handleUpdateLine(editingLine)
            }}
          >
            <h3>Edit {editingLine.name}</h3>
            <div className="form-grid">
              <label>
                Quantity
                <input
                  type="number"
                  min="0"
                  value={editingLine.qty}
                  onChange={(e) => setEditingLine({ ...editingLine, qty: Math.max(0, Number(e.target.value) || 0) })}
                />
              </label>
              <label>
                Extra / Modifier ($)
                <input
                  type="number"
                  min="0"
                  step="0.25"
                  value={editingLine.extraPrice}
                  onChange={(e) => setEditingLine({ ...editingLine, extraPrice: Math.max(0, Number(e.target.value) || 0) })}
                />
              </label>
              <label className="full-width">
                Modifier / Note
                <input
                  value={editingLine.note}
                  onChange={(e) => setEditingLine({ ...editingLine, note: e.target.value })}
                  placeholder="Oat milk, 50% sweet, warmed..."
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleUpdateLine({ ...editingLine, qty: 0 })}
              >
                Remove
              </button>
              <button type="button" className="btn" onClick={() => setEditingLine(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Record As Debt Modal */}
      {showDebtModal && (
        <div className="modal-backdrop" onClick={() => setShowDebtModal(false)}>
          <form className="modal pos-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleRecordDebt}>
            <h3>Record #ORD-{orderNumber} as Debt</h3>
            <p className="muted">Amount to add to Debts ledger: <strong>{fmtUsd(totalDue)}</strong> ({fmtKhr(totalDue)})</p>
            <div className="form-grid" style={{ marginTop: 12 }}>
              <label>
                Customer Name
                <input required value={debtCustomer} onChange={(e) => setDebtCustomer(e.target.value)} />
              </label>
              <label>
                Phone Number
                <input value={debtPhone} onChange={(e) => setDebtPhone(e.target.value)} />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowDebtModal(false)}>Cancel</button>
              <button type="submit" className="btn pos-btn-debt" style={{ padding: '8px 16px' }}>Confirm Debt</button>
            </div>
          </form>
        </div>
      )}

      {/* Order Note / Discount Modal */}
      {showNoteModal && (
        <div className="modal-backdrop" onClick={() => setShowNoteModal(false)}>
          <div className="modal pos-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Order Note &amp; Discount</h3>
            <div className="form-grid">
              <label className="full-width">
                Kitchen / Cashier Note
                <textarea rows={3} value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="Less ice, separate bag..." />
              </label>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
              <input type="checkbox" checked={loyaltyApplied} onChange={(e) => setLoyaltyApplied(e.target.checked)} />
              Apply 10% Loyalty Member Discount
            </label>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setShowNoteModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Held Orders Modal */}
      {showHeldModal && (
        <div className="modal-backdrop" onClick={() => setShowHeldModal(false)}>
          <div className="modal pos-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Held / Live Orders ({heldOrders.length})</h3>
            {heldOrders.length === 0 ? (
              <p className="muted">No orders are currently on hold.</p>
            ) : (
              <div className="pos-held-list">
                {heldOrders.map((h) => (
                  <div className="pos-held-row" key={h.id}>
                    <div>
                      <strong>#{h.orderNumber} · {h.serviceType}</strong>
                      <div className="muted-sm">{h.tableLabel} · {h.items.length} line(s) · {fmtUsd(h.totalDue)} · {h.heldAt}</div>
                    </div>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => handleResumeHeld(h)}>
                      Resume
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowHeldModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Confirmation Modal */}
      {showReceiptModal && (
        <div className="modal-backdrop" onClick={() => setShowReceiptModal(null)}>
          <div className="modal pos-modal" onClick={(e) => e.stopPropagation()}>
            <h3>✓ Payment Complete — #{showReceiptModal.orderNumber}</h3>
            <p className="muted">
              {showReceiptModal.serviceType} · {showReceiptModal.tableLabel} · {showReceiptModal.paymentMethod.toUpperCase()}
            </p>
            <div className="pos-receipt-box">
              {showReceiptModal.items.map((l) => (
                <div className="pos-total-row" key={l.uid}>
                  <span>{l.qty}× {l.name}</span>
                  <span>{fmtUsd((l.basePrice + (l.extraPrice || 0)) * l.qty)}</span>
                </div>
              ))}
              <hr />
              <div className="pos-total-row"><strong>Total Paid</strong><strong>{fmtUsd(showReceiptModal.totalDue)} ({fmtKhr(showReceiptModal.totalDue)})</strong></div>
              <div className="pos-total-row"><span>Tendered / Change</span><span>{fmtUsd(showReceiptModal.tendered)} / {fmtUsd(showReceiptModal.changeDue)}</span></div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => window.print()}>Print Receipt</button>
              <button type="button" className="btn btn-primary" onClick={() => setShowReceiptModal(null)}>New Order</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
