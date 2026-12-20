// Core real-time / accelerated town simulation engine (schedules, movement, simple collision, physiology, buyer events, day rollover)

import { findSlotForHour, formatClock } from './state.js';
import { addMemory } from './memory.js';
import { clamp } from './relationships.js';
import { getTensionTier } from './settlement.js';
import { tickDungeonSimulation, getAbsoluteMinutes } from './dungeon.js';
import { getEconomyConfig, computeReserveRefillRatePerHour, recordBacklogLoss } from './economy.js';
import {
  ensureAutonomyState,
  getInteractionIntervalMin,
  getSeekIntervalMin,
  findAutonomousInteractionPair,
  tryStartProactiveSeek,
  resolveSeekTargetAvailability,
  evaluateSeekAccess,
  classifyInteractionPair
} from './npc_autonomy.js';

/**
 * Simple tile collision check inside the active zone
 */
export function isTileBlocked(zone, tx, ty) {
  const gx = Math.floor(tx);
  const gy = Math.floor(ty);
  if (gx < 1 || gx >= zone.width - 1 || gy < 2 || gy >= zone.height - 1) {
    // Allow stepping directly onto declared exit tiles
    for (const ex of zone.exits || []) {
      if (Math.abs(ex.x - gx) <= 0 && Math.abs(ex.y - gy) <= 0) return false;
    }
    return true;
  }
  for (const prop of zone.props || []) {
    if (!prop.solid) continue;
    if (gx >= prop.x && gx < prop.x + prop.w && gy >= prop.y && gy < prop.y + prop.h) {
      return true;
    }
  }
  return false;
}

export function findNearestWalkable(zone, tx, ty) {
  if (!isTileBlocked(zone, tx, ty)) return { x: tx, y: ty };
  for (let rad = 1; rad <= 4; rad++) {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const cx = Math.floor(tx) + dx + 0.5;
        const cy = Math.floor(ty) + dy + 0.5;
        if (!isTileBlocked(zone, cx, cy)) return { x: cx, y: cy };
      }
    }
  }
  return { x: (zone.spawn?.x ?? 8) + 0.5, y: (zone.spawn?.y ?? 7) + 0.5 };
}

/**
 * Advance simulation clock, resident movement, physiology, and scheduled events.
 * Returns list of events for UI/LLM layer to handle (e.g. 'day_end', 'buyer_event', 'jason_awake', 'ambient_chat', 'overflow').
 */
export function stepSimulation(state, data, realDtSec) {
  const emitted = [];
  if (state.paused || state.speed <= 0) return emitted;

  const zoneById = Object.fromEntries(data.zones.map((z) => [z.id, z]));
  const charById = Object.fromEntries(data.characters.map((c) => [c.id, c]));

  // 1x speed = 1 in-game minute per 1.5 real seconds (2x = 1.33 min/s, 4x = 2.66 min/s)
  const minutesDelta = (realDtSec * state.speed) / 1.5;
  const prevTotalMin = Math.floor(state.clock.totalMinutes);
  state.clock.totalMinutes += minutesDelta;
  const currTotalMin = Math.floor(state.clock.totalMinutes);

  if (currTotalMin > prevTotalMin) {
    const minsAdvanced = currTotalMin - prevTotalMin;
    const prevDay = state.clock.day;
    const totalDayMins = currTotalMin % (24 * 60);
    const newDay = 1 + Math.floor(currTotalMin / (24 * 60));

    state.clock.day = newDay;
    state.clock.hour = Math.floor(totalDayMins / 60);
    state.clock.minute = totalDayMins % 60;

    // Update physiology reserves, personalized accumulation, tension & backlog penalty
    const hoursDelta = minsAdvanced / 60;
    const econCfg = getEconomyConfig(data.dungeon);
    const backlogThresh = econCfg.backlogThreshold ?? 90;
    const decayReserve = econCfg.backlogDecayReserve ?? 96;
    const decayHours = econCfg.backlogDecayHours ?? 6;
    const decayAmount = econCfg.backlogDecayAmount ?? 14;

    for (const ch of data.characters) {
      if (ch.id === 'justin') continue;
      const npc = state.npcs[ch.id];
      const sess = state.dungeon?.sessions?.[ch.id];
      const refillRatePerHour = computeReserveRefillRatePerHour(ch, npc, sess);
      npc.reserve = Math.min(100, npc.reserve + refillRatePerHour * hoursDelta);

      const driveMult = ch.baseDrive === 'extreme' ? 3.2 : ch.baseDrive === 'very_high' ? 2.1 : ch.baseDrive === 'high' ? 1.5 : 1.0;
      const tensionGain = (npc.sleeping ? 0.45 : 1.05) * driveMult * hoursDelta;
      const prevTier = getTensionTier(npc.tension).id;
      npc.tension = Math.min(100, npc.tension + tensionGain);
      const currTier = getTensionTier(npc.tension).id;

      // Backlog penalty: near-cap reserve without release raises stress, erodes focus, eventually self-decays (no deposit!)
      if (!npc.sedated) {
        if (npc.reserve >= backlogThresh && !npc.sleeping) {
          npc.backlogHours = (npc.backlogHours || 0) + hoursDelta;
          npc.focus = Math.max(0, Math.min(100, (npc.focus ?? 85) - (npc.reserve >= decayReserve ? 2.8 : 1.6) * hoursDelta));
          if (sess) {
            sess.stress = Math.min(100, sess.stress + (npc.reserve >= decayReserve ? 2.6 : 1.4) * hoursDelta);
          }
          if (npc.reserve >= decayReserve && npc.backlogHours >= decayHours) {
            npc.reserve = clamp(npc.reserve - decayAmount, 0, 100);
            npc.tension = clamp(npc.tension - 18, 0, 100);
            npc.focus = clamp((npc.focus ?? 85) - 5, 0, 100);
            npc.backlogHours = 0;
            if (sess) sess.stress = clamp(sess.stress + 4, 0, 100);
            const lossInfo = recordBacklogLoss(state, npc, decayAmount, data.dungeon);
            const logEntry = {
              id: `backlog_${ch.id}_${Date.now()}`,
              day: state.clock.day,
              time: formatClock(state.clock),
              source: '积压损耗 · 监控预警',
              text: `${npc.shortName} 生理储备长期积压未释放，产生自行损耗（只损不入账，压力上升、专注下降）。`,
              category: 'overflow'
            };
            state.logs.unshift(logEntry);
            emitted.push({ type: 'backlog_loss', npcId: ch.id, lossDeciml: lossInfo.lossDeciml, log: logEntry });
          }
        } else {
          npc.backlogHours = Math.max(0, (npc.backlogHours || 0) - hoursDelta * 0.5);
          npc.focus = Math.max(0, Math.min(100, (npc.focus ?? 85) + (npc.sleeping ? 3.5 : 1.8) * hoursDelta));
        }
      }

      // Jason hunger ramps up fast due to 3x Power Coin metabolism
      if (ch.id === 'jason' && !npc.sedated) {
        if (npc.activity.includes('吃') || npc.activity.includes('餐')) {
          npc.hunger = 'ok';
        } else if (Math.random() < hoursDelta * 0.25) {
          npc.hunger = npc.hunger === 'ok' ? 'hungry' : 'famished';
        }
      }

      // Passive dual-track training progression from scheduled sessions
      if (npc.zone === 'training_ground' && !npc.sleeping && !npc.sedated) {
        npc.physicalTraining = Math.min(100, (npc.physicalTraining ?? 50) + hoursDelta * 1.4);
      }
      if ((npc.activity.includes('规程') || npc.activity.includes('纪律')) && !npc.sleeping && !npc.sedated) {
        npc.disciplineTraining = Math.min(100, (npc.disciplineTraining ?? 20) + hoursDelta * 1.2);
      }

      // Trigger character-specific physiological overflow event when crossing into 临界溢出
      if (prevTier !== 'overflow' && currTier === 'overflow') {
        const overflowLog = triggerOverflowEvent(state, ch, npc);
        if (overflowLog) emitted.push({ type: 'overflow', npcId: ch.id, log: overflowLog });
      }
    }

    // Advance dungeon recovery, tag expiry, and hourly passive 能量精华 (ml) generation
    if (data.dungeon) {
      const dungeonEvents = tickDungeonSimulation(state, data, minsAdvanced);
      emitted.push(...dungeonEvents);
    }

    // Day 1 10:00 Jason wakes up from sedation
    if (!state.flags.jasonAwakened && (state.clock.day > 1 || state.clock.hour >= 10)) {
      state.flags.jasonAwakened = true;
      state.npcs.jason.sedated = false;
      state.npcs.jason.battleWear = 'strained';
      state.npcs.jason.hunger = 'famished';
      const awakeMsg = data.events.milestoneLogs?.jasonAwake;
      if (awakeMsg) {
        const logEntry = {
          id: `jason_awake_${Date.now()}`,
          day: state.clock.day,
          time: formatClock(state.clock),
          source: awakeMsg.source,
          text: awakeMsg.text,
          category: 'critical'
        };
        state.logs.unshift(logEntry);
        emitted.push({ type: 'jason_awake', log: logEntry });
      }
    }

    // Day 2+ Leon routine maintenance report
    if (state.clock.day >= 2 && !state.flags.leonMaintenanceDue && state.clock.hour === 8 && state.clock.minute < 15) {
      state.flags.leonMaintenanceDue = true;
      const maint = data.events.milestoneLogs?.leonMaintenance;
      if (maint) {
        state.logs.unshift({
          id: `leon_maint_req_${state.clock.day}`,
          day: state.clock.day,
          time: formatClock(state.clock),
          source: maint.source,
          text: maint.text,
          category: 'briefing'
        });
      }
    }

    // Buyer encrypted messages trigger on schedule
    if (currTotalMin >= state.nextBuyerMinute && state.buyerQueue.length === 0) {
      const ev = triggerNextBuyerEvent(state, data.events);
      if (ev) emitted.push({ type: 'buyer_event', event: ev });
      // Schedule next buyer message 10–14 in-game hours later
      state.nextBuyerMinute = currTotalMin + 11 * 60;
    }

    // High exposure triggers external investigation crisis
    if (state.metrics.exposure >= 68 && !state.flags.investigationActive) {
      state.flags.investigationActive = true;
      const crisis = { ...data.events.exposureAlertEvent, triggeredDay: state.clock.day, triggeredTime: formatClock(state.clock) };
      state.buyerQueue.unshift(crisis);
      emitted.push({ type: 'exposure_alert', event: crisis });
    }

    // Configurable NPC-to-NPC autonomous interaction trigger (MIT Generative Agents perception step)
    const auto = ensureAutonomyState(state);
    const intervalMin = getInteractionIntervalMin(auto.frequency);
    if (Number.isFinite(intervalMin) && currTotalMin - state.lastNpcAmbientChatMinute >= intervalMin) {
      const pair = findAutonomousInteractionPair(state, data);
      if (pair) {
        state.lastNpcAmbientChatMinute = currTotalMin;
        emitted.push({ type: 'npc_interaction', pair });
      }
    }

    // Proactive social seeking intent generation (separate toggle & frequency)
    const seekIntervalMin = getSeekIntervalMin(auto);
    if (Number.isFinite(seekIntervalMin) && currTotalMin - (auto.lastSeekMinute || 0) >= seekIntervalMin) {
      const seekRes = tryStartProactiveSeek(state, data);
      if (seekRes && !seekRes.deferred) {
        emitted.push({ type: 'seek_started', seek: seekRes });
      }
    }

    // Day rollover -> trigger end-of-day batch reflection
    if (newDay > prevDay) {
      emitted.push({ type: 'day_end', completedDay: prevDay, newDay });
    }
  }

  // Sync schedules (with temporary planOverrides & active proactive seeks) & smoothly walk residents
  const nowAbsMin = getAbsoluteMinutes(state);
  const autoState = ensureAutonomyState(state);
  if (state.planOverrides) {
    for (const [oid, ov] of Object.entries(state.planOverrides)) {
      if (!ov || ov.expiresAtMin <= nowAbsMin) delete state.planOverrides[oid];
    }
  }

  for (const ch of data.characters) {
    const npc = state.npcs[ch.id];
    if (npc.chatBubbleTimer > 0) {
      npc.chatBubbleTimer = Math.max(0, npc.chatBubbleTimer - realDtSec);
      if (npc.chatBubbleTimer === 0) npc.chatBubble = '';
    }
    if (npc.interactionTimer > 0) {
      npc.interactionTimer = Math.max(0, npc.interactionTimer - realDtSec);
      npc.moving = false;
      continue;
    }

    // Player-controlled Justin does not get overridden by schedule in control mode
    if (ch.id === 'justin' && state.controlMode === 'control') {
      moveEntityTowardTarget(npc, zoneById[npc.zone], realDtSec, 4.2);
      continue;
    }

    // Active proactive seek overrides normal idle wander while respecting spatial/availability rules
    const seek = ch.id !== 'justin' ? autoState.activeSeeks?.[ch.id] : null;
    if (seek && !npc.sleeping && !npc.sedated) {
      const targetNpc = state.npcs[seek.targetId];
      if (!targetNpc || nowAbsMin >= seek.expiresAtMin) {
        delete autoState.activeSeeks[ch.id];
      } else {
        const access = evaluateSeekAccess(state, data, ch.id, seek.targetId);
        if (!access.allowed) {
          delete autoState.activeSeeks[ch.id];
        } else {
          const targetName = seek.targetId === 'justin' ? '墨龙' : (targetNpc.shortName || seek.targetId);
          seek.targetZoneId = access.targetZoneId;
          seek.mode = access.mode;
          seek.isCrossCellBar = access.mode === 'cell_bar';
          npc.activity = `去找${targetName}：${seek.motive}`;
          npc.activityIcon = '🚶';

          const tZone = zoneById[seek.targetZoneId];
          if (npc.zone !== seek.targetZoneId && tZone) {
            npc.zone = seek.targetZoneId;
            const spawn = tZone.spawn || { x: 8, y: 7 };
            const safeEntry = findNearestWalkable(tZone, spawn.x + 0.5, spawn.y + 0.5);
            npc.x = safeEntry.x;
            npc.y = safeEntry.y;
            npc.targetX = safeEntry.x;
            npc.targetY = safeEntry.y;
            npc.moving = false;
          } else if (tZone) {
            const dist = Math.hypot(npc.x - targetNpc.x, npc.y - targetNpc.y);
            const meetDist = seek.isCrossCellBar ? 4.4 : 2.3;
            if (dist > meetDist) {
              const offsetX = targetNpc.x > npc.x ? -1.5 : 1.5;
              const safe = findNearestWalkable(tZone, targetNpc.x + offsetX, targetNpc.y);
              npc.targetX = safe.x;
              npc.targetY = safe.y;
              moveEntityTowardTarget(npc, tZone, realDtSec, 2.2);
            } else {
              npc.moving = false;
              const avail = resolveSeekTargetAvailability(state, seek, data);
              if (avail === 'ready') {
                delete autoState.activeSeeks[ch.id];
                const meta = classifyInteractionPair(ch.id, seek.targetId, tZone.group);
                emitted.push({
                  type: 'npc_interaction',
                  pair: {
                    zoneId: tZone.id,
                    zoneName: tZone.name || tZone.id,
                    zoneGroup: tZone.group || 'facility_containment',
                    a: ch.id,
                    b: seek.targetId,
                    kind: meta.kind,
                    label: `${seek.motive}（主动寻人）`,
                    seekMotive: seek.motive,
                    seekReason: seek.reason,
                    unlockedAction: seek.unlockedAction || '',
                    playerPresent: state.activeZoneId === tZone.id
                  }
                });
              }
            }
          }
          continue;
        }
      }
    }

    const baseSlot = findSlotForHour(data.schedules[ch.id] || [], state.clock.day, state.clock.hour);
    const override = ch.id !== 'justin' ? state.planOverrides?.[ch.id] : null;
    const slot = override
      ? { zone: override.zone, waypoint: override.waypoint, activity: override.activity, icon: override.icon || '•', sleeping: false }
      : baseSlot;
    if (!slot) continue;

    npc.activity = slot.activity;
    npc.activityIcon = slot.icon || '•';
    npc.sleeping = Boolean(slot.sleeping);

    if (npc.zone !== slot.zone) {
      npc.zone = slot.zone;
      const targetZone = zoneById[slot.zone];
      const wp = targetZone?.waypoints?.[slot.waypoint] || targetZone?.spawn || { x: 8, y: 7 };
      const safe = findNearestWalkable(targetZone, wp.x + 0.5, wp.y + 0.5);
      npc.x = safe.x;
      npc.y = safe.y;
      npc.targetX = safe.x;
      npc.targetY = safe.y;
      npc.moving = false;
      if (ch.id === 'justin' && state.controlMode === 'observe') {
        state.currentPersona = targetZone?.persona || 'molong';
      }
    } else {
      const z = zoneById[npc.zone];
      const wp = z?.waypoints?.[slot.waypoint];
      if (!npc.sleeping && !npc.moving && wp && Math.random() < realDtSec * 0.22) {
        const jitterX = wp.x + 0.5 + (Math.random() - 0.5) * 2.2;
        const jitterY = wp.y + 0.5 + (Math.random() - 0.5) * 1.8;
        const safe = findNearestWalkable(z, jitterX, jitterY);
        npc.targetX = safe.x;
        npc.targetY = safe.y;
      }
      moveEntityTowardTarget(npc, z, realDtSec, npc.sleeping ? 0 : 1.75);
    }
  }

  return emitted;
}

export function moveEntityTowardTarget(npc, zone, dt, speedTilesPerSec) {
  if (!zone || speedTilesPerSec <= 0) {
    npc.moving = false;
    return;
  }
  const dx = npc.targetX - npc.x;
  const dy = npc.targetY - npc.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.08) {
    npc.x = npc.targetX;
    npc.y = npc.targetY;
    npc.moving = false;
    return;
  }

  npc.moving = true;
  if (Math.abs(dx) > Math.abs(dy)) {
    npc.dir = dx > 0 ? 'right' : 'left';
  } else {
    npc.dir = dy > 0 ? 'down' : 'up';
  }

  const step = Math.min(dist, speedTilesPerSec * dt);
  const nx = npc.x + (dx / dist) * step;
  const ny = npc.y + (dy / dist) * step;

  if (!isTileBlocked(zone, nx, ny)) {
    npc.x = nx;
    npc.y = ny;
  } else if (!isTileBlocked(zone, nx, npc.y)) {
    npc.x = nx;
  } else if (!isTileBlocked(zone, npc.x, ny)) {
    npc.y = ny;
  } else {
    // Blocked -> settle cleanly at current tile
    npc.targetX = npc.x;
    npc.targetY = npc.y;
    npc.moving = false;
  }
}

export function triggerNextBuyerEvent(state, eventsData) {
  const list = eventsData.buyerEvents || [];
  if (list.length === 0) return null;
  const template = list[state.buyerEventCursor % list.length];
  state.buyerEventCursor += 1;
  const ev = {
    ...template,
    instanceId: `${template.id}_${Date.now()}`,
    triggeredDay: state.clock.day,
    triggeredTime: formatClock(state.clock)
  };
  state.buyerQueue.push(ev);
  state.logs.unshift({
    id: `buyer_in_${Date.now()}`,
    day: state.clock.day,
    time: ev.triggeredTime,
    source: '加密信道 · 新讯息',
    text: `收到${ev.type}加密讯息：「${ev.body.slice(0, 46)}……」请前往监控/加密信道处理。`,
    category: 'buyer'
  });
  return ev;
}

export function resolveBuyerChoice(state, eventInstanceId, choiceId) {
  const idx = state.buyerQueue.findIndex((e) => (e.instanceId || e.id) === eventInstanceId);
  if (idx === -1) return { ok: false, message: '该加密消息已处理。' };
  const ev = state.buyerQueue[idx];
  const choice = (ev.choices || []).find((c) => c.id === choiceId);
  if (!choice) return { ok: false, message: '无效的响应选项。' };

  if (choice.fundsDelta < 0 && state.metrics.funds + choice.fundsDelta < 0) {
    return { ok: false, message: '当前设施资金不足以执行该项善后支出。' };
  }

  state.metrics.funds += choice.fundsDelta || 0;
  state.metrics.exposure = clamp(state.metrics.exposure + (choice.exposureDelta || 0));
  if (choice.fundsDelta > 0) state.metrics.deliveriesCompleted += 1;
  if (ev.id === 'external_investigation' && state.metrics.exposure < 65) {
    state.flags.investigationActive = false;
  }

  state.buyerQueue.splice(idx, 1);
  state.buyerHistory.unshift({
    day: state.clock.day,
    time: formatClock(state.clock),
    title: ev.title,
    choiceLabel: choice.label,
    fundsDelta: choice.fundsDelta,
    exposureDelta: choice.exposureDelta
  });

  const logEntry = {
    id: `buyer_res_${Date.now()}`,
    day: state.clock.day,
    time: formatClock(state.clock),
    source: '买家结算',
    text: choice.log,
    category: 'buyer'
  };
  state.logs.unshift(logEntry);
  return { ok: true, logEntry, funds: state.metrics.funds, exposure: state.metrics.exposure };
}

function triggerOverflowEvent(state, ch, npc) {
  const timeStr = formatClock(state.clock);
  let text = '';
  if (ch.id === 'leon') {
    text = 'Leon 提交标准工作报告：「夜间非受控生理事件已记录，钛金属防护装备状态完好，未申请解锁，已按规范完成外层清洁。」';
  } else if (ch.id === 'dennis') {
    text = '监控异常：Dennis 绝缘单元短时静电跃升，手指碰门把炸出一串蓝白电弧，人已退回床角嘀咕台语并顺手藏起皱床单。';
  } else if (ch.id === 'nolan') {
    text = '防火单元热传感跃升：Nolan 情绪波动导致指尖连续蹦出细密火星，他面无表情用手背推了推眼镜，在纸质笔记本上记下一行新数据。';
  } else if (ch.id === 'jason') {
    text = '收容层一号单元警报：Jason 因三倍代谢与生理张力临界溢出，在室内剧烈起伏喘息并猛敲沙袋/床架试图靠体能硬扛，食量需求再度飙升。';
    npc.hunger = 'famished';
  } else {
    text = `${ch.name} 生理张力升至临界区间，外在呼吸与肢体动作明显紧绷，Felix 已在监控日志中标注。`;
  }

  npc.tension = clamp(npc.tension - 32);
  addMemory(state, ch.id, {
    text: `第 ${state.clock.day} 天 ${timeStr} 发生了一次生理张力临界溢出事件，已记入个人近况。`,
    importance: 7,
    tags: ['张力溢出', ch.name],
    personaContext: 'molong'
  });

  const log = {
    id: `overflow_${ch.id}_${Date.now()}`,
    day: state.clock.day,
    time: timeStr,
    source: '监控与日志 · 临界事件',
    text,
    category: 'overflow'
  };
  state.logs.unshift(log);
  return log;
}

function findAmbientChatPair(state, zoneById) {
  const byZone = {};
  for (const [id, npc] of Object.entries(state.npcs)) {
    if (id === 'justin' || npc.sleeping || npc.sedated) continue;
    if (!byZone[npc.zone]) byZone[npc.zone] = [];
    byZone[npc.zone].push(npc);
  }
  const zones = Object.keys(byZone).filter((zid) => byZone[zid].length >= 2);
  if (zones.length === 0) return null;
  const zid = zones[Math.floor(Math.random() * zones.length)];
  const list = byZone[zid];
  return {
    zoneId: zid,
    zoneName: zoneById[zid]?.name || zid,
    a: list[0].id,
    b: list[1].id,
    playerPresent: state.activeZoneId === zid
  };
}

/**
 * Jump forward by hours cleanly (e.g., Skip to Next Period / End Day)
 */
export function advanceClockByMinutes(state, data, minutes) {
  const events = [];
  const stepMin = 15;
  let remaining = minutes;
  while (remaining > 0) {
    const chunk = Math.min(stepMin, remaining);
    const savedPaused = state.paused;
    const savedSpeed = state.speed;
    state.paused = false;
    state.speed = 1;
    events.push(...stepSimulation(state, data, chunk * 1.5));
    state.paused = savedPaused;
    state.speed = savedSpeed;
    remaining -= chunk;
  }
  return events;
}
