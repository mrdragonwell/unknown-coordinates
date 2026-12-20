// MIT Generative Agents-inspired NPC Autonomous Interaction Engine (zero DOM dependencies).
// Loop: Perception (same zone) -> Dialogue (API or local fallback) -> Dual Memory ->
//       Multi-dim NPC Relations -> Temporary Plan Override -> Daily Reflection Feed.
// Enforces Justin/Molong persona knowledge isolation, API daily caps, and offscreen summary-only mode.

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

const CAPTIVE_IDS = new Set(['jason', 'ethan', 'dennis', 'nolan']);
const STAFF_IDS = new Set(['leon', 'marco', 'joe', 'felix']);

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

export function createInitialAutonomySettings() {
  return {
    frequency: 'medium', // 'off' | 'low' | 'medium' | 'high'
    dailyApiLimit: 12,
    offscreenSummaryOnly: true,
    apiCallsToday: 0,
    apiCallsDay: 1,
    totalInteractions: 0,
    fallbackCount: 0,
    lastInteractionSummary: ''
  };
}

export function createInitialNpcRelations() {
  const out = {};
  for (const [k, v] of Object.entries(STARTER_NPC_RELATIONS)) {
    out[k] = { ...v, count: 0, lastDay: 0 };
  }
  return out;
}

/**
 * Safely migrate legacy saves with autonomy controls, NPC relation matrix, history, and plan overrides.
 */
export function ensureAutonomyState(state) {
  if (!state.autonomy || typeof state.autonomy !== 'object') {
    state.autonomy = createInitialAutonomySettings();
  } else {
    const a = state.autonomy;
    if (!['off', 'low', 'medium', 'high'].includes(a.frequency)) a.frequency = 'medium';
    if (typeof a.dailyApiLimit !== 'number' || !Number.isFinite(a.dailyApiLimit) || a.dailyApiLimit < 0) {
      a.dailyApiLimit = 12;
    }
    a.dailyApiLimit = Math.min(60, Math.round(a.dailyApiLimit));
    if (typeof a.offscreenSummaryOnly !== 'boolean') a.offscreenSummaryOnly = true;
    if (typeof a.apiCallsToday !== 'number' || !Number.isFinite(a.apiCallsToday) || a.apiCallsToday < 0) a.apiCallsToday = 0;
    if (typeof a.apiCallsDay !== 'number' || !Number.isFinite(a.apiCallsDay)) a.apiCallsDay = state.clock?.day ?? 1;
    if (typeof a.totalInteractions !== 'number' || !Number.isFinite(a.totalInteractions)) a.totalInteractions = 0;
    if (typeof a.fallbackCount !== 'number' || !Number.isFinite(a.fallbackCount)) a.fallbackCount = 0;
    if (typeof a.lastInteractionSummary !== 'string') a.lastInteractionSummary = '';
  }

  // Daily counter reset
  const curDay = state.clock?.day ?? 1;
  if (state.autonomy.apiCallsDay !== curDay) {
    state.autonomy.apiCallsDay = curDay;
    state.autonomy.apiCallsToday = 0;
  }

  if (!state.npcRelations || typeof state.npcRelations !== 'object') {
    state.npcRelations = createInitialNpcRelations();
  } else {
    for (const [k, def] of Object.entries(STARTER_NPC_RELATIONS)) {
      if (!state.npcRelations[k]) state.npcRelations[k] = { ...def, count: 0, lastDay: 0 };
    }
  }

  if (!Array.isArray(state.npcInteractions)) state.npcInteractions = [];
  if (!state.planOverrides || typeof state.planOverrides !== 'object') state.planOverrides = {};
  return state.autonomy;
}

export function getNpcRelation(state, a, b) {
  ensureAutonomyState(state);
  const key = pairKey(a, b);
  if (!state.npcRelations[key]) {
    state.npcRelations[key] = { trust: 40, closeness: 28, awe: 24, hostility: 20, count: 0, lastDay: 0 };
  }
  return state.npcRelations[key];
}

export function describeRelationTone(rel) {
  if (!rel) return '戒备中';
  if (rel.hostility >= 50) return '紧绷对峙';
  if (rel.awe >= 55 && rel.trust < 40) return '敬畏拘谨';
  if (rel.trust >= 65 && rel.closeness >= 55) return '信任互助';
  if (rel.closeness >= 48) return '微妙亲近';
  return '克制试探';
}

export function getInteractionIntervalMin(frequency) {
  return AUTONOMY_INTERVALS_MIN[frequency] ?? AUTONOMY_INTERVALS_MIN.medium;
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
 * Perceive eligible same-zone pairs and pick the highest-priority dramatic interaction.
 */
export function findAutonomousInteractionPair(state, data) {
  const auto = ensureAutonomyState(state);
  if (auto.frequency === 'off') return null;

  const zonesById = Object.fromEntries((data.zones || []).map((z) => [z.id, z]));
  const byZone = {};
  for (const [id, npc] of Object.entries(state.npcs || {})) {
    if (npc.sleeping || npc.sedated) continue;
    if ((npc.interactionTimer || 0) > 0) continue;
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
        // Avoid generic Justin pairs unless Joe briefing Molong
        if ((na.id === 'justin' || nb.id === 'justin') && !(na.id === 'joe' || nb.id === 'joe')) continue;
        const meta = classifyInteractionPair(na.id, nb.id, zone?.group);
        // Prefer role order: authority/staff first, then Jason first
        let first = na.id;
        let second = nb.id;
        if (meta.kind === 'joe_briefing' && second === 'joe') [first, second] = [second, first];
        else if (meta.kind === 'roll_call_discipline' && second === 'leon') [first, second] = [second, first];
        else if (meta.kind === 'patrol_check' && CAPTIVE_IDS.has(first)) [first, second] = [second, first];
        else if (meta.kind === 'captive_probe' && second === 'jason') [first, second] = [second, first];

        const dist = Math.hypot(na.x - nb.x, na.y - nb.y);
        candidates.push({
          zoneId: zid,
          zoneName: zone?.name || zid,
          zoneGroup: zone?.group || 'facility_containment',
          a: first,
          b: second,
          kind: meta.kind,
          label: meta.label,
          score: meta.priority * 10 - dist * 0.4 + Math.random() * 2.5,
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
 * Strict rules: adult males only, zero tobacco, zero explicit text, zero Justin surname, strict persona isolation.
 */
export function generateFallbackInteraction(state, data, pair) {
  const npcA = state.npcs[pair.a];
  const npcB = state.npcs[pair.b];
  const rel = getNpcRelation(state, pair.a, pair.b);
  const bTension = Math.round(npcB?.tension ?? 30);
  const bStress = Math.round(state.dungeon?.sessions?.[pair.b]?.stress ?? 25);
  const bDisc = Math.round(npcB?.disciplineTraining ?? 20);
  const tone = describeRelationTone(rel);

  let lineA = '';
  let lineB = '';
  let summary = '';

  if (pair.kind === 'joe_briefing') {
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
    summary = `Leon 在${pair.zoneName}对 ${npcB?.shortName} 执行例行点名训诫（关系：${tone}；张力/压力${bTension >= 60 || bStress >= 55 ? '偏高' : '平稳'}）。`;
  } else if (pair.kind === 'patrol_check') {
    if (pair.a === 'marco') {
      lineA = pair.b === 'jason'
        ? 'Calma（冷静点），红衣老兄，眼神别总往门禁飘。'
        : `Va bene（还行），${npcB?.shortName}，今天情绪比昨天稳一点。`;
      lineB = pair.b === 'jason'
        ? '少套近乎，管好你的西装袖口。'
        : pair.b === 'dennis' ? '别靠近，衣服弄皱算你的。' : '巡查完了就走，我这边没事。';
    } else {
      lineA = pair.b === 'nolan'
        ? 'Nolan，我调了下温感阈值，你记完给我核对一眼。'
        : `${npcB?.shortName}，项圈传感数据刚刷新，先别乱动线。`;
      lineB = pair.b === 'nolan'
        ? '可以，顺手帮我把第 3 行漂移标出来。'
        : pair.b === 'ethan' ? '谢了，对了厨房有甜甜圈的话留我一个。' : '行，快点测完别挡路。';
    }
    summary = `${npcA?.shortName} 在${pair.zoneName}巡查并试探/点检了 ${npcB?.shortName} 的状态（${tone}）。`;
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
    summary = `Jason 在${pair.zoneName}低声试探 ${npcB?.shortName}，彼此交换了关于换班节奏与近况的线索（未涉地上身份）。`;
  } else if (pair.kind === 'captive_bond_rival') {
    if (bTension >= 62) {
      lineA = `${npcB?.shortName}，你那边动静太大，先压压气。`;
      lineB = `少管我，谁在里面久了脾气还能平稳。`;
      summary = `${npcA?.shortName} 与 ${npcB?.shortName} 在${pair.zoneName}因高张力互相较劲几句，气氛略紧后各自拉开距离。`;
    } else {
      lineA = `${npcB?.shortName}，刚才这轮歇过来没有？`;
      lineB = pair.b === 'ethan' ? '还好，要是有杯黑咖啡就更好了。' : '凑合撑着，至少今晚还能睡稳。';
      summary = `${npcA?.shortName} 与 ${npcB?.shortName} 在${pair.zoneName}短暂照面互相扶持，压力有所缓和。`;
    }
  } else {
    lineA = `${npcB?.shortName}，下班那段交接表确认过了。`;
    lineB = '收到，已同步到监控日志，保持警戒。';
    summary = `${npcA?.shortName} 与 ${npcB?.shortName} 在${pair.zoneName}完成了短暂巡防协同沟通。`;
  }

  return { lineA, lineB, summary };
}

/**
 * Commit all MIT Generative Agents side effects: bubbles, facing, dual memories, relations,
 * reserve-backed essence collection, temporary plan override, and surveillance/reflection logs.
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

  // 2) Relationship dimension updates + tension/stress/discipline effects
  const sessB = state.dungeon?.sessions?.[pair.b];
  const sessA = state.dungeon?.sessions?.[pair.a];
  let relNote = '';
  let planNote = '';
  let essenceDeciml = 0;

  if (pair.kind === 'roll_call_discipline') {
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
      planNote = `${npcB.shortName} 随后改道训练场泄压（105m）`;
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
      planNote = `${npcB.shortName} 改赴图书角复盘记录（95m）`;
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
          reason: `与 ${npcA.shortName} 互相扶持`
        };
        planNote = `${npcB.shortName} 改去生活区休整（75m）`;
      }
    }
  } else {
    rel.trust = clamp(rel.trust + 1);
    relNote = '协同↑';
  }
  rel.count = (rel.count || 0) + 1;
  rel.lastDay = state.clock.day;

  // 3) Low-to-moderate reserve-backed essence yield from high-tension NPC interactions inside facility
  const isFacilityTensionPair =
    personaCtx === 'molong' &&
    (pair.kind === 'captive_bond_rival' || pair.kind === 'captive_probe' || pair.kind === 'roll_call_discipline' || pair.kind === 'patrol_check');
  if (isFacilityTensionPair && CAPTIVE_IDS.has(pair.b) && (npcB.reserve ?? 0) >= 28 && (npcB.tension ?? 0) >= 45) {
    const base = pair.kind === 'captive_bond_rival' || pair.kind === 'captive_probe' ? 52 : 38;
    const rMult = reserveYieldMultiplier(npcB.reserve);
    const yieldDeciml = Math.max(15, Math.round(base * rMult * (pair.b === 'jason' ? 1.25 : 1.0)));
    const tx = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: yieldDeciml,
      reason: `${pair.label}（${npcA.shortName}↔${npcB.shortName} 张力释放回收）`,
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
  const memImportance = pair.kind === 'roll_call_discipline' || pair.kind === 'captive_probe' || pair.kind === 'joe_briefing' ? 7 : 6;
  if (pair.a !== 'justin') {
    addMemory(state, pair.a, {
      text: `在${pair.zoneName}与${npcB.shortName}短暂交谈（${pair.label}）：${summary || `我说「${lineA.slice(0, 18)}」`}。`,
      importance: memImportance,
      tags: ['NPC互动', pair.kind, npcB.shortName],
      personaContext: personaCtx
    });
  }
  if (pair.b !== 'justin') {
    addMemory(state, pair.b, {
      text: `在${pair.zoneName}与${npcA.shortName}短暂交谈（${pair.label}）：${summary || `对方说「${lineA.slice(0, 18)}」，我回「${lineB.slice(0, 18)}」`}。`,
      importance: memImportance,
      tags: ['NPC互动', pair.kind, npcA.shortName],
      personaContext: personaCtx
    });
  }

  // 5) Record structured interaction history (feeds daily reflection!)
  const recordSummary = summary || `${npcA.shortName}：「${lineA}」 / ${npcB.shortName}：「${lineB}」`;
  const rec = {
    id: `npcint_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    day: state.clock.day,
    time: timeStr,
    zoneId: pair.zoneId,
    zoneName: pair.zoneName,
    kind: pair.kind,
    label: pair.label,
    a: pair.a,
    b: pair.b,
    lineA,
    lineB,
    summary: recordSummary,
    relNote,
    planNote,
    essenceDeciml,
    usedApi,
    playerPresent: pair.playerPresent
  };
  state.npcInteractions.unshift(rec);
  if (state.npcInteractions.length > 60) state.npcInteractions.length = 60;

  // 6) Surveillance pickup log (full dialogue when present or API used; concise summary when offscreen!)
  const metaParts = [relNote];
  if (essenceDeciml > 0) metaParts.push(`回收 +${formatMl(essenceDeciml)}`);
  if (planNote) metaParts.push(planNote);
  metaParts.push(usedApi ? 'API' : '本地摘要');
  const logText = pair.playerPresent
    ? `${npcA.shortName}：「${lineA}」 / ${npcB.shortName}：「${lineB}」（${metaParts.join(' · ')}）`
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
  auto.lastInteractionSummary = `${timeStr} ${npcA.shortName}↔${npcB.shortName}（${pair.label}）`;

  return rec;
}
