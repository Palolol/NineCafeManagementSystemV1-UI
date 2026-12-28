import { useState } from 'react'
import { nextId, updateStoreSection } from '../api.js'
import { EXCHANGE_RATE, QUICK_PRICE_TIERS, todayIso } from '../mockData.js'

const TIER_LABELS = {
  4000: 'Iced Coffee (4,000 ៛)',
  5000: 'Milk Coffee (5,000 ៛)',
  6000: 'Signature Latte (6,000 ៛)',
  8000: 'Matcha / Frappe (8,000 ៛)',
  10000: 'Combo Drink + Pastry (10,000 ៛)',
}

function fmtKhr(val) {
  return Math.round(Number(val) || 0).toLocaleString('en-US')
}

function fmtUsdFromKhr(khr) {
  return `$${((Number(khr) || 0) / EXCHANGE_RATE).toFixed(2)}`
}

function shiftIsoDate(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + deltaDays)
  const pad2 = (n) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`
}

function formatDisplayDate(iso) {
  const [y, m, d] = iso.split('-')
  return `${m}/${d}/${y}`
}

export default function DashboardPage({ dailySales, onStoreUpdate, onNavigate }) {
  const [selectedDate, setSelectedDate] = useState(() => todayIso())
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [withdrawInput, setWithdrawInput] = useState('10000')
  const [customPrice, setCustomPrice] = useState('')

  const dayRecord = dailySales?.[selectedDate] || { items: [], withdrawalKhr: 0 }
  const items = [...dayRecord.items].sort((a, b) => a.priceKhr - b.priceKhr)

  const totalCups = items.reduce((s, row) => s + (Number(row.cups) || 0), 0)
  const totalIncomeKhr = items.reduce((s, row) => s + (Number(row.priceKhr) || 0) * (Number(row.cups) || 0), 0)
  const withdrawalKhr = Number(dayRecord.withdrawalKhr) || 0
  const netCashKhr = totalIncomeKhr - withdrawalKhr

  function mutateDay(updater, auditInfo) {
    const nextStore = updateStoreSection(
      'dailySales',
      (prev) => {
        const current = prev?.[selectedDate] || { items: [], withdrawalKhr: 0 }
        return {
          ...prev,
          [selectedDate]: updater(current),
        }
      },
      auditInfo
    )
    onStoreUpdate(nextStore)
  }

  function handleQuickAdd(priceKhr) {
    const tier = Number(priceKhr)
    if (!tier || tier <= 0) return
    mutateDay(
      (day) => {
        const existing = day.items.find((i) => Number(i.priceKhr) === tier)
        if (existing) {
          return {
            ...day,
            items: day.items.map((i) =>
              i.id === existing.id ? { ...i, cups: (Number(i.cups) || 0) + 1 } : i
            ),
          }
        }
        return {
          ...day,
          items: [
            ...day.items,
            {
              id: nextId(day.items),
              priceKhr: tier,
              cups: 1,
              label: TIER_LABELS[tier] || `Custom Cup (${fmtKhr(tier)} ៛)`,
            },
          ],
        }
      },
      {
        action: 'CREATE',
        module: 'Dashboard',
        target: `${fmtKhr(tier)} ៛`,
        detail: `Added 1 cup at ${fmtKhr(tier)} ៛ for ${formatDisplayDate(selectedDate)}.`,
      }
    )
  }

  function handleSetCups(rowId, nextCups) {
    const val = Math.max(0, Math.floor(Number(nextCups) || 0))
    mutateDay(
      (day) => ({
        ...day,
        items:
          val === 0
            ? day.items.filter((i) => i.id !== rowId)
            : day.items.map((i) => (i.id === rowId ? { ...i, cups: val } : i)),
      }),
      {
        action: 'UPDATE',
        module: 'Dashboard',
        target: `Row #${rowId}`,
        detail: `Updated cup count to ${val} for ${formatDisplayDate(selectedDate)}.`,
      }
    )
  }

  function handleDeleteRow(row) {
    mutateDay(
      (day) => ({
        ...day,
        items: day.items.filter((i) => i.id !== row.id),
      }),
      {
        action: 'DELETE',
        module: 'Dashboard',
        target: `${fmtKhr(row.priceKhr)} ៛`,
        detail: `Removed sales row (${row.cups} cups) on ${formatDisplayDate(selectedDate)}.`,
      }
    )
  }

  function handleSaveWithdrawal(e) {
    e.preventDefault()
    const amount = Math.max(0, Math.round(Number(withdrawInput) || 0))
    mutateDay(
      (day) => ({
        ...day,
        withdrawalKhr: amount,
      }),
      {
        action: 'UPDATE',
        module: 'Dashboard',
        target: `${fmtKhr(amount)} ៛`,
        detail: `Set daily withdrawal to ${fmtKhr(amount)} ៛ on ${formatDisplayDate(selectedDate)}.`,
      }
    )
    setShowWithdrawModal(false)
  }

  function handleAddCustomPrice(e) {
    e.preventDefault()
    const val = Math.round(Number(customPrice) || 0)
    if (val <= 0) return
    handleQuickAdd(val)
    setCustomPrice('')
  }

  return (
    <section className="page-stack">
      <div className="dashboard-date-card">
        <div className="date-switcher">
          <button
            type="button"
            className="btn-icon"
            aria-label="Previous day"
            onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
          >
            ‹
          </button>
          <input
            type="date"
            className="date-input"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
          />
          <button
            type="button"
            className="btn-icon"
            aria-label="Next day"
            onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
          >
            ›
          </button>
          <button
            type="button"
            className="btn btn-sm btn-soft-primary"
            onClick={() => setSelectedDate(todayIso())}
          >
            Today
          </button>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setWithdrawInput(String(withdrawalKhr || 10000))
            setShowWithdrawModal(true)
          }}
        >
          − Set Withdrawal ({fmtKhr(withdrawalKhr)} ៛)
        </button>
      </div>

      <div className="section-heading-row">
        <div>
          <h2>Sales for {formatDisplayDate(selectedDate)}</h2>
          <p className="muted-sm">
            Net cash in drawer: <strong>{fmtKhr(netCashKhr)} ៛</strong> ({fmtUsdFromKhr(netCashKhr)})
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('reports')}>
            View Reports →
          </button>
        </div>
      </div>

      <div className="hero-kpi-grid">
        <div className="hero-kpi hero-kpi-blue">
          <div className="hero-kpi-label">TOTAL CUPS SOLD</div>
          <div className="hero-kpi-value">{totalCups}</div>
          <div className="hero-kpi-sub">{items.length} price tier(s) today</div>
        </div>
        <div className="hero-kpi hero-kpi-green">
          <div className="hero-kpi-label">TOTAL INCOME</div>
          <div className="hero-kpi-value">{fmtKhr(totalIncomeKhr)}</div>
          <div className="hero-kpi-sub">៛ ({fmtUsdFromKhr(totalIncomeKhr)} USD)</div>
        </div>
        <div className="hero-kpi hero-kpi-coral">
          <div className="hero-kpi-label">TOTAL WITHDRAWAL</div>
          <div className="hero-kpi-value">{fmtKhr(withdrawalKhr)}</div>
          <div className="hero-kpi-sub">៛ ({fmtUsdFromKhr(withdrawalKhr)} USD)</div>
        </div>
      </div>

      <div className="panel">
        <div className="quick-add-wrap">
          <div>
            <div className="quick-add-label">QUICK ADD PRICES (1 CUP)</div>
            <div className="quick-add-row">
              {QUICK_PRICE_TIERS.map((price) => (
                <button
                  key={price}
                  type="button"
                  className="btn-price-pill"
                  onClick={() => handleQuickAdd(price)}
                >
                  {fmtKhr(price)}
                </button>
              ))}
            </div>
          </div>

          <form className="custom-price-form" onSubmit={handleAddCustomPrice}>
            <input
              type="number"
              min="500"
              step="500"
              placeholder="Custom ៛ (e.g. 7500)"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-primary">+ Add</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Daily Cup Sales Breakdown</h3>
            <p className="muted-sm">Use − / + to adjust quantities live. Changes save automatically in your browser.</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Price (៛)</th>
                <th>Item Label</th>
                <th>Cups Sold</th>
                <th>Total (៛ / $)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const rowTotal = (Number(row.priceKhr) || 0) * (Number(row.cups) || 0)
                return (
                  <tr key={row.id}>
                    <td><strong>{fmtKhr(row.priceKhr)}</strong></td>
                    <td>{row.label || TIER_LABELS[row.priceKhr] || 'Cafe Beverage'}</td>
                    <td>
                      <div className="stepper">
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => handleSetCups(row.id, (Number(row.cups) || 0) - 1)}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          className="stepper-input"
                          value={row.cups}
                          onChange={(e) => handleSetCups(row.id, e.target.value)}
                        />
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => handleSetCups(row.id, (Number(row.cups) || 0) + 1)}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td>
                      <strong className="text-primary">{fmtKhr(rowTotal)} ៛</strong>
                      <div className="muted-sm">{fmtUsdFromKhr(rowTotal)}</div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteRow(row)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                )
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-cell">
                    No sales recorded for {formatDisplayDate(selectedDate)}. Click a Quick Add Price button above to start!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showWithdrawModal && (
        <div className="modal-backdrop" onClick={() => setShowWithdrawModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveWithdrawal}>
            <h3>Daily Cash Withdrawal</h3>
            <p className="muted">Record cash withdrawn from drawer on {formatDisplayDate(selectedDate)}.</p>
            <div className="form-grid" style={{ marginTop: 12 }}>
              <label className="full-width">
                Withdrawal Amount (KHR ៛)
                <input
                  type="number"
                  min="0"
                  step="500"
                  required
                  value={withdrawInput}
                  onChange={(e) => setWithdrawInput(e.target.value)}
                />
                <span className="muted-sm">≈ {fmtUsdFromKhr(withdrawInput)} USD</span>
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowWithdrawModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Withdrawal</button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
