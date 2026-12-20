import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createInitialState, exportSavePayload, validateImportedSave } from '../js/sim/state.js';
import { addMemory, retrieveMemories, runFallbackDailyReflection } from '../js/sim/memory.js';
import { adjustRelationship, getRelationshipStage, evaluateConversationImpact } from '../js/sim/relationships.js';
import { runSystemSettlement, runTrainingSession, getTensionTier, getReserveTier, getJasonStatusIcons } from '../js/sim/settlement.js';
import {
  formatMl,
  mlToDeciml,
  tensionCurve,
  habituationDecay,
  reserveYieldMultiplier,
  computeReserveRefillRatePerHour,
  applyEssenceTransaction,
  refineEssence,
  exportEssenceForFunds,
  purchaseDungeonUpgrade,
  fulfillEssenceOrder,
  spendEssenceSkill,
  recordBacklogLoss
} from '../js/sim/economy.js';
import {
  ensureDungeonState,
  getAvailableDungeonActions,
  executeDungeonAction,
  useDungeonConsumable
} from '../js/sim/dungeon.js';
import {
  ensureAutonomyState,
  getInteractionIntervalMin,
  getSeekIntervalMin,
  canCallAutonomyApi,
  classifyInteractionPair,
  findAutonomousInteractionPair,
  generateFallbackInteraction,
  applyInteractionOutcome,
  getNpcRelation,
  describeRelationTone,
  computeRelationshipStages,
  evaluateRelationshipStages,
  getUnlockedInteractions,
  evaluateSeekAccess,
  scoreSeekCandidate,
  tryStartProactiveSeek,
  resolveSeekTargetAvailability
} from '../js/sim/npc_autonomy.js';
import { stepSimulation, advanceClockByMinutes, triggerNextBuyerEvent, resolveBuyerChoice } from '../js/sim/simulation.js';
import { buildDialogueMessages, buildNpcInteractionMessages, buildDailyReflectionMessages, appendCustomPrompt } from '../js/llm/prompts.js';
import {
  streamChatWithAutoDowngrade,
  isRefusalText,
  isRefusalHttpError,
  DEFAULT_MODEL,
  DEEPSEEK_ENDPOINT,
  maskApiKey,
  testDeepSeekConnection,
  getCustomPrompt,
  setCustomPrompt,
  clearCustomPrompt,
  getApiKey,
  setApiKey,
  clearApiKey
} from '../js/llm/deepseek.js';
import {
  AUTOSAVE_KEY,
  LEGACY_MAIN_KEY,
  saveSlot,
  saveManualSlot,
  loadSlot,
  deleteManualSlot,
  listSaveSlots,
  clearGameState,
  getStorageStatus
} from '../js/storage/db.js';
import {
  DEFAULT_PRICING,
  getPricing,
  savePricing,
  resetPricing,
  saveBudgetConfig,
  recordApiUsage,
  loadUsageRecords,
  clearUsageRecords,
  computeRecordCost,
  summarizeUsage,
  checkDailyBudget,
  markBudgetWarned,
  shouldAutoFallbackForBudget,
  exportUsageCsv,
  exportUsageJson
} from '../js/llm/usage.js';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadData() {
  return {
    world: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8')),
    characters: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/characters.json'), 'utf8')),
    zones: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zones.json'), 'utf8')),
    schedules: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/schedules.json'), 'utf8')),
    events: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/events.json'), 'utf8')),
    dungeon: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dungeon.json'), 'utf8'))
  };
}

function makeSseResponse(chunks, status = 200) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const ch of chunks) {
        controller.enqueue(encoder.encode(ch));
      }
      controller.close();
    }
  });
  return new Response(stream, {
    status,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' }
  });
}

test('Criterion 1 & Config: DeepSeek browser-direct endpoint, deepseek-flash default, and SSE streaming', async () => {
  assert.equal(DEEPSEEK_ENDPOINT, 'https://api.deepseek.com/chat/completions');
  assert.equal(DEFAULT_MODEL, 'deepseek-flash');

  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);
  const marco = data.characters.find((c) => c.id === 'marco');
  const zone = data.zones.find((z) => z.id === 'atrium');

  let capturedUrl = '';
  let capturedModel = '';
  const tokens = [];

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    const body = JSON.parse(init.body);
    capturedModel = body.model;
    assert.equal(body.stream, true);
    return makeSseResponse([
      'data: {"choices":[{"delta":{"content":"Buongiorno"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"（早安），墨龙。今早天使林外头的风声还算安静，"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"不过这份情报对你照例免费。"},"finish_reason":"stop"}]}\n\n',
      'data: [DONE]\n\n'
    ]);
  };

  const res = await streamChatWithAutoDowngrade({
    buildMessagesForTier: (tier) => buildDialogueMessages({
      world: data.world,
      charCard: marco,
      npcState: state.npcs.marco,
      zone,
      state,
      retrievedMemories: [],
      recentHistory: [],
      playerText: '外头有什么风声？',
      tier
    }),
    npcName: marco.name,
    zoneName: zone.name,
    apiKey: 'sk-test-local-only',
    model: DEFAULT_MODEL,
    fetchImpl: mockFetch,
    onToken: (delta) => tokens.push(delta)
  });

  assert.equal(res.ok, true);
  assert.equal(res.tierUsed, 1);
  assert.equal(capturedUrl, DEEPSEEK_ENDPOINT);
  assert.equal(capturedModel, 'deepseek-flash');
  assert.ok(res.content.includes('Buongiorno'));
  assert.ok(tokens.length >= 2);
});

test('Criterion 2: All 9 residents follow 24h schedules, Day 1 Jason wakes at 10:00, clock pause/speed works', () => {
  const data = loadData();
  assert.equal(data.characters.length, 9);
  assert.equal(data.zones.length, 15);

  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);
  // Day 1 07:30: Jason starts sedated
  assert.equal(state.npcs.jason.sedated, true);
  assert.equal(state.flags.jasonAwakened, false);

  // Paused clock must not advance
  state.paused = true;
  const beforeMin = state.clock.totalMinutes;
  stepSimulation(state, data, 10);
  assert.equal(state.clock.totalMinutes, beforeMin);

  // Unpause & advance 3 hours -> 10:30, Jason awakens and residents rotate zones per schedule
  state.paused = false;
  const emitted = advanceClockByMinutes(state, data, 180);
  assert.equal(state.clock.hour, 10);
  assert.equal(state.flags.jasonAwakened, true);
  assert.equal(state.npcs.jason.sedated, false);
  assert.ok(emitted.some((e) => e.type === 'jason_awake'));

  // Verify residents moved according to 10:30 schedule (e.g. Marco -> facility_office, Nolan -> library_corner)
  assert.equal(state.npcs.marco.zone, 'facility_office');
  assert.equal(state.npcs.nolan.zone, 'library_corner');
  assert.equal(state.npcs.ethan.zone, 'kitchen');
  assert.match(state.npcs.ethan.activity, /甜甜圈/);
});

test('Criterion 3: Memories written on Day 1 are retrieved on Day 2, dual-line relationships advance & Cross-Line works', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);

  addMemory(state, 'ethan', {
    day: 1,
    time: '09:30',
    text: '墨龙特意让厨房给我留了原味糖甜甜圈配黑咖啡，这比单纯盯哨有用得多。',
    importance: 9,
    personaContext: 'molong'
  });

  // Advance to Day 2
  advanceClockByMinutes(state, data, 24 * 60);
  assert.equal(state.clock.day, 2);

  const recalled = retrieveMemories(state, 'ethan', '昨天厨房的甜甜圈和黑咖啡怎么样？', {
    limit: 3,
    personaContext: 'molong'
  });
  assert.ok(recalled.some((m) => m.text.includes('原味糖甜甜圈')));

  // Relationship stage progression (Ethan starts 18 疏离 -> add +6 -> 24 接近)
  assert.equal(getRelationshipStage(state.npcs.ethan.relMolong).name, '疏离');
  const relRes = adjustRelationship(state, 'ethan', { persona: 'molong', delta: 8, affectionDelta: 8 });
  assert.equal(relRes.stageChanged, true);
  assert.equal(relRes.afterStage.name, '接近');

  // Jason dual-line isolation & Cross-Line trigger
  assert.equal(state.npcs.jason.relJustin, 56);
  assert.equal(state.npcs.jason.relMolong, 6);
  const molongMems = retrieveMemories(state, 'jason', '天使林武道馆', { personaContext: 'molong' });
  assert.ok(molongMems.every((m) => m.personaContext !== 'justin'), 'Before Cross-Line, Molong prompt must not leak Justin-only memory');

  const cross = adjustRelationship(state, 'jason', { persona: 'molong', suspicionDelta: 100 });
  assert.equal(cross.crossLineJustTriggered, true);
  assert.equal(state.flags.crossLineTriggered, true);
  assert.ok(state.npcs.jason.relJustin < 10, 'Cross-Line crashes Justin respect into resentment peak');
});

test('Criterion 4: Buyer encrypted message triggers and mutates Funds & Exposure cleanly', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);
  const startFunds = state.metrics.funds;
  const startExposure = state.metrics.exposure;

  const ev = triggerNextBuyerEvent(state, data.events);
  assert.ok(ev);
  assert.equal(state.buyerQueue.length, 1);

  const res = resolveBuyerChoice(state, ev.instanceId, ev.choices[0].id);
  assert.equal(res.ok, true);
  assert.equal(state.metrics.funds, startFunds + ev.choices[0].fundsDelta);
  assert.equal(state.metrics.exposure, startExposure + ev.choices[0].exposureDelta);
  assert.equal(state.buyerQueue.length, 0);

  // Also test fade-to-black sample collection settlement after Jason wakes
  state.npcs.jason.sedated = false;
  const colRes = runSystemSettlement(state, { type: 'sample_collection', npcId: 'jason', mode: 'gentle' });
  assert.equal(colRes.ok, true);
  assert.ok(state.metrics.funds > res.funds);
  assert.ok(getJasonStatusIcons(state.npcs.jason).length >= 2);
  assert.equal(getTensionTier(90).label, '临界溢出');
  assert.equal(getReserveTier(95).label, '临界');
});

test('Criterion 5: Save JSON export/import round-trip preserves full state without API key; prompts carry appendix details', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);
  state.metrics.funds = 91250;
  state.metrics.exposure = 37;
  state.clock.day = 3;
  addMemory(state, 'nolan', { text: '墨龙认真读了我笔记本第 14 页关于个人感受的批注。', importance: 9, personaContext: 'molong' });
  runFallbackDailyReflection(state);

  const exported = exportSavePayload(state);
  const serialized = JSON.stringify(exported);
  assert.ok(!serialized.includes('sk-'), 'Exported save must never contain API keys');

  const restored = validateImportedSave(JSON.parse(serialized));
  assert.equal(restored.metrics.funds, 91250);
  assert.equal(restored.metrics.exposure, 37);
  assert.equal(restored.clock.day, 3);
  assert.ok(restored.npcs.nolan.memories.some((m) => m.text.includes('第 14 页')));

  // Verify appendix details are injected in prompts for distinctive residents
  const nolanCard = data.characters.find((c) => c.id === 'nolan');
  const nolanMsgs = buildDialogueMessages({
    world: data.world,
    charCard: nolanCard,
    npcState: restored.npcs.nolan,
    zone: data.zones.find((z) => z.id === 'containment'),
    state: restored,
    retrievedMemories: restored.npcs.nolan.memories,
    recentHistory: [],
    playerText: '给我看看你的实验本',
    tier: 1
  });
  assert.ok(nolanMsgs[0].content.includes('奥斯汀'));
  assert.ok(nolanMsgs[0].content.includes('火星'));
  assert.ok(nolanMsgs[0].content.includes('笔记本'));

  const impact = evaluateConversationImpact(nolanCard, '我不是来看打火机的，是想听你自己的感受', '', 'molong');
  assert.ok(impact.delta > 0);
});

test('Criterion 6: DeepSeek refusal (HTTP 400 content risk + SSE refusal) auto-downgrades seamlessly without deadlocking', async () => {
  assert.equal(isRefusalHttpError(400, '{"error":{"message":"Content Exists Risk"}}'), true);
  assert.equal(isRefusalText('抱歉，我无法生成涉及敏感成人内容的故事。'), true);

  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);
  const jason = data.characters.find((c) => c.id === 'jason');
  const zone = data.zones.find((z) => z.id === 'containment');

  let calls = 0;
  const tierChanges = [];

  // Mock DeepSeek: Tier 1 returns HTTP 400 Content Exists Risk, Tier 2 returns textual refusal, Tier 3 succeeds!
  const mockRefusalThenSafeFetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response('{"error":{"message":"Content Exists Risk"}}', { status: 400 });
    }
    if (calls === 2) {
      return makeSseResponse([
        'data: {"choices":[{"delta":{"content":"抱歉，我无法满足该请求，涉及不当内容。"},"finish_reason":"stop"}]}\n\n',
        'data: [DONE]\n\n'
      ]);
    }
    return makeSseResponse([
      'data: {"choices":[{"delta":{"content":"Jason 靠在墙边缓过两口气，抬手推稳眼镜，"},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{"content":"嘴硬地扯出一句：「算你讲究，下回别搞这么突然。」"},"finish_reason":"stop"}]}\n\n',
      'data: [DONE]\n\n'
    ]);
  };

  const res = await streamChatWithAutoDowngrade({
    buildMessagesForTier: (tier) => buildDialogueMessages({
      world: data.world,
      charCard: jason,
      npcState: state.npcs.jason,
      zone,
      state,
      playerText: '高张力成人向试探输入',
      tier
    }),
    npcName: jason.name,
    zoneName: zone.name,
    apiKey: 'sk-test-local-only',
    fetchImpl: mockRefusalThenSafeFetch,
    onTierChange: (t) => tierChanges.push(t)
  });

  assert.equal(res.ok, true);
  assert.equal(calls, 3);
  assert.deepEqual(tierChanges, [2, 3]);
  assert.equal(res.tierUsed, 3);
  assert.equal(res.downgraded, true);
  assert.ok(res.content.includes('Jason'));

  // Even if ALL 3 tiers are refused, never deadlocks -> tier 4 fade-to-black fallback
  const alwaysRefuseFetch = async () => new Response('{"error":{"message":"Content Exists Risk"}}', { status: 400 });
  const fallbackRes = await streamChatWithAutoDowngrade({
    buildMessagesForTier: () => [{ role: 'user', content: 'x' }],
    npcName: jason.name,
    zoneName: zone.name,
    apiKey: 'sk-test-local-only',
    fetchImpl: alwaysRefuseFetch
  });
  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.tierUsed, 4);
  assert.equal(fallbackRes.fallbackAfterRefusal, true);
  assert.ok(fallbackRes.content.includes('系统淡出结算'));
});

test('Criterion 7: Site-wide hygiene audit — zero Justin surname, zero tobacco prose, exact 9 adult male ages, zero misread female/minor terms, noindex present', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /<meta\s+name="robots"\s+content="noindex,\s*nofollow">/i);

  const data = loadData();
  const justin = data.characters.find((c) => c.id === 'justin');
  assert.equal(justin.name, 'Justin');

  const expectedAges = {
    jason: 23, ethan: 25, dennis: 24, felix: 24,
    joe: 28, marco: 30, justin: 30, nolan: 27, leon: 32
  };
  for (const [id, age] of Object.entries(expectedAges)) {
    const ch = data.characters.find((c) => c.id === id);
    assert.ok(ch, `Missing character ${id}`);
    assert.equal(ch.age, age, `Age mismatch for ${id}`);
    assert.equal(ch.gender, '成年男性', `Missing adult male gender tag for ${id}`);
    assert.ok(ch.appearance.includes(`${age}岁成年男性`), `Appearance missing explicit adult age/gender for ${id}`);
  }

  // Scan all non-test source and data files for Justin surname leaks or forbidden background/misread terms
  const filesToScan = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'tests' || entry.name === 'icons') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else filesToScan.push(full);
    }
  }
  walk(ROOT);

  const justinSurnameRegex = /\bJustin\s+[A-Z][a-z]{2,}\b/g;
  const forbiddenOldCities = /\b(Boston|Stanford|Harvard|Yale|Columbia|NYU|Kirkland|Cravath|Skadden|Latham|Manhattan)\b/i;
  const forbiddenMisreadTerms = /青年|少年|学生|学校|校园|高中|中学|初中|小学|大学|她|女士|女孩|Rita|Youth\s*(Center|Dojo)|Kimberly|Trini|Aisha|Scorpina/i;

  for (const f of filesToScan) {
    const content = fs.readFileSync(f, 'utf8');
    const rel = path.relative(ROOT, f);

    const surnameHits = content.match(justinSurnameRegex) || [];
    const badSurnames = surnameHits.filter((m) => !/^Justin\s+(Law|Office|Lee)$/i.test(m) && !/^Justin\s+Main/i.test(m));
    assert.deepEqual(badSurnames, [], `Found potential Justin surname in ${rel}: ${badSurnames.join(', ')}`);

    assert.equal(forbiddenOldCities.test(content), false, `Found unexpected old-background city/school/firm name in ${rel}`);
    assert.equal(forbiddenMisreadTerms.test(content), false, `Found misread female/minor/school/Rita term in ${rel}`);
  }
});

test('Dual Training Tracks & Dark Hierarchy: physical and discipline drills update progress, memories, logs, and prompts', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events);
  state.npcs.jason.sedated = false;

  const phyBefore = state.npcs.jason.physicalTraining;
  const discBefore = state.npcs.jason.disciplineTraining;

  const r1 = runTrainingSession(state, { track: 'physical', npcId: 'jason', strictness: 'measured' });
  assert.equal(r1.ok, true);
  assert.ok(state.npcs.jason.physicalTraining > phyBefore);
  assert.ok(state.npcs.jason.memories.some((m) => m.text.includes('体能与异能')));

  const r2 = runTrainingSession(state, { track: 'discipline', npcId: 'ethan', strictness: 'strict' });
  assert.equal(r2.ok, true);
  assert.ok(state.npcs.ethan.disciplineTraining > 22);
  assert.ok(state.npcs.ethan.memories.some((m) => m.text.includes('规程核查')));

  const jasonCard = data.characters.find((c) => c.id === 'jason');
  const msgs = buildDialogueMessages({
    world: data.world,
    charCard: jasonCard,
    npcState: state.npcs.jason,
    zone: data.zones.find((z) => z.id === 'containment'),
    state,
    retrievedMemories: state.npcs.jason.memories,
    recentHistory: [],
    playerText: '汇报今天训练情况',
    tier: 1
  });
  assert.ok(msgs[0].content.includes('权力不对等'));
  assert.ok(msgs[0].content.includes('训练定性'));
  assert.ok(msgs[0].content.includes('所有角色均为成年男性，不得生成女性或未成年角色、不得把任何角色写成女性或未成年。'));
  assert.equal(state.npcs.jason.disciplineTraining, discBefore);
});

test('Energy Essence (ml) Economy: fixed-point math, ledger overflow, yield curve, refining, export bridge, upgrades & consumables', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);

  assert.equal(mlToDeciml(12.5), 125);
  assert.equal(formatMl(125), '12.5 ml');
  assert.equal(formatMl(0), '0.0 ml');
  assert.equal(state.economy.essenceDeciml, 600);
  assert.equal(state.economy.vesselCapacityDeciml, 5000);

  // Reject non-integer and overdraft transactions
  const badFloat = applyEssenceTransaction(state, { resource: 'raw', deltaDeciml: 12.3, reason: 'bad', dungeonData: data.dungeon });
  assert.equal(badFloat.ok, false);
  const badOverdraft = applyEssenceTransaction(state, { resource: 'raw', deltaDeciml: -9999, reason: 'too much', dungeonData: data.dungeon });
  assert.equal(badOverdraft.ok, false);

  // Pure yield curve checks: sweet spot [60..85] > low <20 and > overload >=95
  assert.ok(tensionCurve(75) > tensionCurve(10));
  assert.ok(tensionCurve(75) > tensionCurve(98));
  assert.ok(habituationDecay(0) > habituationDecay(3));

  // Tank overflow loss tracking
  const ovRes = applyEssenceTransaction(state, { resource: 'raw', deltaDeciml: 4900, reason: 'bulk test', dungeonData: data.dungeon });
  assert.equal(ovRes.ok, true);
  assert.equal(state.economy.essenceDeciml, 5000);
  assert.equal(ovRes.overflowLossDeciml, 500);
  assert.equal(state.economy.overflowLossDeciml, 500);

  // Lossy refine sink: 100.0 ml -> 10.0 high-purity ml
  const refRes = refineEssence(state, data.dungeon, 2);
  assert.equal(refRes.ok, true);
  assert.equal(state.economy.essenceDeciml, 3000);
  assert.equal(state.economy.refinedDeciml, 200);

  // Export bridge: ml -> $ + exposure delta
  const fundsBefore = state.metrics.funds;
  const expBefore = state.metrics.exposure;
  const expRes = exportEssenceForFunds(state, data.dungeon, 500); // 50.0 ml
  assert.equal(expRes.ok, true);
  assert.equal(state.economy.essenceDeciml, 2500);
  assert.ok(state.metrics.funds > fundsBefore);
  assert.ok(state.metrics.exposure > expBefore);

  // Upgrade capacity expansion (+250.0 ml)
  const upgRes = purchaseDungeonUpgrade(state, data.dungeon, 'vessel_expansion');
  assert.equal(upgRes.ok, true);
  assert.equal(upgRes.newLevel, 2);
  assert.equal(state.economy.vesselCapacityDeciml, 7500);

  // Consumable dampening exposure using high-purity essence
  const expBeforeShield = state.metrics.exposure;
  const consRes = useDungeonConsumable(state, data, 'shield_dampen');
  assert.equal(consRes.ok, true);
  assert.ok(state.metrics.exposure < expBeforeShield);
  assert.equal(state.economy.refinedDeciml, 150);

  // Legacy sample_collection settlement also yields ml into economy tank
  state.npcs.jason.sedated = false;
  const rawBeforeCol = state.economy.essenceDeciml;
  const colRes = runSystemSettlement(state, { type: 'sample_collection', npcId: 'jason', mode: 'gentle', dungeonData: data.dungeon });
  assert.equal(colRes.ok, true);
  assert.ok(state.economy.essenceDeciml > rawBeforeCol);
  assert.ok(colRes.essenceDeltaDeciml > 0);
});

test('Dungeon Interaction State Machine: guards, nonce idempotency, PEAK, OVERLOAD lock, AFTERCARE crystallization, legacy migration & passive tick', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);

  // Sedated Jason Day 1 morning must be blocked
  const sedatedTry = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'cmd_roll_call', nonce: 'n_sedated' });
  assert.equal(sedatedTry.ok, false);

  // Legacy save migration (missing economy & dungeon objects)
  const legacySave = { ...JSON.parse(JSON.stringify(state)) };
  delete legacySave.economy;
  delete legacySave.dungeon;
  ensureDungeonState(legacySave, data.dungeon);
  assert.equal(legacySave.economy.essenceDeciml, 600);
  assert.equal(legacySave.dungeon.sessions.jason.sessionState, 'IDLE');

  // Wake Jason from sedation while still sleeping -> blocked by sleep guard
  state.npcs.jason.sedated = false;
  const sleepingTry = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'cmd_roll_call', nonce: 'n_sleep' });
  assert.equal(sleepingTry.ok, false);

  // Advance clock to Day 1 10:30 so Jason wakes naturally per schedule
  advanceClockByMinutes(state, data, 180);
  assert.equal(state.flags.jasonAwakened, true);
  assert.equal(state.npcs.jason.sleeping, false);
  state.npcs.jason.disciplineTraining = 50;
  state.dungeon.sessions.jason.trust = 40;
  state.npcs.jason.tension = 68; // golden window

  const r1 = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'cmd_roll_call', nonce: 'n_1' });
  assert.equal(r1.ok, true);
  assert.equal(r1.nextSessionState, 'PREPARED');

  // Duplicate nonce rejected
  const dup = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'cmd_roll_call', nonce: 'n_1' });
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicate, true);

  // Advance clock past cooldown and run stimulation -> ENGAGED/PEAK + aftercare pool buildup
  advanceClockByMinutes(state, data, 30);
  const r2 = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'stim_pulse_t1', nonce: 'n_2' });
  assert.equal(r2.ok, true);
  assert.ok(['ENGAGED', 'PEAK'].includes(r2.nextSessionState));
  assert.ok(state.dungeon.sessions.jason.aftercarePoolDeciml > 0);
  assert.ok(r2.yieldDeciml > 0);

  // Trigger OVERLOAD via extreme stress, verify high-tier stimulation is locked
  state.dungeon.sessions.jason.stress = 85;
  const r3 = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'stim_overclock_t3', nonce: 'n_3' });
  assert.equal(r3.ok, true);
  assert.equal(r3.nextSessionState, 'OVERLOAD');
  assert.equal(r3.fadeSettlement, true);

  const lockedStim = getAvailableDungeonActions(state, data, 'jason').find((x) => x.action.id === 'stim_tension_t2');
  assert.equal(lockedStim.enabled, false);
  assert.ok(lockedStim.lockReasons.some((r) => r.includes('过载')));

  // Reward praise clears OVERLOAD tag and recovers session out of lock
  const rPraise = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'reward_verbal_praise', nonce: 'n_4' });
  assert.equal(rPraise.ok, true);
  assert.notEqual(rPraise.nextSessionState, 'OVERLOAD');

  // AFTERCARE crystallizes pool into bonus ml and transitions to RESTING
  const balBeforeAfter = state.economy.essenceDeciml;
  const rAfter = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'aftercare_decompress', nonce: 'n_5' });
  assert.equal(rAfter.ok, true);
  assert.equal(rAfter.nextSessionState, 'RESTING');
  assert.ok(rAfter.aftercareBonusDeciml > 0);
  assert.equal(state.dungeon.sessions.jason.aftercarePoolDeciml, 0);
  assert.ok(state.economy.essenceDeciml > balBeforeAfter);

  // Verify dialogue prompt includes qualitative dungeon state without raw % jargon
  const jasonCard = data.characters.find((c) => c.id === 'jason');
  const msgs = buildDialogueMessages({
    world: data.world,
    charCard: jasonCard,
    npcState: state.npcs.jason,
    zone: data.zones.find((z) => z.id === 'containment'),
    state,
    retrievedMemories: state.npcs.jason.memories,
    recentHistory: [],
    playerText: '休息得怎么样？',
    tier: 1
  });
  assert.ok(msgs[0].content.includes('地牢规程状态：短时休整'));
  assert.ok(msgs[0].content.includes('能量精华'));

  // Hourly passive essence generation & RESTING -> IDLE recovery on simulation tick
  state.npcs.dennis.disciplineTraining = 45;
  state.npcs.dennis.sleeping = false;
  const balBeforeTick = state.economy.essenceDeciml;
  const tickEvents = advanceClockByMinutes(state, data, 90);
  assert.ok(tickEvents.some((e) => e.type === 'passive_essence'));
  assert.ok(state.economy.essenceDeciml > balBeforeTick);
  assert.equal(state.dungeon.sessions.jason.sessionState, 'IDLE');
});

test('NPC Autonomous Interaction Loop: controls, API budget, hierarchy, persona isolation, dual memory, relations, plan override & reflection', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);

  // Legacy migration preserves existing state fields
  const legacy = JSON.parse(JSON.stringify(state));
  legacy.metrics.funds = 77777;
  delete legacy.autonomy;
  delete legacy.npcRelations;
  delete legacy.npcInteractions;
  delete legacy.planOverrides;
  ensureAutonomyState(legacy);
  assert.equal(legacy.metrics.funds, 77777);
  assert.equal(legacy.autonomy.frequency, 'medium');
  assert.equal(legacy.autonomy.offscreenSummaryOnly, true);
  assert.ok(legacy.npcRelations['ethan:jason']);

  // Frequency intervals & off suppression
  assert.equal(getInteractionIntervalMin('off'), Infinity);
  assert.equal(getInteractionIntervalMin('low'), 120);
  assert.equal(getInteractionIntervalMin('medium'), 75);
  assert.equal(getInteractionIntervalMin('high'), 40);
  state.autonomy.frequency = 'off';
  assert.equal(findAutonomousInteractionPair(state, data), null);
  state.autonomy.frequency = 'high';

  // API budget & offscreen summary-only guards + daily counter reset
  assert.equal(canCallAutonomyApi(state, true, false), false);
  assert.equal(canCallAutonomyApi(state, false, true), false);
  assert.equal(canCallAutonomyApi(state, true, true), true);
  state.autonomy.apiCallsToday = state.autonomy.dailyApiLimit;
  assert.equal(canCallAutonomyApi(state, true, true), false);
  state.clock.day = 2;
  ensureAutonomyState(state);
  assert.equal(state.autonomy.apiCallsToday, 0);
  state.clock.day = 1;
  state.autonomy.apiCallsDay = 1;

  // Hierarchy distinctions
  assert.equal(classifyInteractionPair('joe', 'justin', 'facility_office').kind, 'joe_briefing');
  assert.equal(classifyInteractionPair('leon', 'jason', 'containment').kind, 'roll_call_discipline');
  assert.equal(classifyInteractionPair('marco', 'ethan', 'containment').kind, 'patrol_check');
  assert.equal(classifyInteractionPair('felix', 'nolan', 'surveillance_room').kind, 'patrol_check');
  assert.equal(classifyInteractionPair('jason', 'dennis', 'containment').kind, 'captive_probe');
  assert.equal(classifyInteractionPair('ethan', 'nolan', 'living_quarters').kind, 'captive_bond_rival');

  // Strict Justin/Molong isolation in prompt builder before Cross-Line
  const jasonCard = data.characters.find((c) => c.id === 'jason');
  const leonCard = data.characters.find((c) => c.id === 'leon');
  const isoMsgs = buildNpcInteractionMessages({
    charA: leonCard,
    charB: jasonCard,
    pair: { zoneName: '收容区', label: 'Leon 点名训诫' },
    relTone: describeRelationTone(getNpcRelation(state, 'leon', 'jason')),
    memsA: [],
    memsB: [],
    tensionLabelB: '偏高',
    stressLabelB: '平稳',
    discLabelB: '仍有抵触',
    day: 1,
    timeStr: '11:00',
    crossLineMerged: false
  });
  assert.ok(isoMsgs[0].content.includes('禁止任何身份串线'));
  assert.ok(isoMsgs[0].content.includes('关系定性'));

  // Player-present roll_call_discipline interaction: stop/face, bubbles, dual memories, relations, reserve-backed essence, plan override
  advanceClockByMinutes(state, data, 180); // Day 1 10:30 Jason awake
  state.npcs.leon.zone = 'containment';
  state.npcs.jason.zone = 'containment';
  state.npcs.leon.sleeping = false;
  state.npcs.jason.sleeping = false;
  state.npcs.jason.tension = 72;
  state.npcs.jason.reserve = 70;
  state.activeZoneId = 'containment';

  const relBefore = getNpcRelation(state, 'leon', 'jason').awe;
  const resBefore = state.npcs.jason.reserve;
  const essBefore = state.economy.essenceDeciml;
  const pairPresent = {
    zoneId: 'containment',
    zoneName: '收容区',
    zoneGroup: 'facility_containment',
    a: 'leon',
    b: 'jason',
    kind: 'roll_call_discipline',
    label: 'Leon 点名训诫',
    playerPresent: true
  };
  const fb = generateFallbackInteraction(state, data, pairPresent);
  const rec = applyInteractionOutcome(state, data, pairPresent, fb.lineA, fb.lineB, { usedApi: false, summary: fb.summary });
  assert.ok(rec);
  assert.equal(state.npcs.leon.moving, false);
  assert.equal(state.npcs.jason.moving, false);
  assert.ok(state.npcs.leon.interactionTimer > 0);
  assert.ok(state.npcs.jason.chatBubble.length > 0);
  assert.ok(getNpcRelation(state, 'leon', 'jason').awe > relBefore);
  assert.ok(state.npcs.jason.memories.some((m) => m.tags.includes('NPC互动')));
  assert.ok(state.npcs.leon.memories.some((m) => m.tags.includes('NPC互动')));
  assert.ok(rec.essenceDeciml > 0);
  assert.ok(state.economy.essenceDeciml > essBefore);
  assert.ok(state.npcs.jason.reserve < resBefore);
  assert.ok(state.economy.sourcesBreakdown['自主互动'] > 0);
  assert.equal(state.planOverrides.jason?.zone, 'training_ground');
  assert.ok(data.schedules.jason.length > 0); // original schedule untouched

  // Offscreen interaction writes concise summary-only surveillance log
  const pairOff = {
    zoneId: 'living_quarters',
    zoneName: '生活区',
    zoneGroup: 'facility_containment',
    a: 'ethan',
    b: 'nolan',
    kind: 'captive_bond_rival',
    label: '囚犯互助/较劲',
    playerPresent: false
  };
  const fbOff = generateFallbackInteraction(state, data, pairOff);
  applyInteractionOutcome(state, data, pairOff, fbOff.lineA, fbOff.lineB, { usedApi: false, summary: fbOff.summary });
  assert.ok(state.logs[0].text.startsWith('[不在场摘要]'));

  // Daily reflection prompt & fallback consume npcInteractions
  const refMsgs = buildDailyReflectionMessages(state, data.characters);
  assert.ok(refMsgs && refMsgs[1].content.includes('NPC互动:'));
  runFallbackDailyReflection(state);
  assert.equal(state.lastReflectionDay, 1);
  assert.ok(state.npcs.nolan.memories.some((m) => m.tags.includes('每日反思') && m.text.includes('Ethan')));
});

test('Rationalized Essence Economy: personalized refill, preview===deposit, over-extraction, backlog self-loss, sinks & Day 1-3 positive loop', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);

  // Personalized reserve refill rate
  const jasonCard = data.characters.find((c) => c.id === 'jason');
  const nolanCard = data.characters.find((c) => c.id === 'nolan');
  const rateJason = computeReserveRefillRatePerHour(jasonCard, { ...state.npcs.jason, sleeping: false, hunger: 'ok' });
  const rateNolan = computeReserveRefillRatePerHour(nolanCard, { ...state.npcs.nolan, sleeping: false, hunger: 'ok' });
  const rateSleep = computeReserveRefillRatePerHour(jasonCard, { ...state.npcs.jason, sleeping: true, hunger: 'ok' });
  const ratePen = computeReserveRefillRatePerHour(jasonCard, { ...state.npcs.jason, sleeping: false, hunger: 'ok', overExtractPenaltyMin: 180 });
  assert.ok(rateJason > rateNolan);
  assert.ok(rateSleep > rateJason);
  assert.ok(ratePen < rateJason);

  // Reserve multiplier curve
  assert.ok(reserveYieldMultiplier(85) > reserveYieldMultiplier(50));
  assert.ok(reserveYieldMultiplier(50) > reserveYieldMultiplier(30));
  assert.ok(reserveYieldMultiplier(30) > reserveYieldMultiplier(10));

  // Preview === actual deposit invariant
  advanceClockByMinutes(state, data, 180); // Day 1 10:30 Jason awake
  state.npcs.jason.reserve = 80;
  state.npcs.jason.tension = 68;
  state.npcs.jason.disciplineTraining = 50;
  state.dungeon.sessions.jason.trust = 40;
  const previewCmd = getAvailableDungeonActions(state, data, 'jason').find((x) => x.action.id === 'cmd_roll_call');
  const execCmd = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'cmd_roll_call', nonce: 'eq_1' });
  assert.equal(execCmd.ok, true);
  assert.equal(execCmd.yieldDeciml, previewCmd.estimatedYieldDeciml);

  // Low-reserve over-extraction triggers diminished yield + 4h recovery penalty
  advanceClockByMinutes(state, data, 30);
  state.npcs.jason.reserve = 12;
  const previewLow = getAvailableDungeonActions(state, data, 'jason').find((x) => x.action.id === 'stim_pulse_t1');
  assert.equal(previewLow.isOverExtract, true);
  const execLow = executeDungeonAction(state, data, { npcId: 'jason', actionId: 'stim_pulse_t1', nonce: 'eq_low' });
  assert.equal(execLow.ok, true);
  assert.equal(execLow.yieldDeciml, previewLow.estimatedYieldDeciml);
  assert.ok(state.npcs.jason.overExtractPenaltyMin >= 200);

  // sample_collection over-collection penalty
  state.npcs.ethan.reserve = 18;
  state.npcs.ethan.sleeping = false;
  const ethanTrustBefore = state.dungeon.sessions.ethan.trust;
  const overCol = runSystemSettlement(state, { type: 'sample_collection', npcId: 'ethan', mode: 'coercive', dungeonData: data.dungeon });
  assert.equal(overCol.ok, true);
  assert.ok(state.npcs.ethan.overExtractPenaltyMin >= 200);
  assert.ok(state.dungeon.sessions.ethan.trust < ethanTrustBefore);

  // Multi-channel yield: intimate_fade & both training tracks deposit ml and consume reserve
  state.npcs.dennis.reserve = 70;
  state.npcs.dennis.sleeping = false;
  const balInt = state.economy.essenceDeciml;
  const fadeRes = runSystemSettlement(state, { type: 'intimate_fade', npcId: 'dennis', mode: 'gentle', dungeonData: data.dungeon });
  assert.equal(fadeRes.ok, true);
  assert.ok(state.economy.essenceDeciml > balInt);
  assert.ok(state.npcs.dennis.reserve < 70);
  assert.ok(state.economy.sourcesBreakdown['亲密收尾'] > 0);

  state.npcs.nolan.reserve = 60;
  state.npcs.nolan.sleeping = false;
  const balTrain = state.economy.essenceDeciml;
  const tr1 = runTrainingSession(state, { track: 'physical', npcId: 'nolan', strictness: 'measured', dungeonData: data.dungeon });
  const tr2 = runTrainingSession(state, { track: 'discipline', npcId: 'nolan', strictness: 'strict', dungeonData: data.dungeon });
  assert.equal(tr1.ok, true);
  assert.equal(tr2.ok, true);
  assert.ok(state.economy.essenceDeciml > balTrain);
  assert.ok(state.npcs.nolan.reserve < 60);
  assert.ok(state.economy.sourcesBreakdown['训练采集'] > 0);

  // Passive extraction consumes reserve & skips < 28
  state.npcs.jason.reserve = 10;
  state.npcs.ethan.reserve = 10;
  state.npcs.dennis.reserve = 10;
  state.npcs.nolan.reserve = 10;
  const balSkip = state.economy.essenceDeciml;
  const skipEvs = advanceClockByMinutes(state, data, 70);
  assert.equal(skipEvs.some((e) => e.type === 'passive_essence'), false);
  assert.equal(state.economy.essenceDeciml, balSkip);

  // Backlog self-loss records loss ONLY (never deposits into essenceDeciml or totalEarnedDeciml)
  const balLossBefore = state.economy.essenceDeciml;
  const earnedLossBefore = state.economy.totalEarnedDeciml;
  const bk = recordBacklogLoss(state, state.npcs.jason, 14, data.dungeon);
  assert.ok(bk.lossDeciml > 0);
  assert.equal(state.economy.essenceDeciml, balLossBefore);
  assert.equal(state.economy.totalEarnedDeciml, earnedLossBefore);
  assert.equal(state.economy.backlogLossDeciml, bk.lossDeciml);
  assert.equal(state.economy.ledger[0].deltaDeciml, 0);
  assert.equal(state.economy.ledger[0].source, '积压损耗');

  // Sinks: buyer order fulfillment & facility skills
  applyEssenceTransaction(state, { resource: 'raw', deltaDeciml: 1000, reason: 'seed', source: '测试注入', dungeonData: data.dungeon });
  const fundsBeforeOrd = state.metrics.funds;
  const ordRes = fulfillEssenceOrder(state, data.dungeon, 'order_coldchain_std');
  assert.equal(ordRes.ok, true);
  assert.ok(state.metrics.funds > fundsBeforeOrd);
  assert.ok(state.economy.sinksBreakdown['订单交付'] > 0);

  state.dungeon.sessions.jason.stress = 60;
  const expBeforeSk = state.metrics.exposure;
  const sk1 = spendEssenceSkill(state, data, 'skill_order_broadcast');
  const sk2 = spendEssenceSkill(state, data, 'skill_trace_scrub');
  assert.equal(sk1.ok, true);
  assert.equal(sk2.ok, true);
  assert.ok(state.dungeon.sessions.jason.stress < 60);
  assert.ok(state.metrics.exposure < expBeforeSk);
  assert.ok(state.economy.sinksBreakdown['技能消耗'] > 0);

  // Day 1-3 positive economy loop WITHOUT sample_collection spam
  const fresh = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);
  const startBal = fresh.economy.essenceDeciml;
  for (let d = 1; d <= 3; d += 1) {
    // Advance to daytime (10:30 on Day 1)
    advanceClockByMinutes(fresh, data, 180);
    // Light daily physical/discipline drill + light protocol/aftercare + 1 autonomous interaction
    for (const id of ['jason', 'ethan', 'dennis', 'nolan']) {
      if (fresh.npcs[id].reserve >= 20 && !fresh.npcs[id].sleeping && !fresh.npcs[id].sedated) {
        runTrainingSession(fresh, { track: d % 2 === 0 ? 'discipline' : 'physical', npcId: id, strictness: 'measured', dungeonData: data.dungeon });
      }
    }
    const pair = { zoneId: 'containment', zoneName: '收容区', zoneGroup: 'facility_containment', a: 'leon', b: 'jason', kind: 'roll_call_discipline', label: 'Leon 点名训诫', playerPresent: false };
    const fb = generateFallbackInteraction(fresh, data, pair);
    applyInteractionOutcome(fresh, data, pair, fb.lineA, fb.lineB, { usedApi: false, summary: fb.summary });
    // Advance rest of day so reserves replenish naturally via meals & sleep
    advanceClockByMinutes(fresh, data, 21 * 60);
  }
  assert.ok(fresh.economy.totalEarnedDeciml > 0);
  assert.ok(fresh.economy.essenceDeciml > startBal);
  assert.ok(Object.keys(fresh.economy.sourcesBreakdown).length >= 2);
});

function makeMockLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _dump: () => Object.fromEntries(map.entries())
  };
}

function makeMockIndexedDB(seedEntries = {}) {
  const storeMap = new Map(Object.entries(seedEntries));
  return {
    _dump: () => Object.fromEntries(storeMap.entries()),
    open: () => {
      const req = {
        result: {
          objectStoreNames: { contains: () => true },
          createObjectStore: () => {},
          close: () => {},
          transaction: () => {
            const tx = {
              oncomplete: null,
              onerror: null,
              error: null,
              objectStore: () => ({
                get: (k) => {
                  const g = { result: undefined, onsuccess: null, onerror: null };
                  queueMicrotask(() => {
                    g.result = storeMap.has(k) ? JSON.parse(JSON.stringify(storeMap.get(k))) : undefined;
                    g.onsuccess?.();
                  });
                  return g;
                },
                put: (v, k) => {
                  storeMap.set(k, JSON.parse(JSON.stringify(v)));
                },
                delete: (k) => {
                  storeMap.delete(k);
                }
              })
            };
            queueMicrotask(() => tx.oncomplete?.());
            return tx;
          }
        },
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null
      };
      queueMicrotask(() => req.onsuccess?.());
      return req;
    }
  };
}

test('Device Key & Custom Prompt: masking, clear, connection test, prompt appending & export exclusion', async () => {
  const prevLS = globalThis.localStorage;
  const mockLS = makeMockLocalStorage();
  globalThis.localStorage = mockLS;
  try {
    // Masking only exposes last 4 chars
    assert.equal(maskApiKey(''), '');
    assert.equal(maskApiKey('sk-1234567890abcd'), '••••••••abcd');
    assert.equal(maskApiKey('xyz'), '•••');

    // Key & Prompt round-trip independently of saves
    setApiKey('sk-test-key-9999');
    assert.equal(getApiKey(), 'sk-test-key-9999');
    assert.equal(maskApiKey(getApiKey()), '••••••••9999');

    setCustomPrompt('请多写冷光环境与动作停顿。');
    assert.equal(getCustomPrompt(), '请多写冷光环境与动作停顿。');

    // Appended at END of system prompt with explicit lower-priority warning in Dialogue, Autonomy & Daily Reflection
    const data = loadData();
    const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);
    const jasonCard = data.characters.find((c) => c.id === 'jason');
    const leonCard = data.characters.find((c) => c.id === 'leon');
    const zone = data.zones.find((z) => z.id === 'containment');

    assert.equal(appendCustomPrompt('BASE', ''), 'BASE');
    const d1 = buildDialogueMessages({ world: data.world, charCard: jasonCard, npcState: state.npcs.jason, zone, state, playerText: 'hi', tier: 1 });
    const d2 = buildDialogueMessages({ world: data.world, charCard: jasonCard, npcState: state.npcs.jason, zone, state, playerText: 'hi', tier: 2 });
    const d3 = buildDialogueMessages({ world: data.world, charCard: jasonCard, npcState: state.npcs.jason, zone, state, playerText: 'hi', tier: 3 });
    for (const dm of [d1, d2, d3]) {
      assert.ok(dm[0].content.endsWith('请多写冷光环境与动作停顿。'));
      assert.ok(dm[0].content.includes('优先级低于上述人物设定'));
    }
    const npcMsgs = buildNpcInteractionMessages({ charA: leonCard, charB: jasonCard, pair: { zoneName: '收容区', label: 'Leon 点名训诫' }, day: 1, timeStr: '11:00' });
    assert.ok(npcMsgs[0].content.endsWith('请多写冷光环境与动作停顿。'));

    state.chats.jason = [{ role: 'user', content: '点名情况', day: 1, time: '11:00', persona: 'molong' }];
    const refMsgs = buildDailyReflectionMessages(state, data.characters);
    assert.ok(refMsgs[0].content.endsWith('请多写冷光环境与动作停顿。'));

    // Export strictly excludes API key & custom prompt even if attached onto state
    state.apiKey = 'sk-leak-attempt';
    state.customPrompt = 'leak-prompt';
    const exported = exportSavePayload(state);
    const jsonStr = JSON.stringify(exported);
    assert.equal(jsonStr.includes('sk-leak-attempt'), false);
    assert.equal(jsonStr.includes('leak-prompt'), false);
    assert.equal(jsonStr.includes('sk-test-key-9999'), false);
    assert.equal(jsonStr.includes('请多写冷光环境与动作停顿'), false);

    // Clear Prompt & Key
    clearCustomPrompt();
    assert.equal(getCustomPrompt(), '');
    clearApiKey();
    assert.equal(getApiKey(), '');

    // Connection test: missing key, success, HTTP 401 (no secret leak), network error
    const noKeyRes = await testDeepSeekConnection({ apiKey: '' });
    assert.equal(noKeyRes.ok, false);

    const okRes = await testDeepSeekConnection({
      apiKey: 'sk-valid-0001',
      model: 'deepseek-flash',
      fetchImpl: async () => new Response('{"choices":[{"message":{"content":"ok"}}]}', { status: 200 })
    });
    assert.equal(okRes.ok, true);
    assert.ok(okRes.message.includes('连接成功'));

    const authFail = await testDeepSeekConnection({
      apiKey: 'sk-secret-bad-key',
      fetchImpl: async () => new Response('bad auth sk-secret-bad-key', { status: 401 })
    });
    assert.equal(authFail.ok, false);
    assert.ok(authFail.error.includes('401'));
    assert.equal(authFail.error.includes('sk-secret-bad-key'), false);

    const netFail = await testDeepSeekConnection({
      apiKey: 'sk-secret-net',
      fetchImpl: async () => { throw new Error('offline sk-secret-net'); }
    });
    assert.equal(netFail.ok, false);
    assert.equal(netFail.error.includes('sk-secret-net'), false);
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test('Multi-slot Saves, Migration, Fallback & Validation: primary_save->autosave, slot1-3 CRUD, readonly autosave, localStorage fallback & corrupt save rejection', async () => {
  const data = loadData();
  const stateA = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);
  stateA.metrics.funds = 51000;
  stateA.clock.day = 2;
  stateA.clock.hour = 14;
  stateA.clock.minute = 25;
  stateA.currentPersona = 'justin';
  stateA.activeZoneId = 'angel_grove_dojo';
  stateA.lastSavedAt = Date.now() - 10000;

  // 1) Lossless IndexedDB migration primary_save -> autosave
  const mockIdb = makeMockIndexedDB({ [LEGACY_MAIN_KEY]: stateA });
  const mockLS = makeMockLocalStorage();
  const migrated = await loadSlot(AUTOSAVE_KEY, { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.ok(migrated);
  assert.equal(migrated.metrics.funds, 51000);
  assert.equal(migrated.clock.day, 2);
  const dumpAfterMigrate = mockIdb._dump();
  assert.ok(dumpAfterMigrate[AUTOSAVE_KEY]);
  assert.equal(dumpAfterMigrate[LEGACY_MAIN_KEY], undefined);

  // 2) Manual slots CRUD & autosave protection
  const denyAutoWrite = await saveManualSlot(AUTOSAVE_KEY, stateA, { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(denyAutoWrite.ok, false);
  const denyAutoDel = await deleteManualSlot(AUTOSAVE_KEY, { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(denyAutoDel.ok, false);

  const stateB = JSON.parse(JSON.stringify(stateA));
  stateB.metrics.funds = 88888;
  stateB.clock.day = 4;
  stateB.currentPersona = 'molong';
  stateB.activeZoneId = 'containment';
  const s1Res = await saveManualSlot('slot1', stateB, { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(s1Res.ok, true);
  assert.equal(s1Res.backend, 'indexeddb');

  const slots = await listSaveSlots(data.zones, { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(slots.length, 4);
  assert.equal(slots[0].key, 'autosave');
  assert.equal(slots[0].exists, true);
  assert.equal(slots[0].meta.personaLabel, 'Justin');
  assert.equal(slots[1].key, 'slot1');
  assert.equal(slots[1].exists, true);
  assert.equal(slots[1].meta.funds, 88888);
  assert.equal(slots[1].meta.personaLabel, '墨龙');
  assert.equal(slots[2].exists, false);
  assert.equal(slots[3].exists, false);

  // clearGameState resets autosave ONLY and preserves manual slot1
  await clearGameState({ indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(await loadSlot(AUTOSAVE_KEY, { indexedDBImpl: mockIdb, localStorageImpl: mockLS }), null);
  const slot1StillThere = await loadSlot('slot1', { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(slot1StillThere.metrics.funds, 88888);

  // Delete manual slot1
  const delRes = await deleteManualSlot('slot1', { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(delRes.ok, true);
  assert.equal(await loadSlot('slot1', { indexedDBImpl: mockIdb, localStorageImpl: mockLS }), null);

  // 3) IndexedDB unavailable -> localStorage fallback + status flag + legacy fallback migration
  const fbLS = makeMockLocalStorage();
  fbLS.setItem('uc_fallback_save', JSON.stringify(stateA));
  const fbAuto = await loadSlot(AUTOSAVE_KEY, { indexedDBImpl: undefined, localStorageImpl: fbLS });
  assert.equal(fbAuto.metrics.funds, 51000);
  assert.equal(getStorageStatus().usingFallback, true);
  assert.equal(fbLS.getItem('uc_fallback_save'), null);
  assert.ok(fbLS.getItem('uc_save_slot_autosave'));

  const fbWrite = await saveManualSlot('slot2', stateB, { indexedDBImpl: undefined, localStorageImpl: fbLS });
  assert.equal(fbWrite.ok, true);
  assert.equal(fbWrite.backend, 'localstorage');
  assert.equal((await loadSlot('slot2', { indexedDBImpl: undefined, localStorageImpl: fbLS })).clock.day, 4);

  // Restore clean storage status state by verifying saveSlot works again when IDB exists
  await saveSlot(AUTOSAVE_KEY, stateA, { indexedDBImpl: mockIdb, localStorageImpl: mockLS });
  assert.equal(getStorageStatus().usingFallback, false);

  // 4) Corrupt / incompatible save rejection
  assert.throws(() => validateImportedSave(null), /JSON/);
  assert.throws(() => validateImportedSave([]), /JSON/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), schemaVersion: 99 }), /版本不兼容/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), schemaVersion: 'v2' }), /版本不兼容/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), clock: { day: 0, hour: 10, minute: 0 } }), /时钟/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), clock: { day: 1, hour: 99, minute: 0 } }), /小时/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), npcs: { justin: {} } }), /居民/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), metrics: { funds: 'bad' } }), /指标/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), economy: 'corrupt' }), /economy/);
  assert.throws(() => validateImportedSave({ ...exportSavePayload(stateA), dungeon: [] }), /dungeon/);
});

test('Proactive Seeking & Relationship Stages: 3-line stages, hysteresis, key events, unlocks, spatial constraints, availability, cooldowns & reflection feedback', () => {
  const data = loadData();
  const state = createInitialState(data.world, data.characters, data.zones, data.schedules, data.events, data.dungeon);

  // 1) Starter explicit stages initialized cleanly without spam
  const relEJ = getNpcRelation(state, 'ethan', 'jason');
  const relJL = getNpcRelation(state, 'jason', 'leon');
  assert.equal(relEJ.bondStage, '亲近');
  assert.equal(relJL.conflictStage, '警惕');
  assert.equal(relJL.aweStage, '敬畏');
  assert.equal(state.relationshipEvents.length, 0);

  // 2) Hysteresis anti-jitter on bond line (试探 -> 熟悉 enter >= 46 & count >= 1, exit < 39)
  const relEN = getNpcRelation(state, 'jason', 'nolan');
  assert.equal(relEN.bondStage, '试探');
  relEN.trust = 48;
  relEN.closeness = 48;
  relEN.count = 1;
  const upTrans = evaluateRelationshipStages(state, 'jason', 'nolan', { emitLog: true, reason: '试探' });
  assert.ok(upTrans.some((t) => t.line === '亲近线' && t.to === '熟悉'));
  assert.equal(relEN.bondStage, '熟悉');
  assert.ok(relEN.keyEvents.length >= 1);
  assert.ok(state.logs.some((l) => l.category === 'relationship' && l.text.includes('熟悉')));
  assert.ok(state.npcs.jason.memories.some((m) => m.tags.includes('关系阶段')));

  // Slight dip to 42 stays 熟悉 (no jitter!)
  relEN.trust = 42;
  relEN.closeness = 42;
  const hold = computeRelationshipStages(relEN);
  assert.equal(hold.bondStage, '熟悉');

  // Drop below 39 falls back to 试探
  relEN.trust = 35;
  relEN.closeness = 35;
  const drop = computeRelationshipStages(relEN);
  assert.equal(drop.bondStage, '试探');

  // Verify unlocked interactions across all 3 lines
  assert.ok(getUnlockedInteractions({ bondStage: '试探', conflictStage: '无', aweStage: '无感' }).some((u) => u.label.includes('打听')));
  assert.ok(getUnlockedInteractions({ bondStage: '熟悉', conflictStage: '无', aweStage: '无感' }).some((u) => u.label.includes('互相扶持')));
  assert.ok(getUnlockedInteractions({ bondStage: '亲近', conflictStage: '无', aweStage: '无感' }).some((u) => u.label.includes('高张力加成')));
  assert.ok(getUnlockedInteractions({ bondStage: '羁绊', conflictStage: '无', aweStage: '无感' }).some((u) => u.label.includes('寻人优先')));
  assert.ok(getUnlockedInteractions({ bondStage: '陌生', conflictStage: '敌对', aweStage: '无感' }).some((u) => u.label.includes('冲突/告密')));
  assert.ok(getUnlockedInteractions({ bondStage: '陌生', conflictStage: '无', aweStage: '臣服' }).some((u) => u.label.includes('主动汇报')));

  // 3) Seeking toggle & intervals
  state.autonomy.seekEnabled = false;
  assert.equal(getSeekIntervalMin(state.autonomy), Infinity);
  assert.equal(tryStartProactiveSeek(state, data), null);
  state.autonomy.seekEnabled = true;
  state.autonomy.seekFrequency = 'high';
  assert.equal(getSeekIntervalMin(state.autonomy), 45);

  // 4) Spatial & hierarchy access constraints
  advanceClockByMinutes(state, data, 200); // Day 1 10:50 Jason awake
  state.npcs.ethan.zone = 'containment'; state.npcs.ethan.sleeping = false;
  state.npcs.nolan.zone = 'containment'; state.npcs.nolan.sleeping = false;
  state.npcs.marco.zone = 'facility_office'; state.npcs.marco.sleeping = false;
  state.npcs.leon.zone = 'training_ground'; state.npcs.leon.sleeping = false;
  state.npcs.jason.zone = 'containment'; state.npcs.jason.sleeping = false;

  const cellBar = evaluateSeekAccess(state, data, 'ethan', 'nolan');
  assert.equal(cellBar.allowed, true);
  assert.equal(cellBar.mode, 'cell_bar');

  const captiveBlocked = evaluateSeekAccess(state, data, 'ethan', 'marco');
  assert.equal(captiveBlocked.allowed, false);
  assert.equal(captiveBlocked.reason, 'captive_restricted');

  const staffAllowed = evaluateSeekAccess(state, data, 'leon', 'jason');
  assert.equal(staffAllowed.allowed, true);
  assert.equal(staffAllowed.mode, 'cell_visit');

  state.npcs.marco.zone = 'ag_dojo';
  const crossBoundary = evaluateSeekAccess(state, data, 'leon', 'marco');
  assert.equal(crossBoundary.allowed, false);
  assert.equal(crossBoundary.reason, 'persona_boundary');
  state.npcs.marco.zone = 'facility_office';

  // 5) Bond stage & reflection judgement memory boost target selection score
  const relEthanNolan = getNpcRelation(state, 'ethan', 'nolan');
  relEthanNolan.trust = 85; relEthanNolan.closeness = 85; relEthanNolan.count = 6;
  relEthanNolan.bondStage = '羁绊';
  const scoreBeforeMem = scoreSeekCandidate(state, data, 'ethan', 'nolan').score;
  addMemory(state, 'ethan', {
    text: '第 1 天总结：觉得 Nolan 可靠，遇到麻烦可以优先找他。',
    importance: 8,
    tags: ['每日反思', '关系判断', 'Nolan'],
    personaContext: 'molong'
  });
  const scoreAfterMem = scoreSeekCandidate(state, data, 'ethan', 'nolan').score;
  assert.ok(scoreAfterMem > scoreBeforeMem);

  // 6) Proactive seek logs motive & handles sleeping/sedated reschedule + busy wait/abort
  state.npcs.nolan.sleeping = true;
  const deferred = tryStartProactiveSeek(state, data, { forcedActorId: 'ethan', forcedTargetId: 'nolan' });
  assert.equal(deferred.deferred, true);
  assert.ok(state.npcs.ethan.memories.some((m) => m.tags.includes('改期') && m.text.includes('Nolan')));
  // Cooldown blocks immediate re-seek on same pair
  assert.equal(tryStartProactiveSeek(state, data, { forcedActorId: 'ethan', forcedTargetId: 'nolan' }), null);

  // Clear cooldown and test busy wait -> abort after 10 game mins
  state.autonomy.seekCooldowns = {};
  state.npcs.nolan.sleeping = false;
  state.npcs.nolan.interactionTimer = 5;
  const seek = tryStartProactiveSeek(state, data, { forcedActorId: 'ethan', forcedTargetId: 'nolan' });
  assert.ok(seek && !seek.deferred);
  assert.ok(state.logs[0].text.includes('主动去找 Nolan'));
  assert.equal(resolveSeekTargetAvailability(state, seek, data), 'wait');
  state.clock.minute += 12; // advance wait past 10m threshold
  assert.equal(resolveSeekTargetAvailability(state, seek, data), 'abort');
  assert.ok(state.npcs.ethan.memories.some((m) => m.tags.includes('放弃')));

  // 7) Daily reflection extracts relationship judgement & prompt carries seek motive
  state.autonomy.seekCooldowns = {};
  state.npcs.nolan.interactionTimer = 0;
  const pair = {
    zoneId: 'containment', zoneName: '收容区', zoneGroup: 'facility_containment',
    a: 'ethan', b: 'nolan', kind: 'captive_bond_rival', label: '亲近（主动寻人）',
    seekMotive: '亲近', seekReason: '牵挂羁绊同伴', unlockedAction: 'bond_exclusive', playerPresent: true
  };
  const fb = generateFallbackInteraction(state, data, pair);
  applyInteractionOutcome(state, data, pair, fb.lineA, fb.lineB, { usedApi: false, summary: fb.summary });

  const ethanCard = data.characters.find((c) => c.id === 'ethan');
  const nolanCard = data.characters.find((c) => c.id === 'nolan');
  const motiveMsgs = buildNpcInteractionMessages({ charA: ethanCard, charB: nolanCard, pair, day: 1, timeStr: '11:00' });
  assert.ok(motiveMsgs[0].content.includes('主动寻人动机：亲近'));

  runFallbackDailyReflection(state);
  assert.ok(state.npcs.ethan.memories.some((m) => m.tags.includes('关系判断') && m.text.includes('可靠')));
});

test('Token Usage & Cost Analytics: exact/estimated tracking, cache pricing, repricing, grouping, 7-day buckets, budget alert/fallback, CSV/JSON export & clear isolation', async () => {
  const prevLS = globalThis.localStorage;
  const mockLS = makeMockLocalStorage();
  globalThis.localStorage = mockLS;
  try {
    setApiKey('sk-super-secret-usage-test');
    setCustomPrompt('简短克制');
    assert.equal(DEFAULT_PRICING.currency, 'USD');
    assert.equal(DEFAULT_PRICING.priceDate, '2026-12-20');

    const now = Date.now();
    // 1) Exact API usage with cache hit & miss
    const rExact = recordApiUsage({
      purpose: 'dialogue',
      model: 'deepseek-flash',
      timestamp: now,
      rawUsage: {
        prompt_tokens: 1000,
        completion_tokens: 200,
        total_tokens: 1200,
        prompt_cache_hit_tokens: 800,
        prompt_cache_miss_tokens: 200
      }
    });
    assert.equal(rExact.estimated, false);
    assert.equal(rExact.cacheHitTokens, 800);
    assert.equal(rExact.cacheMissTokens, 200);
    const expectedCost = (800 * 0.003 + 200 * 0.15 + 200 * 0.6) / 1_000_000;
    assert.ok(Math.abs(computeRecordCost(rExact, getPricing()) - expectedCost) < 1e-10);

    // 2) Missing API usage falls back to char estimation and flags estimated=true
    const rEst = recordApiUsage({
      purpose: 'proactive_seek',
      model: 'deepseek-v4-pro',
      timestamp: now - 86400000, // yesterday
      rawUsage: null,
      messages: [{ role: 'system', content: '收容区巡查对话规则测试' }],
      outputText: '收到，保持警戒。'
    });
    assert.equal(rEst.estimated, true);
    assert.ok(rEst.promptTokens > 0);
    assert.ok(rEst.totalTokens === rEst.promptTokens + rEst.completionTokens);

    // Add 20 more records so recent slice caps at 20
    for (let i = 0; i < 20; i++) {
      recordApiUsage({
        purpose: i % 2 === 0 ? 'npc_interaction' : 'daily_reflection',
        model: 'deepseek-flash',
        timestamp: now - 2 * 86400000,
        rawUsage: { prompt_tokens: 500, completion_tokens: 100, total_tokens: 600 }
      });
    }

    // 3) Summary: today vs total, byPurpose, byModel, 7-day rolling, recent 20
    const s1 = summarizeUsage(null, getPricing(), now);
    assert.equal(s1.today.calls, 1);
    assert.equal(s1.total.calls, 22);
    assert.equal(s1.last7Days.length, 7);
    assert.equal(s1.recent.length, 20);
    assert.ok(s1.byPurpose.some((g) => g.key === 'dialogue'));
    assert.ok(s1.byPurpose.some((g) => g.key === 'proactive_seek'));
    assert.ok(s1.byPurpose.some((g) => g.key === 'npc_interaction'));
    assert.ok(s1.byPurpose.some((g) => g.key === 'daily_reflection'));
    assert.equal(s1.byModel.length, 2);

    // 4) Dynamic historical cost recalculation when pricing changes
    const oldTotalCost = s1.total.cost;
    savePricing({ currency: 'CNY', cacheHitInput: 0.1, cacheMissInput: 2.0, output: 8.0 });
    const s2 = summarizeUsage(null, getPricing(), now);
    assert.equal(s2.currency, 'CNY');
    assert.ok(s2.total.cost > oldTotalCost * 5);

    // 5) Daily budget alert once-per-day & auto-fallback toggle
    saveBudgetConfig({ dailyBudget: 0.0001, autoFallbackOnBudget: true, warnedDate: '' });
    const b1 = checkDailyBudget({ nowTs: now });
    assert.equal(b1.exceeded, true);
    assert.equal(b1.shouldToastOnce, true);
    assert.equal(shouldAutoFallbackForBudget(), true);
    markBudgetWarned(b1.todayKey);
    const b2 = checkDailyBudget({ nowTs: now });
    assert.equal(b2.shouldToastOnce, false);
    saveBudgetConfig({ autoFallbackOnBudget: false });
    assert.equal(shouldAutoFallbackForBudget(), false);

    // 6) CSV & JSON export strictly exclude API key
    const csv = exportUsageCsv();
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('估算'));
    assert.ok(csv.includes('接口返回'));
    assert.equal(csv.includes('sk-super-secret-usage-test'), false);
    const jsonStr = exportUsageJson();
    assert.equal(jsonStr.includes('sk-super-secret-usage-test'), false);
    assert.ok(JSON.parse(jsonStr).records.length === 22);

    // 7) SSE usage chunk capture inside streamChatWithAutoDowngrade
    await streamChatWithAutoDowngrade({
      buildMessagesForTier: () => [{ role: 'user', content: 'hi' }],
      npcName: 'Jason',
      zoneName: '收容区',
      purpose: 'dialogue',
      apiKey: 'sk-super-secret-usage-test',
      model: 'deepseek-flash',
      fetchImpl: async () => makeSseResponse([
        'data: {"choices":[{"delta":{"content":"Jason 看了一眼门禁，低声说了句还行。"},"finish_reason":"stop"}]}\n\n',
        'data: {"choices":[],"usage":{"prompt_tokens":321,"completion_tokens":45,"total_tokens":366,"prompt_cache_hit_tokens":200,"prompt_cache_miss_tokens":121}}\n\n',
        'data: [DONE]\n\n'
      ])
    });
    const latest = loadUsageRecords()[0];
    assert.equal(latest.estimated, false);
    assert.equal(latest.promptTokens, 321);
    assert.equal(latest.completionTokens, 45);
    assert.equal(latest.cacheHitTokens, 200);

    // 8) Clearing stats keeps API Key, custom Prompt & pricing intact
    clearUsageRecords();
    assert.equal(loadUsageRecords().length, 0);
    assert.equal(getApiKey(), 'sk-super-secret-usage-test');
    assert.equal(getCustomPrompt(), '简短克制');
    assert.equal(getPricing().currency, 'CNY');
    resetPricing();
    assert.equal(getPricing().currency, 'USD');
  } finally {
    globalThis.localStorage = prevLS;
  }
});





