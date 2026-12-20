// Top HUD & Hotbar updater

import { formatClock, formatWeekday } from '../sim/state.js';
import { getJasonStatusIcons } from '../sim/settlement.js';
import { ensureEconomyState, formatMl } from '../sim/economy.js';
import { getLightingState } from '../art/palette.js';

export function renderHud(state, data, portraits) {
  const zone = data.zones.find((z) => z.id === state.activeZoneId) || data.zones[0];
  const hourFloat = state.clock.hour + state.clock.minute / 60;
  const light = getLightingState(zone.lighting, hourFloat);

  // Top-Left persona & zone
  const portraitKey = zone.id === 'ag_dojo'
    ? 'justin_dojo'
    : (state.currentPersona === 'justin' ? 'justin_surface' : 'justin_molong');
  const portraitEl = document.getElementById('hud-persona-portrait');
  if (portraitEl && portraits[portraitKey]?.calm) {
    const src = portraits[portraitKey].calm;
    if (portraitEl.src !== src) portraitEl.src = src;
  }

  const shortLayer = zone.group === 'surface_angel_grove' ? '天使林' : zone.layerLabel;
  document.getElementById('hud-zone-name').textContent = zone.name;
  document.getElementById('hud-zone-layer').textContent = `${shortLayer}·${light.label}`;

  const tagEl = document.getElementById('hud-persona-tag');
  if (state.currentPersona === 'justin') {
    tagEl.textContent = 'Justin';
    tagEl.className = 'tag-pill tag-justin';
  } else {
    tagEl.textContent = '墨龙';
    tagEl.className = 'tag-pill tag-molong';
  }

  const modeBtn = document.getElementById('btn-control-mode');
  modeBtn.textContent = state.controlMode === 'control' ? '操控中' : '观察中';

  // Top-Right clock, date, speed, funds, essence (ml), exposure, Jason qualitative icons
  document.getElementById('hud-day-text').textContent = `Day ${state.clock.day} · ${formatWeekday(state.clock.day)}`;
  document.getElementById('hud-clock-time').textContent = formatClock(state.clock);

  const isNight = state.clock.hour < 6 || state.clock.hour >= 20;
  document.getElementById('hud-light-icon').textContent = zone.group === 'surface_angel_grove'
    ? (isNight ? '🌙' : '☀')
    : (isNight ? '🌒' : '💡');

  document.getElementById('btn-pause').textContent = state.paused ? '▶' : '⏸';
  document.getElementById('btn-speed').textContent = `${state.speed}×`;

  document.getElementById('hud-funds').textContent = `$${state.metrics.funds.toLocaleString()}`;
  const econ = ensureEconomyState(state, data.dungeon);
  const essenceEl = document.getElementById('hud-essence');
  if (essenceEl) {
    essenceEl.textContent = formatMl(econ.essenceDeciml);
    const row = document.getElementById('hud-essence-row');
    if (row) {
      row.title = `能量精华 ${formatMl(econ.essenceDeciml)} / ${formatMl(econ.vesselCapacityDeciml)} · 高纯 ${formatMl(econ.refinedDeciml, { unit: '高纯 ml' })}`;
    }
  }
  const exp = state.metrics.exposure;
  document.getElementById('hud-exposure-num').textContent = String(exp);
  const expFill = document.getElementById('hud-exposure-fill');
  expFill.style.width = `${Math.min(100, Math.max(0, exp))}%`;
  expFill.style.background = exp >= 65 ? '#cf4b45' : exp >= 40 ? '#dca040' : '#5aa36d';

  // Compact Jason qualitative badges (all 4 fit cleanly inside 134px single row with full title tooltip)
  const jasonEl = document.getElementById('hud-jason-status');
  const icons = getJasonStatusIcons(state.npcs.jason);
  const compactTag = (lbl) => {
    if (lbl.includes('镇静')) return '镇静';
    if (lbl.includes('极度饥饿')) return '饿';
    if (lbl.includes('喊饿')) return '饥';
    if (lbl.includes('战损')) return '损';
    if (lbl.includes('紧绷')) return '紧';
    if (lbl.includes('临界溢出')) return '溢';
    if (lbl.includes('张力·蓄积')) return '张';
    if (lbl.includes('样本存量·临界')) return '临';
    if (lbl.includes('样本存量·充盈')) return '满';
    if (lbl.includes('样本存量·蓄积')) return '蓄';
    if (lbl.includes('样本存量·空虚')) return '空';
    return lbl.slice(0, 1);
  };
  jasonEl.innerHTML = icons
    .map((b) => `<span class="jason-badge tone-${b.tone}" title="${b.label}">${b.icon}${compactTag(b.label)}</span>`)
    .join('');

  // Buyer message notification badge on Monitor hotbar slot
  const badge = document.getElementById('badge-monitor');
  const unread = state.buyerQueue.length;
  if (unread > 0) {
    badge.textContent = String(unread);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

export function showToast(text, durationMs = 3400) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast-msg';
  el.textContent = text;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, durationMs);
}
