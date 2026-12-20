// Dual-line relationship progression (Justin surface vs Molong facility), obedience vs affection split, and Cross-Line event

import { addMemory } from './memory.js';
import { formatClock } from './state.js';

export const DEFAULT_STAGES = [
  { id: 'distant', name: '疏离', min: 0, max: 19, color: '#8b93a6' },
  { id: 'closer', name: '接近', min: 20, max: 39, color: '#6fb08e' },
  { id: 'trust', name: '信任', min: 40, max: 59, color: '#6ba6d9' },
  { id: 'bond', name: '羁绊', min: 60, max: 79, color: '#d99b52' },
  { id: 'exclusive', name: '专属', min: 80, max: 100, color: '#d96b6b' }
];

export function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function getRelationshipStage(score, stages = DEFAULT_STAGES) {
  const v = clamp(score, 0, 100);
  for (const s of stages) {
    if (v >= s.min && v <= s.max) return s;
  }
  return stages[0];
}

export function getActiveRelationScore(npcState, persona = 'molong') {
  return persona === 'justin' ? npcState.relJustin : npcState.relMolong;
}

/**
 * Adjust relationship score on the active persona line, handle obedience vs affection trade-off,
 * and evaluate the major Jason "Justin = 墨龙" Cross-Line trigger.
 */
export function adjustRelationship(state, npcId, change = {}) {
  const npc = state.npcs[npcId];
  if (!npc || npcId === 'justin') return { changed: false };

  const persona = change.persona || state.currentPersona || 'molong';
  const beforeScore = getActiveRelationScore(npc, persona);
  const beforeStage = getRelationshipStage(beforeScore);

  const delta = change.delta ?? 0;
  if (persona === 'justin') {
    npc.relJustin = clamp(npc.relJustin + delta);
  } else {
    npc.relMolong = clamp(npc.relMolong + delta);
  }

  // Obedience (coercion/conditioning) vs Affection (genuine trust/bond) trade-off
  if (typeof change.obedienceDelta === 'number' && change.obedienceDelta !== 0) {
    npc.obedience = clamp(npc.obedience + change.obedienceDelta);
    if (change.obedienceDelta > 0) {
      // Heavy coercion erodes genuine affection
      npc.affection = clamp(npc.affection - Math.ceil(change.obedienceDelta * 0.45));
    }
  }
  if (typeof change.affectionDelta === 'number' && change.affectionDelta !== 0) {
    npc.affection = clamp(npc.affection + change.affectionDelta);
    if (change.affectionDelta > 0 && npc.obedience > 0) {
      npc.obedience = clamp(npc.obedience - Math.floor(change.affectionDelta * 0.2));
    }
  }

  let crossLineJustTriggered = false;
  if (npcId === 'jason' && typeof change.suspicionDelta === 'number' && change.suspicionDelta !== 0) {
    npc.suspicion = clamp(npc.suspicion + change.suspicionDelta);
    if (npc.suspicion >= 100 && !state.flags.crossLineTriggered) {
      state.flags.crossLineTriggered = true;
      state.flags.rebuildFoundation = true;
      crossLineJustTriggered = true;
      // Watershed crash: respect collapses into deep resentment peak first
      npc.relJustin = 4;
      npc.relMolong = clamp(npc.relMolong - 25);
      npc.affection = clamp(npc.affection - 20);
      addMemory(state, 'jason', {
        text: '【重大串线事件】我把面具背后那人的措辞、习惯与天使林武道馆的 Justin 对上了——那个我敬重的赞助人兼成年学员竟然就是墨龙。信任瞬间彻底塌方，怒火与被背叛感盖过了一切。',
        importance: 10,
        tags: ['串线', 'Justin', '墨龙', '真相', '怨恨'],
        personaContext: 'general'
      });
      state.logs.unshift({
        id: `crossline_${Date.now()}`,
        day: state.clock.day,
        time: formatClock(state.clock),
        source: '系统纪事 · 重大串线',
        text: 'Jason Lee Scott 察觉了「Justin = 墨龙」的身份重合。原本建立在天使林的敬重瞬间崩塌为极高怨恨峰值，两条关系线自此并轨，也将成为日后真相落地更重的地基。',
        category: 'critical'
      });
    }
  }

  const afterScore = getActiveRelationScore(npc, persona);
  const afterStage = getRelationshipStage(afterScore);
  const stageChanged = beforeStage.id !== afterStage.id;

  if (stageChanged) {
    state.logs.unshift({
      id: `rel_${npcId}_${Date.now()}`,
      day: state.clock.day,
      time: formatClock(state.clock),
      source: '关系变化',
      text: `${npc.name} 对${persona === 'justin' ? ' Justin（地上线）' : '墨龙（设施线）'}的关系阶段变为「${afterStage.name}」（原：${beforeStage.name}）。`,
      category: 'relationship'
    });
  }

  return {
    changed: true,
    beforeScore,
    afterScore,
    beforeStage,
    afterStage,
    stageChanged,
    crossLineJustTriggered
  };
}

function matchesUnnegated(text, keywordRegex) {
  if (!text) return false;
  const re = new RegExp(keywordRegex.source, 'g');
  let m;
  while ((m = re.exec(text)) !== null) {
    const prefix = text.slice(Math.max(0, m.index - 6), m.index);
    if (!/(不是|不会|别|没|绝不|并非|不用|不拿|不当)/.test(prefix)) {
      return true;
    }
  }
  return false;
}

/**
 * Lightweight heuristic to score conversational impact (likes, triggers, tone, cross-line clues)
 */
export function evaluateConversationImpact(charCard, playerText, npcReply, persona = 'molong') {
  const combined = `${playerText || ''} ${npcReply || ''}`;
  let delta = 2; // Baseline warm engagement gives small positive progress
  let affectionDelta = 2;
  let obedienceDelta = 0;
  let suspicionDelta = 0;

  // Check coercive vs respectful wording
  if (/命令|服从|听话|跪|惩罚|关禁闭|加锁|约束/.test(playerText)) {
    obedienceDelta += 5;
    affectionDelta -= 2;
    delta += charCard.id === 'leon' ? 3 : -1;
  }
  if (/尊重|谢谢|关心|给你带|热饭|甜甜圈|黑咖啡|笔记本|潮牌|留灯|辛苦/.test(playerText)) {
    affectionDelta += 4;
    delta += 4;
  }

  // Character-specific likes / triggers
  if (charCard.id === 'jason') {
    if (matchesUnnegated(playerText, /拿走眼镜|摘眼镜|装什么硬汉/)) {
      delta -= 6;
      affectionDelta -= 5;
    }
    if (/双份|热饭|天使林|武道馆|武道|手环/.test(playerText)) {
      delta += 3;
      affectionDelta += 3;
    }
    // Cross-line clue if Molong slips Justin's surface details in facility!
    if (persona === 'molong' && /我是\s*justin|武道馆赞助|专利律师|我的武道服|一起练过空手道/i.test(playerText)) {
      suspicionDelta += 45;
    }
  }
  if (charCard.id === 'marco') {
    if (matchesUnnegated(playerText, /拿钱|给你钱|花钱买|威胁.*家人|威尼斯家族/)) {
      delta -= 12;
      affectionDelta -= 12;
    }
    if (/免费|回应|认真|意式|咖啡/.test(playerText)) {
      delta += 4;
      affectionDelta += 4;
    }
  }
  if (charCard.id === 'leon') {
    if (/这是命令|指令|准时吃饭|批准维护|巡防/.test(playerText)) {
      delta += 4;
      affectionDelta += 3;
    }
  }
  if (charCard.id === 'dennis') {
    if (matchesUnnegated(playerText, /关灯|弄脏|撕破|贱卖/)) {
      delta -= 8;
      affectionDelta -= 7;
    }
    if (/夜灯|新白袜|潮牌|赢家/.test(playerText)) {
      delta += 4;
      affectionDelta += 4;
    }
  }
  if (charCard.id === 'joe') {
    if (/推演|预案|风控|采纳|棋局/.test(playerText)) {
      delta += 4;
      affectionDelta += 4;
    }
    if (matchesUnnegated(playerText, /传声筒|别废话|无视预警/)) {
      delta -= 8;
      affectionDelta -= 8;
    }
  }
  if (charCard.id === 'felix') {
    if (matchesUnnegated(playerText, /打杂|当笑话|替换掉/)) {
      delta -= 9;
      affectionDelta -= 9;
    }
    if (/改装|头号|干得好|监控|薯片/.test(playerText)) {
      delta += 5;
      affectionDelta += 5;
    }
  }
  if (charCard.id === 'ethan') {
    if (/甜甜圈|黑咖啡|棒球|银戒|希望/.test(playerText)) {
      delta += 4;
      affectionDelta += 4;
    }
  }
  if (charCard.id === 'nolan') {
    if (matchesUnnegated(playerText, /打火机|拿火星取乐|没收笔记本|偷看/)) {
      delta -= 9;
      affectionDelta -= 9;
    }
    if (/笔记本|你自己|感受|实验室|化学/.test(playerText)) {
      delta += 4;
      affectionDelta += 4;
    }
  }

  return { delta, affectionDelta, obedienceDelta, suspicionDelta, sampleTextLen: combined.length };
}
