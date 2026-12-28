import { useCallback, useEffect, useState } from 'react'
import { apiRequest, clearSession, getSession, loadStore, resetDemoData, saveSession } from './api.js'
import AccountingTab from './components/AccountingTab.jsx'
import AuditLogsPage from './components/AuditLogsPage.jsx'
import CashierPage from './components/CashierPage.jsx'
import DashboardPage from './components/DashboardPage.jsx'
import DebtsPage from './components/DebtsPage.jsx'
import ExpensesPage from './components/ExpensesPage.jsx'
import InferenceLabTab from './components/InferenceLabTab.jsx'
import ModulesPage from './components/ModulesPage.jsx'
import PermissionsPage from './components/PermissionsPage.jsx'
import ProductsTab from './components/ProductsTab.jsx'
import RolesPage from './components/RolesPage.jsx'
import RulesTab from './components/RulesTab.jsx'
import StockInventoryPage from './components/StockInventoryPage.jsx'
import SuppliersPage from './components/SuppliersPage.jsx'
import UsersPage from './components/UsersPage.jsx'

const NAV_GROUPS = [
  {
    title: 'DASHBOARD',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: './assets/nav-dashboard.svg', iconBg: '#e5f4fb' },
      { id: 'cashier', label: 'Cashier (POS)', glyph: '☕', glyphColor: '#b45309', iconBg: '#fef3c7' },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { id: 'inventory', label: 'Stock & Inventory', glyph: '📦', glyphColor: '#0f766e', iconBg: '#e3fff5' },
      { id: 'debts', label: 'Debts', icon: './assets/nav-debt.svg', iconBg: '#fff0ed' },
      { id: 'prices', label: 'Prices', icon: './assets/nav-price.svg', iconBg: '#e3fff5' },
      { id: 'expenses', label: 'Expenses', icon: './assets/nav-expense.svg', iconBg: '#e6f5fa' },
      { id: 'suppliers', label: 'Suppliers', icon: './assets/nav-supplier.svg', iconBg: '#e6f5fa' },
      { id: 'reports', label: 'Reports', icon: './assets/nav-reports.svg', iconBg: '#e6f5fa' },
    ],
  },
  {
    title: 'AI & POS',
    items: [
      { id: 'lab', label: 'AI Inference Lab', glyph: '✦', glyphColor: '#0284c7', iconBg: '#e5f4fb' },
      { id: 'rules', label: 'Rules', glyph: '⇄', glyphColor: '#0f766e', iconBg: '#e3fff5' },
    ],
  },
  {
    title: 'ACCESS CONTROL',
    items: [
      { id: 'users', label: 'Users', icon: './assets/nav-users.svg', iconBg: '#e6f5fa' },
      { id: 'roles', label: 'Roles', glyph: '♙', glyphColor: '#b297d9', iconBg: '#f1e9fc' },
      { id: 'permissions', label: 'Permissions', glyph: '⚿', glyphColor: '#9333ea', iconBg: '#f5ecff' },
      { id: 'modules', label: 'Modules', glyph: '▦', glyphColor: '#0369a1', iconBg: '#e6f5fa' },
      { id: 'audit', label: 'Audit Logs', glyph: '≡', glyphColor: '#475569', iconBg: '#f1f5f9' },
    ],
  },
]

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

export default function App() {
  const [session, setSession] = useState(() => getSession())
  const [activePage, setActivePage] = useState('dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [store, setStore] = useState(() => loadStore())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetVersion, setResetVersion] = useState(0)

  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const canWrite = useCallback(
    (perm) => {
      if (!session?.user) return false
      if (session.user.role === 'Admin') return true
      return session.user.permissions.includes(perm)
    },
    [session]
  )

  const refreshStore = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [productsData, rulesData] = await Promise.all([
        apiRequest('/Products'),
        apiRequest('/recommendation-rules'),
      ])
      const latest = loadStore()
      setStore({
        ...latest,
        products: productsData || [],
        rules: rulesData || [],
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (session) {
      refreshStore()
    }
  }, [session, refreshStore])

  async function handleLogin(e) {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      saveSession(data)
      setSession(getSession())
      setStore(loadStore())
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch {
      // Clear local session even if logout fails
    }
    clearSession()
    setSession(null)
  }

  async function handleResetDemo() {
    if (!window.confirm('Reset all pages back to default seeded demo data?')) return
    const seeded = resetDemoData()
    setStore(seeded)
    setResetVersion((v) => v + 1)
    await refreshStore()
  }

  function handleNavigate(pageId) {
    setActivePage(pageId)
    setMobileNavOpen(false)
  }

  if (!session) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="login-brand">
            <div className="login-logo">
              <img src="./assets/4047d9ba3de15912.svg" alt="Nine Café" />
            </div>
            <div className="brand-subtitle">MANAGEMENT SYSTEM</div>
          </div>
          <p className="login-copy login-intro">Sign in, to use the system</p>
          <h1>Sign In</h1>
          {loginError && <div className="alert alert-error" role="alert">{loginError}</div>}
          <label>
            Username
            <input name="username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={loggingIn}>
            {loggingIn ? 'Signing in...' : 'Sign In'}
          </button>
          <p className="login-copy">
            <span className="login-demo-caption">Static UI/UX demo (saved in browser):</span>
            <code>admin</code> / <code>Abcd1234%</code>
          </p>
        </form>
      </main>
    )
  }

  const currentNav = ALL_NAV_ITEMS.find((item) => item.id === activePage) || ALL_NAV_ITEMS[0]
  const unpaidDebtCount = (store.debts || []).filter((d) => d.status !== 'paid').length
  const outOfStockCount = (store.products || []).filter((p) => Number(p.stock) <= 0).length
  const alertCount = unpaidDebtCount + outOfStockCount

  return (
    <div className="shell">
      {mobileNavOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileNavOpen(false)} />
      )}

      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img src="./assets/logo.svg" alt="Nine Café Coffee & Bakery" className="sidebar-logo" />
          <div className="brand-subtitle">MANAGEMENT SYSTEM</div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-group-title">{group.title}</div>
              {group.items.map((item) => {
                const isActive = activePage === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <span
                      className="nav-icon-box"
                      style={{ background: isActive ? 'transparent' : item.iconBg }}
                    >
                      {item.icon ? (
                        <img src={item.icon} alt="" className="nav-icon-img" />
                      ) : (
                        <span className="nav-icon-glyph" style={{ color: isActive ? '#0788ca' : item.glyphColor }}>
                          {item.glyph}
                        </span>
                      )}
                    </span>
                    <span className="nav-item-label">{item.label}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>

      <div className={`main-area${activePage === 'dashboard' ? ' main-area-dashboard' : ''}`}>
        <header className="shell-topbar no-print">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-icon mobile-menu-btn"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
            >
              ☰
            </button>
            <span className="topbar-page-icon" style={{ background: currentNav.iconBg }}>
              {currentNav.icon ? (
                <img src={currentNav.icon} alt="" className="nav-icon-img" />
              ) : (
                <span className="nav-icon-glyph" style={{ color: currentNav.glyphColor }}>
                  {currentNav.glyph}
                </span>
              )}
            </span>
            <div>
              <h1 className="topbar-title">{currentNav.label}</h1>
            </div>
          </div>

          <div className="topbar-right">
            <span className="user-pill">
              Hello, <strong>{session.user.fullName}</strong> ({session.user.role})
            </span>
            <button
              type="button"
              className="notif-pill"
              title={`${unpaidDebtCount} unpaid/partial debts · ${outOfStockCount} out-of-stock products`}
              onClick={() => handleNavigate(unpaidDebtCount > 0 ? 'debts' : 'prices')}
            >
              🔔 <span>{alertCount}</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={handleResetDemo}>
              Reset Demo
            </button>
            <button type="button" className="btn btn-sm" onClick={refreshStore} disabled={loading}>
              {loading ? '...' : 'Refresh'}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className={`main-content${activePage === 'cashier' ? ' main-content-pos' : ''}`}>
          {error && <div className="alert alert-error">{error}</div>}

          {activePage === 'dashboard' && (
            <DashboardPage
              dailySales={store.dailySales}
              onStoreUpdate={setStore}
              onNavigate={handleNavigate}
            />
          )}
          {activePage === 'cashier' && (
            <CashierPage
              posMenu={store.posMenu}
              posMeta={store.posMeta}
              currentUser={session.user}
              onStoreUpdate={setStore}
              onNavigate={handleNavigate}
            />
          )}
          {activePage === 'inventory' && (
            <StockInventoryPage
              inventory={store.inventory}
              suppliers={store.suppliers}
              onStoreUpdate={setStore}
            />
          )}
          {activePage === 'debts' && (
            <DebtsPage debts={store.debts} onStoreUpdate={setStore} />
          )}
          {activePage === 'prices' && (
            <ProductsTab products={store.products} onRefresh={refreshStore} canWrite={canWrite} />
          )}
          {activePage === 'expenses' && (
            <ExpensesPage expenses={store.expenses} onStoreUpdate={setStore} />
          )}
          {activePage === 'suppliers' && (
            <SuppliersPage suppliers={store.suppliers} onStoreUpdate={setStore} />
          )}
          {activePage === 'reports' && (
            <AccountingTab key={resetVersion} canWrite={canWrite} />
          )}
          {activePage === 'lab' && <InferenceLabTab products={store.products} />}
          {activePage === 'rules' && (
            <RulesTab rules={store.rules} products={store.products} onRefresh={refreshStore} canWrite={canWrite} />
          )}
          {activePage === 'users' && (
            <UsersPage users={store.users} roles={store.roles} onStoreUpdate={setStore} />
          )}
          {activePage === 'roles' && (
            <RolesPage
              roles={store.roles}
              users={store.users}
              onNavigate={handleNavigate}
              onStoreUpdate={setStore}
            />
          )}
          {activePage === 'permissions' && (
            <PermissionsPage
              roles={store.roles}
              modules={store.modules}
              onStoreUpdate={setStore}
            />
          )}
          {activePage === 'modules' && (
            <ModulesPage modules={store.modules} onStoreUpdate={setStore} />
          )}
          {activePage === 'audit' && <AuditLogsPage auditLogs={store.auditLogs} />}
        </main>
      </div>
    </div>
  )
}
