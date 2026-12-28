import { useCallback, useEffect, useState } from 'react'
import { apiRequest, buildAccountingCsv } from '../api.js'

const RATE = 4000

const TYPE_META = {
  income: { label: 'ចំណូល (Income)', badge: 'badge-ok' },
  expense: { label: 'ចំណាយ (Expense)', badge: 'badge-warn' },
  withdrawal: { label: 'ដកប្រាក់ (Withdrawal)', badge: 'badge-info' },
}

const PAY_META = {
  cash: 'សាច់ប្រាក់ (Cash)',
  aba_khqr: 'ABA KHQR',
  card: 'កាត (Card)',
  bank: 'ធនាគារ (Bank)',
}

const CATEGORY_SUGGESTIONS = [
  'Coffee Sales',
  'Bakery Sales',
  'Tea & Add-ons',
  'Ingredients',
  'Milk & Ice',
  'Utilities',
  'Salary',
  'Rent',
  'Owner Withdrawal',
  'Other',
]

function fmtUsd(val) {
  const n = Number(val || 0)
  const sign = n < 0 ? '-' : ''
  return `${sign}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtKhr(val) {
  const n = Math.round(Number(val || 0))
  const sign = n < 0 ? '-' : ''
  return `${sign}${Math.abs(n).toLocaleString('en-US')} ៛`
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function createEmptyForm(year, month) {
  const refPrefix = `ACC-${year}${String(month).padStart(2, '0')}-`
  const suffix = String(Math.floor(100 + Math.random() * 899))
  return {
    referenceCode: refPrefix + suffix,
    entryDate: todayIso(),
    entryType: 'income',
    category: 'Coffee Sales',
    description: '',
    amountUsd: '',
    paymentMethod: 'aba_khqr',
    note: '',
  }
}

export default function AccountingTab({ canWrite }) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [entries, setEntries] = useState([])
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(() => createEmptyForm(now.getFullYear(), now.getMonth() + 1))
  const [saving, setSaving] = useState(false)

  const loadAccounting = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [entriesData, reportData] = await Promise.all([
        apiRequest(`/accounting?year=${year}&month=${month}`),
        apiRequest(`/accounting/report?year=${year}&month=${month}`),
      ])
      setEntries(entriesData || [])
      setReport(reportData || null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => {
    loadAccounting()
  }, [loadAccounting])

  const filteredEntries = entries.filter((e) => {
    const matchesType = !typeFilter || e.entryType === typeFilter
    const term = search.trim().toLowerCase()
    const matchesSearch =
      !term ||
      e.referenceCode.toLowerCase().includes(term) ||
      e.category.toLowerCase().includes(term) ||
      e.description.toLowerCase().includes(term) ||
      (e.note || '').toLowerCase().includes(term)
    return matchesType && matchesSearch
  })

  function openCreate() {
    setEditingId(null)
    setForm(createEmptyForm(year, month))
    setError('')
    setShowForm(true)
  }

  function openEdit(entry) {
    setEditingId(entry.id)
    setForm({
      referenceCode: entry.referenceCode,
      entryDate: String(entry.entryDate).slice(0, 10),
      entryType: entry.entryType,
      category: entry.category,
      description: entry.description,
      amountUsd: String(entry.amountUsd),
      paymentMethod: entry.paymentMethod,
      note: entry.note || '',
    })
    setError('')
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    const payload = {
      referenceCode: form.referenceCode.trim().toUpperCase(),
      entryDate: form.entryDate,
      entryType: form.entryType,
      category: form.category.trim(),
      description: form.description.trim(),
      amountUsd: Number(form.amountUsd),
      paymentMethod: form.paymentMethod,
      note: form.note.trim() || null,
    }
    try {
      if (editingId == null) {
        await apiRequest('/accounting', { method: 'POST', body: JSON.stringify(payload) })
      } else {
        await apiRequest(`/accounting/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) })
      }
      setShowForm(false)
      await loadAccounting()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(entry) {
    if (!window.confirm(`លុបប្រតិបត្តិការ ${entry.referenceCode}? (Delete entry?)`)) return
    setError('')
    try {
      await apiRequest(`/accounting/${entry.id}`, { method: 'DELETE' })
      await loadAccounting()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleExportCsv() {
    setError('')
    try {
      const { content, fileName } = buildAccountingCsv(year, month)
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message)
    }
  }

  const maxDaily = report?.dailyBreakdown?.reduce(
    (m, d) => Math.max(m, Number(d.incomeUsd), Number(d.expenseUsd), Number(d.withdrawalUsd)),
    0
  ) || 1

  const monthNames = [
    'January / មករា', 'February / កុម្ភៈ', 'March / មីនា', 'April / មេសា',
    'May / ឧសភា', 'June / មិថុនា', 'July / កក្កដា', 'August / សីហា',
    'September / កញ្ញា', 'October / តុលា', 'November / វិច្ឆិកា', 'December / ធ្នូ',
  ]

  return (
    <section className="accounting-wrap">
      <div className="print-header">
        <h2>NineCafe Management System</h2>
        <h3>របាយការណ៍គណនេយ្យ និងចំណេញខាត (Profit &amp; Loss Financial Report)</h3>
        <p>ខែ / Month: {monthNames[month - 1]} {year} · អត្រាប្តូរប្រាក់ / Exchange Rate: 1 USD = 4,000 KHR</p>
      </div>

      <div className="panel no-print">
        <div className="panel-header">
          <div>
            <h2>របាយការណ៍គណនេយ្យ និងចំណេញខាត (Accounting &amp; Financial Report)</h2>
            <p className="muted">
              Dual-currency Cambodian cafe ledger · <code>1 USD = 4,000 KHR (៛)</code>
            </p>
          </div>
          <div className="actions">
            <button className="btn btn-sm" onClick={handleExportCsv}>Export CSV</button>
            <button className="btn btn-sm" onClick={() => window.print()}>Print Report / បោះពុម្ព</button>
            {canWrite('accounting.create') && (
              <button className="btn btn-primary btn-sm" onClick={openCreate}>+ Add Entry</button>
            )}
          </div>
        </div>

        <div className="toolbar">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {monthNames.map((label, idx) => (
              <option key={idx + 1} value={idx + 1}>{label}</option>
            ))}
          </select>
          <input
            type="number"
            min="2000"
            max="2100"
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || now.getFullYear())}
            style={{ width: 96 }}
          />
          <button className="btn btn-sm" onClick={loadAccounting} disabled={loading}>
            {loading ? 'Loading...' : 'Apply'}
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
      </div>

      {report && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card kpi-income">
              <div className="kpi-label">ចំណូលសរុប (Total Income)</div>
              <div className="kpi-value">{fmtUsd(report.totalIncomeUsd)}</div>
              <div className="kpi-sub">{fmtKhr(report.totalIncomeKhr)}</div>
            </div>
            <div className="kpi-card kpi-expense">
              <div className="kpi-label">ចំណាយសរុប (Total Expense)</div>
              <div className="kpi-value">{fmtUsd(report.totalExpenseUsd)}</div>
              <div className="kpi-sub">{fmtKhr(report.totalExpenseKhr)}</div>
            </div>
            <div className={`kpi-card ${report.netProfitUsd >= 0 ? 'kpi-income' : 'kpi-expense'}`}>
              <div className="kpi-label">ប្រាក់ចំណេញសុទ្ធ (Net Profit)</div>
              <div className="kpi-value">{fmtUsd(report.netProfitUsd)}</div>
              <div className="kpi-sub">
                {fmtKhr(report.netProfitKhr)} · Margin {report.profitMarginPercent}%
              </div>
            </div>
            <div className="kpi-card kpi-info">
              <div className="kpi-label">ដកប្រាក់ (Owner Withdrawals)</div>
              <div className="kpi-value">{fmtUsd(report.totalWithdrawalUsd)}</div>
              <div className="kpi-sub">{fmtKhr(report.totalWithdrawalKhr)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">សមតុល្យសាច់ប្រាក់ (Net Cash)</div>
              <div className="kpi-value">{fmtUsd(report.netCashBalanceUsd)}</div>
              <div className="kpi-sub">{fmtKhr(report.netCashBalanceKhr)}</div>
            </div>
          </div>

          {report.dailyBreakdown.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>ចំណូល ធៀបនឹង ចំណាយប្រចាំថ្ងៃ (Daily Income vs Expense)</h2>
                  <p className="muted-sm">
                    <span className="legend-dot dot-income" /> Income &nbsp;&nbsp;
                    <span className="legend-dot dot-expense" /> Expense &nbsp;&nbsp;
                    <span className="legend-dot dot-withdraw" /> Withdrawal
                  </p>
                </div>
              </div>
              <div className="bar-chart">
                {report.dailyBreakdown.map((d) => (
                  <div className="bar-col" key={d.day} title={`Day ${d.day}: Income ${fmtUsd(d.incomeUsd)}, Expense ${fmtUsd(d.expenseUsd)}, Withdrawal ${fmtUsd(d.withdrawalUsd)}`}>
                    <div className="bar-group">
                      <div className="bar bar-income" style={{ height: `${Math.max(2, (Number(d.incomeUsd) / maxDaily) * 100)}%` }} />
                      <div className="bar bar-expense" style={{ height: `${Math.max(2, (Number(d.expenseUsd) / maxDaily) * 100)}%` }} />
                      {Number(d.withdrawalUsd) > 0 && (
                        <div className="bar bar-withdraw" style={{ height: `${Math.max(2, (Number(d.withdrawalUsd) / maxDaily) * 100)}%` }} />
                      )}
                    </div>
                    <span className="bar-label">D{d.day}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="split-grid">
            <div className="panel">
              <h3>សង្ខេបតាមប្រភេទ (Category Breakdown)</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ប្រភេទ (Type)</th>
                      <th>Category</th>
                      <th>ចំនួន</th>
                      <th>USD ($)</th>
                      <th>KHR (៛)</th>
                      <th>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.categoryBreakdown.map((c, idx) => (
                      <tr key={idx}>
                        <td><span className={`badge ${TYPE_META[c.entryType]?.badge || 'badge-muted'}`}>{c.entryType}</span></td>
                        <td>{c.category}</td>
                        <td>{c.count}</td>
                        <td>{fmtUsd(c.totalUsd)}</td>
                        <td>{fmtKhr(c.totalKhr)}</td>
                        <td>{c.sharePercent}%</td>
                      </tr>
                    ))}
                    {report.categoryBreakdown.length === 0 && (
                      <tr><td colSpan={6} className="empty-cell">No entries for this period.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <h3>តាមវិធីសាស្ត្រទូទាត់ (Payment Methods)</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Method</th>
                      <th>Income</th>
                      <th>Expense</th>
                      <th>Withdrawal</th>
                      <th>Net (USD / KHR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.paymentMethodBreakdown.map((p) => (
                      <tr key={p.paymentMethod}>
                        <td><strong>{PAY_META[p.paymentMethod] || p.paymentMethod}</strong></td>
                        <td>{fmtUsd(p.incomeUsd)}</td>
                        <td>{fmtUsd(p.expenseUsd)}</td>
                        <td>{fmtUsd(p.withdrawalUsd)}</td>
                        <td>
                          <div>{fmtUsd(p.netUsd)}</div>
                          <div className="muted-sm">{fmtKhr(p.netKhr)}</div>
                        </td>
                      </tr>
                    ))}
                    {report.paymentMethodBreakdown.length === 0 && (
                      <tr><td colSpan={5} className="empty-cell">No payment data for this period.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>សៀវភៅបញ្ជីគណនេយ្យទូទៅ (General Ledger — {filteredEntries.length} entries)</h3>
          </div>
        </div>
        <div className="toolbar no-print">
          <input
            type="search"
            placeholder="Search reference, category, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types / ទាំងអស់</option>
            <option value="income">Income / ចំណូល</option>
            <option value="expense">Expense / ចំណាយ</option>
            <option value="withdrawal">Withdrawal / ដកប្រាក់</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ref</th>
                <th>កាលបរិច្ឆេទ (Date)</th>
                <th>ប្រភេទ</th>
                <th>Category</th>
                <th>បរិយាយ (Description)</th>
                <th>Payment</th>
                <th>USD ($)</th>
                <th>KHR (៛)</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((e) => (
                <tr key={e.id}>
                  <td><code>{e.referenceCode}</code></td>
                  <td>{String(e.entryDate).slice(0, 10)}</td>
                  <td><span className={`badge ${TYPE_META[e.entryType]?.badge || 'badge-muted'}`}>{TYPE_META[e.entryType]?.label || e.entryType}</span></td>
                  <td>{e.category}</td>
                  <td>
                    <div>{e.description}</div>
                    {e.note && <div className="muted-sm">{e.note}</div>}
                  </td>
                  <td>{PAY_META[e.paymentMethod] || e.paymentMethod}</td>
                  <td><strong>{fmtUsd(e.amountUsd)}</strong></td>
                  <td>{fmtKhr(e.amountKhr)}</td>
                  <td className="actions no-print">
                    {canWrite('accounting.update') && (
                      <button className="btn btn-sm" onClick={() => openEdit(e)}>Edit</button>
                    )}
                    {canWrite('accounting.delete') && (
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(e)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr><td colSpan={9} className="empty-cell">No accounting entries found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="signature-row print-only">
        <div>
          <p><strong>រៀបចំដោយ (Prepared By)</strong></p>
          <div className="sig-line" />
          <p className="muted-sm">ហត្ថលេខា និងឈ្មោះ</p>
        </div>
        <div>
          <p><strong>ត្រួតពិនិត្យដោយ (Checked By)</strong></p>
          <div className="sig-line" />
          <p className="muted-sm">ហត្ថលេខា និងឈ្មោះ</p>
        </div>
        <div>
          <p><strong>អនុម័តដោយ (Approved By)</strong></p>
          <div className="sig-line" />
          <p className="muted-sm">ហត្ថលេខា និងឈ្មោះ</p>
        </div>
      </div>

      {showForm && (
        <div className="modal-backdrop no-print" onClick={() => setShowForm(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
            <h3>{editingId == null ? 'បន្ថែមប្រតិបត្តិការ (Add Entry)' : 'កែប្រែប្រតិបត្តិការ (Edit Entry)'}</h3>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-grid">
              <label>
                Reference Code
                <input
                  required
                  value={form.referenceCode}
                  onChange={(e) => setForm({ ...form, referenceCode: e.target.value })}
                />
              </label>
              <label>
                Entry Date
                <input
                  type="date"
                  required
                  value={form.entryDate}
                  onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
                />
              </label>
              <label>
                Type (ប្រភេទ)
                <select value={form.entryType} onChange={(e) => setForm({ ...form, entryType: e.target.value })}>
                  <option value="income">income — ចំណូល</option>
                  <option value="expense">expense — ចំណាយ</option>
                  <option value="withdrawal">withdrawal — ដកប្រាក់</option>
                </select>
              </label>
              <label>
                Category
                <input
                  list="acc-categories"
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
                <datalist id="acc-categories">
                  {CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
                </datalist>
              </label>
              <label>
                Amount USD ($)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.amountUsd}
                  onChange={(e) => setForm({ ...form, amountUsd: e.target.value })}
                />
                <span className="muted-sm">≈ {fmtKhr((Number(form.amountUsd) || 0) * RATE)}</span>
              </label>
              <label>
                Payment Method
                <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                  <option value="aba_khqr">ABA KHQR</option>
                  <option value="cash">Cash / សាច់ប្រាក់</option>
                  <option value="card">Card / កាត</option>
                  <option value="bank">Bank / ធនាគារ</option>
                </select>
              </label>
              <label className="full-width">
                Description (បរិយាយ)
                <input
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Daily coffee sales..."
                />
              </label>
              <label className="full-width">
                Note (កំណត់ចំណាំ)
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Optional Khmer/English note..."
                />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
