// MIT Generative Agents-inspired hybrid NPC autonomy engine (zero DOM dependencies).
// Combines explicit 4D relation numbers + dual-polarity/awe stages (with hysteresis & key events)
// + proactive social seeking (9 motives, scoring via relations/memories/state/hierarchy, spatial &
// availability constraints, cooldowns, wait/reschedule/abort) + dual memories + plan overrides.
// Strictly preserves Justin/Molong persona isolation, adult-male canon, restrained prose, and API caps.

import { addMemory } from './memory.js';
import { clamp } from './relationships.js';
import { formatClock } from './state.js';
import { applyEssenceTransaction, formatMl, reserveYieldMultiplier } from './economy.js';
import { ensureDungeonState, getAbsoluteMinutes } from './dungeon.js';

export const AUTONOMY_INTERVALS_MIN = {
  off: Infinity,
  low: 120,
  medium: 75,
  high: 40
};

export const SEEK_INTERVALS_MIN = {
  off: Infinity,
  low: 130,
  medium: 80,
  high: 45
};

export const SEEK_MOTIVES = [
  '亲近',
  '试探',
  '汇报',
  '训诫',
  '巡查',
  '求安慰',
  '较劲',
  '传消息',
  '张力驱使'
];

export const BOND_STAGES = ['陌生', '试探', '熟悉', '亲近', '羁绊'];
export const CONFLICT_STAGES = ['无', '警惕', '敌对', '决裂'];
export const AWE_STAGES = ['无感', '忌惮', '敬畏', '臣服'];

const CAPTIVE_IDS = new Set(['jason', 'ethan', 'dennis', 'nolan']);
const STAFF_IDS = new Set(['leon', 'marco', 'joe', 'felix']);
const SHARED_OPEN_ZONES = new Set(['living_quarters', 'kitchen', 'library_corner', 'training_ground', 'atrium']);
const SEEK_COOLDOWN_MIN = 120;

const STARTER_NPC_RELATIONS = {
  'ethan:jason': { trust: 72, closeness: 68, awe: 18, hostility: 8 },
  'dennis:nolan': { trust: 58, closeness: 52, awe: 14, hostility: 22 },
  'dennis:jason': { trust: 42, closeness: 38, awe: 32, hostility: 26 },
  'jason:nolan': { trust: 48, closeness: 36, awe: 24, hostility: 18 },
  'ethan:nolan': { trust: 54, closeness: 46, awe: 18, hostility: 12 },
  'dennis:ethan': { trust: 52, closeness: 48, awe: 16, hostility: 16 },
  'jason:leon': { trust: 22, closeness: 10, awe: 58, hostility: 44 },
  'ethan:leon': { trust: 34, closeness: 14, awe: 62, hostility: 28 },
  'dennis:leon': { trust: 30, closeness: 12, awe: 66, hostility: 24 },
  'leon:nolan': { trust: 38, closeness: 16, awe: 54, hostility: 20 },
  'joe:leon': { trust: 78, closeness: 52, awe: 40, hostility: 8 },
  'felix:leon': { trust: 70, closeness: 56, awe: 52, hostility: 10 },
  'joe:marco': { trust: 60, closeness: 44, awe: 36, hostility: 22 },
  'felix:joe': { trust: 66, closeness: 50, awe: 44, hostility: 10 },
  'felix:marco': { trust: 58, closeness: 48, awe: 34, hostility: 18 },
  'jason:marco': { trust: 28, closeness: 18, awe: 28, hostility: 38 },
  'felix:jason': { trust: 36, closeness: 26, awe: 30, hostility: 24 },
  'dennis:marco': { trust: 40, closeness: 30, awe: 32, hostility: 26 },
  'dennis:felix': { trust: 52, closeness: 46, awe: 20, hostility: 18 },
  'ethan:marco': { trust: 34, closeness: 20, awe: 26, hostility: 28 },
  'felix:nolan': { trust: 62, closeness: 54, awe: 28, hostility: 8 },
  'marco:nolan': { trust: 44, closeness: 28, awe: 30, hostility: 22 },
  'joe:justin': { trust: 84, closeness: 62, awe: 76, hostility: 4 }
};

export function pairKey(a, b) {
  return [a, b].sort().join(':');
}

function getNpcShortName(state, id) {
  if (id === 'justin') return '墨龙';
  return state.npcs?.[id]?.shortName || id;
}

/**
 * Pure stage computation with hysteresis to eliminate boundary jitter.
 */
export function computeRelationshipStages(rel, { allowZeroCount = false } = {}) {
  const trust = clamp(rel?.trust ?? 40, 0, 100);
  const closeness = clamp(rel?.closeness ?? 28, 0, 100);
  const awe = clamp(rel?.awe ?? 24, 0, 100);
  const hostility = clamp(rel?.hostility ?? 20, 0, 100);
  const count = Math.max(0, rel?.count ?? 0);
  const keyCount = Array.isArray(rel?.keyEvents) ? rel.keyEvents.length : 0;
  const bondScore = closeness * 0.55 + trust * 0.45;

  // Bond line with hysteresis
  const curBondIdx = Math.max(0, BOND_STAGES.indexOf(rel?.bondStage || '陌生'));
  let nextBondIdx = curBondIdx;
  const canStepBond = (idx) => {
    if (idx === 1) return bondScore >= 30;
    if (idx === 2) return bondScore >= 46 && (allowZeroCount || count >= 1);
    if (idx === 3) return bondScore >= 64 && (allowZeroCount || count >= 3);
    if (idx === 4) return bondScore >= 80 && count >= 5 && keyCount >= 1;
    return false;
  };
  const keepBond = (idx) => {
    if (idx === 1) return bondScore >= 24;
    if (idx === 2) return bondScore >= 39;
    if (idx === 3) return bondScore >= 56;
    if (idx === 4) return bondScore >= 72;
    return true;
  };
  while (nextBondIdx < BOND_STAGES.length - 1 && canStepBond(nextBondIdx + 1)) nextBondIdx += 1;
  while (nextBondIdx > 0 && !keepBond(nextBondIdx)) nextBondIdx -= 1;

  // Conflict line with hysteresis
  const curConflictIdx = Math.max(0, CONFLICT_STAGES.indexOf(rel?.conflictStage || '无'));
  let nextConflictIdx = curConflictIdx;
  const canStepConflict = (idx) => (idx === 1 ? hostility >= 30 : idx === 2 ? hostility >= 52 : idx === 3 ? hostility >= 75 : false);
  const keepConflict = (idx) => (idx === 1 ? hostility >= 23 : idx === 2 ? hostility >= 43 : idx === 3 ? hostility >= 65 : true);
  while (nextConflictIdx < CONFLICT_STAGES.length - 1 && canStepConflict(nextConflictIdx + 1)) nextConflictIdx += 1;
  while (nextConflictIdx > 0 && !keepConflict(nextConflictIdx)) nextConflictIdx -= 1;

  // Awe line with hysteresis
  const curAweIdx = Math.max(0, AWE_STAGES.indexOf(rel?.aweStage || '无感'));
  let nextAweIdx = curAweIdx;
  const canStepAwe = (idx) => {
    if (idx === 1) return awe >= 28;
    if (idx === 2) return awe >= 50;
    if (idx === 3) return awe >= 76 && (allowZeroCount || count >= 2);
    return false;
  };
  const keepAwe = (idx) => (idx === 1 ? awe >= 22 : idx === 2 ? awe >= 42 : idx === 3 ? awe >= 66 : true);
  while (nextAweIdx < AWE_STAGES.length - 1 && canStepAwe(nextAweIdx + 1)) nextAweIdx += 1;
  while (nextAweIdx > 0 && !keepAwe(nextAweIdx)) nextAweIdx -= 1;

  return {
    bondStage: BOND_STAGES[nextBondIdx],
    conflictStage: CONFLICT_STAGES[nextConflictIdx],
    aweStage: AWE_STAGES[nextAweIdx],
    bondScore: Math.round(bondScore)
  };
}

function seedRelationRecord(def) {
  const rec = { ...def, count: 0, lastDay: 0, keyEvents: [] };
  const stages = computeRelationshipStages(rec, { allowZeroCount: true });
  rec.bondStage = stages.bondStage;
  rec.conflictStage = stages.conflictStage;
  rec.aweStage = stages.aweStage;
  return rec;
}

export function getUnlockedInteractions(rel) {
  const bond = rel?.bondStage || '陌生';
  const conflict = rel?.conflictStage || '无';
  const awe = rel?.aweStage || '无感';
  const bondIdx = BOND_STAGES.indexOf(bond);
  const conflictIdx = CONFLICT_STAGES.indexOf(conflict);
  const aweIdx = AWE_STAGES.indexOf(awe);

  const unlocks = [];
  if (bondIdx >= 1) unlocks.push({ id: 'probe_intel', label: '打听消息', motive: '试探' });
  if (bondIdx >= 2) unlocks.push({ id: 'private_support', label: '互相扶持/私下交谈', motive: '亲近' });
  if (bondIdx >= 3) unlocks.push({ id: 'comfort_close', label: '安慰与高张力加成', motive: '求安慰' });
  if (bondIdx >= 4) unlocks.push({ id: 'bond_exclusive', label: '寻人优先与专属事件', motive: '亲近' });
  if (conflictIdx >= 2) unlocks.push({ id: 'conflict_report', label: '冲突/告密', motive: '较劲' });
  if (aweIdx >= 3) unlocks.push({ id: 'submit_report', label: '主动汇报与服从加成', motive: '汇报' });
  return unlocks;
}

export function createInitialAutonomySettings() {
  return {
    frequency: 'medium', // 'off' | 'low' | 'medium' | 'high'
    seekEnabled: true,
    seekFrequency: 'medium', // 'off' | 'low' | 'medium' | 'high'
    dailyApiLimit: 12,
    offscreenSummaryOnly: true,
    apiCallsToday: 0,
    apiCallsDay: 1,
    lastSeekMinute: 0,
    seekCooldowns: {},
    activeSeeks: {},
    totalInteractions: 0,
    totalSeeks: 0,
    fallbackCount: 0,
    lastInteractionSummary: ''
  };
}

export function createInitialNpcRelations() {
  const out = {};
  for (const [k, v] of Object.entries(STARTER_NPC_RELATIONS)) {
    out[k] = seedRelationRecord(v);
  }
  return out;
}

/**
 * Safely migrate legacy saves with autonomy controls, proactive seek state,
 * 4D NPC relation matrix with explicit stages & keyEvents, history, and plan overrides.
 */
export function ensureAutonomyState(state) {
  if (!state.autonomy || typeof state.autonomy !== 'object') {
    state.autonomy = createInitialAutonomySettings();
  } else {
    const a = state.autonomy;
    if (!['off', 'low', 'medium', 'high'].includes(a.frequency)) a.frequency = 'medium';
    if (typeof a.seekEnabled !== 'boolean') a.seekEnabled = true;
    if (!['off', 'low', 'medium', 'high'].includes(a.seekFrequency)) a.seekFrequency = 'medium';
    if (typeof a.dailyApiLimit !== 'number' || !Number.isFinite(a.dailyApiLimit) || a.dailyApiLimit < 0) {
      a.dailyApiLimit = 12;
    }
    a.dailyApiLimit = Math.min(60, Math.round(a.dailyApiLimit));
    if (typeof a.offscreenSummaryOnly !== 'boolean') a.offscreenSummaryOnly = true;
    if (typeof a.apiCallsToday !== 'number' || !Number.isFinite(a.apiCallsToday) || a.apiCallsToday < 0) a.apiCallsToday = 0;
    if (typeof a.apiCallsDay !== 'number' || !Number.isFinite(a.apiCallsDay)) a.apiCallsDay = state.clock?.day ?? 1;
    if (typeof a.lastSeekMinute !== 'number' || !Number.isFinite(a.lastSeekMinute)) a.lastSeekMinute = 0;
    if (!a.seekCooldowns || typeof a.seekCooldowns !== 'object') a.seekCooldowns = {};
    if (!a.activeSeeks || typeof a.activeSeeks !== 'object') a.activeSeeks = {};
    if (typeof a.totalInteractions !== 'number' || !Number.isFinite(a.totalInteractions)) a.totalInteractions = 0;
    if (typeof a.totalSeeks !== 'number' || !Number.isFinite(a.totalSeeks)) a.totalSeeks = 0;
    if (typeof a.fallbackCount !== 'number' || !Number.isFinite(a.fallbackCount)) a.fallbackCount = 0;
    if (typeof a.lastInteractionSummary !== 'string') a.lastInteractionSummary = '';
  }

  const curDay = state.clock?.day ?? 1;
  if (state.autonomy.apiCallsDay !== curDay) {
    state.autonomy.apiCallsDay = curDay;
    state.autonomy.apiCallsToday = 0;
  }

  if (!state.npcRelations || typeof state.npcRelations !== 'object') {
    state.npcRelations = createInitialNpcRelations();
  } else {
    for (const [k, def] of Object.entries(STARTER_NPC_RELATIONS)) {
      if (!state.npcRelations[k]) state.npcRelations[k] = seedRelationRecord(def);
    }
    for (const rec of Object.values(state.npcRelations)) {
      if (!Array.isArray(rec.keyEvents)) rec.keyEvents = [];
      if (!rec.bondStage || !rec.conflictStage || !rec.aweStage) {
        const stages = computeRelationshipStages(rec, { allowZeroCount: (rec.count || 0) === 0 });
        rec.bondStage = rec.bondStage || stages.bondStage;
        rec.conflictStage = rec.conflictStage || stages.conflictStage;
        rec.aweStage = rec.aweStage || stages.aweStage;
      }
    }
  }

  if (!Array.isArray(state.npcInteractions)) state.npcInteractions = [];
  if (!Array.isArray(state.relationshipEvents)) state.relationshipEvents = [];
  if (!state.planOverrides || typeof state.planOverrides !== 'object') state.planOverrides = {};
  return state.autonomy;
}

export function getNpcRelation(state, a, b) {
  ensureAutonomyState(state);
  const key = pairKey(a, b);
  if (!state.npcRelations[key]) {
    state.npcRelations[key] = seedRelationRecord({ trust: 40, closeness: 28, awe: 24, hostility: 20 });
  }
  return state.npcRelations[key];
}

export function evaluateRelationshipStages(state, a, b, { emitLog = true, reason = '', personaCtx = 'molong' } = {}) {
  const rel = getNpcRelation(state, a, b);
  const prev = {
    bondStage: rel.bondStage || '陌生',
    conflictStage: rel.conflictStage || '无',
    aweStage: rel.aweStage || '无感'
  };
  const next = computeRelationshipStages(rel);
  const transitions = [];
  const nameA = getNpcShortName(state, a);
  const nameB = getNpcShortName(state, b);
  const timeStr = state.clock ? formatClock(state.clock) : '00:00';
  const day = state.clock?.day ?? 1;

  const checkLine = (field, lineLabel, textFn) => {
    if (prev[field] === next[field]) return;
    rel[field] = next[field];
    const summary = textFn(prev[field], next[field]);
    const ev = {
      id: `relev_${pairKey(a, b)}_${field}_${Date.now()}`,
      day,
      time: timeStr,
      a,
      b,
      pair: pairKey(a, b),
      line: lineLabel,
      from: prev[field],
      to: next[field],
      summary,
      reason
    };
    rel.keyEvents.unshift(ev);
    if (rel.keyEvents.length > 10) rel.keyEvents.length = 10;
    state.relationshipEvents.unshift(ev);
    if (state.relationshipEvents.length > 40) state.relationshipEvents.length = 40;
    transitions.push(ev);

    if (emitLog) {
      state.logs.unshift({
        id: `rel_log_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        day,
        time: timeStr,
        source: `关系变化 · ${lineLabel}`,
        text: summary,
        category: 'relationship'
      });
    }
    if (a !== 'justin') {
      addMemory(state, a, {
        text: `关键关系变化：${summary}`,
        importance: 8,
        tags: ['关系阶段', lineLabel, next[field], nameB],
        personaContext: personaCtx
      });
    }
    if (b !== 'justin') {
      addMemory(state, b, {
        text: `关键关系变化：${summary}`,
        importance: 8,
        tags: ['关系阶段', lineLabel, next[field], nameA],
        personaContext: personaCtx
      });
    }
  };

  checkLine('bondStage', '亲近线', (_f, t) => `${nameA} 与 ${nameB} 关系进入「${t}」`);
  checkLine('conflictStage', '负面线', (_f, t) => (t === '无' ? `${nameA} 与 ${nameB} 敌意缓和，退出警惕阶段` : `${nameA} 与 ${nameB} 负面关系进入「${t}」`));
  checkLine('aweStage', '敬畏线', (_f, t) => (t === '无感' ? `${nameA} 与 ${nameB} 敬畏线回落至「无感」` : `${nameA} 与 ${nameB} 敬畏线进入「${t}」`));

  return transitions;
}

export function describeRelationTone(rel) {
  if (!rel) return '陌生';
  if (rel.conflictStage === '决裂' || rel.conflictStage === '敌对') return `负面·${rel.conflictStage}`;
  if (rel.aweStage === '臣服' || (rel.aweStage === '敬畏' && (rel.trust ?? 40) < 42)) return `敬畏·${rel.aweStage}`;
  if (rel.bondStage && rel.bondStage !== '陌生') return `亲近·${rel.bondStage}`;
  if (rel.conflictStage === '警惕') return '警惕戒备';
  return '陌生试探';
}

export function getInteractionIntervalMin(frequency) {
  return AUTONOMY_INTERVALS_MIN[frequency] ?? AUTONOMY_INTERVALS_MIN.medium;
}

export function getSeekIntervalMin(auto) {
  if (!auto || !auto.seekEnabled) return Infinity;
  return SEEK_INTERVALS_MIN[auto.seekFrequency] ?? SEEK_INTERVALS_MIN.medium;
}

export function canCallAutonomyApi(state, playerPresent, hasApiKey) {
  const auto = ensureAutonomyState(state);
  if (!hasApiKey || auto.frequency === 'off') return false;
  if (auto.offscreenSummaryOnly && !playerPresent) return false;
  if (auto.apiCallsToday >= auto.dailyApiLimit) return false;
  return true;
}

export function classifyInteractionPair(a, b, zoneGroup = 'facility_containment') {
  const set = new Set([a, b]);
  if (zoneGroup === 'surface_angel_grove') {
    return { kind: 'surface_chat', label: '天使林偶遇', priority: 1 };
  }
  if (set.has('joe') && set.has('justin')) {
    return { kind: 'joe_briefing', label: 'Joe 向墨龙汇报', priority: 5 };
  }
  if (set.has('leon') && (CAPTIVE_IDS.has(a) || CAPTIVE_IDS.has(b))) {
    return { kind: 'roll_call_discipline', label: 'Leon 点名训诫', priority: 5 };
  }
  if ((set.has('marco') || set.has('felix')) && (CAPTIVE_IDS.has(a) || CAPTIVE_IDS.has(b))) {
    return { kind: 'patrol_check', label: set.has('marco') ? 'Marco 巡查试探' : 'Felix 巡查点检', priority: 4 };
  }
  if (set.has('jason') && (CAPTIVE_IDS.has(a) && CAPTIVE_IDS.has(b))) {
    return { kind: 'captive_probe', label: 'Jason 与囚犯试探', priority: 4 };
  }
  if (CAPTIVE_IDS.has(a) && CAPTIVE_IDS.has(b)) {
    return { kind: 'captive_bond_rival', label: '囚犯互助/较劲', priority: 3 };
  }
  if (STAFF_IDS.has(a) && STAFF_IDS.has(b)) {
    return { kind: 'staff_sync', label: '属下巡防协同', priority: 2 };
  }
  return { kind: 'general_check', label: '廊道照面', priority: 1 };
}

/**
 * Spatial & hierarchy rules for proactive seeking:
 * - Never cross between Angel Grove surface and sealed facility.
 * - Captives cannot freely leave containment to restricted zones; inside containment they use cell-bar talk.
 * - Staff may travel freely to containment cells or facility zones to seek targets.
 */
export function evaluateSeekAccess(state, data, actorId, targetId) {
  const actor = state.npcs?.[actorId];
  const target = state.npcs?.[targetId];
  if (!actor || !target || actorId === targetId) return { allowed: false, reason: 'invalid_pair' };
  if (actorId === 'justin') return { allowed: false, reason: 'player_core' };

  const zonesById = Object.fromEntries((data.zones || []).map((z) => [z.id, z]));
  const zA = zonesById[actor.zone];
  const zT = zonesById[target.zone];
  if (!zA || !zT) return { allowed: false, reason: 'missing_zone' };

  const isSurfaceA = zA.group === 'surface_angel_grove';
  const isSurfaceT = zT.group === 'surface_angel_grove';
  if (isSurfaceA !== isSurfaceT) return { allowed: false, reason: 'persona_boundary' };
  if (isSurfaceA) return { allowed: false, reason: 'surface_excluded' };

  if (targetId === 'justin') {
    if (state.currentPersona !== 'molong' || state.controlMode === 'control') {
      return { allowed: false, reason: 'core_unavailable' };
    }
    if (!STAFF_IDS.has(actorId)) return { allowed: false, reason: 'hierarchy_blocked' };
  }

  if (CAPTIVE_IDS.has(actorId)) {
    if (actor.zone === 'containment' && target.zone === 'containment') {
      return { allowed: true, mode: 'cell_bar', targetZoneId: 'containment' };
    }
    if (actor.zone === target.zone && SHARED_OPEN_ZONES.has(actor.zone)) {
      return { allowed: true, mode: 'yard_approach', targetZoneId: target.zone };
    }
    if (SHARED_OPEN_ZONES.has(actor.zone) && SHARED_OPEN_ZONES.has(target.zone) && actor.zone !== 'containment') {
      return { allowed: true, mode: 'yard_approach', targetZoneId: target.zone };
    }
    return { allowed: false, reason: 'captive_restricted' };
  }

  // Staff can seek captives in containment or colleagues across facility zones
  return { allowed: true, mode: target.zone === 'containment' ? 'cell_visit' : 'direct', targetZoneId: target.zone };
}

function chooseSeekMotive(state, actorId, targetId, rel) {
  const actor = state.npcs[actorId];
  const target = state.npcs[targetId];
  const actorStress = state.dungeon?.sessions?.[actorId]?.stress ?? 25;
  const targetDisc = target.disciplineTraining ?? 20;
  const targetTension = target.tension ?? 30;
  const unlocks = new Set(getUnlockedInteractions(rel).map((u) => u.id));
  const tName = getNpcShortName(state, targetId);

  if (targetId === 'justin' && actorId === 'joe') {
    return { motive: '汇报', reason: '想汇报资金、暴露度与储液近况', unlockedAction: unlocks.has('submit_report') ? 'submit_report' : '' };
  }
  if (unlocks.has('submit_report') && (targetId === 'justin' || targetId === 'leon')) {
    return { motive: '汇报', reason: `出于臣服态度主动向 ${tName} 汇报近况`, unlockedAction: 'submit_report' };
  }
  if (actorId === 'leon' && CAPTIVE_IDS.has(targetId)) {
    return targetDisc < 40 || targetTension >= 60
      ? { motive: '训诫', reason: '想核查站姿纪律并压稳波动', unlockedAction: '' }
      : { motive: '巡查', reason: '例行核验项圈与单元状态', unlockedAction: '' };
  }
  if ((actorId === 'marco' || actorId === 'felix') && CAPTIVE_IDS.has(targetId)) {
    return {
      motive: actorId === 'marco' ? '试探' : '巡查',
      reason: actorId === 'marco' ? '想借巡查套话试探近况' : '想核对传感数据与温感读数',
      unlockedAction: unlocks.has('probe_intel') ? 'probe_intel' : ''
    };
  }
  if (unlocks.has('conflict_report') && (rel.hostility ?? 0) >= 52) {
    return { motive: '较劲', reason: `积怨未消，想找 ${tName} 当面对质或告密`, unlockedAction: 'conflict_report' };
  }
  if (unlocks.has('bond_exclusive')) {
    return { motive: '亲近', reason: `牵挂羁绊同伴 ${tName}，想当面确认近况`, unlockedAction: 'bond_exclusive' };
  }
  if (actorStress >= 55 && unlocks.has('comfort_close')) {
    return { motive: '求安慰', reason: `压力偏高，想找亲近的 ${tName} 缓口气`, unlockedAction: 'comfort_close' };
  }
  if ((actor.tension ?? 0) >= 70 && CAPTIVE_IDS.has(actorId) && CAPTIVE_IDS.has(targetId)) {
    return { motive: '张力驱使', reason: '张力偏高难以静坐，想找人低声说话泄压', unlockedAction: unlocks.has('comfort_close') ? 'comfort_close' : '' };
  }
  if (actorId === 'jason' && CAPTIVE_IDS.has(targetId)) {
    return { motive: '传消息', reason: '想打听换班空档与点名安排', unlockedAction: unlocks.has('probe_intel') ? 'probe_intel' : '' };
  }
  if (unlocks.has('private_support')) {
    return { motive: '亲近', reason: '想私下聊聊近况互相打气', unlockedAction: 'private_support' };
  }
  if (unlocks.has('probe_intel')) {
    return { motive: '试探', reason: '想打听点名安排与近期风声', unlockedAction: 'probe_intel' };
  }
  if (STAFF_IDS.has(actorId) && STAFF_IDS.has(targetId)) {
    return { motive: '传消息', reason: '想同步巡防交接与值班变动', unlockedAction: '' };
  }
  return { motive: '试探', reason: '想观察对方态度并摸清底细', unlockedAction: '' };
}

/**
 * Score a candidate (actor -> target) using 4D relations, stages, memory judgements, states & hierarchy.
 */
export function scoreSeekCandidate(state, data, actorId, targetId) {
  const access = evaluateSeekAccess(state, data, actorId, targetId);
  if (!access.allowed) return null;

  const auto = ensureAutonomyState(state);
  const nowAbsMin = getAbsoluteMinutes(state);
  const pk = pairKey(actorId, targetId);
  if ((auto.seekCooldowns[pk] || 0) > nowAbsMin) return null;

  const actor = state.npcs[actorId];
  const target = state.npcs[targetId];
  if (actor.sleeping || actor.sedated || (actor.interactionTimer || 0) > 0) return null;

  const rel = getNpcRelation(state, actorId, targetId);
  const actorStress = state.dungeon?.sessions?.[actorId]?.stress ?? 25;
  const actorStamina = state.dungeon?.sessions?.[actorId]?.stamina ?? 80;
  const tName = getNpcShortName(state, targetId);
  const personaCtx = 'molong';

  let score = 10;
  // Relation stages & bond priority
  if (rel.bondStage === '羁绊') score += 24;
  else if (rel.bondStage === '亲近') score += 14;
  else if (rel.bondStage === '熟悉') score += 8;
  else if (rel.bondStage === '试探') score += 4;
  if (rel.conflictStage === '敌对' || rel.conflictStage === '决裂') score += 11;
  if (rel.aweStage === '臣服' && (targetId === 'justin' || targetId === 'leon')) score += 13;

  // 4D fine signal
  score += ((rel.closeness ?? 28) + (rel.trust ?? 40)) * 0.08 + (rel.hostility ?? 20) * 0.05;

  // Recent memory importance & reflection judgement scan (strict persona isolation)
  const mems = (actor.memories || []).filter((m) => !m.personaContext || m.personaContext === personaCtx).slice(-14);
  let memBoost = 0;
  for (const m of mems) {
    if (!m.text || !m.text.includes(tName)) continue;
    memBoost += (m.importance || 5) * 0.65;
    if (/可靠|信任|照应|照顾|帮/.test(m.text)) memBoost += 6;
    if (/棘手|防备|危险|对质|戒备/.test(m.text)) memBoost += 4.5;
  }
  score += Math.min(18, memBoost);

  // State modifiers
  if (actorStress >= 55 && (rel.bondStage === '亲近' || rel.bondStage === '羁绊' || rel.bondStage === '熟悉')) score += 10;
  if ((actor.tension ?? 0) >= 68) score += 8;
  if (actorId === 'leon' && CAPTIVE_IDS.has(targetId) && (target.disciplineTraining ?? 20) < 40) score += 12;
  if (actorStamina < 35 && rel.conflictStage === '敌对') score -= 6;
  if (actor.zone === target.zone) score += 4;
  if (access.mode === 'cell_bar') score += 2;

  const intentMeta = chooseSeekMotive(state, actorId, targetId, rel);
  return {
    actorId,
    targetId,
    score,
    access,
    motive: intentMeta.motive,
    reason: intentMeta.reason,
    unlockedAction: intentMeta.unlockedAction
  };
}

/**
 * Generate one proactive seeking intent respecting settings, cooldowns, spatial limits & target availability.
 */
export function tryStartProactiveSeek(state, data, { forcedActorId = null, forcedTargetId = null } = {}) {
  const auto = ensureAutonomyState(state);
  if (!auto.seekEnabled || auto.seekFrequency === 'off') return null;

  const nowAbsMin = getAbsoluteMinutes(state);
  const candidates = [];
  const actorIds = forcedActorId ? [forcedActorId] : Object.keys(state.npcs || {}).filter((id) => id !== 'justin');

  for (const aId of actorIds) {
    if (auto.activeSeeks[aId]) continue;
    const tIds = forcedTargetId ? [forcedTargetId] : Object.keys(state.npcs || {}).filter((id) => id !== aId);
    for (const tId of tIds) {
      const scored = scoreSeekCandidate(state, data, aId, tId);
      if (scored) candidates.push(scored);
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((x, y) => y.score - x.score);
  const chosen = candidates[0];
  const target = state.npcs[chosen.targetId];
  const actor = state.npcs[chosen.actorId];
  const zonesById = Object.fromEntries((data.zones || []).map((z) => [z.id, z]));
  const zTarget = zonesById[target.zone];
  const timeStr = formatClock(state.clock);
  const tName = getNpcShortName(state, chosen.targetId);

  // If target is already sedated or sleeping, immediately record reschedule/abort memory instead of chasing endlessly
  if (target.sedated || target.sleeping) {
    const why = target.sedated ? '仍处于镇静恢复中' : '正在休息睡眠';
    auto.seekCooldowns[pairKey(chosen.actorId, chosen.targetId)] = nowAbsMin + (target.sleeping ? 90 : 120);
    addMemory(state, chosen.actorId, {
      text: `本想去${zTarget?.name || target.zone}找 ${tName}（${chosen.motive}：${chosen.reason}），但对方${why}，只好改期再说。`,
      importance: 5,
      tags: ['主动寻人', '改期', tName],
      personaContext: 'molong'
    });
    state.logs.unshift({
      id: `seek_def_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      day: state.clock.day,
      time: timeStr,
      source: `监控日志 · 寻人改期`,
      text: `${actor.shortName} 拟去找 ${tName}（${chosen.motive}），因对方${why}已暂缓改期。`,
      category: 'surveillance'
    });
    return { deferred: true, actorId: chosen.actorId, targetId: chosen.targetId, reason: why };
  }

  const seek = {
    id: `seek_${chosen.actorId}_${chosen.targetId}_${Date.now()}`,
    actorId: chosen.actorId,
    targetId: chosen.targetId,
    motive: chosen.motive,
    reason: chosen.reason,
    unlockedAction: chosen.unlockedAction,
    mode: chosen.access.mode,
    targetZoneId: chosen.access.targetZoneId,
    targetZoneName: zTarget?.name || chosen.access.targetZoneId,
    startedMin: nowAbsMin,
    expiresAtMin: nowAbsMin + 90,
    waitingSinceMin: null,
    retryCount: 0,
    isCrossCellBar: chosen.access.mode === 'cell_bar'
  };

  auto.activeSeeks[chosen.actorId] = seek;
  auto.lastSeekMinute = nowAbsMin;
  auto.totalSeeks += 1;

  // Brief visible bubble on departure if player is watching the initiator's zone
  if (state.activeZoneId === actor.zone) {
    actor.chatBubble = `去找${tName}：${chosen.motive}`.slice(0, 12);
    actor.chatBubbleTimer = 5.5;
  }

  const modeTag = seek.isCrossCellBar ? '（隔栏/相邻牢房）' : '';
  state.logs.unshift({
    id: `seek_log_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    day: state.clock.day,
    time: timeStr,
    source: `监控动态 · 主动寻人`,
    text: `${actor.shortName} 主动去找 ${tName}${modeTag}：${seek.reason}（动机：${seek.motive}）`,
    category: 'surveillance'
  });

  return seek;
}

/**
 * Handle target becoming sedated/sleeping/busy while an NPC is en route or arriving.
 * Returns 'wait' | 'reschedule' | 'abort' | 'ready'.
 */
export function resolveSeekTargetAvailability(state, seek, data) {
  const auto = ensureAutonomyState(state);
  const nowAbsMin = getAbsoluteMinutes(state);
  const actor = state.npcs?.[seek.actorId];
  const target = state.npcs?.[seek.targetId];
  if (!actor || !target) {
    delete auto.activeSeeks[seek.actorId];
    return 'abort';
  }
  const tName = getNpcShortName(state, seek.targetId);
  const timeStr = formatClock(state.clock);

  const isBusy = (target.interactionTimer || 0) > 0;
  if (!target.sedated && !target.sleeping && !isBusy) {
    seek.waitingSinceMin = null;
    return 'ready';
  }

  if (isBusy && !target.sedated && !target.sleeping) {
    if (seek.waitingSinceMin === null) {
      seek.waitingSinceMin = nowAbsMin;
      if (state.activeZoneId === actor.zone) {
        actor.chatBubble = `等${tName}空出来`;
        actor.chatBubbleTimer = 4.5;
      }
      return 'wait';
    }
    if (nowAbsMin - seek.waitingSinceMin < 10) {
      return 'wait';
    }
  }

  delete auto.activeSeeks[seek.actorId];
  const outcome = target.sleeping && seek.retryCount < 1 ? 'reschedule' : 'abort';
  const why = target.sedated ? '处于镇静状态' : target.sleeping ? '已经睡下' : '正忙着与别人交谈';
  auto.seekCooldowns[pairKey(seek.actorId, seek.targetId)] = nowAbsMin + (outcome === 'reschedule' ? 90 : SEEK_COOLDOWN_MIN);

  addMemory(state, seek.actorId, {
    text: `去${seek.targetZoneName}找 ${tName}（${seek.motive}），但对方${why}，${outcome === 'reschedule' ? '决定改期再找。' : '只好先放弃返回。'}`,
    importance: 5,
    tags: ['主动寻人', outcome === 'reschedule' ? '改期' : '放弃', tName],
    personaContext: 'molong'
  });

  state.logs.unshift({
    id: `seek_end_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    day: state.clock.day,
    time: timeStr,
    source: `监控动态 · 寻人${outcome === 'reschedule' ? '改期' : '放弃'}`,
    text: `${actor.shortName} 寻找 ${tName} 未果（对方${why}），已${outcome === 'reschedule' ? '改期' : '放弃'}并记入记忆。`,
    category: 'surveillance'
  });

  return outcome;
}

/**
 * Perceive eligible same-zone pairs and pick the highest-priority dramatic interaction.
 */
export function findAutonomousInteractionPair(state, data) {
  const auto = ensureAutonomyState(state);
  if (auto.frequency === 'off') return null;

  const nowAbsMin = getAbsoluteMinutes(state);
  const zonesById = Object.fromEntries((data.zones || []).map((z) => [z.id, z]));
  const byZone = {};
  for (const [id, npc] of Object.entries(state.npcs || {})) {
    if (npc.sleeping || npc.sedated) continue;
    if ((npc.interactionTimer || 0) > 0) continue;
    if (auto.activeSeeks[id]) continue;
    if (id === 'justin' && (state.currentPersona !== 'molong' || state.controlMode === 'control')) continue;
    if (!byZone[npc.zone]) byZone[npc.zone] = [];
    byZone[npc.zone].push(npc);
  }

  const candidates = [];
  for (const [zid, list] of Object.entries(byZone)) {
    if (list.length < 2) continue;
    const zone = zonesById[zid];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const na = list[i];
        const nb = list[j];
        if ((auto.seekCooldowns[pairKey(na.id, nb.id)] || 0) > nowAbsMin) continue;
        if ((na.id === 'justin' || nb.id === 'justin') && !(na.id === 'joe' || nb.id === 'joe')) continue;
        const meta = classifyInteractionPair(na.id, nb.id, zone?.group);
        let first = na.id;
        let second = nb.id;
        if (meta.kind === 'joe_briefing' && second === 'joe') [first, second] = [second, first];
        else if (meta.kind === 'roll_call_discipline' && second === 'leon') [first, second] = [second, first];
        else if (meta.kind === 'patrol_check' && CAPTIVE_IDS.has(first)) [first, second] = [second, first];
        else if (meta.kind === 'captive_probe' && second === 'jason') [first, second] = [second, first];

        const rel = getNpcRelation(state, first, second);
        const bondBonus = rel.bondStage === '羁绊' ? 10 : rel.bondStage === '亲近' ? 4 : 0;
        const dist = Math.hypot(na.x - nb.x, na.y - nb.y);
        candidates.push({
          zoneId: zid,
          zoneName: zone?.name || zid,
          zoneGroup: zone?.group || 'facility_containment',
          a: first,
          b: second,
          kind: meta.kind,
          label: meta.label,
          score: meta.priority * 10 + bondBonus - dist * 0.4 + Math.random() * 2.5,
          playerPresent: state.activeZoneId === zid
        });
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((x, y) => y.score - x.score);
  return candidates[0];
}

/**
 * Rich contextual fallback dialogue when no API key, budget hit, offscreen summary-only, or API failure.
 * Handles unlocked stage interactions (probe_intel, private_support, comfort_close, bond_exclusive, conflict_report, submit_report).
 */
export function generateFallbackInteraction(state, data, pair) {
  const npcA = state.npcs[pair.a];
  const npcB = state.npcs[pair.b];
  const rel = getNpcRelation(state, pair.a, pair.b);
  const bTension = Math.round(npcB?.tension ?? 30);
  const bStress = Math.round(state.dungeon?.sessions?.[pair.b]?.stress ?? 25);
  const bDisc = Math.round(npcB?.disciplineTraining ?? 20);
  const tone = describeRelationTone(rel);
  const nameA = getNpcShortName(state, pair.a);
  const nameB = getNpcShortName(state, pair.b);

  let lineA = '';
  let lineB = '';
  let summary = '';

  if (pair.unlockedAction === 'bond_exclusive') {
    lineA = `${nameB}，别硬撑，我听着你的呼吸呢。`;
    lineB = `有你在旁边盯着，今晚能稳住不少。`;
    summary = `${nameA} 与羁绊同伴 ${nameB} 在${pair.zoneName}触发专属默契互动（${pair.seekMotive || '亲近'}），彼此压力明显回落。`;
  } else if (pair.unlockedAction === 'conflict_report') {
    lineA = `${nameB}，别以为刚才那点动静没人看见。`;
    lineB = `少在背后打小报告，有本事直说。`;
    summary = `${nameA} 与 ${nameB} 在${pair.zoneName}因敌对阶段爆发争执/互相牵制，气氛紧张（${tone}）。`;
  } else if (pair.unlockedAction === 'submit_report') {
    lineA = `${nameB}，今日自身状态与规程配合情况特此汇报。`;
    lineB = `收到，继续保持这个分寸与秩序。`;
    summary = `${nameA} 出于臣服阶段主动向 ${nameB} 汇报近况并确认后续安排（服从加成）。`;
  } else if (pair.unlockedAction === 'comfort_close') {
    lineA = `${nameB}，先靠墙缓两口气，今天已经够紧了。`;
    lineB = `嗯……谢了，没那么发紧了。`;
    summary = `${nameA} 在${pair.zoneName}主动安慰 ${nameB}（${pair.seekMotive || '求安慰'}），高张力与压力平稳释放。`;
  } else if (pair.unlockedAction === 'private_support') {
    lineA = `${nameB}，趁换班空档低声说两句，还能撑住吧？`;
    lineB = `还行，咱们互相搭把手，总能熬过去。`;
    summary = `${nameA} 与 ${nameB} 在${pair.zoneName}私下交谈互相扶持（${tone}）。`;
  } else if (pair.unlockedAction === 'probe_intel') {
    lineA = `${nameB}，点名和换班时间你留意到了吗？`;
    lineB = `刚才差两分钟，先别声张，记心里就行。`;
    summary = `${nameA} 主动向 ${nameB} 打听消息（${pair.seekMotive || '试探'}），未涉地上身份。`;
  } else if (pair.kind === 'joe_briefing') {
    const cap = state.economy?.vesselCapacityDeciml || 5000;
    const raw = state.economy?.essenceDeciml || 0;
    const pctNote = raw >= cap * 0.85 ? '储液槽已近满，建议扩容或冷链交付' : raw <= cap * 0.15 ? '储备偏紧，宜稳步轮转恢复' : '储备与现金流仍在稳态';
    lineA = `墨龙，风控预警：暴露度 ${state.metrics.exposure}，${pctNote}。`;
    lineB = `知道了，冗余预案留好，按规程执行。`;
    summary = `Joe 在${pair.zoneName}向墨龙简报了资金（$${state.metrics.funds.toLocaleString()}）、暴露度（${state.metrics.exposure}）与储液状态：${pctNote}。`;
  } else if (pair.kind === 'roll_call_discipline') {
    if (pair.b === 'jason') {
      lineA = bDisc < 30 ? 'Jason，站姿收紧，报数别拖。' : '例行点名结束，体能和餐量按表核销。';
      lineB = bTension >= 60 ? '听见了，先把多余的锁声收起来行不行。' : '记住了，双倍热餐别忘了送。';
    } else if (pair.b === 'dennis') {
      lineA = 'Dennis，手套贴好，门把别碰出电弧。';
      lineB = bStress >= 50 ? '知道了啦，别碰我衣服就没事。' : '靠腰，我又不是故意的，站好就是。';
    } else if (pair.b === 'ethan') {
      lineA = 'Ethan，项圈读数平稳，按时回单元。';
      lineB = '交给我吧，换班点我会准时站着。';
    } else {
      lineA = 'Nolan，指尖火星收稳，笔记本放桌面。';
      lineB = '记录完毕，热传感目前在安全区间。';
    }
    summary = `Leon 在${pair.zoneName}对 ${nameB} 执行例行点名训诫（关系：${tone}；张力/压力${bTension >= 60 || bStress >= 55 ? '偏高' : '平稳'}）。`;
  } else if (pair.kind === 'patrol_check') {
    if (pair.a === 'marco') {
      lineA = pair.b === 'jason'
        ? 'Calma（冷静点），红衣老兄，眼神别总往门禁飘。'
        : `Va bene（还行），${nameB}，今天情绪比昨天稳一点。`;
      lineB = pair.b === 'jason'
        ? '少套近乎，管好你的西装袖口。'
        : pair.b === 'dennis' ? '别靠近，衣服弄皱算你的。' : '巡查完了就走，我这边没事。';
    } else {
      lineA = pair.b === 'nolan'
        ? 'Nolan，我调了下温感阈值，你记完给我核对一眼。'
        : `${nameB}，项圈传感数据刚刷新，先别乱动线。`;
      lineB = pair.b === 'nolan'
        ? '可以，顺手帮我把第 3 行漂移标出来。'
        : pair.b === 'ethan' ? '谢了，对了厨房有甜甜圈的话留我一个。' : '行，快点测完别挡路。';
    }
    summary = `${nameA} 在${pair.zoneName}巡查并试探/点检了 ${nameB} 的状态（${tone}）。`;
  } else if (pair.kind === 'captive_probe') {
    if (pair.b === 'ethan') {
      lineA = 'Ethan，换班空档你数清楚没？';
      lineB = '三班交替差两分钟，交给我吧，先稳住呼吸。';
    } else if (pair.b === 'dennis') {
      lineA = 'Dennis，刚才电流是不是又抖了？';
      lineB = '烦死了，被关在这里哪有不紧绷的。';
    } else {
      lineA = 'Nolan，你本子上记的都是传感规律？';
      lineB = '一半是周期，一半是你刚才皱眉的频率。';
    }
    summary = `Jason 在${pair.zoneName}低声试探 ${nameB}，彼此交换了关于换班节奏与近况的线索（未涉地上身份）。`;
  } else if (pair.kind === 'captive_bond_rival') {
    if (bTension >= 62) {
      lineA = `${nameB}，你那边动静太大，先压压气。`;
      lineB = `少管我，谁在里面久了脾气还能平稳。`;
      summary = `${nameA} 与 ${nameB} 在${pair.zoneName}因高张力互相较劲几句，气氛略紧后各自拉开距离。`;
    } else {
      lineA = `${nameB}，刚才这轮歇过来没有？`;
      lineB = pair.b === 'ethan' ? '还好，要是有杯黑咖啡就更好了。' : '凑合撑着，至少今晚还能睡稳。';
      summary = `${nameA} 与 ${nameB} 在${pair.zoneName}短暂照面互相扶持，压力有所缓和。`;
    }
  } else {
    lineA = `${nameB}，下班那段交接表确认过了。`;
    lineB = '收到，已同步到监控日志，保持警戒。';
    summary = `${nameA} 与 ${nameB} 在${pair.zoneName}完成了短暂巡防协同沟通。`;
  }

  return { lineA, lineB, summary };
}

/**
 * Commit all hybrid Generative Agents side effects: bubbles, facing, dual memories, 4D relation updates,
 * stage transitions with hysteresis & keyEvents, unlocked bonuses, reserve-backed essence yield,
 * cooldowns, temporary plan override, and surveillance/reflection logs.
 */
export function applyInteractionOutcome(state, data, pair, lineA, lineB, { usedApi = false, summary = '' } = {}) {
  const auto = ensureAutonomyState(state);
  ensureDungeonState(state, data?.dungeon);
  const npcA = state.npcs[pair.a];
  const npcB = state.npcs[pair.b];
  if (!npcA || !npcB) return null;

  const rel = getNpcRelation(state, pair.a, pair.b);
  const nowMin = getAbsoluteMinutes(state);
  const timeStr = formatClock(state.clock);
  const personaCtx = pair.zoneGroup === 'surface_angel_grove' ? 'justin' : 'molong';
  const nameA = getNpcShortName(state, pair.a);
  const nameB = getNpcShortName(state, pair.b);

  // Set pair cooldown to prevent spam
  auto.seekCooldowns[pairKey(pair.a, pair.b)] = nowMin + SEEK_COOLDOWN_MIN;

  // 1) Physical stop & face each other when player is watching
  if (pair.playerPresent) {
    npcA.targetX = npcA.x; npcA.targetY = npcA.y; npcA.moving = false;
    npcB.targetX = npcB.x; npcB.targetY = npcB.y; npcB.moving = false;
    if (Math.abs(npcA.x - npcB.x) >= Math.abs(npcA.y - npcB.y)) {
      npcA.dir = npcB.x >= npcA.x ? 'right' : 'left';
      npcB.dir = npcA.x >= npcB.x ? 'right' : 'left';
    } else {
      npcA.dir = npcB.y >= npcA.y ? 'down' : 'up';
      npcB.dir = npcA.y >= npcB.y ? 'down' : 'up';
    }
    npcA.interactionTimer = 6.5;
    npcB.interactionTimer = 6.5;
    const clipBubble = (txt, maxLen = 12) => {
      const s = String(txt || '').trim().replace(/[。！!]+$/, '');
      if (s.length <= maxLen) return s;
      const clause = s.split(/[，,；;？?！!]/)[0]?.trim();
      if (clause && clause.length >= 4 && clause.length <= maxLen) return clause;
      return `${s.slice(0, maxLen - 1)}…`;
    };
    npcA.chatBubble = clipBubble(lineA, 12);
    npcA.chatBubbleTimer = 6.5;
    npcB.chatBubble = clipBubble(lineB, 12);
    npcB.chatBubbleTimer = 7.5;
  }

  // 2) Relationship dimension updates + unlocked stage bonuses + tension/stress/discipline effects
  const sessB = state.dungeon?.sessions?.[pair.b];
  const sessA = state.dungeon?.sessions?.[pair.a];
  let relNote = '';
  let planNote = '';
  let essenceDeciml = 0;

  if (pair.unlockedAction === 'bond_exclusive') {
    rel.trust = clamp(rel.trust + 4);
    rel.closeness = clamp(rel.closeness + 4);
    rel.hostility = clamp(rel.hostility - 3);
    if (sessA) sessA.stress = clamp(sessA.stress - 8);
    if (sessB) sessB.stress = clamp(sessB.stress - 8);
    relNote = '羁绊加深 压力↓↓';
  } else if (pair.unlockedAction === 'conflict_report') {
    rel.hostility = clamp(rel.hostility + 5);
    rel.trust = clamp(rel.trust - 3);
    if (sessB) sessB.stress = clamp(sessB.stress + 5);
    relNote = '敌意↑ 冲突';
  } else if (pair.unlockedAction === 'submit_report') {
    rel.awe = clamp(rel.awe + 2);
    rel.trust = clamp(rel.trust + 2);
    if (CAPTIVE_IDS.has(pair.a)) npcA.disciplineTraining = clamp((npcA.disciplineTraining ?? 20) + 3);
    relNote = '主动汇报 服从↑';
  } else if (pair.unlockedAction === 'comfort_close') {
    rel.trust = clamp(rel.trust + 3);
    rel.closeness = clamp(rel.closeness + 4);
    if (sessA) sessA.stress = clamp(sessA.stress - 5);
    if (sessB) sessB.stress = clamp(sessB.stress - 6);
    relNote = '亲近↑ 安慰加成';
  } else if (pair.kind === 'roll_call_discipline') {
    rel.awe = clamp(rel.awe + 4);
    rel.hostility = clamp(rel.hostility + ((npcB.tension ?? 30) >= 60 ? 2 : -1));
    npcB.disciplineTraining = clamp((npcB.disciplineTraining ?? 20) + 2);
    if (sessB) sessB.stress = clamp(sessB.stress + ((npcB.tension ?? 30) >= 60 ? 4 : 1));
    relNote = '敬畏↑ 纪律↑';
    if ((npcB.tension ?? 0) >= 65 && data.zones.some((z) => z.id === 'training_ground')) {
      state.planOverrides[pair.b] = {
        zone: 'training_ground',
        waypoint: 'bag',
        activity: '训诫后打沙袋泄压',
        icon: '🥊',
        expiresAtMin: nowMin + 105,
        reason: 'Leon 点名训诫'
      };
      planNote = `${nameB} 随后改道训练场泄压（105m）`;
    }
  } else if (pair.kind === 'joe_briefing') {
    rel.trust = clamp(rel.trust + 2);
    rel.awe = clamp(rel.awe + 1);
    relNote = '信任↑';
  } else if (pair.kind === 'patrol_check') {
    if (pair.a === 'felix') {
      rel.trust = clamp(rel.trust + 2);
      if (sessB) sessB.stress = clamp(sessB.stress - 2);
      relNote = '信任↑';
    } else {
      rel.awe = clamp(rel.awe + 2);
      rel.closeness = clamp(rel.closeness + 1);
      relNote = '警觉/试探';
    }
  } else if (pair.kind === 'captive_probe') {
    rel.trust = clamp(rel.trust + 3);
    rel.closeness = clamp(rel.closeness + 2);
    relNote = '信任↑ 亲近↑';
    if (pair.b === 'nolan' && data.zones.some((z) => z.id === 'library_corner')) {
      state.planOverrides[pair.b] = {
        zone: 'library_corner',
        waypoint: 'desk_right',
        activity: '演算换班记录',
        icon: '📓',
        expiresAtMin: nowMin + 95,
        reason: '与 Jason 试探交流'
      };
      planNote = `${nameB} 改赴图书角复盘记录（95m）`;
    }
  } else if (pair.kind === 'captive_bond_rival') {
    if ((npcB.tension ?? 30) >= 62) {
      rel.hostility = clamp(rel.hostility + 3);
      rel.closeness = clamp(rel.closeness - 1);
      if (sessB) sessB.stress = clamp(sessB.stress + 3);
      relNote = '敌意微升';
    } else {
      rel.trust = clamp(rel.trust + 3);
      rel.closeness = clamp(rel.closeness + 3);
      rel.hostility = clamp(rel.hostility - 2);
      if (sessA) sessA.stress = clamp(sessA.stress - 3);
      if (sessB) sessB.stress = clamp(sessB.stress - 4);
      relNote = '亲近↑ 压力↓';
      if (data.zones.some((z) => z.id === 'living_quarters')) {
        state.planOverrides[pair.b] = {
          zone: 'living_quarters',
          waypoint: 'sofa',
          activity: '交谈后稍作休整',
          icon: '☕',
          expiresAtMin: nowMin + 75,
          reason: `与 ${nameA} 互相扶持`
        };
        planNote = `${nameB} 改去生活区休整（75m）`;
      }
    }
  } else {
    rel.trust = clamp(rel.trust + 1);
    relNote = '协同↑';
  }
  rel.count = (rel.count || 0) + 1;
  rel.lastDay = state.clock.day;

  // Evaluate explicit stage transitions with hysteresis & key event generation
  const stageTransitions = evaluateRelationshipStages(state, pair.a, pair.b, {
    emitLog: true,
    reason: pair.seekMotive || pair.label,
    personaCtx
  });
  if (stageTransitions.length > 0) {
    relNote += ` · ${stageTransitions.map((t) => `${t.line}→${t.to}`).join('/')}`;
  }

  // 3) Low-to-moderate reserve-backed essence yield (close/bond stage adds subtle comfort bonus)
  const isFacilityTensionPair =
    personaCtx === 'molong' &&
    (pair.kind === 'captive_bond_rival' || pair.kind === 'captive_probe' || pair.kind === 'roll_call_discipline' || pair.kind === 'patrol_check');
  if (isFacilityTensionPair && CAPTIVE_IDS.has(pair.b) && (npcB.reserve ?? 0) >= 28 && (npcB.tension ?? 0) >= 45) {
    const base = pair.kind === 'captive_bond_rival' || pair.kind === 'captive_probe' ? 52 : 38;
    const closeBonus = rel.bondStage === '羁绊' ? 1.2 : rel.bondStage === '亲近' ? 1.12 : 1.0;
    const rMult = reserveYieldMultiplier(npcB.reserve);
    const yieldDeciml = Math.max(15, Math.round(base * rMult * closeBonus * (pair.b === 'jason' ? 1.25 : 1.0)));
    const tx = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: yieldDeciml,
      reason: `${pair.label}（${nameA}↔${nameB} 张力释放回收）`,
      source: '自主互动',
      npcId: pair.b,
      dungeonData: data?.dungeon || null
    });
    if (tx.ok) {
      essenceDeciml = tx.appliedDeltaDeciml;
      npcB.reserve = clamp(npcB.reserve - 6, 0, 100);
      npcB.tension = clamp(npcB.tension - 10, 0, 100);
      npcB.backlogHours = Math.max(0, (npcB.backlogHours ?? 0) - 2);
    }
  }

  // 4) Dual memory writeback (strict persona isolation!)
  const memImportance = pair.seekMotive || pair.unlockedAction === 'bond_exclusive' || pair.kind === 'roll_call_discipline' || pair.kind === 'captive_probe' || pair.kind === 'joe_briefing' ? 7 : 6;
  const motiveTag = pair.seekMotive ? `（动机：${pair.seekMotive}）` : '';
  if (pair.a !== 'justin') {
    addMemory(state, pair.a, {
      text: `在${pair.zoneName}与${nameB}交谈${motiveTag}（${pair.label}）：${summary || `我说「${lineA.slice(0, 18)}」`}。`,
      importance: memImportance,
      tags: ['NPC互动', pair.kind, nameB, ...(pair.seekMotive ? [pair.seekMotive] : [])],
      personaContext: personaCtx
    });
  }
  if (pair.b !== 'justin') {
    addMemory(state, pair.b, {
      text: `在${pair.zoneName}与${nameA}交谈${motiveTag}（${pair.label}）：${summary || `对方说「${lineA.slice(0, 18)}」，我回「${lineB.slice(0, 18)}」`}。`,
      importance: memImportance,
      tags: ['NPC互动', pair.kind, nameA, ...(pair.seekMotive ? [pair.seekMotive] : [])],
      personaContext: personaCtx
    });
  }

  // 5) Structured interaction history (feeds daily reflection)
  const recordSummary = summary || `${nameA}：「${lineA}」 / ${nameB}：「${lineB}」`;
  const rec = {
    id: `npcint_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    day: state.clock.day,
    time: timeStr,
    zoneId: pair.zoneId,
    zoneName: pair.zoneName,
    kind: pair.kind,
    label: pair.label,
    seekMotive: pair.seekMotive || '',
    unlockedAction: pair.unlockedAction || '',
    a: pair.a,
    b: pair.b,
    lineA,
    lineB,
    summary: recordSummary,
    relNote,
    planNote,
    stageTransitions,
    essenceDeciml,
    usedApi,
    playerPresent: pair.playerPresent
  };
  state.npcInteractions.unshift(rec);
  if (state.npcInteractions.length > 60) state.npcInteractions.length = 60;

  // 6) Surveillance log
  const metaParts = [relNote];
  if (pair.seekMotive) metaParts.unshift(`动机:${pair.seekMotive}`);
  if (essenceDeciml > 0) metaParts.push(`回收 +${formatMl(essenceDeciml)}`);
  if (planNote) metaParts.push(planNote);
  metaParts.push(usedApi ? 'API' : '本地摘要');
  const logText = pair.playerPresent
    ? `${nameA}：「${lineA}」 / ${nameB}：「${lineB}」（${metaParts.join(' · ')}）`
    : `[不在场摘要] ${recordSummary}（${metaParts.join(' · ')}）`;

  state.logs.unshift({
    id: `amb_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    day: state.clock.day,
    time: timeStr,
    source: `监控拾音 · ${pair.zoneName} · ${pair.label}`,
    text: logText,
    category: 'surveillance'
  });

  auto.totalInteractions += 1;
  if (!usedApi) auto.fallbackCount += 1;
  auto.lastInteractionSummary = `${timeStr} ${nameA}↔${nameB}（${pair.seekMotive || pair.label}）`;

  return rec;
}
