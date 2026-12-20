// Pure game state factory & serialization helpers (no DOM dependencies)

import { createInitialEconomy } from './economy.js';
import { createInitialDungeonState } from './dungeon.js';
import { createInitialAutonomySettings, createInitialNpcRelations } from './npc_autonomy.js';

export const SAVE_SCHEMA_VERSION = 2;

export function createInitialState(worldData, charactersData, zonesData, schedulesData, eventsData, dungeonData = null) {
  const zoneById = Object.fromEntries(zonesData.map((z) => [z.id, z]));
  const npcs = {};

  for (const ch of charactersData) {
    const slot = findSlotForHour(schedulesData[ch.id] || [], 1, worldData.initialMetrics.hour);
    const startZoneId = ch.id === 'justin' ? 'atrium' : (slot?.zone || 'atrium');
    const zone = zoneById[startZoneId] || zonesData[0];
    const wp = (slot?.waypoint && zone.waypoints?.[slot.waypoint]) || zone.spawn || { x: 8, y: 7 };

    npcs[ch.id] = {
      id: ch.id,
      name: ch.name,
      shortName: ch.id === 'justin' ? '墨龙' : ch.name.split(' ')[0],
      zone: startZoneId,
      x: wp.x + 0.5,
      y: wp.y + 0.5,
      targetX: wp.x + 0.5,
      targetY: wp.y + 0.5,
      dir: 'down',
      moving: false,
      sleeping: Boolean(slot?.sleeping),
      activity: slot?.activity || '值守中',
      activityIcon: slot?.icon || '•',
      chatBubble: '',
      chatBubbleTimer: 0,
      interactionTimer: 0,
      // Dual-line relationship tracks (Justin surface vs Molong facility)
      relMolong: ch.initialRelMolong ?? 20,
      relJustin: ch.initialRelJustin ?? 0,
      obedience: ch.initialObedience ?? 0,
      affection: ch.initialAffection ?? 20,
      suspicion: 0,
      // Physiology & Power Coin mechanics
      tension: ch.initialTension ?? 30,
      reserve: ch.initialReserve ?? 50,
      focus: 85,
      backlogHours: 0,
      overExtractPenaltyMin: 0,
      sensitivityFloor: ch.initialSensitivityFloor ?? 10,
      sensitivityCurrent: ch.initialSensitivityFloor ?? 10,
      health: 100,
      hunger: ch.initialHunger || 'ok', // ok | hungry | famished
      battleWear: ch.initialBattleWear || 'none', // none | sedated | strained | worn
      sedated: ch.id === 'jason',
      // Dual non-sexual training tracks (physical/ability & protocol/discipline)
      physicalTraining: ch.faction === 'captive' ? (ch.id === 'jason' ? 68 : ch.id === 'ethan' ? 64 : 38) : 72,
      disciplineTraining: ch.faction === 'captive' ? (ch.id === 'dennis' ? 42 : ch.id === 'nolan' ? 36 : ch.id === 'ethan' ? 22 : 10) : 85,
      // Equipment split into own gear & facility-installed gear
      ownGear: (ch.hasOwnGear || []).map((g) => (typeof g === 'string' ? { name: g, status: '常驻', holder: ch.name } : { ...g })),
      facilityGear: (ch.hasFacilityGear || []).map((g) => (typeof g === 'string' ? { name: g, status: '常驻', holder: '设施' } : { ...g })),
      // Memory stream
      memories: buildStarterMemories(ch)
    };
  }

  const surveillanceLogs = (eventsData.milestoneLogs?.day1Morning || []).map((item, idx) => ({
    id: `init_${idx}`,
    day: 1,
    time: item.time,
    source: item.source,
    text: item.text,
    category: 'briefing'
  }));

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    clock: {
      day: worldData.initialMetrics.day,
      hour: worldData.initialMetrics.hour,
      minute: worldData.initialMetrics.minute,
      totalMinutes: worldData.initialMetrics.hour * 60 + worldData.initialMetrics.minute
    },
    speed: 1, // 0 paused, 1 normal, 2 fast, 4 turbo
    paused: false,
    controlMode: 'control', // 'control' | 'observe'
    activeZoneId: 'atrium',
    currentPersona: 'molong', // 'molong' | 'justin'
    metrics: {
      funds: worldData.initialMetrics.funds,
      exposure: worldData.initialMetrics.exposure,
      deliveriesCompleted: worldData.initialMetrics.deliveriesCompleted
    },
    economy: createInitialEconomy(dungeonData),
    dungeon: createInitialDungeonState(npcs, dungeonData),
    autonomy: createInitialAutonomySettings(),
    npcRelations: createInitialNpcRelations(),
    npcInteractions: [],
    planOverrides: {},
    flags: {
      jasonAwakened: false,
      crossLineTriggered: false,
      rebuildFoundation: false,
      leonMaintenanceDue: false,
      investigationActive: false
    },
    npcs,
    chats: {}, // npcId -> [{ role, content, day, time, persona, downgradedTier }]
    logs: surveillanceLogs,
    buyerQueue: [], // active unresolved buyer / alert event objects
    buyerHistory: [],
    buyerEventCursor: 0,
    nextBuyerMinute: 11 * 60 + 15, // triggers first buyer message on Day 1 late morning
    lastNpcAmbientChatMinute: 0,
    lastReflectionDay: 0,
    lastSavedAt: Date.now(),
    lastClosedAt: Date.now(),
    pendingAwaySummary: null
  };
}

function buildStarterMemories(ch) {
  const base = [];
  if (ch.id === 'jason') {
    base.push(
      {
        id: 'mem_jason_justin_01',
        day: 0,
        time: '入仓前',
        text: 'Justin 是天使林武道馆的慷慨赞助人，也是在武道馆认真跟着练空手道的成年学员，为人稳重讲规矩，让我很敬重。',
        importance: 9,
        tags: ['Justin', '天使林武道馆', '武道馆', '敬重'],
        personaContext: 'justin'
      },
      {
        id: 'mem_jason_molong_01',
        day: 1,
        time: '06:40',
        text: '被带入一处不知位于何地的无窗秘密设施，Power Coin 与变身器被封存，联系不上 Zordon 和失联的队友，背后掌控者戴黑面具自称墨龙。',
        importance: 10,
        tags: ['墨龙', 'Power Coin', 'Zordon', '天使林', '失联'],
        personaContext: 'molong'
      }
    );
  } else if (ch.id === 'leon') {
    base.push({
      id: 'mem_leon_01',
      day: 0,
      time: '既往',
      text: '墨龙是我最早效忠的老大，他代表秩序本身；我亲手把钛金属防护装备的主钥匙交给他，从不打听他的真实身份。',
      importance: 10,
      tags: ['墨龙', '效忠', '钥匙', '秩序'],
      personaContext: 'molong'
    });
  } else if (ch.id === 'marco') {
    base.push({
      id: 'mem_marco_01',
      day: 0,
      time: '既往',
      text: '威尼斯世家对外一切消息明码标价，唯独对墨龙永久免费；我主动靠近他，等的是真正的回应而不是命令。',
      importance: 9,
      tags: ['墨龙', '威尼斯', '免费', '情报'],
      personaContext: 'molong'
    });
  } else if (ch.id === 'dennis') {
    base.push({
      id: 'mem_dennis_01',
      day: 0,
      time: '既往',
      text: '从黑市按价码被买进设施，住进蓝色绝缘单元并戴着抑制项圈与绝缘手套；潮牌衣服是我原本人生的证明，绝对不能弄脏。',
      importance: 9,
      tags: ['价格', '潮牌', '绝缘单元', '台北'],
      personaContext: 'molong'
    });
  } else if (ch.id === 'joe') {
    base.push({
      id: 'mem_joe_01',
      day: 0,
      time: '既往',
      text: '作为设施的老班底策略与资产负责人，我为每一项计划留好冗余和退路，风控预警只报一次。',
      importance: 8,
      tags: ['风控', '退路', '资金', '暴露度'],
      personaContext: 'molong'
    });
  } else if (ch.id === 'felix') {
    base.push({
      id: 'mem_felix_01',
      day: 0,
      time: '既往',
      text: '设施里所有监控、人工天光和项圈传感都归我维护改装，我崇拜墨龙的工程手艺，最怕别人只把我当活跃气氛的打杂。',
      importance: 8,
      tags: ['监控', '改装', '墨龙', '薯片'],
      personaContext: 'molong'
    });
  } else if (ch.id === 'ethan') {
    base.push({
      id: 'mem_ethan_01',
      day: 0,
      time: '既往',
      text: '休赛期在天使林康复期间被带入此地，右手银色魔法戒指被封存、颈上戴着符文项圈；我每天默默记录换班间隔，顺便盼着厨房有原味糖甜甜圈和黑咖啡。',
      importance: 9,
      tags: ['银戒', '希望', '甜甜圈', '黑咖啡', '棒球'],
      personaContext: 'molong'
    });
  } else if (ch.id === 'nolan') {
    base.push({
      id: 'mem_nolan_01',
      day: 0,
      time: '既往',
      text: '奥斯汀实验室爆炸后安然走出，随后转入防火单元；设施默许我保留纸质实验笔记本，这里的人与现象都非常有研究价值。',
      importance: 9,
      tags: ['笔记本', '火星', '化学', '奥斯汀'],
      personaContext: 'molong'
    });
  }
  return base;
}

export function findSlotForHour(slots, day, hour) {
  const h = ((hour % 24) + 24) % 24;
  for (const s of slots) {
    if (h >= s.start && h < s.end) {
      if (day === 1 && s.day1Override) {
        return { ...s, ...s.day1Override };
      }
      return s;
    }
  }
  return slots[0] || null;
}

export function formatClock(clock) {
  const hh = String(clock.hour).padStart(2, '0');
  const mm = String(clock.minute).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatWeekday(day) {
  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  return days[(day - 1) % 7];
}

const DEVICE_SECRET_KEYS = [
  'apiKey',
  'deepseekApiKey',
  'customPrompt',
  'uc_deepseek_api_key',
  'uc_custom_prompt',
  'uc_deepseek_model'
];

export function stripDeviceLevelFields(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  for (const k of DEVICE_SECRET_KEYS) {
    if (k in obj) delete obj[k];
  }
  return obj;
}

export function exportSavePayload(state) {
  // Explicitly clone pure game state — never include DeepSeek API key or custom Prompt!
  const clean = stripDeviceLevelFields(JSON.parse(JSON.stringify(state)));
  clean.exportedAt = new Date().toISOString();
  clean.schemaVersion = SAVE_SCHEMA_VERSION;
  return clean;
}

export function validateImportedSave(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('存档格式无效：不是有效的 JSON 对象。');
  }
  if (raw.schemaVersion !== undefined) {
    if (
      typeof raw.schemaVersion !== 'number' ||
      !Number.isInteger(raw.schemaVersion) ||
      raw.schemaVersion < 1 ||
      raw.schemaVersion > SAVE_SCHEMA_VERSION
    ) {
      throw new Error(`存档版本不兼容：检测到版本 ${String(raw.schemaVersion)}（当前支持 v1~v${SAVE_SCHEMA_VERSION}）。`);
    }
  }
  if (!raw.clock || typeof raw.clock !== 'object' || typeof raw.clock.day !== 'number' || !Number.isFinite(raw.clock.day) || raw.clock.day < 1) {
    throw new Error('存档结构损坏：缺少有效的时钟信息（clock.day）。');
  }
  if (raw.clock.hour !== undefined && (typeof raw.clock.hour !== 'number' || !Number.isFinite(raw.clock.hour) || raw.clock.hour < 0 || raw.clock.hour > 23)) {
    throw new Error('存档结构损坏：时钟小时字段异常（clock.hour）。');
  }
  if (raw.clock.minute !== undefined && (typeof raw.clock.minute !== 'number' || !Number.isFinite(raw.clock.minute) || raw.clock.minute < 0 || raw.clock.minute > 59)) {
    throw new Error('存档结构损坏：时钟分钟字段异常（clock.minute）。');
  }
  if (!raw.npcs || typeof raw.npcs !== 'object' || !raw.npcs.justin || !raw.npcs.jason || typeof raw.npcs.justin !== 'object' || typeof raw.npcs.jason !== 'object') {
    throw new Error('存档结构损坏：缺少核心居民数据（npcs.justin / npcs.jason）。');
  }
  if (!raw.metrics || typeof raw.metrics !== 'object' || typeof raw.metrics.funds !== 'number' || !Number.isFinite(raw.metrics.funds)) {
    throw new Error('存档结构损坏：缺少设施指标数据（metrics.funds）。');
  }
  if (raw.economy !== undefined && (raw.economy === null || typeof raw.economy !== 'object' || Array.isArray(raw.economy))) {
    throw new Error('存档结构损坏：economy 字段格式错误。');
  }
  if (raw.dungeon !== undefined && (raw.dungeon === null || typeof raw.dungeon !== 'object' || Array.isArray(raw.dungeon))) {
    throw new Error('存档结构损坏：dungeon 字段格式错误。');
  }
  return stripDeviceLevelFields(JSON.parse(JSON.stringify(raw)));
}
