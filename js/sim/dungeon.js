// Pure adult-discipline dungeon interaction state machine (zero DOM dependencies).
// Enforces strict precondition validation, idempotency nonces, overload protection,
// aftercare crystallization payouts, and fade-to-black aftermath summaries.

import { addMemory } from './memory.js';
import { adjustRelationship, clamp } from './relationships.js';
import { formatClock } from './state.js';
import { getTensionTier } from './settlement.js';
import {
  applyEssenceTransaction,
  computeActionYieldDeciml,
  ensureEconomyState,
  formatMl,
  getEconomyConfig,
  getUpgradeEffects,
  reserveYieldMultiplier
} from './economy.js';

const NONCE_HISTORY_LIMIT = 24;
const RECENT_GROUPS_LIMIT = 8;

export const FALLBACK_SESSION_STATES = {
  IDLE: { label: '待命', color: '#8b93a6', desc: '未开启本轮规程。' },
  PREPARED: { label: '就绪', color: '#5d90b8', desc: '已进入规程秩序。' },
  ENGAGED: { label: '受控', color: '#c98b3e', desc: '互动节奏已建立。' },
  PEAK: { label: '临界高产', color: '#d96b48', desc: '高张力黄金窗口，产出倍增。' },
  OVERLOAD: { label: '过载锁定', color: '#c4423d', desc: '压力过高或体力见底，须先奖赏或安抚。' },
  AFTERCARE: { label: '安抚收尾', color: '#5fa378', desc: '正在解锁并结晶结算。' },
  RESTING: { label: '休整冷却', color: '#738294', desc: '短时休整恢复中。' }
};

export function getAbsoluteMinutes(state) {
  const day = Math.max(1, state.clock?.day ?? 1);
  const hour = state.clock?.hour ?? 0;
  const minute = state.clock?.minute ?? 0;
  return (day - 1) * 24 * 60 + hour * 60 + minute;
}

export function getSessionStateMeta(sessionState, dungeonData) {
  return dungeonData?.sessionStates?.[sessionState]
    || FALLBACK_SESSION_STATES[sessionState]
    || FALLBACK_SESSION_STATES.IDLE;
}

function createNpcSession(npcId, npcState) {
  const isStaff = npcId === 'leon' || npcId === 'marco' || npcId === 'joe' || npcId === 'felix';
  return {
    sessionState: 'IDLE',
    stamina: npcState?.sedated ? 72 : 88,
    stress: isStaff ? 14 : 26,
    trust: clamp(npcState?.affection ?? (isStaff ? 48 : 20), 0, 100),
    activeTags: [], // [{ tag, label, expiresAtMin }]
    cooldowns: {}, // { [actionId]: readyAtMin }
    recentGroups: [],
    aftercarePoolDeciml: 0,
    peakCount: 0,
    restUntilMin: 0,
    comboCount: 0,
    totalActions: 0
  };
}

export function createInitialDungeonState(npcs = {}, dungeonData = null) {
  const sessions = {};
  for (const [id, npc] of Object.entries(npcs)) {
    if (id === 'justin') continue;
    sessions[id] = createNpcSession(id, npc);
  }
  const cfg = getEconomyConfig(dungeonData);
  return {
    version: dungeonData?.version || '1.0.0',
    sessions,
    passiveAccMinutes: 0,
    passiveIntervalMin: cfg.passiveIntervalMin,
    recentNonces: []
  };
}

/**
 * Migrate legacy saves cleanly without clobbering existing fields.
 */
export function ensureDungeonState(state, dungeonData = null) {
  ensureEconomyState(state, dungeonData);
  if (!state.dungeon || typeof state.dungeon !== 'object') {
    state.dungeon = createInitialDungeonState(state.npcs || {}, dungeonData);
    return state.dungeon;
  }
  if (!state.dungeon.sessions || typeof state.dungeon.sessions !== 'object') {
    state.dungeon.sessions = {};
  }
  for (const [id, npc] of Object.entries(state.npcs || {})) {
    if (id === 'justin') continue;
    if (!state.dungeon.sessions[id] || typeof state.dungeon.sessions[id] !== 'object') {
      state.dungeon.sessions[id] = createNpcSession(id, npc);
    } else {
      const s = state.dungeon.sessions[id];
      if (!FALLBACK_SESSION_STATES[s.sessionState]) s.sessionState = 'IDLE';
      s.stamina = clamp(s.stamina ?? 85, 0, 100);
      s.stress = clamp(s.stress ?? 20, 0, 100);
      s.trust = clamp(s.trust ?? 20, 0, 100);
      if (!Array.isArray(s.activeTags)) s.activeTags = [];
      if (!s.cooldowns || typeof s.cooldowns !== 'object') s.cooldowns = {};
      if (!Array.isArray(s.recentGroups)) s.recentGroups = [];
      if (!Number.isSafeInteger(s.aftercarePoolDeciml) || s.aftercarePoolDeciml < 0) s.aftercarePoolDeciml = 0;
      if (!Number.isSafeInteger(s.comboCount) || s.comboCount < 0) s.comboCount = 0;
      if (!Number.isSafeInteger(s.peakCount) || s.peakCount < 0) s.peakCount = 0;
      if (!Number.isSafeInteger(s.totalActions) || s.totalActions < 0) s.totalActions = 0;
      if (typeof s.restUntilMin !== 'number' || !Number.isFinite(s.restUntilMin)) s.restUntilMin = 0;
    }
    if (typeof npc.focus !== 'number' || !Number.isFinite(npc.focus)) npc.focus = 85;
    if (typeof npc.backlogHours !== 'number' || !Number.isFinite(npc.backlogHours)) npc.backlogHours = 0;
    if (typeof npc.overExtractPenaltyMin !== 'number' || !Number.isFinite(npc.overExtractPenaltyMin)) npc.overExtractPenaltyMin = 0;
  }
  if (!Array.isArray(state.dungeon.recentNonces)) state.dungeon.recentNonces = [];
  if (typeof state.dungeon.passiveAccMinutes !== 'number' || !Number.isFinite(state.dungeon.passiveAccMinutes)) {
    state.dungeon.passiveAccMinutes = 0;
  }
  return state.dungeon;
}

function pruneExpiredTags(session, nowMin) {
  session.activeTags = session.activeTags.filter((t) => t.expiresAtMin > nowMin);
}

function hasTag(session, tag) {
  return session.activeTags.some((t) => t.tag === tag);
}

function addOrRefreshTag(session, { tag, label, durationMin }, nowMin) {
  const expiresAtMin = nowMin + Math.max(5, durationMin || 60);
  const existing = session.activeTags.find((t) => t.tag === tag);
  if (existing) {
    existing.label = label || existing.label;
    existing.expiresAtMin = Math.max(existing.expiresAtMin, expiresAtMin);
  } else {
    session.activeTags.push({ tag, label: label || tag, expiresAtMin });
  }
}

function removeTags(session, tags = []) {
  if (!tags || tags.length === 0) return;
  const rm = new Set(tags);
  session.activeTags = session.activeTags.filter((t) => !rm.has(t.tag));
}

function computeNextSessionState(currentState, action, targetNpc, session, nowMin) {
  if (action.category === 'AFTERCARE') {
    session.restUntilMin = nowMin + 35;
    return 'RESTING';
  }
  if (session.stress >= 90 || session.stamina <= 5) {
    return 'OVERLOAD';
  }
  if (currentState === 'OVERLOAD') {
    if (action.category === 'REWARD' && session.stress < 82 && session.stamina > 5) {
      return targetNpc.tension >= 75 ? 'PEAK' : 'ENGAGED';
    }
    return 'OVERLOAD';
  }
  if (action.category === 'COMMAND' && (currentState === 'IDLE' || currentState === 'RESTING')) {
    return 'PREPARED';
  }
  if (action.category === 'CONDITIONING' || action.category === 'STIMULATION') {
    if (targetNpc.tension >= 78 && session.stress < 75) return 'PEAK';
    return 'ENGAGED';
  }
  if (action.category === 'REWARD') {
    if (currentState === 'IDLE' || currentState === 'RESTING') return currentState;
    if (targetNpc.tension >= 78 && session.stress < 75) return 'PEAK';
    return currentState === 'PREPARED' ? 'PREPARED' : 'ENGAGED';
  }
  return currentState;
}

/**
 * Evaluate every configured dungeon action for a target NPC with live lock reasons and estimated ml yield.
 */
export function getAvailableDungeonActions(state, data, npcId) {
  const dungeonData = data?.dungeon;
  if (!dungeonData?.actions) return [];
  const dungeon = ensureDungeonState(state, dungeonData);
  const econ = ensureEconomyState(state, dungeonData);
  const npc = state.npcs?.[npcId];
  const session = dungeon.sessions?.[npcId];
  if (!npc || !session || npcId === 'justin') return [];

  const nowMin = getAbsoluteMinutes(state);
  pruneExpiredTags(session, nowMin);

  return dungeonData.actions.map((action) => {
    const locks = [];
    const req = action.requirements || {};
    const costs = action.costs || {};
    const readyAt = session.cooldowns[action.id] || 0;
    const cooldownRemainingMin = Math.max(0, Math.ceil(readyAt - nowMin));

    if (npcId === 'jason' && npc.sedated) {
      locks.push('目标处于药效深睡期（待 10:00 苏醒）');
    } else if (npc.sleeping) {
      locks.push('目标正在睡眠中');
    }

    if (Array.isArray(req.allowedStates) && req.allowedStates.length > 0 && !req.allowedStates.includes(session.sessionState)) {
      const allowedNames = req.allowedStates.map((st) => getSessionStateMeta(st, dungeonData).label).join('/');
      locks.push(`需状态：${allowedNames}`);
    }
    if ((req.minStamina || 0) > 0 && session.stamina < req.minStamina) {
      locks.push(`需体力 ≥ ${req.minStamina}`);
    }
    if ((req.minDiscipline || 0) > 0 && (npc.disciplineTraining ?? 0) < req.minDiscipline) {
      locks.push(`需纪律 ≥ ${req.minDiscipline}`);
    }
    if ((req.minTrust || 0) > 0 && session.trust < req.minTrust) {
      locks.push(`需信任 ≥ ${req.minTrust}`);
    }
    for (const t of req.requiredTags || []) {
      if (!hasTag(session, t)) locks.push(`需状态标签：${t}`);
    }
    if (Array.isArray(req.requiredTagsAny) && req.requiredTagsAny.length > 0) {
      if (!req.requiredTagsAny.some((t) => hasTag(session, t))) {
        locks.push(`需任一标签：${req.requiredTagsAny.map((t) => (t === 'RESTRAINED' ? '限时拘束' : t === 'BLINDFOLDED' ? '感官遮蔽' : t)).join('/')}`);
      }
    }
    for (const t of req.forbiddenTags || []) {
      if (hasTag(session, t)) locks.push(t === 'OVERLOADED' ? '过载锁定中，须先安抚或奖赏' : `不可带标签：${t}`);
    }
    if (req.requiredStation?.id) {
      const curLv = econ.upgrades[req.requiredStation.id] || 1;
      if (curLv < req.requiredStation.minLevel) {
        const upgDef = (dungeonData.upgrades || []).find((u) => u.id === req.requiredStation.id);
        locks.push(`需${upgDef?.name || req.requiredStation.id} Lv.${req.requiredStation.minLevel}`);
      }
    }
    if ((costs.essenceDeciml || 0) > 0 && econ.essenceDeciml < costs.essenceDeciml) {
      locks.push(`需能量精华 ${formatMl(costs.essenceDeciml)}`);
    }
    if (cooldownRemainingMin > 0) {
      locks.push(`冷却 ${cooldownRemainingMin} 分钟`);
    }

    const yieldCalc = computeActionYieldDeciml({
      action,
      targetNpc: npc,
      session,
      economy: econ,
      dungeonData
    });

    let aftercarePreviewDeciml = 0;
    if (action.economy?.settleAftercarePool && session.aftercarePoolDeciml > 0) {
      const effects = getUpgradeEffects(econ, dungeonData);
      const trustMult = 0.75 + (session.trust / 100) * 0.75;
      aftercarePreviewDeciml = Math.max(1, Math.round(session.aftercarePoolDeciml * 0.38 * trustMult * effects.aftercareMult));
    }

    return {
      action,
      enabled: locks.length === 0,
      lockReasons: locks,
      cooldownRemainingMin,
      estimatedYieldDeciml: yieldCalc.yieldDeciml,
      isOverExtract: Boolean(yieldCalc.isOverExtract),
      aftercarePreviewDeciml,
      yieldBreakdown: yieldCalc.breakdown
    };
  });
}

/**
 * Strictly execute a dungeon interaction with full re-validation, atomic essence settlement,
 * memory/log writeback, and fade-to-black aftermath summary.
 */
export function executeDungeonAction(state, data, { npcId, actionId, nonce = null }) {
  const dungeonData = data?.dungeon;
  if (!dungeonData?.actions) return { ok: false, message: '缺少地牢行为配置。' };
  const dungeon = ensureDungeonState(state, dungeonData);
  const econ = ensureEconomyState(state, dungeonData);

  if (nonce && dungeon.recentNonces.includes(String(nonce))) {
    return { ok: false, duplicate: true, message: '重复的动作请求已被拦截。' };
  }

  const npc = state.npcs?.[npcId];
  const session = dungeon.sessions?.[npcId];
  if (!npc || !session || npcId === 'justin') {
    return { ok: false, message: '未找到有效的互动目标。' };
  }

  const evaluated = getAvailableDungeonActions(state, data, npcId).find((item) => item.action.id === actionId);
  if (!evaluated) return { ok: false, message: '未找到指定地牢行为。' };
  if (!evaluated.enabled) {
    return { ok: false, message: evaluated.lockReasons[0] || '当前条件未满足。', lockReasons: evaluated.lockReasons };
  }

  const { action } = evaluated;
  const nowMin = getAbsoluteMinutes(state);
  const timeStr = formatClock(state.clock);
  const effects = action.effects || {};
  const costs = action.costs || {};
  const upgEffects = getUpgradeEffects(econ, dungeonData);

  // Record nonce for idempotency guard
  if (nonce) {
    dungeon.recentNonces.push(String(nonce));
    if (dungeon.recentNonces.length > NONCE_HISTORY_LIMIT) {
      dungeon.recentNonces.shift();
    }
  }

  // Deduct essence cost first if applicable
  if ((costs.essenceDeciml || 0) > 0) {
    const spend = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: -costs.essenceDeciml,
      reason: `地牢互动支出：${action.displayName}`,
      source: '地牢规程',
      npcId,
      dungeonData
    });
    if (!spend.ok) return spend;
  }

  // Compute actual yield and deposit into essence tank
  let yieldDeciml = evaluated.estimatedYieldDeciml;
  let overflowLossDeciml = 0;
  let aftercareBonusDeciml = 0;

  if (yieldDeciml > 0) {
    const gain = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: yieldDeciml,
      reason: `${npc.shortName} · ${action.displayName}`,
      source: '地牢提取',
      npcId,
      dungeonData
    });
    yieldDeciml = gain.appliedDeltaDeciml;
    overflowLossDeciml = gain.overflowLossDeciml;
    if (action.economy?.contributesToAftercarePool) {
      session.aftercarePoolDeciml += Math.max(0, gain.appliedDeltaDeciml + gain.overflowLossDeciml);
    }
  }

  // Settle aftercare crystallization pool
  if (action.economy?.settleAftercarePool && session.aftercarePoolDeciml > 0) {
    const trustMult = 0.75 + (session.trust / 100) * 0.75;
    // If recovering from OVERLOAD, aftercare crystallization pays a reduced 65% rate (risk/reward!)
    const overloadPenalty = session.sessionState === 'OVERLOAD' ? 0.65 : 1.0;
    const rawBonus = Math.max(1, Math.round(session.aftercarePoolDeciml * 0.38 * trustMult * upgEffects.aftercareMult * overloadPenalty));
    const bonusRes = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: rawBonus,
      reason: `${npc.shortName} · 安抚结晶收尾`,
      source: '安抚收尾',
      npcId,
      dungeonData
    });
    aftercareBonusDeciml = bonusRes.appliedDeltaDeciml;
    overflowLossDeciml += bonusRes.overflowLossDeciml;
    session.aftercarePoolDeciml = 0;
    session.comboCount = 0;
  }

  // Apply attribute deltas safely clamped to [0, 100]
  const rawStressDelta = effects.stressDelta || 0;
  const scaledStressDelta = rawStressDelta > 0
    ? Math.max(1, Math.round(rawStressDelta * upgEffects.stressMult))
    : rawStressDelta;

  session.stamina = clamp(session.stamina - (costs.stamina || 0), 0, 100);
  session.stress = clamp(session.stress + scaledStressDelta, 0, 100);
  session.trust = clamp(session.trust + (effects.trustDelta || 0), 0, 100);
  npc.tension = clamp((npc.tension ?? 30) + (effects.tensionDelta || 0), 0, 100);
  npc.reserve = clamp((npc.reserve ?? 50) + (effects.reserveDelta || 0), 0, 100);
  npc.disciplineTraining = clamp((npc.disciplineTraining ?? 20) + (effects.disciplineDelta || 0), 0, 100);
  if ((effects.reserveDelta || 0) < 0 || yieldDeciml > 0 || aftercareBonusDeciml > 0) {
    npc.backlogHours = 0;
  }
  const overExtractTriggered = Boolean(evaluated.isOverExtract && action.category === 'STIMULATION');
  if (overExtractTriggered) {
    session.stamina = clamp(session.stamina - 8, 0, 100);
    session.stress = clamp(session.stress + 10, 0, 100);
    session.trust = clamp(session.trust - 5, 0, 100);
    npc.overExtractPenaltyMin = getEconomyConfig(dungeonData).overExtractPenaltyMin || 240;
    npc.focus = clamp((npc.focus ?? 85) - 8, 0, 100);
  }

  if (npcId === 'jason' && action.category === 'STIMULATION') {
    npc.sensitivityFloor = clamp((npc.sensitivityFloor ?? 18) + (action.intensityTier >= 3 ? 2 : 1), 10, 85);
    npc.sensitivityCurrent = clamp(Math.max(npc.sensitivityFloor, (npc.sensitivityCurrent ?? 18) + action.intensityTier * 3));
    if (action.intensityTier >= 2) npc.hunger = 'famished';
  }
  if (npcId === 'jason' && action.id === 'reward_ration_treat') {
    npc.hunger = 'ok';
  }

  // Tag clearing and application
  removeTags(session, effects.clearTags);
  for (const tagDef of effects.applyTags || []) {
    addOrRefreshTag(session, tagDef, nowMin);
  }

  // Relationship adjustments (obedience vs genuine affection)
  const relRes = adjustRelationship(state, npcId, {
    persona: 'molong',
    delta: action.category === 'AFTERCARE' || action.category === 'REWARD' ? 3 : (action.intensityTier >= 3 ? -2 : 1),
    affectionDelta: effects.affectionDelta || 0,
    obedienceDelta: effects.obedienceDelta || 0
  });

  // Update habituation history & cooldown
  session.recentGroups.push(action.habituationGroup || action.id);
  if (session.recentGroups.length > RECENT_GROUPS_LIMIT) {
    session.recentGroups.shift();
  }
  if ((costs.cooldownMin || 0) > 0) {
    session.cooldowns[action.id] = nowMin + costs.cooldownMin;
  }
  session.totalActions += 1;

  // Compute state machine transition & overload protection lock
  const prevSessionState = session.sessionState;
  const nextSessionState = computeNextSessionState(prevSessionState, action, npc, session, nowMin);
  session.sessionState = nextSessionState;
  if (nextSessionState === 'OVERLOAD') {
    addOrRefreshTag(session, { tag: 'OVERLOADED', label: '过载保护', durationMin: 120 }, nowMin);
    session.comboCount = 0;
  } else if (action.category === 'STIMULATION' || action.category === 'CONDITIONING') {
    session.comboCount += 1;
    if (nextSessionState === 'PEAK') session.peakCount += 1;
  }

  const prevMeta = getSessionStateMeta(prevSessionState, dungeonData);
  const nextMeta = getSessionStateMeta(nextSessionState, dungeonData);

  const rewardParts = [];
  if (yieldDeciml > 0) rewardParts.push(`+${formatMl(yieldDeciml)}`);
  if (aftercareBonusDeciml > 0) rewardParts.push(`结晶结算 +${formatMl(aftercareBonusDeciml)}`);
  if ((costs.essenceDeciml || 0) > 0) rewardParts.push(`支出 ${formatMl(costs.essenceDeciml)}`);
  if (overflowLossDeciml > 0) rewardParts.push(`容器溢出损耗 ${formatMl(overflowLossDeciml)}`);
  if (overExtractTriggered) rewardParts.push('⚠ 储备见底过度采集（恢复放缓 4h）');

  const totalMlGainStr = rewardParts.length > 0 ? rewardParts.join('，') : '无直接精华入账';
  const overloadNotice = nextSessionState === 'OVERLOAD'
    ? ' 目标触发过载保护锁定，高强度动作暂已禁用，请尽快执行奖赏或解锁安抚收尾。'
    : '';

  const summary = `【地牢规程 · ${action.displayName}】${action.aftermathNote} 状态：${prevMeta.label} → ${nextMeta.label}；张力定性「${getTensionTier(npc.tension).label}」；${totalMlGainStr}。${overloadNotice}`;

  addMemory(state, npcId, {
    text: `在第 ${state.clock.day} 天 ${timeStr} 经历了「${action.displayName}」${nextSessionState === 'OVERLOAD' ? '并接近承受极限触发了过载停顿' : action.category === 'AFTERCARE' ? '并在结束后的安抚中缓过气来' : ''}。`,
    importance: action.intensityTier >= 3 || action.category === 'AFTERCARE' ? 8 : 6,
    tags: ['地牢', action.category, action.displayName],
    personaContext: 'molong'
  });

  const logEntry = {
    id: `dung_${npcId}_${Date.now()}`,
    day: state.clock.day,
    time: timeStr,
    source: `地牢互动 · ${npc.shortName}`,
    text: summary,
    category: 'dungeon'
  };
  state.logs.unshift(logEntry);

  const aftermathPromptHint = `刚在设施内完成「${action.displayName}」（过程已由系统淡出结算，当前状态为「${nextMeta.label}」）。请严格遵守成人男性与非露骨规则，仅用外在微表情、呼吸节律与符合人设的一两句台词回应，严禁提及任何百分比数字或面板术语。`;

  return {
    ok: true,
    actionId: action.id,
    prevSessionState,
    nextSessionState,
    yieldDeciml,
    aftercareBonusDeciml,
    overflowLossDeciml,
    balanceDeciml: econ.essenceDeciml,
    fadeSettlement: Boolean(action.fadeSettlement || nextSessionState === 'OVERLOAD'),
    fadeTitle: `${action.displayName} · 系统结算`,
    summary,
    aftermathPromptHint,
    relResult: relRes,
    logEntry
  };
}

/**
 * Use an economy consumable (e.g. stamina tonic, calm gel, exposure dampener).
 */
export function useDungeonConsumable(state, data, consumableId, npcId = null) {
  const dungeonData = data?.dungeon;
  const def = (dungeonData?.consumables || []).find((c) => c.id === consumableId);
  if (!def) return { ok: false, message: '未找到指定补给耗材。' };

  const dungeon = ensureDungeonState(state, dungeonData);
  let targetNpc = null;
  let session = null;
  if (def.targetRequired) {
    targetNpc = state.npcs?.[npcId];
    session = dungeon.sessions?.[npcId];
    if (!targetNpc || !session || npcId === 'justin') {
      return { ok: false, message: '请选择有效的适用对象。' };
    }
  }

  const spend = applyEssenceTransaction(state, {
    resource: def.resource || 'raw',
    deltaDeciml: -def.costDeciml,
    reason: `使用耗材：${def.name}${targetNpc ? `（${targetNpc.shortName}）` : ''}`,
    source: '后勤补给',
    npcId: targetNpc ? npcId : null,
    dungeonData
  });
  if (!spend.ok) return spend;

  const eff = def.effects || {};
  if (session) {
    if (eff.staminaDelta) session.stamina = clamp(session.stamina + eff.staminaDelta, 0, 100);
    if (eff.stressDelta) session.stress = clamp(session.stress + eff.stressDelta, 0, 100);
    if (eff.clearOverload) {
      removeTags(session, ['OVERLOADED']);
      if (session.sessionState === 'OVERLOAD') {
        session.sessionState = targetNpc.tension >= 75 ? 'PEAK' : 'ENGAGED';
      }
    }
  }
  if (eff.exposureDelta) {
    state.metrics.exposure = clamp(state.metrics.exposure + eff.exposureDelta, 0, 100);
  }

  const logEntry = {
    id: `cons_${consumableId}_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '后勤补给 · 耗材使用',
    text: `启用「${def.name}」（消耗 ${formatMl(def.costDeciml, { unit: def.resource === 'refined' ? '高纯 ml' : 'ml' })}）${targetNpc ? `作用于 ${targetNpc.name}` : `，外部暴露度调至 ${state.metrics.exposure}`}。`,
    category: 'economy'
  };
  state.logs.unshift(logEntry);

  return { ok: true, consumableId, npcId, logEntry };
}

function clampFloat(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

/**
 * Tick dungeon recovery, tag expiry, RESTING->IDLE transition, and hourly passive essence generation.
 */
export function tickDungeonSimulation(state, data, minsAdvanced) {
  const dungeonData = data?.dungeon;
  if (!dungeonData || minsAdvanced <= 0) return [];
  const dungeon = ensureDungeonState(state, dungeonData);
  const econ = ensureEconomyState(state, dungeonData);
  const cfg = getEconomyConfig(dungeonData);
  const upgEffects = getUpgradeEffects(econ, dungeonData);
  const nowMin = getAbsoluteMinutes(state);
  const hoursDelta = minsAdvanced / 60;
  const events = [];

  for (const [id, session] of Object.entries(dungeon.sessions)) {
    const npc = state.npcs?.[id];
    if (!npc) continue;
    pruneExpiredTags(session, nowMin);

    const restBoost = session.sessionState === 'RESTING' || npc.sleeping ? 2.1 : 1.0;
    const staminaGain = 8.5 * restBoost * upgEffects.staminaRecMult * hoursDelta;
    const stressDrop = 5.5 * restBoost * hoursDelta;
    session.stamina = clampFloat(session.stamina + staminaGain, 0, 100);
    session.stress = clampFloat(session.stress - stressDrop, 0, 100);

    if (session.sessionState === 'RESTING' && nowMin >= session.restUntilMin) {
      session.sessionState = 'IDLE';
    }
    if (session.sessionState === 'OVERLOAD' && session.stress < 60 && session.stamina >= 25 && !hasTag(session, 'OVERLOADED')) {
      session.sessionState = 'IDLE';
    }
    if ((npc.overExtractPenaltyMin || 0) > 0) {
      npc.overExtractPenaltyMin = Math.max(0, npc.overExtractPenaltyMin - minsAdvanced);
    }
  }

  // Hourly passive essence collection strictly backed by real captive reserve (no free printing!)
  dungeon.passiveAccMinutes += minsAdvanced;
  const interval = Math.max(15, cfg.passiveIntervalMin || 60);
  while (dungeon.passiveAccMinutes >= interval) {
    dungeon.passiveAccMinutes -= interval;
    let totalGain = 0;
    let overflowLoss = 0;
    for (const [id, npc] of Object.entries(state.npcs || {})) {
      if (id === 'justin' || npc.sedated || npc.sleeping) continue;
      if ((npc.disciplineTraining ?? 0) < cfg.passiveMinDiscipline) continue;
      if ((npc.reserve ?? 0) < 28) continue;
      const charDef = (data.characters || []).find((c) => c.id === id);
      if (charDef && charDef.faction !== 'captive') continue;
      const rMult = reserveYieldMultiplier(npc.reserve);
      const mult = (id === 'jason' ? 1.4 : 1.0) * upgEffects.yieldMult * rMult * (0.7 + ((npc.disciplineTraining ?? 0) / 100) * 0.6);
      const gainDeciml = Math.max(1, Math.round(cfg.passiveBaseDecimlPerHour * mult));
      const res = applyEssenceTransaction(state, {
        resource: 'raw',
        deltaDeciml: gainDeciml,
        reason: `${npc.shortName} · 周期契约释放回收`,
        source: '被动收集',
        npcId: id,
        dungeonData
      });
      if (res.ok) {
        npc.reserve = clamp((npc.reserve ?? 0) - 5, 0, 100);
        npc.backlogHours = Math.max(0, (npc.backlogHours ?? 0) - 2);
        totalGain += res.appliedDeltaDeciml;
        overflowLoss += res.overflowLossDeciml;
      }
    }
    if (totalGain > 0 || overflowLoss > 0) {
      events.push({ type: 'passive_essence', gainDeciml: totalGain, overflowLossDeciml: overflowLoss });
    }
  }

  return events;
}
