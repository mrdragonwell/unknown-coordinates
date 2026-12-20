// Fade-to-black system settlement for sample collection, intimate/disciplinary scenes, Leon maintenance, and qualitative status tiers

import { addMemory } from './memory.js';
import { adjustRelationship, clamp } from './relationships.js';
import { formatClock } from './state.js';
import { applyEssenceTransaction, formatMl, reserveYieldMultiplier, tensionCurve } from './economy.js';
import { ensureDungeonState } from './dungeon.js';

export function getTensionTier(tension) {
  if (tension >= 85) return { id: 'overflow', label: '临界溢出', color: '#e05a5a' };
  if (tension >= 45) return { id: 'building', label: '蓄积', color: '#e0a448' };
  return { id: 'calm', label: '平稳', color: '#6cb589' };
}

export function getReserveTier(reserve) {
  if (reserve >= 90) return { id: 'critical', label: '临界', color: '#e05a5a' };
  if (reserve >= 60) return { id: 'full', label: '充盈', color: '#e2a94b' };
  if (reserve >= 20) return { id: 'building', label: '蓄积', color: '#6ba6d9' };
  return { id: 'empty', label: '空虚', color: '#8a93a6' };
}

/**
 * Qualitative HUD badges for Jason (hunger, battle-wear, instability risk — never exposes latent M trait or raw %)
 */
export function getJasonStatusIcons(jasonState) {
  const icons = [];
  if (jasonState.sedated) {
    icons.push({ icon: '💤', label: '镇静深睡（待苏醒）', tone: 'muted' });
    return icons;
  }
  if (jasonState.hunger === 'famished') {
    icons.push({ icon: '🍖', label: '极度饥饿（三倍代谢）', tone: 'warn' });
  } else if (jasonState.hunger === 'hungry') {
    icons.push({ icon: '🥩', label: '常年喊饿', tone: 'info' });
  }
  if (jasonState.battleWear === 'worn') {
    icons.push({ icon: '🩹', label: '战损疲劳', tone: 'danger' });
  } else if (jasonState.battleWear === 'strained') {
    icons.push({ icon: '⚡', label: '体能紧绷', tone: 'warn' });
  }
  const tensionTier = getTensionTier(jasonState.tension);
  if (tensionTier.id === 'overflow') {
    icons.push({ icon: '🔺', label: '失控风险·临界溢出', tone: 'danger' });
  } else if (tensionTier.id === 'building') {
    icons.push({ icon: '🔸', label: '生理张力·蓄积', tone: 'warn' });
  }
  const resTier = getReserveTier(jasonState.reserve);
  icons.push({ icon: '🧪', label: `样本存量·${resTier.label}`, tone: resTier.id === 'critical' ? 'danger' : 'info' });
  return icons;
}

/**
 * Execute fade-to-black system settlement and return structured aftermath summary
 */
export function runSystemSettlement(state, options) {
  const { type, npcId, mode = 'measured' } = options;
  const npc = state.npcs[npcId];
  if (!npc) return { ok: false, message: '未找到目标居民。' };

  const timeStr = formatClock(state.clock);

  if (type === 'sample_collection') {
    if (npcId === 'jason' && npc.sedated) {
      return { ok: false, message: 'Jason 目前仍处药效深睡期，安保流程禁止提前采集，待其上午苏醒后再安排。' };
    }
    const resTierBefore = getReserveTier(npc.reserve);
    const overCollected = npc.reserve < 40;
    const reserveMult = reserveYieldMultiplier(npc.reserve);
    const trainBonus = 1 + (((npc.physicalTraining ?? 50) + (npc.disciplineTraining ?? 20)) / 400);
    const basePayout = npcId === 'jason'
      ? (resTierBefore.id === 'critical' ? 22000 : resTierBefore.id === 'full' ? 16000 : overCollected ? 4500 : 10000)
      : 4500;
    const payout = Math.round((basePayout * trainBonus * (overCollected ? Math.min(1, reserveMult + 0.15) : 1)) / 100) * 100;
    const exposureDelta = overCollected ? 7 : 4;

    state.metrics.funds += payout;
    state.metrics.exposure = clamp(state.metrics.exposure + exposureDelta);
    state.metrics.deliveriesCompleted += 1;

    // Harvest 能量精华 (ml) scaled strictly by reserve availability (highest efficiency channel, high stamina/trust cost)
    const rawMlBase = npcId === 'jason'
      ? (resTierBefore.id === 'critical' ? 1500 : resTierBefore.id === 'full' ? 1100 : overCollected ? 360 : 700)
      : 320;
    const essenceBonusDeciml = Math.max(25, Math.round(rawMlBase * trainBonus * reserveMult));
    const essRes = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: essenceBonusDeciml,
      reason: `采集区样本提取（${npc.shortName} · ${overCollected ? '低储备衰减' : '常规窗口'}）`,
      source: '采集区',
      npcId,
      dungeonData: options.dungeonData || null
    });

    const dungeon = ensureDungeonState(state, options.dungeonData || null);
    const session = dungeon.sessions?.[npcId];
    if (session) {
      session.stamina = clamp(session.stamina - (overCollected ? 34 : 22), 0, 100);
      session.stress = clamp(session.stress + (overCollected ? 18 : 8), 0, 100);
      session.trust = clamp(session.trust - (overCollected ? 10 : 4), 0, 100);
    }

    npc.reserve = clamp(npc.reserve - (overCollected ? 28 : 58));
    npc.tension = clamp(npc.tension - 38);
    npc.backlogHours = 0;
    if (overCollected) {
      npc.overExtractPenaltyMin = 240; // 4h slower recovery penalty
      npc.focus = clamp((npc.focus ?? 85) - 12, 0, 100);
    } else {
      npc.focus = clamp((npc.focus ?? 85) + 4, 0, 100);
    }
    if (npcId === 'jason') {
      npc.sensitivityFloor = clamp(npc.sensitivityFloor + (overCollected ? 4 : 2), 10, 85);
      npc.sensitivityCurrent = clamp(Math.max(npc.sensitivityFloor, npc.sensitivityCurrent + 12));
      npc.hunger = 'famished';
      npc.battleWear = overCollected ? 'worn' : 'strained';
    }
    if (overCollected) {
      npc.health = clamp(npc.health - 18);
      adjustRelationship(state, npcId, { persona: 'molong', delta: -8, affectionDelta: -7, obedienceDelta: 4 });
    } else {
      adjustRelationship(state, npcId, {
        persona: 'molong',
        delta: mode === 'gentle' ? 2 : -3,
        affectionDelta: mode === 'gentle' ? 2 : -2,
        obedienceDelta: mode === 'coercive' ? 6 : 2
      });
    }

    const mlNote = essRes.ok
      ? `能量精华入库 +${formatMl(essRes.appliedDeltaDeciml)}${essRes.overflowLossDeciml > 0 ? `（溢出损耗 ${formatMl(essRes.overflowLossDeciml)}）` : ''}`
      : '';

    const summary = overCollected
      ? `【采集结算 · 过度采集惩罚】在存量「${resTierBefore.label}」时强行采集，产出递减且恢复放缓 4h（过程淡出）。回款 $${payout.toLocaleString()}，${mlNote}，体力/信任显著下滑（暴露 +${exposureDelta}）。`
      : `【采集结算 · 过程淡出】在存量「${resTierBefore.label}」窗口完成例行样本采集与封管。资金入账 $${payout.toLocaleString()}，${mlNote}，暴露度 +${exposureDelta}，对象生理张力回落至「${getTensionTier(npc.tension).label}」。`;

    addMemory(state, npcId, {
      text: overCollected
        ? `在采集区被强行超频采集，储备见底身体透支，恢复明显变慢，对墨龙的戒备与火气更重了。`
        : `在采集区完成了一次常规样本采集，过程克制迅速，之后需要补充热餐与休整。`,
      importance: 8,
      tags: ['采集区', '样本', '事后反应'],
      personaContext: 'molong'
    });

    state.logs.unshift({
      id: `collect_${Date.now()}`,
      day: state.clock.day,
      time: timeStr,
      source: '采集区 · 系统结算',
      text: summary,
      category: 'settlement'
    });

    return {
      ok: true,
      overCollected,
      fadeTitle: '采集区 · 系统结算（过程淡出）',
      summary,
      essenceDeltaDeciml: essRes.appliedDeltaDeciml || 0,
      aftermathPromptHint: overCollected
        ? `刚在采集区经历了偏急促的过度采集，体能发沉且有些狼狈，现已结束回到休息状态，请仅用外在神态、呼吸和简短台词表现事后反应（过程已淡出，勿描写过程细节）。`
        : `刚在采集区按流程完成例行样本采集，现已整理好衣物结束，请仅用外在表征（眼神、呼吸、小动作）与符合人设的简短台词表现事后反应（过程已淡出）。`
    };
  }

  if (type === 'leon_maintenance') {
    const leon = state.npcs.leon;
    leon.tension = clamp(leon.tension - 30);
    state.flags.leonMaintenanceDue = false;
    adjustRelationship(state, 'leon', { persona: 'molong', delta: 5, affectionDelta: 4, obedienceDelta: 2 });
    const summary = '【安保装备维护结算 · 过程淡出】墨龙批复 Leon 的例行清洁检查报告。于采集区限时监控下完成钛金属盾形防护带清洁与复位上锁，主钥已交回墨龙保管，Leon 全程零越界请求。';
    addMemory(state, 'leon', {
      text: '按工作报告流程获墨龙批复，完成钛金属防护装备例行清洁与复位上锁，主钥已归还墨龙。',
      importance: 7,
      tags: ['维护报告', '钛金属', '钥匙', '效忠'],
      personaContext: 'molong'
    });
    state.logs.unshift({
      id: `leon_maint_${Date.now()}`,
      day: state.clock.day,
      time: timeStr,
      source: 'Leon · 维护结案',
      text: summary,
      category: 'settlement'
    });
    return {
      ok: true,
      fadeTitle: '例行装备维护 · 系统结算（过程淡出）',
      summary,
      aftermathPromptHint: '刚按工作流程完成钛金属装备清洁检查并重新上锁，主钥已交回墨龙。请用 Leon 极简冷峻的军事工作报告口吻作事后简报。'
    };
  }

  if (type === 'intimate_fade') {
    // Non-explicit fade-to-black settlement for adult tension release / close encounter
    const isCoercive = mode === 'coercive';
    const resBefore = getReserveTier(npc.reserve);
    const reserveMult = reserveYieldMultiplier(npc.reserve);
    const tMult = tensionCurve(npc.tension);
    const overExtract = npc.reserve < 20;
    const rawDeciml = Math.max(12, Math.round((npcId === 'jason' ? 320 : 210) * reserveMult * Math.min(1.4, tMult)));
    const essRes = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: rawDeciml,
      reason: `亲密互动收尾释放（${npc.shortName}）`,
      source: '亲密收尾',
      npcId,
      dungeonData: options.dungeonData || null
    });

    npc.tension = clamp(npc.tension - 48);
    npc.reserve = clamp(npc.reserve - (overExtract ? 16 : 40));
    npc.backlogHours = 0;
    if (overExtract) npc.overExtractPenaltyMin = 240;
    if (npcId === 'jason') {
      npc.sensitivityFloor = clamp(npc.sensitivityFloor + 2, 10, 85);
      npc.sensitivityCurrent = clamp(npc.sensitivityCurrent + 10);
    }

    const relResult = adjustRelationship(state, npcId, {
      persona: state.currentPersona,
      delta: isCoercive ? (npcId === 'marco' ? -12 : -2) : 6,
      affectionDelta: isCoercive ? -6 : 6,
      obedienceDelta: isCoercive ? 8 : 0
    });
    const dungeon = ensureDungeonState(state, options.dungeonData || null);
    const session = dungeon.sessions?.[npcId];
    if (session) {
      session.trust = clamp(session.trust + (isCoercive ? -4 : 4), 0, 100);
      session.stress = clamp(session.stress + (isCoercive ? 10 : -12), 0, 100);
      session.stamina = clamp(session.stamina - (isCoercive ? 14 : 8), 0, 100);
    }

    const mlStr = essRes.ok ? `能量精华收集 +${formatMl(essRes.appliedDeltaDeciml)}` : '';
    const summary = `【亲密/张力结算 · 过程淡出】与 ${npc.name} 的独处高张力幕已平稳淡出结算（原存量：${resBefore.label}）。${mlStr}，当前生理张力回落至「${getTensionTier(npc.tension).label}」，关系分 ${relResult.afterScore}（${relResult.afterStage.name}）。`;

    addMemory(state, npcId, {
      text: isCoercive
        ? `与${state.currentPersona === 'justin' ? 'Justin' : '墨龙'}经历了一次强硬施压的独处，事后心绪复杂但记住了分寸。`
        : `与${state.currentPersona === 'justin' ? 'Justin' : '墨龙'}有过一次克制而亲近的独处，事后气氛比之前更贴近了一层。`,
      importance: 8,
      tags: ['独处', '事后反应', isCoercive ? '施压' : '亲近'],
      personaContext: state.currentPersona
    });

    state.logs.unshift({
      id: `fade_${npcId}_${Date.now()}`,
      day: state.clock.day,
      time: timeStr,
      source: '系统结算 · 过程淡出',
      text: summary,
      category: 'settlement'
    });

    return {
      ok: true,
      fadeTitle: '系统结算 · 过程淡出',
      summary,
      essenceDeltaDeciml: essRes.appliedDeltaDeciml || 0,
      aftermathPromptHint: `一段充满情绪张力的独处已经淡出结束，现在进入事后余韵阶段。请严格避免任何露骨过程描写，只通过外在动作（整理衣领、避开视线、呼吸平复、小动作）与符合 ${npc.name} 人设的一两句事后台词回应。`
    };
  }

  return { ok: false, message: '未知的结算类型。' };
}

export function getTrainingTier(val) {
  const n = val ?? 0;
  if (n >= 80) return '稳态精进';
  if (n >= 50) return '稳定推进';
  if (n >= 25) return '初步建立';
  return '抗拒未稳';
}

/**
 * Execute non-sexual dual-track training drill (moderate essence yield while raising discipline/trust!)
 */
export function runTrainingSession(state, { track, npcId, strictness = 'measured', dungeonData = null }) {
  const npc = state.npcs[npcId];
  if (!npc || npcId === 'justin') return { ok: false, message: '未找到目标居民。' };
  if (npcId === 'jason' && npc.sedated) {
    return { ok: false, message: 'Jason 仍在 Day 1 清晨镇静期，须待其苏醒后再安排训练。' };
  }

  const timeStr = formatClock(state.clock);
  if (typeof npc.physicalTraining !== 'number') npc.physicalTraining = 50;
  if (typeof npc.disciplineTraining !== 'number') npc.disciplineTraining = 20;

  let essenceGainDeciml = 0;
  const harvestFromTraining = (baseDeciml, reserveCost, label) => {
    if ((npc.reserve ?? 0) < 15) return 0;
    const rMult = reserveYieldMultiplier(npc.reserve);
    const tMult = npcId === 'jason' ? 1.35 : 1.0;
    const raw = Math.max(10, Math.round(baseDeciml * rMult * tMult));
    const res = applyEssenceTransaction(state, {
      resource: 'raw',
      deltaDeciml: raw,
      reason: `${npc.shortName} · ${label}`,
      source: '训练采集',
      npcId,
      dungeonData
    });
    if (res.ok) {
      npc.reserve = clamp(npc.reserve - reserveCost, 0, 100);
      npc.backlogHours = Math.max(0, (npc.backlogHours ?? 0) - 3);
      return res.appliedDeltaDeciml;
    }
    return 0;
  };

  if (track === 'physical') {
    const gain = strictness === 'strict' ? 8 : 5;
    npc.physicalTraining = clamp(npc.physicalTraining + gain);
    if (npcId === 'jason') npc.hunger = 'famished';
    essenceGainDeciml = harvestFromTraining(strictness === 'strict' ? 140 : 100, strictness === 'strict' ? 14 : 10, '体能与异能训练回收');
    adjustRelationship(state, npcId, {
      persona: 'molong',
      delta: strictness === 'strict' ? 1 : 3,
      affectionDelta: strictness === 'strict' ? 0 : 3,
      obedienceDelta: strictness === 'strict' ? 3 : 1
    });
    const mlNote = essenceGainDeciml > 0 ? `，同步收集能量精华 +${formatMl(essenceGainDeciml)}` : '（当前储备偏低，未产生额外回收）';
    const summary = `【体能与异能训练结案】${npc.name} 在训练场完成高强度抗压与异能稳定度科目（进度 → ${npc.physicalTraining}，${getTrainingTier(npc.physicalTraining)}）${mlNote}。`;
    const dungeon = ensureDungeonState(state, dungeonData);
    const session = dungeon.sessions[npcId];
    if (session) {
      session.stamina = clamp(session.stamina - (strictness === 'strict' ? 10 : 6), 0, 100);
      session.trust = clamp(session.trust + (strictness === 'strict' ? 0 : 2), 0, 100);
    }
    addMemory(state, npcId, {
      text: `在训练场完成了体能与异能稳定度训练，汗湿透衣背但节奏把控更稳了。`,
      importance: 7,
      tags: ['体能训练', '异能稳定', '训练场'],
      personaContext: 'molong'
    });
    state.logs.unshift({
      id: `train_phy_${npcId}_${Date.now()}`,
      day: state.clock.day,
      time: timeStr,
      source: '训练场 · 体能与异能训练',
      text: summary,
      category: 'training'
    });
    return { ok: true, summary, essenceDeltaDeciml: essenceGainDeciml, fadeTitle: '训练场 · 体能与异能训练' };
  }

  if (track === 'discipline') {
    const isStrict = strictness === 'strict';
    const gain = isStrict ? 9 : 5;
    npc.disciplineTraining = clamp(npc.disciplineTraining + gain);
    essenceGainDeciml = harvestFromTraining(isStrict ? 115 : 80, isStrict ? 11 : 8, '规程训练同步回收');
    adjustRelationship(state, npcId, {
      persona: 'molong',
      delta: isStrict ? -2 : 3,
      affectionDelta: isStrict ? -4 : 3,
      obedienceDelta: isStrict ? 7 : 3
    });
    const dungeon = ensureDungeonState(state, dungeonData);
    const session = dungeon.sessions[npcId];
    if (session) {
      session.stress = clamp(session.stress + (isStrict ? 8 : -2), 0, 100);
      session.trust = clamp(session.trust + (isStrict ? -2 : 3), 0, 100);
    }
    const mlNote = essenceGainDeciml > 0 ? `，同步收集能量精华 +${formatMl(essenceGainDeciml)}` : '（当前储备偏低，未产生额外回收）';
    const summary = isStrict
      ? `【纪律与规程训练结案 · 严厉奖惩】对 ${npc.name} 执行称呼、姿态与许可制核查并记入扣分警告（纪律进度 → ${npc.disciplineTraining}，${getTrainingTier(npc.disciplineTraining)}）${mlNote}。顺从度上升，但防备心加深。`
      : `【纪律与规程训练结案 · 分寸规训】与 ${npc.name} 复核设施规矩、称呼与行动许可流程并兑现合规奖励（纪律进度 → ${npc.disciplineTraining}，${getTrainingTier(npc.disciplineTraining)}）${mlNote}。`;
    addMemory(state, npcId, {
      text: isStrict
        ? `在收容规程核查中因姿态或顶嘴被严厉记过，记住了这里的权限底线与奖惩分寸。`
        : `按规程完成了称呼与许可流程核查并拿到了合规小奖励，至少这里的规矩说一不二。`,
      importance: 7,
      tags: ['纪律训练', '规程', '奖惩', '权限'],
      personaContext: 'molong'
    });
    state.logs.unshift({
      id: `train_disc_${npcId}_${Date.now()}`,
      day: state.clock.day,
      time: timeStr,
      source: '收容规程 · 纪律训练',
      text: summary,
      category: 'training'
    });
    return { ok: true, summary, essenceDeltaDeciml: essenceGainDeciml, fadeTitle: '收容规程 · 纪律与服从训练' };
  }

  return { ok: false, message: '未知的训练轨道。' };
}

