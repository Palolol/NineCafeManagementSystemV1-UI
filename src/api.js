import {
  DEMO_USER,
  EXCHANGE_RATE,
  createSeedAccountingEntries,
  createSeedAuditLogs,
  createSeedDailySales,
  createSeedDebts,
  createSeedExpenses,
  createSeedInventory,
  createSeedModules,
  createSeedPosMenu,
  createSeedPosMeta,
  createSeedProducts,
  createSeedRoles,
  createSeedRules,
  createSeedSuppliers,
  createSeedUsers,
} from './mockData.js'

const TOKEN_KEY = 'ninecafe_ui_token'
const USER_KEY = 'ninecafe_ui_user'
const STORE_KEY = 'ninecafe_ui_store_v3'

function createHttpError(message, status = 400) {
  const err = new Error(message)
  err.status = status
  return err
}

function createInitialStore() {
  return {
    products: createSeedProducts(),
    rules: createSeedRules(),
    accounting: createSeedAccountingEntries(),
    dailySales: createSeedDailySales(),
    debts: createSeedDebts(),
    expenses: createSeedExpenses(),
    suppliers: createSeedSuppliers(),
    users: createSeedUsers(),
    modules: createSeedModules(),
    roles: createSeedRoles(),
    auditLogs: createSeedAuditLogs(),
    posMenu: createSeedPosMenu(),
    inventory: createSeedInventory(),
    posMeta: createSeedPosMeta(),
  }
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) {
      const seeded = createInitialStore()
      saveStore(seeded)
      return seeded
    }
    const parsed = JSON.parse(raw)
    const defaults = createInitialStore()
    return {
      ...defaults,
      ...parsed,
    }
  } catch {
    return createInitialStore()
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function resetDemoData() {
  const seeded = createInitialStore()
  seeded.auditLogs.unshift({
    id: nextId(seeded.auditLogs),
    timestamp: new Date().toISOString(),
    actor: getSession()?.user?.username || 'admin',
    action: 'UPDATE',
    module: 'System',
    target: 'Demo Store',
    detail: 'Reset all demo data back to initial seeded records.',
  })
  saveStore(seeded)
  return seeded
}

export function recordAudit(action, module, target, detail) {
  const store = loadStore()
  const entry = {
    id: nextId(store.auditLogs),
    timestamp: new Date().toISOString(),
    actor: getSession()?.user?.username || 'admin',
    action: String(action || 'UPDATE').toUpperCase(),
    module,
    target,
    detail,
  }
  store.auditLogs = [entry, ...store.auditLogs].slice(0, 120)
  saveStore(store)
  return entry
}

export function updateStoreSection(key, updater, auditInfo) {
  const store = loadStore()
  const nextValue = typeof updater === 'function' ? updater(store[key]) : updater
  store[key] = nextValue
  if (auditInfo) {
    store.auditLogs = [
      {
        id: nextId(store.auditLogs),
        timestamp: new Date().toISOString(),
        actor: getSession()?.user?.username || 'admin',
        action: String(auditInfo.action || 'UPDATE').toUpperCase(),
        module: auditInfo.module,
        target: auditInfo.target,
        detail: auditInfo.detail,
      },
      ...store.auditLogs,
    ].slice(0, 120)
  }
  saveStore(store)
  return store
}

export function getSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const userRaw = localStorage.getItem(USER_KEY)
    if (!token || !userRaw) return null
    return { token, user: JSON.parse(userRaw) }
  } catch {
    return null
  }
}

export function saveSession(authResponse) {
  localStorage.setItem(TOKEN_KEY, authResponse.token)
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({
      userId: authResponse.userId,
      username: authResponse.username,
      fullName: authResponse.fullName,
      role: authResponse.role,
      permissions: authResponse.permissions || [],
    })
  )
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function nextId(items) {
  return (items || []).reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1
}

function normalizeSkus(skus) {
  if (!Array.isArray(skus)) return []
  const seen = new Set()
  const result = []
  for (const raw of skus) {
    const sku = String(raw || '').trim().toUpperCase()
    if (!sku || seen.has(sku)) continue
    seen.add(sku)
    result.push(sku)
  }
  return result
}

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

function enrichRule(rule, productMap) {
  const trigger = productMap.get(rule.triggerSku.toUpperCase())
  const target = productMap.get(rule.targetSku.toUpperCase())
  return {
    ...rule,
    triggerProductName: trigger?.name || '',
    targetProductName: target?.name || '',
    targetPrice: target?.price ?? 0,
    targetStock: target?.stock ?? 0,
    targetStatus: target?.status || '',
    _triggerProduct: trigger || null,
    _targetProduct: target || null,
  }
}

function stripRuleInternal(rule) {
  const { _triggerProduct, _targetProduct, targetPrice, ...rest } = rule
  void _triggerProduct
  void _targetProduct
  void targetPrice
  return rest
}

function getFilterReason(rule, excludedSet) {
  if (String(rule.status).toLowerCase() !== 'active') {
    return `Rule status is '${rule.status}' (must be active).`
  }
  if (!rule._targetProduct) {
    return `Target product '${rule.targetSku}' does not exist.`
  }
  if (String(rule._targetProduct.status).toLowerCase() !== 'active') {
    return `Target product '${rule.targetSku}' status is '${rule._targetProduct.status}' (must be active).`
  }
  if (Number(rule._targetProduct.stock) <= 0) {
    return `Target product '${rule.targetSku}' is out of stock (stock = ${rule._targetProduct.stock}).`
  }
  if (excludedSet.has(rule.targetSku.toUpperCase())) {
    return `Target product '${rule.targetSku}' is already in cart / working memory.`
  }
  return null
}

function sortRulesByPriority(rules) {
  return [...rules].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority
    return a.id - b.id
  })
}

function buildProductMap(products) {
  const map = new Map()
  for (const p of products) {
    map.set(p.sku.toUpperCase(), p)
  }
  return map
}

function evaluateSingleLevel(store, payload) {
  const initialFacts = normalizeSkus(payload?.cartSkus)
  const cartSet = new Set(initialFacts)
  const response = {
    mode: 'single-level',
    initialFacts,
    abstained: false,
    explanation: '',
    recommendation: null,
    rankedCandidates: [],
    trace: [],
  }

  if (initialFacts.length === 0) {
    response.abstained = true
    response.explanation = 'Cart is empty. Abstaining from making a recommendation.'
    return response
  }

  const productMap = buildProductMap(store.products)
  const rules = sortRulesByPriority(store.rules)
    .map((r) => enrichRule(r, productMap))
    .filter((r) => cartSet.has(r.triggerSku.toUpperCase()))

  for (const rule of rules) {
    const filterReason = getFilterReason(rule, cartSet)
    if (filterReason) {
      response.trace.push({
        ruleId: rule.id,
        ruleCode: rule.ruleCode,
        triggerSku: rule.triggerSku,
        targetSku: rule.targetSku,
        priority: rule.priority,
        outcome: 'filtered',
        detail: filterReason,
      })
      continue
    }

    response.rankedCandidates.push({
      ruleId: rule.id,
      ruleCode: rule.ruleCode,
      triggerSku: rule.triggerSku,
      triggerProductName: rule.triggerProductName,
      targetSku: rule.targetSku,
      targetProductName: rule.targetProductName,
      targetPrice: rule.targetPrice,
      targetStock: rule.targetStock,
      priority: rule.priority,
      reason: rule.reason,
    })
  }

  if (response.rankedCandidates.length === 0) {
    response.abstained = true
    response.explanation =
      'No active recommendation rule satisfied all constraints (active rule, active target, stock > 0, not in cart). Abstaining.'
    return response
  }

  const winner = response.rankedCandidates[0]
  response.recommendation = winner
  response.abstained = false
  response.explanation = `Selected rule ${winner.ruleCode} (Priority ${winner.priority}): ${winner.triggerSku} -> ${winner.targetSku} (${winner.targetProductName}).`

  response.rankedCandidates.forEach((candidate, i) => {
    response.trace.push({
      ruleId: candidate.ruleId,
      ruleCode: candidate.ruleCode,
      triggerSku: candidate.triggerSku,
      targetSku: candidate.targetSku,
      priority: candidate.priority,
      outcome: i === 0 ? 'selected' : 'candidate',
      detail:
        i === 0
          ? `Winner by conflict resolution (Priority=${candidate.priority}, RuleId=${candidate.ruleId}).`
          : `Valid alternative ranked #${i + 1} (Priority=${candidate.priority}, RuleId=${candidate.ruleId}).`,
    })
  })

  return response
}

function runForwardChain(store, payload) {
  const initialFacts = normalizeSkus(payload?.cartSkus)
  const rawDepth = Number(payload?.maxDepth)
  const maxDepth = Math.min(10, Math.max(1, !rawDepth || rawDepth <= 0 ? 5 : Math.floor(rawDepth)))

  const response = {
    mode: 'forward-chaining',
    maxDepth,
    initialFacts,
    finalWorkingMemory: [],
    firingSteps: [],
    skippedRules: [],
    abstained: false,
    explanation: '',
  }

  if (initialFacts.length === 0) {
    response.abstained = true
    response.explanation = 'Cart is empty. No initial facts available for forward chaining.'
    return response
  }

  const productMap = buildProductMap(store.products)
  const allRules = sortRulesByPriority(store.rules).map((r) => enrichRule(r, productMap))

  const workingMemory = new Set(initialFacts)
  const orderedMemory = [...initialFacts]
  const firedRuleIds = new Set()
  const loggedSkippedIds = new Set()
  let stepCounter = 0

  for (let depth = 1; depth <= maxDepth; depth++) {
    const newlyDerivedAtDepth = new Set()
    const derivedWinnerByTarget = new Map()

    const matchingRules = allRules.filter(
      (r) => workingMemory.has(r.triggerSku.toUpperCase()) && !firedRuleIds.has(r.id)
    )

    for (const rule of matchingRules) {
      const targetKey = rule.targetSku.toUpperCase()
      if (derivedWinnerByTarget.has(targetKey)) {
        if (!loggedSkippedIds.has(rule.id)) {
          loggedSkippedIds.add(rule.id)
          response.skippedRules.push({
            ruleId: rule.id,
            ruleCode: rule.ruleCode,
            triggerSku: rule.triggerSku,
            targetSku: rule.targetSku,
            priority: rule.priority,
            outcome: 'skipped',
            detail: `Target '${rule.targetSku}' already derived at depth ${depth} by higher-priority rule ${derivedWinnerByTarget.get(targetKey)}.`,
          })
        }
        continue
      }

      const filterReason = getFilterReason(rule, workingMemory)
      if (filterReason) {
        if (!loggedSkippedIds.has(rule.id)) {
          loggedSkippedIds.add(rule.id)
          response.skippedRules.push({
            ruleId: rule.id,
            ruleCode: rule.ruleCode,
            triggerSku: rule.triggerSku,
            targetSku: rule.targetSku,
            priority: rule.priority,
            outcome: 'filtered',
            detail: filterReason,
          })
        }
        continue
      }

      firedRuleIds.add(rule.id)
      newlyDerivedAtDepth.add(targetKey)
      derivedWinnerByTarget.set(targetKey, rule.ruleCode)
      stepCounter++

      response.firingSteps.push({
        step: stepCounter,
        depth,
        ruleId: rule.id,
        ruleCode: rule.ruleCode,
        triggerSku: rule.triggerSku,
        triggerProductName: rule.triggerProductName,
        targetSku: rule.targetSku,
        targetProductName: rule.targetProductName,
        targetPrice: rule.targetPrice,
        targetStock: rule.targetStock,
        priority: rule.priority,
        reason: rule.reason,
      })
    }

    if (newlyDerivedAtDepth.size === 0) break

    for (const sku of newlyDerivedAtDepth) {
      workingMemory.add(sku)
      orderedMemory.push(sku)
    }
  }

  response.finalWorkingMemory = orderedMemory

  if (response.firingSteps.length === 0) {
    response.abstained = true
    response.explanation =
      'Forward chaining derived no new recommendations from the current cart facts. Abstaining.'
  } else {
    const reachedDepth = Math.max(...response.firingSteps.map((s) => s.depth))
    response.abstained = false
    response.explanation = `Forward chaining fired ${response.firingSteps.length} rule(s) across ${reachedDepth} hop(s), expanding working memory from ${initialFacts.length} to ${orderedMemory.length} fact(s).`
  }

  return response
}

function runBackwardChain(store, payload) {
  const initialFacts = normalizeSkus(payload?.cartSkus)
  const cartSet = new Set(initialFacts)
  const goalSku = String(payload?.goalSku || '').trim().toUpperCase()
  const rawDepth = Number(payload?.maxDepth)
  const maxDepth = Math.min(10, Math.max(1, !rawDepth || rawDepth <= 0 ? 5 : Math.floor(rawDepth)))

  const response = {
    mode: 'backward-chaining',
    maxDepth,
    initialFacts,
    goalSku,
    goalProductName: '',
    isProven: false,
    alreadyInCart: false,
    abstained: false,
    explanation: '',
    proofChain: [],
    trace: [],
  }

  if (!goalSku) {
    response.abstained = true
    response.explanation = 'Goal SKU is required for backward chaining.'
    return response
  }

  const productMap = buildProductMap(store.products)
  const goalProduct = productMap.get(goalSku)
  if (!goalProduct) {
    response.abstained = true
    response.explanation = `Goal SKU '${goalSku}' does not exist in Products.`
    response.trace.push({
      depth: 0,
      goalSku,
      status: 'filtered',
      message: `Goal SKU '${goalSku}' was not found.`,
    })
    return response
  }

  response.goalProductName = goalProduct.name

  if (cartSet.has(goalSku)) {
    response.isProven = true
    response.alreadyInCart = true
    response.abstained = false
    response.explanation = `Goal '${goalSku}' (${goalProduct.name}) is already present in the cart as a base fact.`
    response.trace.push({
      depth: 0,
      goalSku,
      status: 'base-fact',
      message: `Goal '${goalSku}' is already in the cart.`,
    })
    return response
  }

  if (String(goalProduct.status).toLowerCase() !== 'active') {
    response.abstained = true
    response.explanation = `Cannot recommend goal '${goalSku}' (${goalProduct.name}) because the product is inactive.`
    response.trace.push({
      depth: 0,
      goalSku,
      status: 'filtered',
      message: `Goal product '${goalSku}' has status '${goalProduct.status}' (must be active).`,
    })
    return response
  }

  if (Number(goalProduct.stock) <= 0) {
    response.abstained = true
    response.explanation = `Cannot recommend goal '${goalSku}' (${goalProduct.name}) because it is out of stock (stock = ${goalProduct.stock}).`
    response.trace.push({
      depth: 0,
      goalSku,
      status: 'filtered',
      message: `Goal product '${goalSku}' is out of stock (stock = ${goalProduct.stock}).`,
    })
    return response
  }

  const rulesByTarget = new Map()
  for (const rule of sortRulesByPriority(store.rules).map((r) => enrichRule(r, productMap))) {
    const key = rule.targetSku.toUpperCase()
    if (!rulesByTarget.has(key)) rulesByTarget.set(key, [])
    rulesByTarget.get(key).push(rule)
  }

  const visiting = new Set()

  function proveGoal(currentGoal, depth) {
    const key = currentGoal.toUpperCase()
    if (cartSet.has(key)) {
      response.trace.push({
        depth,
        goalSku: key,
        status: 'base-fact',
        message: `Base fact found in cart: '${key}'.`,
      })
      return { proven: true, steps: [] }
    }

    if (depth >= maxDepth) {
      response.trace.push({
        depth,
        goalSku: key,
        status: 'max-depth',
        message: `Reached maximum search depth (${maxDepth}) while checking '${key}'.`,
      })
      return { proven: false, steps: [] }
    }

    if (visiting.has(key)) {
      response.trace.push({
        depth,
        goalSku: key,
        status: 'cycle',
        message: `Cycle detected at '${key}'. Skipping branch.`,
      })
      return { proven: false, steps: [] }
    }

    visiting.add(key)
    const candidateRules = rulesByTarget.get(key) || []
    if (candidateRules.length === 0) {
      visiting.delete(key)
      response.trace.push({
        depth,
        goalSku: key,
        status: 'dead-end',
        message: `No rules conclude '${key}'.`,
      })
      return { proven: false, steps: [] }
    }

    for (const rule of candidateRules) {
      if (String(rule.status).toLowerCase() !== 'active') {
        response.trace.push({
          depth,
          goalSku: key,
          ruleCode: rule.ruleCode,
          status: 'filtered',
          message: `Rule ${rule.ruleCode} is inactive.`,
        })
        continue
      }

      if (depth > 0 && rule._targetProduct) {
        if (String(rule._targetProduct.status).toLowerCase() !== 'active') {
          response.trace.push({
            depth,
            goalSku: key,
            ruleCode: rule.ruleCode,
            status: 'filtered',
            message: `Intermediate product '${rule.targetSku}' is inactive.`,
          })
          continue
        }
        if (Number(rule._targetProduct.stock) <= 0) {
          response.trace.push({
            depth,
            goalSku: key,
            ruleCode: rule.ruleCode,
            status: 'filtered',
            message: `Intermediate product '${rule.targetSku}' is out of stock.`,
          })
          continue
        }
      }

      response.trace.push({
        depth,
        goalSku: key,
        ruleCode: rule.ruleCode,
        status: 'trying-rule',
        message: `Trying ${rule.ruleCode} (Priority ${rule.priority}): need '${rule.triggerSku}' to prove '${rule.targetSku}'.`,
      })

      const sub = proveGoal(rule.triggerSku, depth + 1)
      if (sub.proven) {
        sub.steps.push({
          ruleId: rule.id,
          ruleCode: rule.ruleCode,
          triggerSku: rule.triggerSku,
          triggerProductName: rule.triggerProductName,
          targetSku: rule.targetSku,
          targetProductName: rule.targetProductName,
          priority: rule.priority,
          reason: rule.reason,
        })
        response.trace.push({
          depth,
          goalSku: key,
          ruleCode: rule.ruleCode,
          status: 'proven',
          message: `Proved '${key}' via rule ${rule.ruleCode}.`,
        })
        visiting.delete(key)
        return { proven: true, steps: sub.steps }
      }
    }

    visiting.delete(key)
    response.trace.push({
      depth,
      goalSku: key,
      status: 'dead-end',
      message: `All candidate rules for '${key}' failed.`,
    })
    return { proven: false, steps: [] }
  }

  const { proven, steps } = proveGoal(goalSku, 0)
  if (!proven) {
    response.isProven = false
    response.abstained = true
    response.explanation = `Goal '${goalSku}' (${goalProduct.name}) could not be proven from the current cart facts. Abstaining.`
    return response
  }

  response.proofChain = steps.map((step, i) => ({ ...step, order: i + 1 }))
  response.isProven = true
  response.abstained = false
  const chainSummary = [steps[0].triggerSku, ...steps.map((s) => s.targetSku)].join(' -> ')
  response.explanation = `Goal '${goalSku}' (${goalProduct.name}) is PROVEN in ${steps.length} step(s): ${chainSummary}.`
  return response
}

function filterAccountingEntries(entries, year, month) {
  return entries
    .filter((e) => {
      const [y, m] = String(e.entryDate).slice(0, 10).split('-').map(Number)
      if (year && y !== year) return false
      if (month && m !== month) return false
      return true
    })
    .sort((a, b) => {
      const dateCmp = String(b.entryDate).localeCompare(String(a.entryDate))
      if (dateCmp !== 0) return dateCmp
      return b.id - a.id
    })
}

function buildAccountingReport(store, year, month) {
  const entries = filterAccountingEntries(store.accounting, year, month)
  const totalIncome = roundMoney(
    entries.filter((e) => e.entryType === 'income').reduce((s, e) => s + Number(e.amountUsd), 0)
  )
  const totalExpense = roundMoney(
    entries.filter((e) => e.entryType === 'expense').reduce((s, e) => s + Number(e.amountUsd), 0)
  )
  const totalWithdrawal = roundMoney(
    entries.filter((e) => e.entryType === 'withdrawal').reduce((s, e) => s + Number(e.amountUsd), 0)
  )
  const netProfit = roundMoney(totalIncome - totalExpense)
  const netCash = roundMoney(netProfit - totalWithdrawal)
  const margin = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 10000) / 100 : 0

  const typeOrder = (t) => (t === 'income' ? 0 : t === 'expense' ? 1 : t === 'withdrawal' ? 2 : 3)

  const catGroups = new Map()
  for (const e of entries) {
    const key = `${e.entryType}||${e.category}`
    if (!catGroups.has(key)) {
      catGroups.set(key, { entryType: e.entryType, category: e.category, count: 0, totalUsd: 0 })
    }
    const g = catGroups.get(key)
    g.count += 1
    g.totalUsd = roundMoney(g.totalUsd + Number(e.amountUsd))
  }
  const categoryBreakdown = [...catGroups.values()]
    .map((g) => {
      const typeTotal =
        g.entryType === 'income' ? totalIncome : g.entryType === 'expense' ? totalExpense : totalWithdrawal
      return {
        ...g,
        totalKhr: Math.round(g.totalUsd * EXCHANGE_RATE),
        sharePercent: typeTotal > 0 ? Math.round((g.totalUsd / typeTotal) * 1000) / 10 : 0,
      }
    })
    .sort((a, b) => typeOrder(a.entryType) - typeOrder(b.entryType) || b.totalUsd - a.totalUsd)

  const payGroups = new Map()
  for (const e of entries) {
    if (!payGroups.has(e.paymentMethod)) {
      payGroups.set(e.paymentMethod, {
        paymentMethod: e.paymentMethod,
        count: 0,
        incomeUsd: 0,
        expenseUsd: 0,
        withdrawalUsd: 0,
      })
    }
    const g = payGroups.get(e.paymentMethod)
    g.count += 1
    if (e.entryType === 'income') g.incomeUsd = roundMoney(g.incomeUsd + Number(e.amountUsd))
    else if (e.entryType === 'expense') g.expenseUsd = roundMoney(g.expenseUsd + Number(e.amountUsd))
    else g.withdrawalUsd = roundMoney(g.withdrawalUsd + Number(e.amountUsd))
  }
  const paymentMethodBreakdown = [...payGroups.values()]
    .map((g) => {
      const netUsd = roundMoney(g.incomeUsd - g.expenseUsd - g.withdrawalUsd)
      return {
        ...g,
        netUsd,
        netKhr: Math.round(netUsd * EXCHANGE_RATE),
      }
    })
    .sort((a, b) => b.incomeUsd - a.incomeUsd || a.paymentMethod.localeCompare(b.paymentMethod))

  const dailyGroups = new Map()
  for (const e of entries) {
    const dateStr = String(e.entryDate).slice(0, 10)
    const day = Number(dateStr.split('-')[2])
    if (!dailyGroups.has(dateStr)) {
      dailyGroups.set(dateStr, {
        date: dateStr,
        day,
        incomeUsd: 0,
        expenseUsd: 0,
        withdrawalUsd: 0,
      })
    }
    const g = dailyGroups.get(dateStr)
    if (e.entryType === 'income') g.incomeUsd = roundMoney(g.incomeUsd + Number(e.amountUsd))
    else if (e.entryType === 'expense') g.expenseUsd = roundMoney(g.expenseUsd + Number(e.amountUsd))
    else g.withdrawalUsd = roundMoney(g.withdrawalUsd + Number(e.amountUsd))
  }
  const dailyBreakdown = [...dailyGroups.values()]
    .map((g) => ({
      ...g,
      netProfitUsd: roundMoney(g.incomeUsd - g.expenseUsd),
      netCashUsd: roundMoney(g.incomeUsd - g.expenseUsd - g.withdrawalUsd),
    }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const pad2 = (n) => String(n).padStart(2, '0')
  const daysInMonth = new Date(year, month, 0).getDate()

  return {
    exchangeRate: EXCHANGE_RATE,
    year,
    month,
    periodStart: `${year}-${pad2(month)}-01`,
    periodEnd: `${year}-${pad2(month)}-${pad2(daysInMonth)}`,
    totalEntries: entries.length,
    totalIncomeUsd: totalIncome,
    totalExpenseUsd: totalExpense,
    netProfitUsd: netProfit,
    totalWithdrawalUsd: totalWithdrawal,
    netCashBalanceUsd: netCash,
    totalIncomeKhr: Math.round(totalIncome * EXCHANGE_RATE),
    totalExpenseKhr: Math.round(totalExpense * EXCHANGE_RATE),
    netProfitKhr: Math.round(netProfit * EXCHANGE_RATE),
    totalWithdrawalKhr: Math.round(totalWithdrawal * EXCHANGE_RATE),
    netCashBalanceKhr: Math.round(netCash * EXCHANGE_RATE),
    profitMarginPercent: margin,
    categoryBreakdown,
    paymentMethodBreakdown,
    dailyBreakdown,
  }
}

function csvEscape(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

export function buildAccountingCsv(year, month) {
  const store = loadStore()
  const entries = filterAccountingEntries(store.accounting, year, month).sort(
    (a, b) => String(a.entryDate).localeCompare(String(b.entryDate)) || a.id - b.id
  )
  const report = buildAccountingReport(store, year, month)
  const lines = ['ReferenceCode,Date,Type,Category,Description,PaymentMethod,AmountUSD,AmountKHR,Note']

  for (const e of entries) {
    lines.push(
      [
        csvEscape(e.referenceCode),
        csvEscape(String(e.entryDate).slice(0, 10)),
        csvEscape(e.entryType),
        csvEscape(e.category),
        csvEscape(e.description),
        csvEscape(e.paymentMethod),
        Number(e.amountUsd).toFixed(2),
        Math.round(Number(e.amountUsd) * EXCHANGE_RATE),
        csvEscape(e.note || ''),
      ].join(',')
    )
  }

  lines.push('')
  lines.push(`SUMMARY,Period,${report.periodStart} to ${report.periodEnd},ExchangeRate,1 USD = ${EXCHANGE_RATE} KHR,,,,`)
  lines.push(`SUMMARY,Total Income,,,,,${report.totalIncomeUsd.toFixed(2)},${report.totalIncomeKhr},`)
  lines.push(`SUMMARY,Total Expense,,,,,${report.totalExpenseUsd.toFixed(2)},${report.totalExpenseKhr},`)
  lines.push(`SUMMARY,Net Profit,,,,,${report.netProfitUsd.toFixed(2)},${report.netProfitKhr},`)
  lines.push(`SUMMARY,Owner Withdrawal,,,,,${report.totalWithdrawalUsd.toFixed(2)},${report.totalWithdrawalKhr},`)
  lines.push(`SUMMARY,Net Cash Balance,,,,,${report.netCashBalanceUsd.toFixed(2)},${report.netCashBalanceKhr},`)

  const pad2 = (n) => String(n).padStart(2, '0')
  return {
    content: `\uFEFF${lines.join('\r\n')}`,
    fileName: `ninecafe-accounting-${year}${pad2(month)}.csv`,
  }
}

export async function apiRequest(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase()
  const body = options.body ? JSON.parse(options.body) : null
  const [pathname, queryString = ''] = path.split('?')
  const params = new URLSearchParams(queryString)

  if (pathname === '/auth/login' && method === 'POST') {
    const username = String(body?.username || '').trim()
    const password = String(body?.password || '')
    if (!username || !password) {
      throw createHttpError('Username and password are required.', 400)
    }
    if (username.toLowerCase() !== 'admin' || password !== 'Abcd1234%') {
      throw createHttpError('Invalid demo credentials. Use admin / Abcd1234%.', 401)
    }
    recordAudit('AUTH', 'Users', username, 'Signed in to NineCafe Management System (UI Demo).')
    return {
      token: `demo-token-${Date.now()}`,
      ...DEMO_USER,
    }
  }

  if (pathname === '/auth/logout' && method === 'POST') {
    recordAudit('AUTH', 'Users', getSession()?.user?.username || 'admin', 'Signed out of session.')
    return null
  }

  const store = loadStore()

  // Products / Prices CRUD
  if (pathname === '/Products' && method === 'GET') {
    return [...store.products].sort((a, b) => a.sku.localeCompare(b.sku))
  }

  if (pathname === '/Products' && method === 'POST') {
    const sku = String(body?.sku || '').trim().toUpperCase()
    if (!sku) throw createHttpError('SKU is required.', 400)
    if (store.products.some((p) => p.sku.toUpperCase() === sku)) {
      throw createHttpError(`Product with SKU '${sku}' already exists.`, 409)
    }
    const now = new Date().toISOString()
    const product = {
      id: nextId(store.products),
      sku,
      name: String(body?.name || '').trim(),
      category: String(body?.category || '').trim() || 'General',
      price: roundMoney(body?.price),
      stock: Math.max(0, Math.floor(Number(body?.stock) || 0)),
      status: String(body?.status || 'active').trim().toLowerCase(),
      createdAt: now,
      updatedAt: now,
    }
    store.products.push(product)
    saveStore(store)
    recordAudit('CREATE', 'Prices', product.sku, `Created product ${product.name} ($${product.price.toFixed(2)}).`)
    return product
  }

  const productMatch = pathname.match(/^\/Products\/(\d+)$/)
  if (productMatch) {
    const id = Number(productMatch[1])
    const index = store.products.findIndex((p) => p.id === id)
    if (index === -1) throw createHttpError(`Product with ID ${id} was not found.`, 404)

    if (method === 'PUT') {
      const current = store.products[index]
      const sku = String(body?.sku || '').trim().toUpperCase()
      if (current.sku.toUpperCase() !== sku) {
        const referenced = store.rules.some(
          (r) =>
            r.triggerSku.toUpperCase() === current.sku.toUpperCase() ||
            r.targetSku.toUpperCase() === current.sku.toUpperCase()
        )
        if (referenced) {
          throw createHttpError(
            `Cannot change SKU '${current.sku}' because it is referenced by existing recommendation rules.`,
            409
          )
        }
        if (store.products.some((p) => p.sku.toUpperCase() === sku && p.id !== id)) {
          throw createHttpError(`Product with SKU '${sku}' already exists.`, 409)
        }
      }
      const updated = {
        ...current,
        sku,
        name: String(body?.name || '').trim(),
        category: String(body?.category || '').trim() || 'General',
        price: roundMoney(body?.price),
        stock: Math.max(0, Math.floor(Number(body?.stock) || 0)),
        status: String(body?.status || 'active').trim().toLowerCase(),
        updatedAt: new Date().toISOString(),
      }
      store.products[index] = updated
      saveStore(store)
      recordAudit('UPDATE', 'Prices', updated.sku, `Updated product ${updated.name} (stock ${updated.stock}, ${updated.status}).`)
      return updated
    }

    if (method === 'DELETE') {
      const current = store.products[index]
      const referenced = store.rules.some(
        (r) =>
          r.triggerSku.toUpperCase() === current.sku.toUpperCase() ||
          r.targetSku.toUpperCase() === current.sku.toUpperCase()
      )
      if (referenced) {
        throw createHttpError(
          `Cannot delete product '${current.sku}' because it is referenced by one or more recommendation rules.`,
          409
        )
      }
      store.products.splice(index, 1)
      saveStore(store)
      recordAudit('DELETE', 'Prices', current.sku, `Deleted product ${current.name}.`)
      return null
    }
  }

  // Recommendation Rules CRUD
  if (pathname === '/recommendation-rules' && method === 'GET') {
    const productMap = buildProductMap(store.products)
    return sortRulesByPriority(store.rules).map((r) => stripRuleInternal(enrichRule(r, productMap)))
  }

  if (pathname === '/recommendation-rules' && method === 'POST') {
    const ruleCode = String(body?.ruleCode || '').trim().toUpperCase()
    const triggerSku = String(body?.triggerSku || '').trim().toUpperCase()
    const targetSku = String(body?.targetSku || '').trim().toUpperCase()
    if (triggerSku === targetSku) throw createHttpError('Trigger SKU and Target SKU must be different.', 400)
    if (store.rules.some((r) => r.ruleCode.toUpperCase() === ruleCode)) {
      throw createHttpError(`Rule code '${ruleCode}' already exists.`, 409)
    }
    const productMap = buildProductMap(store.products)
    if (!productMap.has(triggerSku)) throw createHttpError(`Trigger SKU '${triggerSku}' does not exist in Products.`, 400)
    if (!productMap.has(targetSku)) throw createHttpError(`Target SKU '${targetSku}' does not exist in Products.`, 400)

    const now = new Date().toISOString()
    const rule = {
      id: nextId(store.rules),
      ruleCode,
      triggerSku,
      targetSku,
      priority: Number(body?.priority) || 1,
      reason: String(body?.reason || '').trim(),
      status: String(body?.status || 'active').trim().toLowerCase(),
      createdAt: now,
      updatedAt: now,
    }
    store.rules.push(rule)
    saveStore(store)
    recordAudit('CREATE', 'Rules', rule.ruleCode, `Added rule ${triggerSku} → ${targetSku} (P${rule.priority}).`)
    return stripRuleInternal(enrichRule(rule, productMap))
  }

  const ruleMatch = pathname.match(/^\/recommendation-rules\/(\d+)$/)
  if (ruleMatch) {
    const id = Number(ruleMatch[1])
    const index = store.rules.findIndex((r) => r.id === id)
    if (index === -1) throw createHttpError(`Recommendation rule with ID ${id} was not found.`, 404)

    if (method === 'PUT') {
      const ruleCode = String(body?.ruleCode || '').trim().toUpperCase()
      const triggerSku = String(body?.triggerSku || '').trim().toUpperCase()
      const targetSku = String(body?.targetSku || '').trim().toUpperCase()
      if (triggerSku === targetSku) throw createHttpError('Trigger SKU and Target SKU must be different.', 400)
      if (store.rules.some((r) => r.ruleCode.toUpperCase() === ruleCode && r.id !== id)) {
        throw createHttpError(`Rule code '${ruleCode}' already exists.`, 409)
      }
      const productMap = buildProductMap(store.products)
      if (!productMap.has(triggerSku)) throw createHttpError(`Trigger SKU '${triggerSku}' does not exist in Products.`, 400)
      if (!productMap.has(targetSku)) throw createHttpError(`Target SKU '${targetSku}' does not exist in Products.`, 400)

      const updated = {
        ...store.rules[index],
        ruleCode,
        triggerSku,
        targetSku,
        priority: Number(body?.priority) || 1,
        reason: String(body?.reason || '').trim(),
        status: String(body?.status || 'active').trim().toLowerCase(),
        updatedAt: new Date().toISOString(),
      }
      store.rules[index] = updated
      saveStore(store)
      recordAudit('UPDATE', 'Rules', updated.ruleCode, `Updated rule ${triggerSku} → ${targetSku} (${updated.status}).`)
      return stripRuleInternal(enrichRule(updated, productMap))
    }

    if (method === 'DELETE') {
      const removed = store.rules[index]
      store.rules.splice(index, 1)
      saveStore(store)
      recordAudit('DELETE', 'Rules', removed.ruleCode, `Deleted rule ${removed.ruleCode}.`)
      return null
    }
  }

  // Recommendation Inference Engine
  if (pathname === '/recommendations/evaluate' && method === 'POST') {
    return evaluateSingleLevel(store, body)
  }
  if (pathname === '/recommendations/forward-chain' && method === 'POST') {
    return runForwardChain(store, body)
  }
  if (pathname === '/recommendations/backward-chain' && method === 'POST') {
    return runBackwardChain(store, body)
  }

  // Accounting CRUD & Report
  if (pathname === '/accounting' && method === 'GET') {
    const year = params.get('year') ? Number(params.get('year')) : null
    const month = params.get('month') ? Number(params.get('month')) : null
    return filterAccountingEntries(store.accounting, year, month)
  }

  if (pathname === '/accounting/report' && method === 'GET') {
    const now = new Date()
    const year = Number(params.get('year')) || now.getFullYear()
    const month = Number(params.get('month')) || now.getMonth() + 1
    return buildAccountingReport(store, year, month)
  }

  if (pathname === '/accounting' && method === 'POST') {
    const refCode = String(body?.referenceCode || '').trim().toUpperCase()
    if (store.accounting.some((e) => e.referenceCode.toUpperCase() === refCode)) {
      throw createHttpError(`Reference code '${refCode}' already exists.`, 409)
    }
    const amountUsd = roundMoney(body?.amountUsd)
    const now = new Date().toISOString()
    const entry = {
      id: nextId(store.accounting),
      referenceCode: refCode,
      entryDate: String(body?.entryDate || now.slice(0, 10)).slice(0, 10),
      entryType: String(body?.entryType || 'income').trim().toLowerCase(),
      category: String(body?.category || '').trim(),
      description: String(body?.description || '').trim(),
      amountUsd,
      amountKhr: Math.round(amountUsd * EXCHANGE_RATE),
      paymentMethod: String(body?.paymentMethod || 'cash').trim().toLowerCase(),
      note: body?.note ? String(body.note).trim() : null,
      createdByUsername: getSession()?.user?.username || 'admin',
      createdAt: now,
      updatedAt: now,
    }
    store.accounting.push(entry)
    saveStore(store)
    recordAudit('CREATE', 'Reports', entry.referenceCode, `Added ${entry.entryType} $${entry.amountUsd.toFixed(2)} (${entry.category}).`)
    return entry
  }

  const accMatch = pathname.match(/^\/accounting\/(\d+)$/)
  if (accMatch) {
    const id = Number(accMatch[1])
    const index = store.accounting.findIndex((e) => e.id === id)
    if (index === -1) throw createHttpError(`Accounting entry with ID ${id} was not found.`, 404)

    if (method === 'PUT') {
      const refCode = String(body?.referenceCode || '').trim().toUpperCase()
      if (store.accounting.some((e) => e.referenceCode.toUpperCase() === refCode && e.id !== id)) {
        throw createHttpError(`Reference code '${refCode}' already exists.`, 409)
      }
      const amountUsd = roundMoney(body?.amountUsd)
      const updated = {
        ...store.accounting[index],
        referenceCode: refCode,
        entryDate: String(body?.entryDate || store.accounting[index].entryDate).slice(0, 10),
        entryType: String(body?.entryType || 'income').trim().toLowerCase(),
        category: String(body?.category || '').trim(),
        description: String(body?.description || '').trim(),
        amountUsd,
        amountKhr: Math.round(amountUsd * EXCHANGE_RATE),
        paymentMethod: String(body?.paymentMethod || 'cash').trim().toLowerCase(),
        note: body?.note ? String(body.note).trim() : null,
        updatedAt: new Date().toISOString(),
      }
      store.accounting[index] = updated
      saveStore(store)
      recordAudit('UPDATE', 'Reports', updated.referenceCode, `Updated ${updated.entryType} entry ($${updated.amountUsd.toFixed(2)}).`)
      return updated
    }

    if (method === 'DELETE') {
      const removed = store.accounting[index]
      store.accounting.splice(index, 1)
      saveStore(store)
      recordAudit('DELETE', 'Reports', removed.referenceCode, `Deleted accounting entry ${removed.referenceCode}.`)
      return null
    }
  }

  throw createHttpError(`Unsupported endpoint: ${method} ${pathname}`, 404)
}
