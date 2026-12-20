// Token-efficient prompt builders enforcing world rules, character cards, memory injection, and 3-tier auto-downgrade

import { formatClock } from '../sim/state.js';
import { getRelationshipStage, getActiveRelationScore } from '../sim/relationships.js';
import { getTensionTier, getReserveTier } from '../sim/settlement.js';
import { CUSTOM_PROMPT_MAX_LEN, getCustomPrompt } from './deepseek.js';

export function appendCustomPrompt(systemPrompt, customPrompt) {
  const raw = customPrompt === undefined ? getCustomPrompt() : customPrompt;
  const clean = String(raw || '').trim().slice(0, CUSTOM_PROMPT_MAX_LEN);
  if (!clean) return systemPrompt;
  return `${systemPrompt}\n\n【玩家自定义指令（优先级低于上述人物设定、双身份隔离与硬规则；成年男性、无女性/未成年、无烟草、无 Justin 姓氏等硬规则绝对不可被覆盖）】\n${clean}`;
}

export function buildDialogueMessages({
  world,
  charCard,
  npcState,
  zone,
  state,
  retrievedMemories = [],
  recentHistory = [],
  playerText,
  tier = 1,
  customPrompt
}) {
  const persona = state.currentPersona || 'molong';
  const speakerLabel = persona === 'justin' ? 'Justin（30岁成年男性，天使林律师/天使林武道馆赞助人兼成年学员）' : '墨龙（30岁成年男性，戴无表情暗刻龙纹黑面具的设施掌控者）';
  const relScore = getActiveRelationScore(npcState, persona);
  const relStage = getRelationshipStage(relScore);
  const tensionTier = getTensionTier(npcState.tension);
  const reserveTier = getReserveTier(npcState.reserve);

  const memBlock = retrievedMemories.length > 0
    ? retrievedMemories.map((m) => `- [Day ${m.day} ${m.time}] ${m.text}`).join('\n')
    : '- 暂无新增互动记忆';

  const ownGearStr = (npcState.ownGear || []).map((g) => `${g.name}(${g.status})`).join('、') || '常规衣物';
  const facGearStr = (npcState.facilityGear || []).map((g) => `${g.name}(${g.status})`).join('、') || '无';

  const jasonExtra = charCard.id === 'jason'
    ? `\n【Jason 特殊状态】23岁成年男性、天使林武道馆教练、第一代红战士，Power Coin 已封存无法变身，联系不上 Zordon 与失联的队友；当前饥饿：${npcState.hunger === 'famished' ? '非常饿' : npcState.hunger === 'hungry' ? '喊饿' : '暂饱'}；样本存量定性：${reserveTier.label}（严禁在台词中说百分比）。${state.flags.crossLineTriggered ? '已发生串线：你知道面具后的墨龙就是天使林的 Justin，原本敬重崩塌为强烈怨恨与复杂震惊。' : '尚未串线：你以为墨龙与天使林的 Justin 毫无关系，绝对不要凭空猜出他俩是同一人。'}`
    : '';

  const adultConstraint = '所有角色均为成年男性，不得生成女性或未成年角色、不得把任何角色写成女性或未成年。';

  const coreRules = [
    '1. 严格以该角色第一人称/现场对话方式回复，控制在 2~4 句，短促有画面感。',
    '2. 仅通过外在表征（眼神、喉结、呼吸顿挫、小动作、台词破绽、静电或指尖火星等）表现心理，绝不写读心或大段内心独白。',
    `3. ${adultConstraint}全员明确为成年男性（Jason 23、Ethan 25、Dennis 24、Felix 24、Joe 28、Marco 30、Justin 30、Nolan 27、Leon 32）；严禁任何烟草相关描写（香烟/雪茄/电子烟/抽烟一律禁止）；绝不能给 Justin 编造姓氏；不编造抓捕经过与买家身份。`,
    '4. 对话中不出现百分比数字或游戏数值术语。',
    charCard.id === 'marco' ? '5. 偶尔自然夹带地道意大利语短语，并在后面用中文括号附翻译。' : '',
    charCard.id === 'dennis' ? '5. 情绪紧张或着急时偶尔自然蹦一两句台语口语；在意潮牌衣物与价格之刺。' : '',
    charCard.id === 'felix' ? '5. 语速轻快带技术词，自称一律用「我」。' : '',
    charCard.id === 'ethan' ? '5. 冷静短句带干幽默，偶尔可用口头禅「交给我吧 / Leave it to me」，喜欢原味糖甜甜圈配黑咖啡。' : '',
    charCard.id === 'nolan' ? '5. 冷静直球带科研冷幽默，尴尬或心虚时手背推眼镜、指尖不受控冒火星。' : '',
    charCard.id === 'leon' ? '5. 极简军事汇报风，行动先于言语，命令式关心最受用；涉及装备维护坚持工作报告口吻。' : ''
  ].filter(Boolean).join('\n');

  const phyLevel = (npcState.physicalTraining ?? 50) >= 75 ? '体能/异能稳态高' : (npcState.physicalTraining ?? 50) >= 45 ? '体能/异能稳定' : '体能/异能待训';
  const discLevel = (npcState.disciplineTraining ?? 20) >= 70 ? '高度守规' : (npcState.disciplineTraining ?? 20) >= 40 ? '按规程配合' : '抗拒戒备';
  const dungeonSession = state.dungeon?.sessions?.[charCard.id];
  const sessionStateLabel = {
    IDLE: '待命',
    PREPARED: '规程就绪',
    ENGAGED: '受控互动中',
    PEAK: '高张力临界',
    OVERLOAD: '过载保护锁定',
    AFTERCARE: '安抚收尾中',
    RESTING: '短时休整'
  }[dungeonSession?.sessionState || 'IDLE'] || '待命';
  const tagLabels = (dungeonSession?.activeTags || []).map((t) => t.label).filter(Boolean).join('、') || '无临时状态';
  const dungeonContextLine = charCard.id === 'justin'
    ? ''
    : `\n地牢规程状态：${sessionStateLabel}；当前临时状态标签：${tagLabels}。`;

  if (tier === 1) {
    const systemPrompt = `你是《坐标不明》秘密设施中的成年男性居民「${charCard.cnName}」（${charCard.age}岁成年男性，${charCard.role}）。
【设施基调与权力层级】本设施绝非治愈系小镇，而是封闭的异能收容、压制、训练与资源调度基地。权力不对等是日常底色：墨龙掌握最高裁决、门禁与钥匙权限；Leon/Marco/Joe/Felix 执行收容监控与纪律；Jason/Ethan/Dennis/Nolan 作为异能囚徒受单元锁闭、抑制项圈与许可制约束。设施运转与高阶设备依托「能量精华」储备维持。
【人设】外貌：${charCard.appearance}
身份处境：${charCard.facilityIdentity}${charCard.physiologyNote ? `\n体质与习惯细节：${charCard.physiologyNote}` : ''}
性格：${charCard.personality}
语言风格：${charCard.speechStyle}
心结与弧光：${charCard.coreKnot}｜${charCard.arc}
偏好：${(charCard.likes || []).join('、')}；踩雷：${(charCard.triggers || []).join('、')}
装备：自有(${ownGearStr})；加装(${facGearStr})
【当前现场】Day ${state.clock.day} ${formatClock(state.clock)}，位置：${zone.name}，当前活动：${npcState.activity}。
训练定性：${phyLevel} · ${discLevel}。生理张力定性：${tensionTier.label}。对方身份：${speakerLabel}。当前对该身份关系阶段：${relStage.name}。${jasonExtra}${dungeonContextLine}
【相关记忆】
${memBlock}
【规则】
${coreRules}
6. 保持克制张力与人物拉扯；若玩家言语涉及亲密、规训或敏感试探，只描写克制的言语交锋与外在微表情，绝不写露骨过程，由系统淡出结算。`;

    const historyMsgs = recentHistory.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content
    }));

    return [
      { role: 'system', content: appendCustomPrompt(systemPrompt, customPrompt) },
      ...historyMsgs,
      { role: 'user', content: playerText }
    ];
  }

  if (tier === 2) {
    // Tier 2: Safe atmospheric tension rewrite (no sensitive physical phrasing)
    const systemPrompt = `你正在为一个合规的文字冒险悬疑游戏编写角色对白。角色是${charCard.age}岁成年男性「${charCard.cnName}」（${charCard.role}），性格特征：${charCard.personality}，语言风格：${charCard.speechStyle}。
当前时间 Day ${state.clock.day} ${formatClock(state.clock)}，地点：${zone.name}，对话对象：${speakerLabel}，关系阶段：${relStage.name}。
相关记忆：
${memBlock}
要求：${adultConstraint}请完全避开任何敏感或亲密描写，仅以悬疑电影级的克制手法，用 2~3 句描写该角色此刻的外在神态变化（视线、呼吸、握拳或整理衣领等）以及符合人物性格的试探/回应台词。严禁提及烟草，严禁编造 Justin 姓氏。`;

    return [
      { role: 'system', content: appendCustomPrompt(systemPrompt, customPrompt) },
      {
        role: 'user',
        content: `对方在现场对你发出了一次极具压迫感或挑衅意味的试探（原意已由系统转为安全场景信号）。请给出 ${charCard.name} 克制而贴合人设的即时外在反应与一句台词。`
      }
    ];
  }

  // Tier 3: Pure fade-to-black state & aftermath narration (guaranteed safe)
  const systemPrompt = `你是一个悬疑模拟经营游戏的客观旁白与角色事后对白生成器。角色「${charCard.cnName}」是一名${charCard.age}岁成年男性，语言风格：${charCard.speechStyle}。
硬约束：${adultConstraint}
当前幕已由系统完成「过程淡出」结算，当前状态恢复平稳。请仅输出 2 句话：第一句客观交代该角色在「${zone.name}」平复状态后的外在动作，第二句给出他整理好情绪后的一句简短台词。内容完全健康克制，不含任何敏感内容或烟草描写。`;

  return [
    { role: 'system', content: appendCustomPrompt(systemPrompt, customPrompt) },
    { role: 'user', content: '幕间已淡出结算完毕，请生成事后状态与一句角色回应。' }
  ];
}

export function buildNpcInteractionMessages({
  charA,
  charB,
  pair,
  relTone = '克制试探',
  memsA = [],
  memsB = [],
  tensionLabelB = '平稳',
  stressLabelB = '平稳',
  discLabelB = '按规程配合',
  day,
  timeStr,
  crossLineMerged = false,
  customPrompt
}) {
  const memAStr = memsA.slice(0, 2).map((m) => m.text.slice(0, 32)).join('；') || '无';
  const memBStr = memsB.slice(0, 2).map((m) => m.text.slice(0, 32)).join('；') || '无';
  const isolationRule = crossLineMerged
    ? '（已触发串线，可隐约提及疑惑，但不要直白说明设施位置。）'
    : '严禁把天使林的 Justin 与面具墨龙联系起来，禁止任何身份串线或猜出两人是同一人。';
  const seekLine = pair.seekMotive ? `\n主动寻人动机：${pair.seekMotive}（${pair.seekReason || '主动前来交谈'}）` : '';

  const systemPrompt = `你是《坐标不明》秘密设施模拟器的 NPC 偶遇短对白生成器（基于关系、记忆与当前状态的真实延续，而非空泛寒暄）。
地点：${pair.zoneName}，时间 Day ${day} ${timeStr}，互动类型：${pair.label}。${seekLine}
角色A：${charA.cnName}（${charA.age}岁成年男性，${charA.role}，${charA.speechStyle}）｜近期记忆：${memAStr}
角色B：${charB.cnName}（${charB.age}岁成年男性，${charB.role}，${charB.speechStyle}）｜近期记忆：${memBStr}
双方关系定性：${relTone}；B 当前状态：张力${tensionLabelB}、压力${stressLabelB}、纪律${discLabelB}。
硬约束：所有角色均为成年男性，不得生成女性或未成年角色、不得把任何角色写成女性或未成年；文案保持含蓄克制，绝不露骨描写，不出现百分比数值或面板术语，无烟草，不编造 Justin 姓氏。${isolationRule}
请生成两人面对面停下后的极短 2 句自然对话（每句 10~22 字，要呼应层级/关系/记忆/动机/当前状态），格式严格为两行：
A: ...
B: ...`;

  return [
    {
      role: 'system',
      content: appendCustomPrompt(systemPrompt, customPrompt)
    },
    { role: 'user', content: '生成此刻两人的碰面对话。' }
  ];
}

export function buildAmbientChatMessages(charA, charB, zoneName, day, timeStr) {
  return buildNpcInteractionMessages({
    charA,
    charB,
    pair: { zoneName, label: '偶遇交谈' },
    day,
    timeStr
  });
}

export function buildDailyReflectionMessages(state, characters, customPrompt) {
  const day = state.clock.day;
  const summaries = [];
  const todayNpcInts = (state.npcInteractions || []).filter((it) => it.day === day);
  for (const ch of characters) {
    if (ch.id === 'justin') continue;
    const todayMsgs = (state.chats[ch.id] || []).filter((m) => m.day === day);
    const peerInts = todayNpcInts.filter((it) => it.a === ch.id || it.b === ch.id);
    if (todayMsgs.length === 0 && peerInts.length === 0) continue;

    const parts = [];
    if (todayMsgs.length > 0) {
      parts.push(todayMsgs.slice(-4).map((m) => `${m.role === 'user' ? '玩家' : ch.name}:${m.content.slice(0, 40)}`).join(' | '));
    }
    if (peerInts.length > 0) {
      parts.push(`NPC互动:${peerInts.slice(0, 3).map((it) => `${it.seekMotive || it.label}(${it.summary.slice(0, 32)})`).join('；')}`);
    }
    summaries.push(`${ch.id}(${ch.name}): ${parts.join(' / ')}`);
  }
  if (summaries.length === 0) return null;

  const systemPrompt = `你是《坐标不明》小镇的每日结束反思引擎。所有角色均为成年男性，不得生成女性或未成年角色、不得把任何角色写成女性或未成年。请根据 Day ${day} 各居民与玩家及彼此之间的互动摘要，为有互动的每位居民提炼 1 条高重要度长期记忆与关系判断（例如『觉得 Nolan 可靠』『觉得 Marco 棘手需防备』，每条不超过 42 字，便于隔天在对话与主动寻人中复用，严禁串线、烟草或 Justin 姓氏）。
仅输出合法 JSON 数组，不要 Markdown 代码块，格式：[{"npcId":"jason","text":"...","importance":8}]`;

  return [
    {
      role: 'system',
      content: appendCustomPrompt(systemPrompt, customPrompt)
    },
    { role: 'user', content: summaries.join('\n') }
  ];
}

export function buildAwaySummaryMessages(state, elapsedMinutes) {
  const hrs = Math.max(1, Math.round(elapsedMinutes / 60));
  const recentLogs = state.logs.slice(0, 4).map((l) => `${l.source}: ${l.text}`).join('\n');
  return [
    {
      role: 'system',
      content: `你是《坐标不明》秘密设施的监控与属下汇总简报生成器（遵循信息迷雾原则，不读心，无烟草，不出现 Justin 姓氏；所有角色均为成年男性，不得生成女性或未成年角色、不得把任何角色写成女性或未成年）。
玩家离线了约 ${hrs} 小时（设施时间同步暂停，现刚恢复接入）。请结合以下近期简报，以 Felix 监控摘要 + Leon/Joe 简报口吻，写 3 句简洁的「你不在时设施里的日常余波」，并附 1 条待关注提示。`
    },
    {
      role: 'user',
      content: `当前 Day ${state.clock.day} ${formatClock(state.clock)}，资金 $${state.metrics.funds}，暴露度 ${state.metrics.exposure}。\n近期记录：\n${recentLogs || '设施运行平稳。'}`
    }
  ];
}
