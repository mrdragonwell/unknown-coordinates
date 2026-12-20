// Pure fixed-point economy engine for 能量精华 (ml, stored internally as integer deciml = 0.1 ml)
// Zero DOM dependencies so every formula and transaction invariant is unit-testable.

import { clamp } from './relationships.js';
import { formatClock } from './state.js';

export const ESSENCE_SCALE = 10; // 1.0 ml === 10 deciml

export const FALLBACK_ECONOMY_CONFIG = {
  unitName: '能量精华',
  unitSymbol: 'ml',
  refinedUnitName: '高纯精华',
  refinedUnitSymbol: '高纯 ml',
  scalePerMl: 10,
  initialEssenceDeciml: 600,
  initialRefinedDeciml: 0,
  initialVesselCapacityDeciml: 5000,
  exportRateUsdPerMl: 320,
  refineInputDeciml: 1000,
  refineOutputDeciml: 100,
  passiveIntervalMin: 60,
  passiveMinDiscipline: 35,
  passiveBaseDecimlPerHour: 18,
  habituationFactor: 0.25,
  backlogThreshold: 90,
  backlogDecayReserve: 96,
  backlogDecayHours: 6,
  backlogDecayAmount: 14,
  overExtractReserve: 20,
  overExtractPenaltyMin: 240,
  ledgerLimit: 120
};

export function getEconomyConfig(dungeonData) {
  return { ...FALLBACK_ECONOMY_CONFIG, ...(dungeonData?.economy || {}) };
}

export function isValidSafeInt(n) {
  return typeof n === 'number' && Number.isFinite(n) && Number.isSafeInteger(n);
}

export function mlToDeciml(ml) {
  const n = Number(ml);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * ESSENCE_SCALE);
}

export function formatMl(deciml, { withUnit = true, unit = 'ml' } = {}) {
  const safe = Number.isFinite(deciml) ? Math.round(deciml) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / ESSENCE_SCALE);
  const frac = abs % ESSENCE_SCALE;
  const body = `${sign}${whole}.${frac}`;
  return withUnit ? `${body} ${unit}` : body;
}

export function createInitialEconomy(dungeonData) {
  const cfg = getEconomyConfig(dungeonData);
  const upgrades = {};
  for (const u of dungeonData?.upgrades || []) {
    upgrades[u.id] = 1;
  }
  return {
    version: dungeonData?.version || '1.1.0',
    essenceDeciml: cfg.initialEssenceDeciml,
    refinedDeciml: cfg.initialRefinedDeciml,
    vesselCapacityDeciml: cfg.initialVesselCapacityDeciml,
    overflowLossDeciml: 0,
    backlogLossDeciml: 0,
    totalEarnedDeciml: cfg.initialEssenceDeciml,
    totalSpentDeciml: 0,
    sourcesBreakdown: { '期初库存': cfg.initialEssenceDeciml },
    sinksBreakdown: {},
    upgrades,
    ledger: [
      {
        id: 'econ_init',
        day: 1,
        time: '07:30',
        resource: 'raw',
        deltaDeciml: cfg.initialEssenceDeciml,
        balanceAfterDeciml: cfg.initialEssenceDeciml,
        overflowLossDeciml: 0,
        reason: '期初储液库存',
        source: '期初库存',
        npcId: null
      }
    ]
  };
}

export function ensureEconomyState(state, dungeonData) {
  if (!state.economy || typeof state.economy !== 'object') {
    state.economy = createInitialEconomy(dungeonData);
    return state.economy;
  }
  const cfg = getEconomyConfig(dungeonData);
  if (!isValidSafeInt(state.economy.essenceDeciml) || state.economy.essenceDeciml < 0) {
    state.economy.essenceDeciml = cfg.initialEssenceDeciml;
  }
  if (!isValidSafeInt(state.economy.refinedDeciml) || state.economy.refinedDeciml < 0) {
    state.economy.refinedDeciml = 0;
  }
  if (!isValidSafeInt(state.economy.vesselCapacityDeciml) || state.economy.vesselCapacityDeciml < cfg.initialVesselCapacityDeciml) {
    state.economy.vesselCapacityDeciml = cfg.initialVesselCapacityDeciml;
  }
  if (!isValidSafeInt(state.economy.overflowLossDeciml) || state.economy.overflowLossDeciml < 0) {
    state.economy.overflowLossDeciml = 0;
  }
  if (!isValidSafeInt(state.economy.backlogLossDeciml) || state.economy.backlogLossDeciml < 0) {
    state.economy.backlogLossDeciml = 0;
  }
  if (!isValidSafeInt(state.economy.totalEarnedDeciml) || state.economy.totalEarnedDeciml < 0) {
    state.economy.totalEarnedDeciml = state.economy.essenceDeciml;
  }
  if (!isValidSafeInt(state.economy.totalSpentDeciml) || state.economy.totalSpentDeciml < 0) {
    state.economy.totalSpentDeciml = 0;
  }
  if (!state.economy.sourcesBreakdown || typeof state.economy.sourcesBreakdown !== 'object') {
    state.economy.sourcesBreakdown = {};
  }
  if (!state.economy.sinksBreakdown || typeof state.economy.sinksBreakdown !== 'object') {
    state.economy.sinksBreakdown = {};
  }
  if (!state.economy.upgrades || typeof state.economy.upgrades !== 'object') {
    state.economy.upgrades = {};
  }
  for (const u of dungeonData?.upgrades || []) {
    if (!isValidSafeInt(state.economy.upgrades[u.id]) || state.economy.upgrades[u.id] < 1) {
      state.economy.upgrades[u.id] = 1;
    }
  }
  if (!Array.isArray(state.economy.ledger)) {
    state.economy.ledger = [];
  }
  return state.economy;
}

/**
 * Compute aggregate station multiplier effects from current upgrade levels.
 */
export function getUpgradeEffects(economy, dungeonData) {
  const levels = economy?.upgrades || {};
  let yieldMult = 1;
  let stimMult = 1;
  let aftercareMult = 1;
  let stressMult = 1;
  let staminaRecMult = 1;

  for (const u of dungeonData?.upgrades || []) {
    const extraLevels = Math.max(0, (levels[u.id] || 1) - 1);
    if (u.yieldBonusPerLevel) yieldMult += extraLevels * u.yieldBonusPerLevel;
    if (u.stimulationBonusPerLevel) stimMult += extraLevels * u.stimulationBonusPerLevel;
    if (u.aftercareBonusPerLevel) aftercareMult += extraLevels * u.aftercareBonusPerLevel;
    if (u.stressReductionPerLevel) stressMult = Math.max(0.45, stressMult - extraLevels * u.stressReductionPerLevel);
    if (u.staminaRecoveryPerLevel) staminaRecMult += extraLevels * u.staminaRecoveryPerLevel;
  }

  return {
    yieldMult,
    stimMult,
    aftercareMult,
    stressMult,
    staminaRecMult
  };
}

export function getUpgradeCost(upgradeDef, currentLevel) {
  const nextIdx = Math.max(0, currentLevel - 1);
  const rawCostDeciml = upgradeDef.baseRawCostDeciml + nextIdx * (upgradeDef.rawCostStepDeciml || 0);
  let refinedCostDeciml = 0;
  if (upgradeDef.refinedCostStartLevel && currentLevel + 1 >= upgradeDef.refinedCostStartLevel) {
    const rIdx = Math.max(0, currentLevel + 1 - upgradeDef.refinedCostStartLevel);
    refinedCostDeciml = (upgradeDef.baseRefinedCostDeciml || 0) + rIdx * (upgradeDef.refinedCostStepDeciml || 0);
  }
  return { rawCostDeciml, refinedCostDeciml };
}

/**
 * Atomic, overflow-safe ledger mutation for raw (ml) or refined (高纯 ml) essence.
 */
export function applyEssenceTransaction(state, {
  resource = 'raw',
  deltaDeciml,
  reason = '',
  source = '系统',
  npcId = null,
  dungeonData = null
}) {
  const econ = ensureEconomyState(state, dungeonData);
  const cfg = getEconomyConfig(dungeonData);

  if (resource !== 'raw' && resource !== 'refined') {
    return { ok: false, message: '无效的资源类型。' };
  }
  if (!isValidSafeInt(deltaDeciml)) {
    return { ok: false, message: '数量必须为有效的 0.1 ml 整数单位。' };
  }
  if (deltaDeciml === 0) {
    return { ok: true, appliedDeltaDeciml: 0, overflowLossDeciml: 0, balanceAfterDeciml: resource === 'raw' ? econ.essenceDeciml : econ.refinedDeciml };
  }

  const field = resource === 'raw' ? 'essenceDeciml' : 'refinedDeciml';
  const before = econ[field];
  const candidate = before + deltaDeciml;

  if (!Number.isSafeInteger(candidate)) {
    return { ok: false, message: '事务金额超出安全整数范围。' };
  }
  if (candidate < 0) {
    const unit = resource === 'raw' ? cfg.unitSymbol : cfg.refinedUnitSymbol;
    return { ok: false, message: `${resource === 'raw' ? cfg.unitName : cfg.refinedUnitName}不足（当前 ${formatMl(before, { unit })}）。` };
  }

  let appliedDeltaDeciml = deltaDeciml;
  let overflowLossDeciml = 0;

  if (resource === 'raw' && candidate > econ.vesselCapacityDeciml) {
    overflowLossDeciml = candidate - econ.vesselCapacityDeciml;
    econ.essenceDeciml = econ.vesselCapacityDeciml;
    econ.overflowLossDeciml += overflowLossDeciml;
    appliedDeltaDeciml = econ.vesselCapacityDeciml - before;
  } else {
    econ[field] = candidate;
  }

  if (resource === 'raw') {
    if (appliedDeltaDeciml > 0) {
      econ.totalEarnedDeciml += appliedDeltaDeciml;
      const key = source || '其他入账';
      econ.sourcesBreakdown[key] = (econ.sourcesBreakdown[key] || 0) + appliedDeltaDeciml;
    }
    if (appliedDeltaDeciml < 0) {
      const absSpend = Math.abs(appliedDeltaDeciml);
      econ.totalSpentDeciml += absSpend;
      const key = source || '其他支出';
      econ.sinksBreakdown[key] = (econ.sinksBreakdown[key] || 0) + absSpend;
    }
  }

  const entry = {
    id: `led_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    day: state.clock?.day ?? 1,
    time: state.clock ? formatClock(state.clock) : '00:00',
    resource,
    deltaDeciml: appliedDeltaDeciml,
    balanceAfterDeciml: econ[field],
    overflowLossDeciml,
    reason,
    source,
    npcId
  };

  econ.ledger.unshift(entry);
  if (econ.ledger.length > cfg.ledgerLimit) {
    econ.ledger.length = cfg.ledgerLimit;
  }

  return {
    ok: true,
    appliedDeltaDeciml,
    overflowLossDeciml,
    balanceAfterDeciml: econ[field],
    entry
  };
}

/**
 * Piecewise tension yield multiplier: sweet spot [60, 85] pays peak bonus; >=95 drops steeply.
 */
export function tensionCurve(tension) {
  const t = clamp(tension ?? 0, 0, 100);
  if (t >= 95) return 0.3;
  if (t > 85) return 1.15;
  if (t >= 60) {
    // Linear ramp 1.4 -> 1.8 across the golden window [60, 85]
    return 1.4 + ((t - 60) / 25) * 0.4;
  }
  if (t >= 20) return 1.0 + ((t - 20) / 40) * 0.25;
  return 0.6;
}

export function habituationDecay(recentSameGroupCount, factor = 0.25) {
  const n = Math.max(0, Number.isFinite(recentSameGroupCount) ? recentSameGroupCount : 0);
  return 1 / (1 + factor * n);
}

export function disciplineBonus(discipline) {
  return 1 + 0.005 * clamp(discipline ?? 0, 0, 100);
}

export function reserveYieldMultiplier(reserve) {
  const r = clamp(reserve ?? 50, 0, 100);
  if (r >= 75) return 1.2;
  if (r >= 40) return 1.0;
  if (r >= 20) return 0.65;
  return 0.28;
}

/**
 * Personalized hourly reserve accumulation rate based on body mass, age, rest, nutrition, and recovery state.
 */
export function computeReserveRefillRatePerHour(charDef, npc, session = null) {
  const baseHours = charDef?.refillHours || 48;
  const baseRate = 100 / baseHours;
  const weight = charDef?.weightKg || 75;
  const age = charDef?.age || 28;
  const bodyFactor = 0.92 + (weight - 70) * 0.005 + (age <= 25 ? 0.12 : age <= 29 ? 0.05 : 0);
  const sleepFactor = npc?.sleeping ? 1.35 : 1.0;
  const isEating = (npc?.activity || '').includes('吃') || (npc?.activity || '').includes('餐');
  const nutritionFactor = isEating ? 1.25 : npc?.hunger === 'famished' ? 0.50 : npc?.hunger === 'hungry' ? 0.80 : 1.08;
  const fatigueFactor = (session && (session.sessionState === 'OVERLOAD' || (session.stamina ?? 80) < 25)) ? 0.55 : 1.0;
  const overPenaltyFactor = (npc?.overExtractPenaltyMin || 0) > 0 ? 0.55 : 1.0;
  return Math.max(0.4, baseRate * bodyFactor * sleepFactor * nutritionFactor * fatigueFactor * overPenaltyFactor);
}

export function tagYieldMultiplier(activeTags = []) {
  const set = new Set(activeTags.map((t) => t.tag));
  let mult = 1;
  if (set.has('COLLAR_CHECKED')) mult *= 1.1;
  if (set.has('RESTRAINED')) mult *= 1.25;
  if (set.has('BLINDFOLDED')) mult *= 1.35;
  if (set.has('HEIGHTENED_SENSE')) mult *= 1.08;
  return mult;
}

/**
 * Pure yield calculation for one dungeon action. Returns integer deciml and full breakdown.
 * Preview ALWAYS uses this exact function so displayed +ml matches actual deposit before tank overflow.
 */
export function computeActionYieldDeciml({
  action,
  targetNpc,
  session,
  economy,
  dungeonData
}) {
  const baseDeciml = action?.economy?.baseYieldDeciml || 0;
  if (baseDeciml <= 0) {
    return {
      yieldDeciml: 0,
      isOverExtract: false,
      breakdown: { baseDeciml: 0, tensionMult: 1, reserveMult: 1, discMult: 1, habMult: 1, tagMult: 1, facilityMult: 1, targetMult: 1 }
    };
  }
  const cfg = getEconomyConfig(dungeonData);
  const effects = getUpgradeEffects(economy, dungeonData);
  const recentCount = (session?.recentGroups || []).filter((g) => g === action.habituationGroup).length;

  const tensionMult = action.economy.scalesWithTension ? tensionCurve(targetNpc?.tension ?? 30) : 1;
  const reserveVal = targetNpc?.reserve ?? 50;
  const reserveMult = reserveYieldMultiplier(reserveVal);
  const discMult = disciplineBonus(targetNpc?.disciplineTraining ?? 20);
  const habMult = habituationDecay(recentCount, cfg.habituationFactor);
  const tagMult = tagYieldMultiplier(session?.activeTags || []);
  const facilityMult = effects.yieldMult * (action.category === 'STIMULATION' ? effects.stimMult : 1);
  const targetMult = targetNpc?.id === 'jason' ? 1.35 : 1.0;

  const raw = baseDeciml * tensionMult * reserveMult * discMult * habMult * tagMult * facilityMult * targetMult;
  const yieldDeciml = Math.max(1, Math.round(raw));

  return {
    yieldDeciml,
    isOverExtract: reserveVal < (cfg.overExtractReserve ?? 20),
    breakdown: {
      baseDeciml,
      tensionMult: Number(tensionMult.toFixed(2)),
      reserveMult: Number(reserveMult.toFixed(2)),
      discMult: Number(discMult.toFixed(2)),
      habMult: Number(habMult.toFixed(2)),
      tagMult: Number(tagMult.toFixed(2)),
      facilityMult: Number(facilityMult.toFixed(2)),
      targetMult
    }
  };
}

/**
 * Lossy sink: refine raw 能量精华 (100.0 ml) into 高纯精华 (10.0 ml).
 */
export function refineEssence(state, dungeonData, batches = 1) {
  const cfg = getEconomyConfig(dungeonData);
  if (!isValidSafeInt(batches) || batches < 1) {
    return { ok: false, message: '提纯批次必须为正整数。' };
  }
  const rawCost = cfg.refineInputDeciml * batches;
  const refinedGain = cfg.refineOutputDeciml * batches;

  const spendRes = applyEssenceTransaction(state, {
    resource: 'raw',
    deltaDeciml: -rawCost,
    reason: `提纯浓缩（${batches} 批）`,
    source: '提纯室',
    dungeonData
  });
  if (!spendRes.ok) return spendRes;

  const gainRes = applyEssenceTransaction(state, {
    resource: 'refined',
    deltaDeciml: refinedGain,
    reason: `提纯产出（${batches} 批）`,
    source: '提纯室',
    dungeonData
  });

  state.logs.unshift({
    id: `refine_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '提纯室 · 浓缩结算',
    text: `消耗 ${formatMl(rawCost)} 浓缩提纯为 ${formatMl(refinedGain, { unit: cfg.refinedUnitSymbol })}。`,
    category: 'economy'
  });

  return { ok: true, rawCostDeciml: rawCost, refinedGainDeciml: refinedGain, balanceRawDeciml: spendRes.balanceAfterDeciml, balanceRefinedDeciml: gainRes.balanceAfterDeciml };
}

/**
 * Bridge between 能量精华 (ml) and existing buyer Funds ($) + Exposure risk.
 */
export function exportEssenceForFunds(state, dungeonData, rawDeciml) {
  const cfg = getEconomyConfig(dungeonData);
  if (!isValidSafeInt(rawDeciml) || rawDeciml < 100) {
    return { ok: false, message: '冷链出货单笔至少需 10.0 ml。' };
  }
  const spendRes = applyEssenceTransaction(state, {
    resource: 'raw',
    deltaDeciml: -rawDeciml,
    reason: '冷链变现出货',
    source: '买家渠道',
    dungeonData
  });
  if (!spendRes.ok) return spendRes;

  const mlWhole = rawDeciml / ESSENCE_SCALE;
  const usdGain = Math.round(mlWhole * cfg.exportRateUsdPerMl);
  const exposureDelta = clamp(Math.ceil(mlWhole / 15), 1, 12);

  state.metrics.funds += usdGain;
  state.metrics.exposure = clamp(state.metrics.exposure + exposureDelta);
  state.metrics.deliveriesCompleted += 1;

  const logEntry = {
    id: `export_ml_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '冷链变现 · 精华出货',
    text: `将 ${formatMl(rawDeciml)} 能量精华经匿名冷链交割，资金入账 $${usdGain.toLocaleString()}，外部暴露度 +${exposureDelta}。`,
    category: 'buyer'
  };
  state.logs.unshift(logEntry);

  return { ok: true, exportedDeciml: rawDeciml, usdGain, exposureDelta, funds: state.metrics.funds, exposure: state.metrics.exposure };
}

export function purchaseDungeonUpgrade(state, dungeonData, upgradeId) {
  const econ = ensureEconomyState(state, dungeonData);
  const def = (dungeonData?.upgrades || []).find((u) => u.id === upgradeId);
  if (!def) return { ok: false, message: '未找到指定设施升级项。' };

  const curLevel = econ.upgrades[upgradeId] || 1;
  if (curLevel >= def.maxLevel) {
    return { ok: false, message: `「${def.name}」已达最高等级（Lv.${def.maxLevel}）。` };
  }

  const { rawCostDeciml, refinedCostDeciml } = getUpgradeCost(def, curLevel);
  if (econ.essenceDeciml < rawCostDeciml) {
    return { ok: false, message: `能量精华不足，升级需 ${formatMl(rawCostDeciml)}。` };
  }
  if (refinedCostDeciml > 0 && econ.refinedDeciml < refinedCostDeciml) {
    return { ok: false, message: `高纯精华不足，升级需 ${formatMl(refinedCostDeciml, { unit: '高纯 ml' })}。` };
  }

  // Commit both deductions atomically after pre-check
  applyEssenceTransaction(state, {
    resource: 'raw',
    deltaDeciml: -rawCostDeciml,
    reason: `升级 ${def.name} Lv.${curLevel}→Lv.${curLevel + 1}`,
    source: '设施扩建',
    dungeonData
  });
  if (refinedCostDeciml > 0) {
    applyEssenceTransaction(state, {
      resource: 'refined',
      deltaDeciml: -refinedCostDeciml,
      reason: `升级 ${def.name} Lv.${curLevel}→Lv.${curLevel + 1}`,
      source: '设施扩建',
      dungeonData
    });
  }

  econ.upgrades[upgradeId] = curLevel + 1;
  if (def.capacityBonusDeciml) {
    econ.vesselCapacityDeciml += def.capacityBonusDeciml;
  }

  const logEntry = {
    id: `upg_${upgradeId}_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '设施扩建 · 升级完成',
    text: `「${def.name}」升至 Lv.${curLevel + 1}${def.capacityBonusDeciml ? `，储液上限提升至 ${formatMl(econ.vesselCapacityDeciml)}` : ''}。`,
    category: 'economy'
  };
  state.logs.unshift(logEntry);

  return {
    ok: true,
    upgradeId,
    newLevel: curLevel + 1,
    rawCostDeciml,
    refinedCostDeciml,
    vesselCapacityDeciml: econ.vesselCapacityDeciml
  };
}

/**
 * Direct buyer order fulfillment sink: spend raw or refined essence (ml) to earn funds and adjust exposure.
 */
export function fulfillEssenceOrder(state, dungeonData, orderId) {
  const def = (dungeonData?.orders || []).find((o) => o.id === orderId);
  if (!def) return { ok: false, message: '未找到指定订单。' };

  const spendRes = applyEssenceTransaction(state, {
    resource: def.resource || 'raw',
    deltaDeciml: -def.costDeciml,
    reason: `订单交付：${def.name}`,
    source: '订单交付',
    dungeonData
  });
  if (!spendRes.ok) return spendRes;

  state.metrics.funds += def.fundsReward || 0;
  state.metrics.exposure = clamp(state.metrics.exposure + (def.exposureDelta || 0), 0, 100);
  state.metrics.deliveriesCompleted += 1;

  const unit = def.resource === 'refined' ? '高纯 ml' : 'ml';
  const logEntry = {
    id: `ord_${orderId}_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '订单交付 · 冷链结算',
    text: `交付 ${formatMl(def.costDeciml, { unit })} 完成「${def.name}」，入账 $${(def.fundsReward || 0).toLocaleString()}，暴露度 ${def.exposureDelta >= 0 ? `+${def.exposureDelta}` : def.exposureDelta}。`,
    category: 'buyer'
  };
  state.logs.unshift(logEntry);
  return { ok: true, orderId, funds: state.metrics.funds, exposure: state.metrics.exposure, logEntry };
}

/**
 * Facility skill sink: spend raw essence (ml) to calm captive stress / restore focus or damp exposure.
 */
export function spendEssenceSkill(state, data, skillId) {
  const dungeonData = data?.dungeon;
  const def = (dungeonData?.skills || []).find((s) => s.id === skillId);
  if (!def) return { ok: false, message: '未找到指定技能。' };

  const spendRes = applyEssenceTransaction(state, {
    resource: def.resource || 'raw',
    deltaDeciml: -def.costDeciml,
    reason: `设施技能：${def.displayName || def.name}`,
    source: '技能消耗',
    dungeonData
  });
  if (!spendRes.ok) return spendRes;

  const eff = def.effects || {};
  if (eff.exposureDelta) {
    state.metrics.exposure = clamp(state.metrics.exposure + eff.exposureDelta, 0, 100);
  }
  if (eff.stressDelta || eff.focusDelta) {
    for (const ch of data?.characters || []) {
      if (ch.faction !== 'captive') continue;
      const npc = state.npcs?.[ch.id];
      const sess = state.dungeon?.sessions?.[ch.id];
      if (npc && eff.focusDelta) npc.focus = clamp((npc.focus ?? 85) + eff.focusDelta, 0, 100);
      if (sess && eff.stressDelta) sess.stress = clamp(sess.stress + eff.stressDelta, 0, 100);
    }
  }

  const logEntry = {
    id: `skill_${skillId}_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '设施技能 · 精华耗用',
    text: `启用「${def.displayName || def.name}」（消耗 ${formatMl(def.costDeciml)}），效果已即时生效。`,
    category: 'economy'
  };
  state.logs.unshift(logEntry);
  return { ok: true, skillId, exposure: state.metrics.exposure, logEntry };
}

/**
 * Record self-loss caused by prolonged reserve backlog (STRICTLY loss only — NEVER deposited into essenceDeciml!).
 */
export function recordBacklogLoss(state, npc, lostReserveUnits, dungeonData = null) {
  const econ = ensureEconomyState(state, dungeonData);
  const lossDeciml = Math.max(10, Math.round(lostReserveUnits * 8));
  econ.backlogLossDeciml += lossDeciml;
  const entry = {
    id: `bkloss_${npc.id}_${Date.now()}`,
    day: state.clock?.day ?? 1,
    time: state.clock ? formatClock(state.clock) : '00:00',
    resource: 'raw',
    deltaDeciml: 0,
    balanceAfterDeciml: econ.essenceDeciml,
    overflowLossDeciml: lossDeciml,
    reason: `${npc.shortName} · 积压自行损耗（未入账）`,
    source: '积压损耗',
    npcId: npc.id
  };
  econ.ledger.unshift(entry);
  const cfg = getEconomyConfig(dungeonData);
  if (econ.ledger.length > cfg.ledgerLimit) econ.ledger.length = cfg.ledgerLimit;
  return { lossDeciml, entry };
}
