// Resident memory stream with recency + importance + keyword retrieval & dual-persona isolation

import { formatClock } from './state.js';

export function extractTokens(text) {
  if (!text) return [];
  const lower = String(text).toLowerCase();
  const tokens = new Set();
  // English words & numbers
  const ascii = lower.match(/[a-z0-9]{2,}/g) || [];
  for (const w of ascii) tokens.add(w);
  // Chinese continuous blocks -> 2-char and 3-char overlapping grams
  const han = lower.match(/[\u4e00-\u9fff]{2,}/g) || [];
  for (const seg of han) {
    if (seg.length <= 4) tokens.add(seg);
    for (let i = 0; i < seg.length - 1; i++) {
      tokens.add(seg.slice(i, i + 2));
    }
  }
  return Array.from(tokens);
}

export function addMemory(state, npcId, entry) {
  const npc = state.npcs[npcId];
  if (!npc) return null;
  const text = (entry.text || '').trim();
  if (!text) return null;

  const mem = {
    id: `mem_${npcId}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    day: entry.day ?? state.clock.day,
    time: entry.time ?? formatClock(state.clock),
    text,
    importance: Math.max(1, Math.min(10, Math.round(entry.importance ?? 6))),
    tags: Array.isArray(entry.tags) && entry.tags.length > 0 ? entry.tags : extractTokens(text).slice(0, 6),
    personaContext: entry.personaContext || 'general'
  };

  npc.memories.push(mem);
  // Keep memory stream bounded while prioritizing high-importance memories
  if (npc.memories.length > 80) {
    npc.memories.sort((a, b) => (b.importance * 10 + b.day) - (a.importance * 10 + a.day));
    npc.memories = npc.memories.slice(0, 75);
  }
  return mem;
}

/**
 * Retrieve top-K relevant memories scored by recency + importance + keyword overlap.
 * Respects Justin / Molong dual-line separation unless cross-line has triggered.
 */
export function retrieveMemories(state, npcId, queryText = '', options = {}) {
  const npc = state.npcs[npcId];
  if (!npc || !Array.isArray(npc.memories)) return [];

  const limit = options.limit ?? 6;
  const persona = options.personaContext || state.currentPersona || 'molong';
  const crossLineMerged = Boolean(state.flags?.crossLineTriggered);
  const queryTokens = new Set(extractTokens(queryText));
  const currentDay = state.clock.day;

  const candidates = npc.memories.filter((m) => {
    if (crossLineMerged || m.personaContext === 'general') return true;
    return m.personaContext === persona;
  });

  const scored = candidates.map((m, idx) => {
    const dayDiff = Math.max(0, currentDay - (m.day ?? 0));
    // Recency decays gracefully over days; slightly boosts newer items within same day
    const recency = Math.pow(0.84, dayDiff) + (idx / Math.max(1, candidates.length)) * 0.15;
    const importance = (m.importance || 5) / 10;

    let overlap = 0;
    if (queryTokens.size > 0) {
      const memTokens = new Set([
        ...extractTokens(m.text),
        ...(m.tags || []).flatMap((t) => extractTokens(t))
      ]);
      let matches = 0;
      for (const qt of queryTokens) {
        if (memTokens.has(qt)) matches++;
      }
      overlap = Math.min(1, matches / Math.max(2, Math.min(6, queryTokens.size)));
    }

    const score = recency * 0.36 + importance * 0.39 + overlap * 0.25;
    return { mem: m, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.mem);
}

/**
 * Deterministic fallback daily reflection when offline or LLM unavailable
 */
export function runFallbackDailyReflection(state) {
  const day = state.clock.day;
  const created = [];
  const todayNpcInts = (state.npcInteractions || []).filter((it) => it.day === day);
  for (const [id, npc] of Object.entries(state.npcs)) {
    if (id === 'justin') continue;
    const todayChats = (state.chats[id] || []).filter((m) => m.day === day);
    const peerInts = todayNpcInts.filter((it) => it.a === id || it.b === id);
    if (todayChats.length === 0 && peerInts.length === 0) continue;

    const parts = [];
    let personaCtx = 'molong';
    if (todayChats.length > 0) {
      const lastUser = [...todayChats].reverse().find((m) => m.role === 'user');
      const lastNpc = [...todayChats].reverse().find((m) => m.role === 'assistant');
      personaCtx = lastUser?.persona || 'molong';
      const snippet = lastUser ? `与${personaCtx === 'justin' ? 'Justin' : '墨龙'}谈及「${lastUser.content.slice(0, 22)}」` : '有过简短交谈';
      const reaction = lastNpc ? `，回应偏向「${lastNpc.content.slice(0, 20)}」` : '';
      parts.push(`${snippet}${reaction}`);
    }
    if (peerInts.length > 0) {
      const latest = peerInts[0];
      const otherId = latest.a === id ? latest.b : latest.a;
      const otherName = otherId === 'justin' ? '墨龙' : (state.npcs[otherId]?.shortName || otherId);
      const pk = [id, otherId].sort().join(':');
      const rel = state.npcRelations?.[pk];
      let judge = `觉得 ${otherName} 态度还不明朗，可以继续试探`;
      if (rel) {
        if ((rel.hostility ?? 0) >= 50 || rel.conflictStage === '敌对' || rel.conflictStage === '决裂') {
          judge = `觉得 ${otherName} 棘手且难以信任，需要保持防备`;
        } else if ((rel.awe ?? 0) >= 55 || rel.aweStage === '敬畏' || rel.aweStage === '臣服') {
          judge = `认定在 ${otherName} 面前必须守好规程与分寸`;
        } else if ((rel.trust ?? 0) >= 62 || rel.bondStage === '亲近' || rel.bondStage === '羁绊') {
          judge = `觉得 ${otherName} 可靠，遇到麻烦可以优先找他`;
        }
      }
      parts.push(`另与${otherName}发生「${latest.seekMotive || latest.label}」（${latest.relNote || '记入近况'}）；判断：${judge}`);
    }
    const mem = addMemory(state, id, {
      day,
      time: '23:55',
      text: `第 ${day} 天总结：${parts.join('；')}。`,
      importance: peerInts.length > 0 ? 8 : (todayChats.length > 0 ? 8 : 7),
      tags: ['每日反思', ...(peerInts.length > 0 ? ['关系判断', 'NPC互动'] : ['总结'])],
      personaContext: personaCtx
    });
    if (mem) created.push({ npcId: id, mem });
  }
  state.lastReflectionDay = day;
  return created;
}
