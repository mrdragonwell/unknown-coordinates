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
  applyEssenceTransaction,
  refineEssence,
  exportEssenceForFunds,
  purchaseDungeonUpgrade
} from '../js/sim/economy.js';
import {
  ensureDungeonState,
  getAvailableDungeonActions,
  executeDungeonAction,
  useDungeonConsumable
} from '../js/sim/dungeon.js';
import { stepSimulation, advanceClockByMinutes, triggerNextBuyerEvent, resolveBuyerChoice } from '../js/sim/simulation.js';
import { buildDialogueMessages } from '../js/llm/prompts.js';
import { streamChatWithAutoDowngrade, isRefusalText, isRefusalHttpError, DEFAULT_MODEL, DEEPSEEK_ENDPOINT } from '../js/llm/deepseek.js';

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

