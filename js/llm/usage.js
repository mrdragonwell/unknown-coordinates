// Device-level DeepSeek Token Usage & Cost Analytics (localStorage only, strictly independent of game saves).
// NEVER stores or exports API keys or Authorization headers.

export const USAGE_STORAGE_KEY = 'uc_token_usage_log';
export const PRICING_STORAGE_KEY = 'uc_token_pricing';
export const BUDGET_STORAGE_KEY = 'uc_token_budget';
export const MAX_USAGE_RECORDS = 500;

export const USAGE_PURPOSE_LABELS = {
  dialogue: 'NPC 对话',
  npc_interaction: 'NPC 自主互动',
  proactive_seek: '主动寻人',
  daily_reflection: '每日反思',
  away_summary: '离线摘要',
  connection_test: '测试连接'
};

// Official DeepSeek API list prices verified 2026-12-20 from api-docs.deepseek.com/quick_start/pricing
// Default: deepseek-flash off-peak USD per 1M tokens (peak hours Mon-Fri 01:00-04:00 & 06:00-10:00 UTC are 2x).
export const DEFAULT_PRICING = {
  currency: 'USD',
  cacheHitInput: 0.003,
  cacheMissInput: 0.15,
  output: 0.6,
  priceDate: '2026-12-20',
  priceNote: 'DeepSeek 官方现价参考（deepseek-flash 闲时 $0.003/$0.15/$0.60，峰值 2 倍；v4-pro 闲时 $0.022/$0.66/$1.98，来源 api-docs.deepseek.com/quick_start/pricing，2026-12-20）。'
};

export const DEFAULT_BUDGET = {
  dailyBudget: 0.5, // 0 disables budget alert
  autoFallbackOnBudget: true,
  warnedDate: ''
};

let usageListener = null;

export function setUsageListener(fn) {
  usageListener = typeof fn === 'function' ? fn : null;
}

function getStorage(override) {
  if (override) return override;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

export function formatDateKey(ts = Date.now()) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatShortTime(ts = Date.now()) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function estimateTokensFromText(text) {
  const s = String(text || '');
  if (!s) return 0;
  let cjk = 0;
  let other = 0;
  for (const ch of s) {
    if (/[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) cjk += 1;
    else other += 1;
  }
  return Math.max(1, Math.ceil(cjk * 0.85 + other * 0.28));
}

export function estimateTokensFromMessages(messages = []) {
  if (!Array.isArray(messages)) return 0;
  let sum = 0;
  for (const m of messages) {
    sum += 4 + estimateTokensFromText(m?.content || '');
  }
  return Math.max(1, sum);
}

function sanitizeRate(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(1000, Math.round(n * 1000000) / 1000000);
}

export function getPricing(storageOverride) {
  const ls = getStorage(storageOverride);
  if (!ls) return { ...DEFAULT_PRICING };
  try {
    const raw = ls.getItem(PRICING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRICING };
    const parsed = JSON.parse(raw);
    return {
      currency: parsed.currency === 'CNY' ? 'CNY' : 'USD',
      cacheHitInput: sanitizeRate(parsed.cacheHitInput, DEFAULT_PRICING.cacheHitInput),
      cacheMissInput: sanitizeRate(parsed.cacheMissInput, DEFAULT_PRICING.cacheMissInput),
      output: sanitizeRate(parsed.output, DEFAULT_PRICING.output),
      priceDate: typeof parsed.priceDate === 'string' && parsed.priceDate ? parsed.priceDate : DEFAULT_PRICING.priceDate,
      priceNote: typeof parsed.priceNote === 'string' ? parsed.priceNote : DEFAULT_PRICING.priceNote
    };
  } catch {
    return { ...DEFAULT_PRICING };
  }
}

export function savePricing(next, storageOverride) {
  const clean = {
    currency: next?.currency === 'CNY' ? 'CNY' : 'USD',
    cacheHitInput: sanitizeRate(next?.cacheHitInput, DEFAULT_PRICING.cacheHitInput),
    cacheMissInput: sanitizeRate(next?.cacheMissInput, DEFAULT_PRICING.cacheMissInput),
    output: sanitizeRate(next?.output, DEFAULT_PRICING.output),
    priceDate: typeof next?.priceDate === 'string' && next.priceDate.trim() ? next.priceDate.trim() : DEFAULT_PRICING.priceDate,
    priceNote: typeof next?.priceNote === 'string' ? next.priceNote : DEFAULT_PRICING.priceNote
  };
  const ls = getStorage(storageOverride);
  if (ls) {
    try {
      ls.setItem(PRICING_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore quota
    }
  }
  return clean;
}

export function resetPricing(storageOverride) {
  const ls = getStorage(storageOverride);
  if (ls) {
    try {
      ls.removeItem(PRICING_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return { ...DEFAULT_PRICING };
}

export function getBudgetConfig(storageOverride) {
  const ls = getStorage(storageOverride);
  if (!ls) return { ...DEFAULT_BUDGET };
  try {
    const raw = ls.getItem(BUDGET_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BUDGET };
    const parsed = JSON.parse(raw);
    const num = Number(parsed.dailyBudget);
    return {
      dailyBudget: Number.isFinite(num) && num >= 0 ? Math.min(10000, Math.round(num * 10000) / 10000) : DEFAULT_BUDGET.dailyBudget,
      autoFallbackOnBudget: typeof parsed.autoFallbackOnBudget === 'boolean' ? parsed.autoFallbackOnBudget : true,
      warnedDate: typeof parsed.warnedDate === 'string' ? parsed.warnedDate : ''
    };
  } catch {
    return { ...DEFAULT_BUDGET };
  }
}

export function saveBudgetConfig(next, storageOverride) {
  const prev = getBudgetConfig(storageOverride);
  const num = Number(next?.dailyBudget);
  const clean = {
    dailyBudget: Number.isFinite(num) && num >= 0 ? Math.min(10000, Math.round(num * 10000) / 10000) : prev.dailyBudget,
    autoFallbackOnBudget: typeof next?.autoFallbackOnBudget === 'boolean' ? next.autoFallbackOnBudget : prev.autoFallbackOnBudget,
    warnedDate: typeof next?.warnedDate === 'string' ? next.warnedDate : prev.warnedDate
  };
  const ls = getStorage(storageOverride);
  if (ls) {
    try {
      ls.setItem(BUDGET_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore
    }
  }
  return clean;
}

export function loadUsageRecords(storageOverride) {
  const ls = getStorage(storageOverride);
  if (!ls) return [];
  try {
    const raw = ls.getItem(USAGE_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveUsageRecords(records, storageOverride) {
  const ls = getStorage(storageOverride);
  if (!ls) return;
  try {
    ls.setItem(USAGE_STORAGE_KEY, JSON.stringify(records.slice(0, MAX_USAGE_RECORDS)));
  } catch {
    // ignore quota
  }
}

export function clearUsageRecords(storageOverride) {
  const ls = getStorage(storageOverride);
  if (ls) {
    try {
      ls.removeItem(USAGE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export function parseApiUsage(rawUsage, messages = [], outputText = '') {
  if (rawUsage && typeof rawUsage === 'object') {
    const p = Number(rawUsage.prompt_tokens);
    const c = Number(rawUsage.completion_tokens);
    const t = Number(rawUsage.total_tokens);
    if (Number.isFinite(p) && Number.isFinite(c)) {
      const promptTokens = Math.max(0, Math.round(p));
      const completionTokens = Math.max(0, Math.round(c));
      const totalTokens = Number.isFinite(t) && t >= 0 ? Math.round(t) : promptTokens + completionTokens;

      let cacheHitTokens = null;
      let cacheMissTokens = null;
      if (rawUsage.prompt_cache_hit_tokens !== undefined && Number.isFinite(Number(rawUsage.prompt_cache_hit_tokens))) {
        cacheHitTokens = Math.max(0, Math.round(Number(rawUsage.prompt_cache_hit_tokens)));
      } else if (rawUsage.prompt_tokens_details?.cached_tokens !== undefined && Number.isFinite(Number(rawUsage.prompt_tokens_details.cached_tokens))) {
        cacheHitTokens = Math.max(0, Math.round(Number(rawUsage.prompt_tokens_details.cached_tokens)));
      }

      if (rawUsage.prompt_cache_miss_tokens !== undefined && Number.isFinite(Number(rawUsage.prompt_cache_miss_tokens))) {
        cacheMissTokens = Math.max(0, Math.round(Number(rawUsage.prompt_cache_miss_tokens)));
      } else if (cacheHitTokens !== null) {
        cacheMissTokens = Math.max(0, promptTokens - cacheHitTokens);
      }

      return {
        promptTokens,
        completionTokens,
        totalTokens,
        cacheHitTokens,
        cacheMissTokens,
        estimated: false
      };
    }
  }

  // Fallback rough estimate when endpoint omits usage
  const promptTokens = estimateTokensFromMessages(messages);
  const completionTokens = outputText ? estimateTokensFromText(outputText) : 0;
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    cacheHitTokens: null,
    cacheMissTokens: null,
    estimated: true
  };
}

export function recordApiUsage({
  purpose = 'dialogue',
  model = 'deepseek-flash',
  rawUsage = null,
  messages = [],
  outputText = '',
  timestamp = Date.now(),
  storageOverride
} = {}) {
  const safePurpose = USAGE_PURPOSE_LABELS[purpose] ? purpose : 'dialogue';
  const parsed = parseApiUsage(rawUsage, messages, outputText);
  const rec = {
    id: `tok_${timestamp}_${Math.floor(Math.random() * 10000)}`,
    timestamp,
    dateKey: formatDateKey(timestamp),
    purpose: safePurpose,
    purposeLabel: USAGE_PURPOSE_LABELS[safePurpose],
    model: String(model || 'deepseek-flash').trim() || 'deepseek-flash',
    promptTokens: parsed.promptTokens,
    completionTokens: parsed.completionTokens,
    totalTokens: parsed.totalTokens,
    cacheHitTokens: parsed.cacheHitTokens,
    cacheMissTokens: parsed.cacheMissTokens,
    estimated: parsed.estimated
  };

  const records = loadUsageRecords(storageOverride);
  records.unshift(rec);
  if (records.length > MAX_USAGE_RECORDS) records.length = MAX_USAGE_RECORDS;
  saveUsageRecords(records, storageOverride);

  if (!storageOverride && usageListener) {
    try {
      const budget = checkDailyBudget({ nowTs: timestamp });
      usageListener(rec, budget);
    } catch {
      // never interrupt API flow from listener errors
    }
  }
  return rec;
}

export function computeRecordCost(record, pricing = DEFAULT_PRICING) {
  if (!record) return 0;
  const hitRate = Number(pricing.cacheHitInput) || 0;
  const missRate = Number(pricing.cacheMissInput) || 0;
  const outRate = Number(pricing.output) || 0;
  const comp = Number(record.completionTokens) || 0;

  let inputCost = 0;
  if (typeof record.cacheHitTokens === 'number' && typeof record.cacheMissTokens === 'number') {
    inputCost = record.cacheHitTokens * hitRate + record.cacheMissTokens * missRate;
  } else {
    inputCost = (Number(record.promptTokens) || 0) * missRate;
  }
  return (inputCost + comp * outRate) / 1_000_000;
}

export function formatCurrency(amount, currency = 'USD') {
  const sym = currency === 'CNY' ? '¥' : '$';
  const n = Number(amount) || 0;
  if (n > 0 && n < 0.0001) return `${sym}${n.toFixed(6)}`;
  if (n > 0 && n < 0.01) return `${sym}${n.toFixed(5)}`;
  return `${sym}${n.toFixed(4)}`;
}

function makeEmptyBucket() {
  return {
    calls: 0,
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    cacheHitTokens: 0,
    cacheMissTokens: 0,
    cost: 0,
    estimatedCount: 0
  };
}

function accumulateBucket(bucket, rec, cost) {
  bucket.calls += 1;
  bucket.promptTokens += rec.promptTokens || 0;
  bucket.completionTokens += rec.completionTokens || 0;
  bucket.totalTokens += rec.totalTokens || 0;
  if (typeof rec.cacheHitTokens === 'number') bucket.cacheHitTokens += rec.cacheHitTokens;
  if (typeof rec.cacheMissTokens === 'number') bucket.cacheMissTokens += rec.cacheMissTokens;
  bucket.cost += cost;
  if (rec.estimated) bucket.estimatedCount += 1;
}

export function summarizeUsage(records = null, pricing = null, nowTs = Date.now(), storageOverride) {
  const list = records ?? loadUsageRecords(storageOverride);
  const price = pricing ?? getPricing(storageOverride);
  const todayKey = formatDateKey(nowTs);

  const today = makeEmptyBucket();
  const total = makeEmptyBucket();
  const purposeMap = {};
  const modelMap = {};

  // Build 7-day rolling window (oldest -> newest)
  const dayMap = {};
  const last7Days = [];
  const baseDate = new Date(nowTs);
  baseDate.setHours(12, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(baseDate.getTime() - i * 86400000);
    const key = formatDateKey(dt.getTime());
    const entry = {
      dateKey: key,
      label: `${dt.getMonth() + 1}/${dt.getDate()}`,
      calls: 0,
      totalTokens: 0,
      cost: 0
    };
    dayMap[key] = entry;
    last7Days.push(entry);
  }

  for (const rec of list) {
    const cost = computeRecordCost(rec, price);
    accumulateBucket(total, rec, cost);
    if (rec.dateKey === todayKey) accumulateBucket(today, rec, cost);

    const pKey = rec.purpose || 'dialogue';
    if (!purposeMap[pKey]) purposeMap[pKey] = { key: pKey, label: USAGE_PURPOSE_LABELS[pKey] || pKey, ...makeEmptyBucket() };
    accumulateBucket(purposeMap[pKey], rec, cost);

    const mKey = rec.model || 'deepseek-flash';
    if (!modelMap[mKey]) modelMap[mKey] = { key: mKey, label: mKey, ...makeEmptyBucket() };
    accumulateBucket(modelMap[mKey], rec, cost);

    if (dayMap[rec.dateKey]) {
      dayMap[rec.dateKey].calls += 1;
      dayMap[rec.dateKey].totalTokens += rec.totalTokens || 0;
      dayMap[rec.dateKey].cost += cost;
    }
  }

  const byPurpose = Object.values(purposeMap).sort((a, b) => b.cost - a.cost || b.totalTokens - a.totalTokens);
  const byModel = Object.values(modelMap).sort((a, b) => b.cost - a.cost || b.totalTokens - a.totalTokens);
  const recent = list.slice(0, 20).map((rec) => ({
    ...rec,
    cost: computeRecordCost(rec, price)
  }));

  return {
    currency: price.currency,
    priceDate: price.priceDate,
    today,
    total,
    byPurpose,
    byModel,
    last7Days,
    recent
  };
}

export function checkDailyBudget({ records, pricing, budgetConfig, nowTs = Date.now(), storageOverride } = {}) {
  const bCfg = budgetConfig ?? getBudgetConfig(storageOverride);
  const price = pricing ?? getPricing(storageOverride);
  const summary = summarizeUsage(records, price, nowTs, storageOverride);
  const todayKey = formatDateKey(nowTs);
  const enabled = bCfg.dailyBudget > 0;
  const exceeded = enabled && summary.today.cost >= bCfg.dailyBudget;
  return {
    enabled,
    budget: bCfg.dailyBudget,
    currency: price.currency,
    todayCost: summary.today.cost,
    exceeded,
    autoFallbackOnBudget: Boolean(bCfg.autoFallbackOnBudget),
    shouldToastOnce: exceeded && bCfg.warnedDate !== todayKey,
    todayKey
  };
}

export function markBudgetWarned(dateKey = formatDateKey(), storageOverride) {
  return saveBudgetConfig({ warnedDate: dateKey }, storageOverride);
}

export function shouldAutoFallbackForBudget(storageOverride) {
  const res = checkDailyBudget({ storageOverride });
  return Boolean(res.exceeded && res.autoFallbackOnBudget);
}

export function exportUsageJson(storageOverride) {
  const pricing = getPricing(storageOverride);
  const budget = getBudgetConfig(storageOverride);
  const records = loadUsageRecords(storageOverride);
  const summary = summarizeUsage(records, pricing, Date.now(), storageOverride);
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    note: '估算费用按导出时本机单价表计算；不含 API Key 或游戏存档。',
    pricing,
    budget: { dailyBudget: budget.dailyBudget, autoFallbackOnBudget: budget.autoFallbackOnBudget },
    summary: { today: summary.today, total: summary.total, byPurpose: summary.byPurpose, byModel: summary.byModel },
    records: records.map((r) => ({
      ...r,
      estimatedCost: computeRecordCost(r, pricing),
      currency: pricing.currency
    }))
  }, null, 2);
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportUsageCsv(storageOverride) {
  const pricing = getPricing(storageOverride);
  const records = loadUsageRecords(storageOverride);
  const header = [
    '时间',
    '用途',
    '模型',
    'prompt_tokens',
    'completion_tokens',
    'total_tokens',
    'cache_hit_tokens',
    'cache_miss_tokens',
    '数据来源',
    `估算费用(${pricing.currency})`
  ];
  const rows = [header.join(',')];
  for (const r of records) {
    const cost = computeRecordCost(r, pricing);
    rows.push([
      formatShortTime(r.timestamp),
      r.purposeLabel || USAGE_PURPOSE_LABELS[r.purpose] || r.purpose,
      r.model,
      r.promptTokens,
      r.completionTokens,
      r.totalTokens,
      r.cacheHitTokens ?? '',
      r.cacheMissTokens ?? '',
      r.estimated ? '估算' : '接口返回',
      cost.toFixed(6)
    ].map(csvCell).join(','));
  }
  return '\uFEFF' + rows.join('\n');
}
