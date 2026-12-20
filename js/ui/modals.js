// Modals for Surveillance & Buyer Encrypted Messages, Collection & Gear, 9-Resident Dossier & Memories, Settings/Saves, and Welcome Key Setup

import { getRelationshipStage } from '../sim/relationships.js';
import { getTensionTier, getReserveTier, getTrainingTier } from '../sim/settlement.js';
import { ensureEconomyState, formatMl, getUpgradeCost, getEconomyConfig } from '../sim/economy.js';
import { ensureDungeonState, getAvailableDungeonActions, getSessionStateMeta, getAbsoluteMinutes } from '../sim/dungeon.js';
import { ensureAutonomyState, describeRelationTone, getUnlockedInteractions, pairKey } from '../sim/npc_autonomy.js';
import { exportSavePayload, validateImportedSave } from '../sim/state.js';
import {
  getApiKey,
  setApiKey,
  clearApiKey,
  maskApiKey,
  getModel,
  setModel,
  DEFAULT_MODEL,
  CUSTOM_PROMPT_MAX_LEN,
  getCustomPrompt,
  setCustomPrompt,
  clearCustomPrompt,
  testDeepSeekConnection
} from '../llm/deepseek.js';
import {
  DEFAULT_PRICING,
  getPricing,
  savePricing,
  resetPricing,
  getBudgetConfig,
  saveBudgetConfig,
  summarizeUsage,
  checkDailyBudget,
  clearUsageRecords,
  exportUsageCsv,
  exportUsageJson,
  formatCurrency,
  formatShortTime
} from '../llm/usage.js';

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderMonitorModal(container, state, { onResolveBuyer, onTriggerBuyerNow }) {
  const draw = () => {
    const queueHtml = state.buyerQueue.length > 0
      ? state.buyerQueue.map((ev) => `
          <div class="parch-box alert-box">
            <div class="parch-title">
              <span>🔐 ${esc(ev.title)}</span>
              <span class="parch-sub">Day ${ev.triggeredDay || state.clock.day} ${ev.triggeredTime || ''}</span>
            </div>
            <p class="parch-text">${esc(ev.body)}</p>
            <div class="btn-stack">
              ${ev.choices.map((c) => `<button type="button" class="pixel-btn" data-ev="${esc(ev.instanceId || ev.id)}" data-choice="${esc(c.id)}">${esc(c.label)}</button>`).join('')}
            </div>
          </div>
        `).join('')
      : `<div class="parch-box">
          <div class="parch-title">
            <span>🔐 买家加密信道</span>
            <button type="button" class="pixel-btn pixel-btn-xs" id="btn-pull-buyer">检查新加密讯息</button>
          </div>
          <p class="parch-sub">当前暂无待处理的买家催单/验货消息。可等待时钟推进触发，或手动轮询加密信道。</p>
        </div>`;

    const logsHtml = state.logs.slice(0, 30).map((l) => `
      <div class="memory-item">
        <strong>[Day ${l.day} ${esc(l.time)}] ${esc(l.source)}</strong><br>
        ${esc(l.text)}
      </div>
    `).join('');

    container.innerHTML = `
      ${queueHtml}
      <div class="parch-box">
        <div class="parch-title"><span>📡 监控分屏 · 属下面报 · 设施纪事（信息迷雾）</span></div>
        <div class="btn-stack">${logsHtml || '<p class="parch-sub">暂无记录。</p>'}</div>
      </div>
    `;

    const pullBtn = container.querySelector('#btn-pull-buyer');
    if (pullBtn) {
      pullBtn.addEventListener('click', () => {
        onTriggerBuyerNow();
        draw();
      });
    }

    container.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onResolveBuyer(btn.dataset.ev, btn.dataset.choice);
        draw();
      });
    });
  };

  draw();
}

export function renderCollectionModal(container, state, data, {
  initialTab = 'dungeon',
  initialNpcId = 'jason',
  onRunSettlement,
  onRunTraining,
  onToggleGear,
  onDungeonAction,
  onRefineEssence,
  onExportEssence,
  onBuyUpgrade,
  onUseConsumable,
  onFulfillOrder,
  onUseSkill
}) {
  const dungeonData = data.dungeon;
  let activeTab = initialTab;
  let selectedNpcId = initialNpcId && initialNpcId !== 'justin' && state.npcs[initialNpcId] ? initialNpcId : 'jason';
  let consumableTargetId = selectedNpcId;

  const nonPlayerChars = data.characters.filter((c) => c.id !== 'justin');
  const captives = ['jason', 'ethan', 'dennis', 'nolan'];

  const renderDungeonTab = () => {
    const econ = ensureEconomyState(state, dungeonData);
    const dungeon = ensureDungeonState(state, dungeonData);
    const session = dungeon.sessions[selectedNpcId];
    const npc = state.npcs[selectedNpcId];
    const meta = getSessionStateMeta(session.sessionState, dungeonData);
    const nowMin = getAbsoluteMinutes(state);
    const evaluatedActions = getAvailableDungeonActions(state, data, selectedNpcId);
    const charTabs = nonPlayerChars.map((c) => `
      <button type="button" class="tab-btn ${selectedNpcId === c.id ? 'active' : ''}" data-dung-npc="${c.id}">
        ${esc(c.id === 'leon' ? 'Leon' : c.name.split(' ')[0])}
      </button>
    `).join('');

    const tagsHtml = session.activeTags.length > 0
      ? session.activeTags.map((t) => {
        const rem = Math.max(1, Math.ceil(t.expiresAtMin - nowMin));
        const isOv = t.tag === 'OVERLOADED';
        return `<span class="tag-chip ${isOv ? 'overload' : ''}">${esc(t.label)} · ${rem}m</span>`;
      }).join('')
      : '<span class="parch-sub">无活跃临时标签</span>';

    const statusNotices = [];
    if ((npc.overExtractPenaltyMin || 0) > 0) {
      statusNotices.push(`<span class="tag-chip overload">恢复放缓 · ${Math.ceil(npc.overExtractPenaltyMin)}m</span>`);
    }
    if ((npc.reserve ?? 0) >= 90) {
      statusNotices.push(`<span class="tag-chip overload">积压预警 · 压力↑</span>`);
    }

    const categories = Object.entries(dungeonData?.categories || {})
      .sort((a, b) => (a[1].order || 99) - (b[1].order || 99));

    const groupsHtml = categories.map(([catKey, catInfo]) => {
      const items = evaluatedActions.filter((e) => e.action.category === catKey);
      if (items.length === 0) return '';
      const cards = items.map((item) => {
        const a = item.action;
        const yieldBadge = a.economy?.settleAftercarePool
          ? (item.aftercarePreviewDeciml > 0 ? `结晶收尾约 +${formatMl(item.aftercarePreviewDeciml)}` : '结束会话并解除临时约束')
          : (item.estimatedYieldDeciml > 0 ? `预估 +${formatMl(item.estimatedYieldDeciml)}` : '无直接精华产出');
        const bd = item.yieldBreakdown;
        const bdParts = [];
        if (bd && bd.baseDeciml > 0) {
          bdParts.push(`基${formatMl(bd.baseDeciml, { withUnit: false })}`);
          if (bd.tensionMult !== 1) bdParts.push(`张×${bd.tensionMult}`);
          if (bd.reserveMult !== 1) bdParts.push(`储×${bd.reserveMult}`);
          if (bd.discMult !== 1) bdParts.push(`纪×${bd.discMult}`);
          if (bd.habMult !== 1) bdParts.push(`惯×${bd.habMult}`);
          if (bd.tagMult !== 1) bdParts.push(`签×${bd.tagMult}`);
          if (bd.facilityMult !== 1) bdParts.push(`设×${bd.facilityMult}`);
          if (bd.targetMult !== 1) bdParts.push(`体×${bd.targetMult}`);
        }
        const costParts = [];
        if ((a.costs?.stamina || 0) > 0) costParts.push(`体力-${a.costs.stamina}`);
        else if ((a.costs?.stamina || 0) < 0) costParts.push(`体力+${Math.abs(a.costs.stamina)}`);
        if ((a.costs?.essenceDeciml || 0) > 0) costParts.push(`消耗 ${formatMl(a.costs.essenceDeciml)}`);
        if ((a.costs?.cooldownMin || 0) > 0) costParts.push(`冷却 ${a.costs.cooldownMin}m`);

        const btnCls = a.intensityTier >= 3 ? 'pixel-btn pixel-btn-xs pixel-btn-danger'
          : (a.category === 'AFTERCARE' || a.category === 'REWARD') ? 'pixel-btn pixel-btn-xs pixel-btn-primary'
            : 'pixel-btn pixel-btn-xs';

        return `
          <div class="action-card ${item.enabled ? '' : 'locked'}">
            <div class="action-card-top">
              <strong>${esc(a.displayName)} <span class="parch-sub">T${a.intensityTier}</span></strong>
              <button type="button" class="${btnCls}" data-dung-act="${esc(a.id)}" ${item.enabled ? '' : 'disabled'}>执行</button>
            </div>
            <div class="parch-sub">${esc(a.desc)}</div>
            <div class="action-meta-row">
              <span class="action-yield">${esc(yieldBadge)}</span>
              <span>${esc(costParts.join(' · '))}</span>
              ${a.fadeSettlement ? '<span>· 淡出结算</span>' : ''}
            </div>
            ${bdParts.length > 0 ? `<div class="parch-sub" style="font-size:10px;opacity:0.86;">构成：${esc(bdParts.join(' · '))}${item.isOverExtract && a.category === 'STIMULATION' ? ' · <span style="color:#a3312d;">⚠ 储备见底，强采衰减</span>' : ''}</div>` : ''}
            ${!item.enabled ? `<div class="action-lock">🔒 ${esc(item.lockReasons.join('；'))}</div>` : ''}
          </div>
        `;
      }).join('');

      return `
        <div class="parch-box">
          <div class="parch-title"><span>${esc(catInfo.label)}</span></div>
          <div class="btn-stack">${cards}</div>
        </div>
      `;
    }).join('');

    const staminaPct = Math.round(session.stamina);
    const stressPct = Math.round(session.stress);
    const trustPct = Math.round(session.trust);
    const discPct = Math.round(npc.disciplineTraining ?? 20);
    const tensionPct = Math.round(npc.tension ?? 30);
    const reservePct = Math.round(npc.reserve ?? 50);
    const focusPct = Math.round(npc.focus ?? 85);

    return `
      <div class="char-tab-grid">${charTabs}</div>
      <div class="parch-box">
        <div class="parch-title">
          <span>⛓ ${esc(npc.name)}</span>
          <span class="dungeon-state-pill" style="background:${meta.color}">${esc(meta.label)}</span>
        </div>
        <p class="parch-sub" style="margin:0;">${esc(meta.desc)}</p>
        <div class="kpi-grid">
          <div class="kpi-cell">能量精华储量<strong>${formatMl(econ.essenceDeciml)} / ${formatMl(econ.vesselCapacityDeciml)}</strong></div>
          <div class="kpi-cell">本轮安抚结晶池<strong>${formatMl(session.aftercarePoolDeciml)}</strong></div>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">储备</span>
          <div class="stat-track"><div class="stat-fill" style="width:${reservePct}%;background:${reservePct >= 90 ? '#c4423d' : reservePct >= 60 ? '#d99b38' : reservePct < 20 ? '#8a93a6' : '#58a8c7'}"></div></div>
          <span style="width:30px;text-align:right;">${reservePct}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">体力</span>
          <div class="stat-track"><div class="stat-fill" style="width:${staminaPct}%;background:${staminaPct <= 20 ? '#c4423d' : '#4e9a69'}"></div></div>
          <span style="width:30px;text-align:right;">${staminaPct}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">张力</span>
          <div class="stat-track"><div class="stat-fill" style="width:${tensionPct}%;background:${tensionPct >= 85 ? '#c4423d' : tensionPct >= 60 ? '#d99b38' : '#5d90b8'}"></div></div>
          <span style="width:30px;text-align:right;">${tensionPct}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">压力</span>
          <div class="stat-track"><div class="stat-fill" style="width:${stressPct}%;background:${stressPct >= 80 ? '#c4423d' : '#c98b3e'}"></div></div>
          <span style="width:30px;text-align:right;">${stressPct}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">专注</span>
          <div class="stat-track"><div class="stat-fill" style="width:${focusPct}%;background:${focusPct <= 40 ? '#c4423d' : '#5d9c82'}"></div></div>
          <span style="width:30px;text-align:right;">${focusPct}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">信任</span>
          <div class="stat-track"><div class="stat-fill" style="width:${trustPct}%;background:#6ba6d9"></div></div>
          <span style="width:30px;text-align:right;">${trustPct}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:44px;">纪律</span>
          <div class="stat-track"><div class="stat-fill" style="width:${discPct}%;background:#6b7699"></div></div>
          <span style="width:30px;text-align:right;">${discPct}</span>
        </div>
        <div class="tag-chip-row">${tagsHtml}${statusNotices.join('')}</div>
      </div>
      ${groupsHtml}
    `;
  };

  const renderEconomyTab = () => {
    const econ = ensureEconomyState(state, dungeonData);
    const cfg = getEconomyConfig(dungeonData);
    const capPct = Math.min(100, Math.round((econ.essenceDeciml / Math.max(1, econ.vesselCapacityDeciml)) * 100));

    const targetOptions = nonPlayerChars.map((c) => `
      <option value="${c.id}" ${consumableTargetId === c.id ? 'selected' : ''}>${esc(c.name)}</option>
    `).join('');

    const sourceEntries = Object.entries(econ.sourcesBreakdown || {})
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);
    const sourcesHtml = sourceEntries.length > 0
      ? sourceEntries.map(([k, v]) => `<div class="ledger-row"><span>${esc(k)}</span><span class="led-pos">+${formatMl(v)}</span></div>`).join('')
      : '<p class="parch-sub">暂无来源记录。</p>';

    const sinkEntries = Object.entries(econ.sinksBreakdown || {})
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);
    const sinksHtml = sinkEntries.length > 0
      ? sinkEntries.map(([k, v]) => `<div class="ledger-row"><span>${esc(k)}</span><span class="led-neg">-${formatMl(v)}</span></div>`).join('')
      : '<p class="parch-sub">暂无支出记录。</p>';

    const ordersHtml = (dungeonData?.orders || []).map((ord) => {
      const unit = ord.resource === 'refined' ? cfg.refinedUnitSymbol : cfg.unitSymbol;
      const bal = ord.resource === 'refined' ? econ.refinedDeciml : econ.essenceDeciml;
      const canDo = bal >= ord.costDeciml;
      return `
        <div class="action-card ${canDo ? '' : 'locked'}">
          <div class="action-card-top">
            <strong>${esc(ord.name)}</strong>
            <button type="button" class="pixel-btn pixel-btn-xs pixel-btn-primary" data-order="${esc(ord.id)}" ${canDo ? '' : 'disabled'}>交付 ${formatMl(ord.costDeciml, { unit })}</button>
          </div>
          <div class="parch-sub">${esc(ord.desc)}</div>
        </div>
      `;
    }).join('');

    const skillsHtml = (dungeonData?.skills || []).map((sk) => {
      const unit = sk.resource === 'refined' ? cfg.refinedUnitSymbol : cfg.unitSymbol;
      const bal = sk.resource === 'refined' ? econ.refinedDeciml : econ.essenceDeciml;
      const canDo = bal >= sk.costDeciml;
      return `
        <div class="action-card ${canDo ? '' : 'locked'}">
          <div class="action-card-top">
            <strong>${esc(sk.name)}</strong>
            <button type="button" class="pixel-btn pixel-btn-xs" data-skill="${esc(sk.id)}" ${canDo ? '' : 'disabled'}>耗用 ${formatMl(sk.costDeciml, { unit })}</button>
          </div>
          <div class="parch-sub">${esc(sk.desc)}</div>
        </div>
      `;
    }).join('');

    const consumablesHtml = (dungeonData?.consumables || []).map((cons) => {
      const unit = cons.resource === 'refined' ? cfg.refinedUnitSymbol : cfg.unitSymbol;
      const bal = cons.resource === 'refined' ? econ.refinedDeciml : econ.essenceDeciml;
      const canAfford = bal >= cons.costDeciml;
      return `
        <div class="action-card ${canAfford ? '' : 'locked'}">
          <div class="action-card-top">
            <strong>${esc(cons.name)}</strong>
            <button type="button" class="pixel-btn pixel-btn-xs pixel-btn-primary" data-cons="${esc(cons.id)}" ${canAfford ? '' : 'disabled'}>消耗 ${formatMl(cons.costDeciml, { unit })}</button>
          </div>
          <div class="parch-sub">${esc(cons.desc)}</div>
        </div>
      `;
    }).join('');

    const upgradesHtml = (dungeonData?.upgrades || []).map((u) => {
      const lv = econ.upgrades[u.id] || 1;
      const maxed = lv >= u.maxLevel;
      const { rawCostDeciml, refinedCostDeciml } = getUpgradeCost(u, lv);
      const afford = !maxed && econ.essenceDeciml >= rawCostDeciml && econ.refinedDeciml >= refinedCostDeciml;
      const costText = maxed
        ? '已满级'
        : `${formatMl(rawCostDeciml)}${refinedCostDeciml > 0 ? ` + ${formatMl(refinedCostDeciml, { unit: cfg.refinedUnitSymbol })}` : ''}`;
      return `
        <div class="action-card ${!maxed && !afford ? 'locked' : ''}">
          <div class="action-card-top">
            <strong>${esc(u.name)} · Lv.${lv}/${u.maxLevel}</strong>
            <button type="button" class="pixel-btn pixel-btn-xs" data-upg="${esc(u.id)}" ${afford ? '' : 'disabled'}>${esc(costText)}</button>
          </div>
          <div class="parch-sub">${esc(u.desc)}</div>
        </div>
      `;
    }).join('');

    const ledgerHtml = (econ.ledger || []).slice(0, 20).map((entry) => {
      const unit = entry.resource === 'refined' ? cfg.refinedUnitSymbol : cfg.unitSymbol;
      const isBacklogLoss = entry.source === '积压损耗';
      const pos = entry.deltaDeciml >= 0;
      const amtText = isBacklogLoss
        ? `损 ${formatMl(entry.overflowLossDeciml || 0, { unit })}`
        : `${pos ? '+' : ''}${formatMl(entry.deltaDeciml, { unit })}`;
      return `
        <div class="ledger-row">
          <span><strong>[D${entry.day} ${esc(entry.time)}]</strong> ${esc(entry.reason)}${!isBacklogLoss && entry.overflowLossDeciml > 0 ? ` <em style="color:#9e2d28;">(溢损 ${formatMl(entry.overflowLossDeciml)})</em>` : ''}</span>
          <span class="${isBacklogLoss ? 'led-neg' : pos ? 'led-pos' : 'led-neg'}">${amtText}</span>
        </div>
      `;
    }).join('');

    return `
      <div class="parch-box">
        <div class="parch-title">
          <span>💧 能量精华储液槽（ml）</span>
          <span class="parch-sub">${capPct}% 已占</span>
        </div>
        <div class="essence-tank-track"><div class="essence-tank-fill" style="width:${capPct}%"></div></div>
        <div class="kpi-grid">
          <div class="kpi-cell">基础精华储量<strong>${formatMl(econ.essenceDeciml, { withUnit: false })} / ${formatMl(econ.vesselCapacityDeciml)}</strong></div>
          <div class="kpi-cell">高纯精华（浓缩）<strong>${formatMl(econ.refinedDeciml, { unit: cfg.refinedUnitSymbol })}</strong></div>
          <div class="kpi-cell">累计产出 / 消耗<strong>${formatMl(econ.totalEarnedDeciml)} / ${formatMl(econ.totalSpentDeciml)}</strong></div>
          <div class="kpi-cell">溢损 / 积压损耗<strong>${formatMl(econ.overflowLossDeciml)} / ${formatMl(econ.backlogLossDeciml || 0)}</strong></div>
        </div>
        <div class="btn-row">
          <button type="button" class="pixel-btn pixel-btn-xs" id="btn-refine-1" ${econ.essenceDeciml >= cfg.refineInputDeciml ? '' : 'disabled'}>提纯 1 批（100.0 → 10.0 高纯 ml）</button>
          <button type="button" class="pixel-btn pixel-btn-xs" id="btn-export-10" ${econ.essenceDeciml >= 100 ? '' : 'disabled'}>冷链变现 10.0 ml（+$${(10 * cfg.exportRateUsdPerMl).toLocaleString()}）</button>
          <button type="button" class="pixel-btn pixel-btn-xs" id="btn-export-50" ${econ.essenceDeciml >= 500 ? '' : 'disabled'}>冷链变现 50.0 ml（+$${(50 * cfg.exportRateUsdPerMl).toLocaleString()}）</button>
        </div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>📊 来源构成 / 去向汇总（积累→释放→恢复）</span></div>
        <div class="gear-cols">
          <div>
            <div class="parch-sub"><strong>入账来源</strong></div>
            ${sourcesHtml}
          </div>
          <div>
            <div class="parch-sub"><strong>消耗去向</strong></div>
            ${sinksHtml}
          </div>
        </div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>📦 买家订单与设施技能（ml 去向）</span></div>
        <div class="btn-stack">${ordersHtml}${skillsHtml}</div>
      </div>

      <div class="parch-box">
        <div class="parch-title">
          <span>🧴 后勤消耗品（以 ml 支付）</span>
          <select id="sel-cons-target" style="font-size:11px;padding:2px 4px;border:1.5px solid #2b180d;border-radius:3px;background:#fffaf0;">${targetOptions}</select>
        </div>
        <div class="btn-stack">${consumablesHtml}</div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>🏗 设施扩建与工位升级</span></div>
        <div class="btn-stack">${upgradesHtml}</div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>📜 能量精华原子流水账（最近 20 笔）</span></div>
        <div class="btn-stack">${ledgerHtml || '<p class="parch-sub">暂无流水记录。</p>'}</div>
      </div>
    `;
  };

  const renderLegacyCollectionTab = () => {
    const jason = state.npcs.jason;
    const leon = state.npcs.leon;
    const jRes = getReserveTier(jason.reserve);
    const jTen = getTensionTier(jason.tension);
    const trainingRowsHtml = captives.map((id) => {
      const st = state.npcs[id];
      const phy = Math.round(st.physicalTraining ?? 50);
      const disc = Math.round(st.disciplineTraining ?? 20);
      const disabled = id === 'jason' && st.sedated ? 'disabled' : '';
      return `
        <div class="memory-item">
          <strong>${esc(st.name)}</strong> · 体能/异能 ${phy}（${getTrainingTier(phy)}）｜纪律规程 ${disc}（${getTrainingTier(disc)}）
          <div class="btn-row" style="margin-top:5px;">
            <button type="button" class="pixel-btn pixel-btn-xs" data-train-track="physical" data-train-npc="${id}" data-strict="measured" ${disabled}>体能/异能训</button>
            <button type="button" class="pixel-btn pixel-btn-xs" data-train-track="discipline" data-train-npc="${id}" data-strict="measured" ${disabled}>规程纪律训</button>
            <button type="button" class="pixel-btn pixel-btn-xs pixel-btn-danger" data-train-track="discipline" data-train-npc="${id}" data-strict="strict" ${disabled}>严厉奖惩核查</button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="parch-box">
        <div class="parch-title">
          <span>🧪 样本采集区 · 过程淡出结算</span>
          <span class="parch-sub">已出货 ${state.metrics.deliveriesCompleted} 批</span>
        </div>
        <p class="parch-text">
          Jason 当前状态：${jason.sedated ? 'Day 1 药效深睡中（需等待上午 10:00 苏醒）' : `样本存量「${jRes.label}」· 生理张力「${jTen.label}」· 代谢饥饿「${jason.hunger === 'famished' ? '非常饿' : jason.hunger === 'hungry' ? '喊饿' : '暂饱'}」`}。
          完成采集除资金回款外，也将直接提取能量精华（ml）入主储液槽。
        </p>
        <div class="btn-row">
          <button type="button" class="pixel-btn pixel-btn-primary" id="btn-collect-jason" ${jason.sedated ? 'disabled' : ''}>克制流程采集 Jason（过程淡出）</button>
          <button type="button" class="pixel-btn pixel-btn-danger" id="btn-collect-force" ${jason.sedated ? 'disabled' : ''}>强压采集（顺从↑ / 好感↓）</button>
        </div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>🥊 双轨训练排班（体能/异能 + 纪律规程）</span></div>
        <p class="parch-sub">两条并行训练线记入居民记忆与档案：体能/异能训练维持收容体质与效率，纪律规程训练核查称呼、姿态、等待许可与奖惩记录。</p>
        <div class="btn-stack">${trainingRowsHtml}</div>
      </div>

      <div class="parch-box">
        <div class="parch-title">
          <span>🛡 Leon 装备例行维护</span>
          <span class="parch-sub">主钥归属：墨龙</span>
        </div>
        <p class="parch-text">Leon 按「工作报告 → 墨龙批复 → 采集区限时监控维护 → 复位上锁」流程执行。当前张力：${getTensionTier(leon.tension).label}。</p>
        <div class="btn-row">
          <button type="button" class="pixel-btn" id="btn-leon-maint">批复并执行例行清洁维护（淡出结算）</button>
          <button type="button" class="pixel-btn" id="btn-jason-meal">为 Jason 配送双倍热餐（恢复饥饿）</button>
        </div>
      </div>
    `;
  };

  const renderGearTab = () => {
    const gearListHtml = nonPlayerChars.map((c) => {
      const st = state.npcs[c.id];
      return `
        <div class="parch-box">
          <div class="parch-title"><span>${esc(c.cnName)}</span><span class="parch-sub">张力：${getTensionTier(st.tension).label} · 存量：${getReserveTier(st.reserve).label}</span></div>
          <div class="gear-cols">
            <div>
              <div class="parch-sub"><strong>自有装备</strong></div>
              ${(st.ownGear || []).map((g) => `<div class="parch-sub">• ${esc(g.name)}（${esc(g.status)} / ${esc(g.holder)}）</div>`).join('')}
            </div>
            <div>
              <div class="parch-sub"><strong>设施加装装备</strong></div>
              ${(st.facilityGear || []).map((g) => `<div class="parch-sub">• ${esc(g.name)}（${esc(g.status)} / ${esc(g.holder)}）</div>`).join('')}
            </div>
          </div>
        </div>
      `;
    }).join('');
    return `<div class="parch-title"><span>📦 全员装备台账（自有 / 设施加装）</span></div>${gearListHtml}`;
  };

  const draw = () => {
    const tabBar = `
      <div class="tab-bar">
        <button type="button" class="tab-btn ${activeTab === 'dungeon' ? 'active' : ''}" data-panel-tab="dungeon">⛓ 地牢互动</button>
        <button type="button" class="tab-btn ${activeTab === 'economy' ? 'active' : ''}" data-panel-tab="economy">💧 精华经济</button>
        <button type="button" class="tab-btn ${activeTab === 'collection' ? 'active' : ''}" data-panel-tab="collection">🧪 采集与训练</button>
        <button type="button" class="tab-btn ${activeTab === 'gear' ? 'active' : ''}" data-panel-tab="gear">📦 装备台账</button>
      </div>
    `;
    const body = activeTab === 'dungeon'
      ? renderDungeonTab()
      : activeTab === 'economy'
        ? renderEconomyTab()
        : activeTab === 'collection'
          ? renderLegacyCollectionTab()
          : renderGearTab();

    container.innerHTML = `${tabBar}${body}`;

    container.querySelectorAll('[data-panel-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.panelTab;
        draw();
      });
    });

    container.querySelectorAll('[data-dung-npc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedNpcId = btn.dataset.dungNpc;
        consumableTargetId = selectedNpcId;
        draw();
      });
    });

    container.querySelectorAll('[data-dung-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!onDungeonAction) return;
        const nonce = `${selectedNpcId}_${btn.dataset.dungAct}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const shouldClose = onDungeonAction(selectedNpcId, btn.dataset.dungAct, nonce);
        if (!shouldClose) draw();
      });
    });

    container.querySelector('#sel-cons-target')?.addEventListener('change', (e) => {
      consumableTargetId = e.target.value;
    });
    container.querySelector('#btn-refine-1')?.addEventListener('click', () => {
      onRefineEssence?.(1);
      draw();
    });
    container.querySelector('#btn-export-10')?.addEventListener('click', () => {
      onExportEssence?.(100);
      draw();
    });
    container.querySelector('#btn-export-50')?.addEventListener('click', () => {
      onExportEssence?.(500);
      draw();
    });
    container.querySelectorAll('[data-cons]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onUseConsumable?.(btn.dataset.cons, consumableTargetId);
        draw();
      });
    });
    container.querySelectorAll('[data-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onBuyUpgrade?.(btn.dataset.upg);
        draw();
      });
    });
    container.querySelectorAll('[data-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onFulfillOrder?.(btn.dataset.order);
        draw();
      });
    });
    container.querySelectorAll('[data-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onUseSkill?.(btn.dataset.skill);
        draw();
      });
    });

    container.querySelector('#btn-collect-jason')?.addEventListener('click', () => {
      onRunSettlement('sample_collection', 'jason', 'gentle');
    });
    container.querySelector('#btn-collect-force')?.addEventListener('click', () => {
      onRunSettlement('sample_collection', 'jason', 'coercive');
    });
    container.querySelector('#btn-leon-maint')?.addEventListener('click', () => {
      onRunSettlement('leon_maintenance', 'leon', 'measured');
    });
    container.querySelector('#btn-jason-meal')?.addEventListener('click', () => {
      onToggleGear('feed_jason');
    });
    container.querySelectorAll('[data-train-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onRunTraining) {
          onRunTraining(btn.dataset.trainTrack, btn.dataset.trainNpc, btn.dataset.strict);
        }
      });
    });
  };

  draw();
}

export function renderDossierModal(container, state, data, portraits, { onJumpToNpc }) {
  let selectedId = 'jason';

  const draw = () => {
    const tabs = data.characters.map((c) => `
      <button type="button" class="tab-btn ${selectedId === c.id ? 'active' : ''}" data-char="${c.id}">
        ${c.id === 'justin' ? '墨龙/Justin' : c.name.split(' ')[0]}
      </button>
    `).join('');

    const ch = data.characters.find((c) => c.id === selectedId);
    const st = state.npcs[selectedId];
    const zone = data.zones.find((z) => z.id === st.zone);
    const pKey = ch.id === 'justin' ? (state.currentPersona === 'justin' ? 'justin_surface' : 'justin_molong') : ch.id;

    const stageMolong = getRelationshipStage(st.relMolong);
    const stageJustin = getRelationshipStage(st.relJustin);
    const phy = Math.round(st.physicalTraining ?? 50);
    const disc = Math.round(st.disciplineTraining ?? 20);

    const dualRelHtml = ch.id === 'justin'
      ? `<p class="parch-sub">双面核心（30岁成年男性）：设施内为黑面具墨龙，天使林地上线为科技/IP 律师与天使林武道馆赞助人 Justin。全站绝不出现姓氏。</p>`
      : `
        <div class="stat-bar-row">
          <span style="width:94px;">对墨龙（设施）</span>
          <div class="stat-track"><div class="stat-fill" style="width:${st.relMolong}%;background:${stageMolong.color}"></div></div>
          <span>${stageMolong.name} (${st.relMolong})</span>
        </div>
        ${ch.id === 'jason' ? `
          <div class="stat-bar-row">
            <span style="width:94px;">对 Justin（地上）</span>
            <div class="stat-track"><div class="stat-fill" style="width:${st.relJustin}%;background:${stageJustin.color}"></div></div>
            <span>${stageJustin.name} (${st.relJustin})</span>
          </div>
          <div class="stat-bar-row">
            <span style="width:94px;">串线疑心</span>
            <div class="stat-track"><div class="stat-fill" style="width:${st.suspicion}%;background:#c7554f"></div></div>
            <span>${state.flags.crossLineTriggered ? '已串线并轨' : `${st.suspicion}%`}</span>
          </div>
        ` : ''}
        <div class="stat-bar-row">
          <span style="width:94px;">真心情感线</span>
          <div class="stat-track"><div class="stat-fill" style="width:${st.affection}%;background:#d98c4a"></div></div>
          <span>${st.affection}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:94px;">规训顺从线</span>
          <div class="stat-track"><div class="stat-fill" style="width:${st.obedience}%;background:#6b7699"></div></div>
          <span>${st.obedience}</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:94px;">体能/异能训练</span>
          <div class="stat-track"><div class="stat-fill" style="width:${phy}%;background:#4e9a69"></div></div>
          <span>${phy} (${getTrainingTier(phy)})</span>
        </div>
        <div class="stat-bar-row">
          <span style="width:94px;">纪律规程训练</span>
          <div class="stat-track"><div class="stat-fill" style="width:${disc}%;background:#5c7ca8"></div></div>
          <span>${disc} (${getTrainingTier(disc)})</span>
        </div>
      `;

    const mems = [...(st.memories || [])].reverse().slice(0, 12);

    container.innerHTML = `
      <div class="tab-bar">${tabs}</div>
      <div class="parch-box">
        <div class="dossier-header">
          <img class="pixel-portrait-lg" src="${portraits[pKey]?.neutral || ''}" alt="${esc(ch.name)}">
          <div style="flex:1;min-width:0;">
            <div class="parch-title">
              <span>${esc(ch.cnName)}（${ch.age}岁·成年男性）</span>
              ${ch.id !== 'justin' ? `<button type="button" class="pixel-btn pixel-btn-xs" id="btn-go-npc">去 ${esc(zone?.name || '')}</button>` : ''}
            </div>
            <div class="parch-sub">${esc(ch.role)} · ${ch.heightCm}cm / ${ch.weightKg}kg · ${esc(ch.origin)}</div>
            <div class="parch-sub">当前位置：${esc(zone?.name || st.zone)}（${esc(st.activity)}）</div>
            <div class="parch-sub">生理张力：${getTensionTier(st.tension).label} · 存量定性：${getReserveTier(st.reserve).label}</div>
          </div>
        </div>
        ${dualRelHtml}
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>人物设定与弧光</span></div>
        <p class="parch-text"><strong>外貌：</strong>${esc(ch.appearance)}</p>
        <p class="parch-text"><strong>性格与语风：</strong>${esc(ch.personality)}｜${esc(ch.speechStyle)}</p>
        <p class="parch-text"><strong>心结与弧光：</strong>${esc(ch.coreKnot)} → ${esc(ch.arc)}</p>
        <p class="parch-sub"><strong>偏好：</strong>${esc((ch.likes || []).join('、'))} ｜ <strong>踩雷：</strong>${esc((ch.triggers || []).join('、'))}</p>
      </div>

      <div class="parch-box" id="dossier-rel-section">
        <div class="parch-title"><span>🤝 同伴关系与阶段（亲近 / 负面 / 敬畏）</span></div>
        <div class="btn-stack">
          ${data.characters.filter((o) => o.id !== ch.id && (ch.id === 'joe' || o.id !== 'justin')).map((o) => {
            ensureAutonomyState(state);
            const r = state.npcRelations?.[pairKey(ch.id, o.id)];
            if (!r) return '';
            const peerName = o.id === 'justin' ? '墨龙' : (o.id === 'leon' ? 'Leon' : o.name.split(' ')[0]);
            const unlocks = getUnlockedInteractions(r);
            const latestEv = r.keyEvents?.[0];
            return `
              <div class="rel-stage-card">
                <div class="rel-stage-head">
                  <strong>${esc(peerName)}</strong>
                  <div class="rel-pill-row">
                    <span class="rel-pill bond">亲:${esc(r.bondStage || '陌生')}</span>
                    ${r.conflictStage && r.conflictStage !== '无' ? `<span class="rel-pill conflict">负:${esc(r.conflictStage)}</span>` : ''}
                    ${r.aweStage && r.aweStage !== '无感' ? `<span class="rel-pill awe">畏:${esc(r.aweStage)}</span>` : ''}
                  </div>
                </div>
                <div class="parch-sub" style="margin:0;">信 ${r.trust} · 亲 ${r.closeness} · 畏 ${r.awe} · 敌 ${r.hostility} · 互动 ${r.count || 0} 次</div>
                ${unlocks.length > 0 ? `<div class="rel-unlock-row">${unlocks.map((u) => `<span class="rel-unlock-chip">🔓 ${esc(u.label)}</span>`).join('')}</div>` : '<div class="parch-sub" style="margin:0;font-size:10px;">暂未解锁特殊互动</div>'}
                ${latestEv ? `<div class="rel-key-ev">[Day ${latestEv.day} ${esc(latestEv.time)}] ${esc(latestEv.summary)}</div>` : ''}
              </div>
            `;
          }).join('') || '<p class="parch-sub">暂无同伴记录。</p>'}
        </div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>🧠 记忆流（共 ${st.memories.length} 条）</span></div>
        ${mems.map((m) => `<div class="memory-item"><strong>[Day ${m.day} ${esc(m.time)}]</strong> ${esc(m.text)}</div>`).join('') || '<p class="parch-sub">暂无记忆。</p>'}
      </div>
    `;

    container.querySelectorAll('[data-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedId = btn.dataset.char;
        draw();
      });
    });

    container.querySelector('#btn-go-npc')?.addEventListener('click', () => {
      onJumpToNpc(selectedId);
    });
  };

  draw();
}

export function renderSettingsModal(container, state, {
  slots = [],
  storageStatus = { usingFallback: false, notice: '' },
  onSavedKey,
  onClearedKey,
  onSavedPrompt,
  onSaveAutonomy,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onExportSave,
  onImportSave,
  onResetAll,
  onRunAwayTest,
  onEndDayNow
}) {
  const auto = ensureAutonomyState(state);
  let currentSlots = slots;
  let currentStorage = storageStatus;
  let testMsg = '';
  let testKind = '';
  let importErr = '';

  const renderSlotCardHtml = (slot) => {
    const isAuto = slot.isAuto;
    const cls = `save-slot-card ${isAuto ? 'is-auto' : ''} ${slot.exists ? '' : 'is-empty'}`;
    const badge = isAuto
      ? '<span class="save-slot-pill auto">每 8s 自动</span>'
      : slot.exists
        ? '<span class="save-slot-pill">已保存</span>'
        : '<span class="save-slot-pill empty">空槽位</span>';

    const metaHtml = slot.exists && slot.meta
      ? `
        <div class="save-slot-meta">
          <span>进度：<strong>Day ${slot.meta.day} ${esc(slot.meta.clockText)}</strong></span>
          <span>身份：<strong>${esc(slot.meta.personaLabel)}</strong></span>
          <span>资金：<strong>$${Number(slot.meta.funds || 0).toLocaleString()}</strong></span>
          <span>精华：<strong>${esc(slot.meta.essenceMl)}</strong></span>
          <span class="meta-full">区域：${esc(slot.meta.zoneName)}</span>
          <span class="meta-full">保存时间：${esc(slot.meta.savedAtText)}</span>
        </div>
      `
      : '<p class="parch-sub" style="margin:0;">当前为空槽位，可点击保存写入当前进度。</p>';

    const actionsHtml = isAuto
      ? `<button type="button" class="pixel-btn pixel-btn-xs pixel-btn-primary" data-slot-load="${esc(slot.key)}" ${slot.exists ? '' : 'disabled'}>读取</button>`
      : `
        <button type="button" class="pixel-btn pixel-btn-xs pixel-btn-primary" data-slot-save="${esc(slot.key)}">${slot.exists ? '覆盖保存' : '保存'}</button>
        <button type="button" class="pixel-btn pixel-btn-xs" data-slot-load="${esc(slot.key)}" ${slot.exists ? '' : 'disabled'}>读取</button>
        <button type="button" class="pixel-btn pixel-btn-xs pixel-btn-danger" data-slot-del="${esc(slot.key)}" ${slot.exists ? '' : 'disabled'}>删除</button>
      `;

    return `
      <div class="${cls}" data-slot-card="${esc(slot.key)}">
        <div class="save-slot-head">
          <strong>${esc(slot.label)}</strong>
          ${badge}
        </div>
        ${metaHtml}
        <div class="btn-row">${actionsHtml}</div>
      </div>
    `;
  };

  const draw = () => {
    const currentKey = getApiKey();
    const masked = maskApiKey(currentKey);
    const currentModel = getModel();
    const currentPrompt = getCustomPrompt();
    const modelOptions = ['deepseek-flash', 'deepseek-v4-pro', 'deepseek-chat', 'deepseek-reasoner'];
    if (currentModel && !modelOptions.includes(currentModel)) {
      modelOptions.unshift(currentModel);
    }

    const pricing = getPricing();
    const budgetCfg = getBudgetConfig();
    const usage = summarizeUsage(null, pricing);
    const budgetState = checkDailyBudget({ pricing, budgetConfig: budgetCfg });
    const maxDayTokens = Math.max(1, ...usage.last7Days.map((d) => d.totalTokens));

    const budgetBannerHtml = budgetState.exceeded
      ? `<div class="status-banner err">🚨 今日估算费用 ${esc(formatCurrency(budgetState.todayCost, pricing.currency))} 已超预算 ${esc(formatCurrency(budgetState.budget, pricing.currency))}${budgetCfg.autoFallbackOnBudget ? '（自主互动/寻人已自动切换本地模板）' : ''}</div>`
      : (budgetCfg.dailyBudget > 0 ? `<div class="parch-sub" style="margin:0;">每日预算上限：<strong>${esc(formatCurrency(budgetCfg.dailyBudget, pricing.currency))}</strong>（当前 ${esc(formatCurrency(budgetState.todayCost, pricing.currency))}）</div>` : '');

    const chartHtml = usage.last7Days.map((d) => {
      const pct = d.totalTokens > 0 ? Math.max(8, Math.round((d.totalTokens / maxDayTokens) * 100)) : 0;
      const shortTok = d.totalTokens >= 1000 ? `${(d.totalTokens / 1000).toFixed(1)}k` : String(d.totalTokens);
      return `
        <div class="usage-bar-col" title="${esc(d.dateKey)}: ${d.calls} 次 / ${d.totalTokens} tokens / ${formatCurrency(d.cost, pricing.currency)}">
          <span class="usage-bar-val">${esc(d.totalTokens > 0 ? shortTok : '0')}</span>
          <div class="usage-bar-track"><div class="usage-bar-fill" style="height:${pct}%"></div></div>
          <span class="usage-bar-label">${esc(d.label)}</span>
        </div>
      `;
    }).join('');

    const purposeRowsHtml = usage.byPurpose.length > 0
      ? usage.byPurpose.map((g) => `<div class="ledger-row"><span><strong>${esc(g.label)}</strong> · ${g.calls}次 / ${g.totalTokens.toLocaleString()} tok</span><span class="led-neg">${esc(formatCurrency(g.cost, pricing.currency))}</span></div>`).join('')
      : '<p class="parch-sub" style="margin:0;">暂无调用记录。</p>';

    const modelRowsHtml = usage.byModel.length > 0
      ? usage.byModel.map((g) => `<div class="ledger-row"><span><strong>${esc(g.label)}</strong> · ${g.calls}次 / ${g.totalTokens.toLocaleString()} tok</span><span class="led-neg">${esc(formatCurrency(g.cost, pricing.currency))}</span></div>`).join('')
      : '<p class="parch-sub" style="margin:0;">暂无模型记录。</p>';

    const recentLogsHtml = usage.recent.length > 0
      ? usage.recent.map((r) => {
          const cacheStr = typeof r.cacheHitTokens === 'number' || typeof r.cacheMissTokens === 'number'
            ? ` · 缓中:${r.cacheHitTokens ?? 0}/未中:${r.cacheMissTokens ?? 0}`
            : '';
          const tag = r.estimated
            ? '<span class="usage-est-pill">估算</span>'
            : '<span class="usage-exact-pill">接口</span>';
          return `
            <div class="usage-log-item">
              <div class="usage-log-top">
                <span><strong>${esc(r.purposeLabel)}</strong> · ${esc(r.model)} ${tag}</span>
                <span style="font-family:ui-monospace,Menlo,monospace;font-weight:800;color:#9e2d28;">${esc(formatCurrency(r.cost, pricing.currency))}</span>
              </div>
              <div class="parch-sub" style="margin:0;font-size:10px;">${esc(formatShortTime(r.timestamp))} · 入 ${r.promptTokens} / 出 ${r.completionTokens} / 总 ${r.totalTokens}${esc(cacheStr)}</div>
            </div>
          `;
        }).join('')
      : '<p class="parch-sub" style="margin:0;">尚无 API 调用明细。</p>';

    const fallbackHtml = currentStorage?.usingFallback
      ? `<div class="status-banner warn">⚠ ${esc(currentStorage.notice || 'IndexedDB 不可用，已回落到 localStorage 存储。')}</div>`
      : '';

    const slotsHtml = currentSlots.length > 0
      ? currentSlots.map(renderSlotCardHtml).join('')
      : '<p class="parch-sub">正在读取槽位信息…</p>';

    container.innerHTML = `
      <div class="parch-box">
        <div class="parch-title"><span>🔑 DeepSeek 连接设置（设备级 · 不进存档）</span></div>
        <p class="parch-sub">Key 与自定义 Prompt 仅存本机 localStorage；刷新页面、清空存档、导入存档均不会丢失，导出存档 JSON 默认不含 Key 和 Prompt。</p>
        <div class="key-status-bar ${masked ? 'saved' : ''}">
          <span>${masked ? `已保存：<code>${esc(masked)}</code>（仅露末 4 位）` : '当前未保存 API Key'}</span>
          ${masked ? '<button type="button" class="pixel-btn pixel-btn-xs pixel-btn-danger" id="btn-clear-ds">清除 Key</button>' : ''}
        </div>
        <div class="field-group">
          <label for="inp-ds-key">${masked ? '更新 API Key（留空则保留当前 Key）' : '输入 DeepSeek API Key'}</label>
          <input id="inp-ds-key" type="password" value="" placeholder="${masked ? '输入新 Key 覆盖，留空不改' : 'sk-...'}" autocomplete="off">
        </div>
        <div class="field-group">
          <label for="sel-ds-model">模型选择（默认 ${DEFAULT_MODEL}）</label>
          <select id="sel-ds-model" style="width:100%;padding:6px;border:2px solid #2b180d;border-radius:4px;background:#fffdf6;font-size:13px;">
            ${modelOptions.map((m) => `<option value="${esc(m)}" ${currentModel === m ? 'selected' : ''}>${esc(m)}${m === DEFAULT_MODEL ? '（默认推荐）' : ''}</option>`).join('')}
          </select>
        </div>
        <div class="btn-row">
          <button type="button" class="pixel-btn pixel-btn-primary" id="btn-save-ds">保存 Key 与模型</button>
          <button type="button" class="pixel-btn" id="btn-test-ds">测试连接</button>
          <button type="button" class="pixel-btn" id="btn-toggle-key-vis">显示/隐藏</button>
        </div>
        ${testMsg ? `<div id="ds-test-status" class="status-banner ${esc(testKind)}">${esc(testMsg)}</div>` : '<div id="ds-test-status" class="hidden"></div>'}
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>✍ 自定义 Prompt（设备级 · 不进存档）</span></div>
        <p class="parch-sub">追加到 NPC 对话、NPC 自主互动与每日反思的 system prompt 末尾；优先级低于人物设定、双身份隔离与硬规则（成年男性、无女性/未成年、无烟草等不可覆盖）。</p>
        <textarea id="inp-custom-prompt" class="prompt-textarea" rows="4" maxlength="${CUSTOM_PROMPT_MAX_LEN}" placeholder="默认为空。可填写额外文风偏好，例如：对白更冷峻克制，多写微表情与停顿。">${esc(currentPrompt)}</textarea>
        <div class="prompt-counter-row">
          <span>留空即默认无附加指令</span>
          <span id="custom-prompt-count">${currentPrompt.length} / ${CUSTOM_PROMPT_MAX_LEN} 字</span>
        </div>
        <div class="btn-row">
          <button type="button" class="pixel-btn pixel-btn-primary" id="btn-save-prompt">保存 Prompt</button>
          <button type="button" class="pixel-btn" id="btn-clear-prompt">清空</button>
          <button type="button" class="pixel-btn" id="btn-reset-prompt">恢复默认</button>
        </div>
      </div>

      <div class="parch-box" id="settings-save-section">
        <div class="parch-title"><span>💾 存档槽位与导入导出（自动 + 3 手动槽）</span></div>
        ${fallbackHtml}
        <p class="parch-sub">读取手动槽或导入 JSON 前会自动把当前进度备份到「自动存档」防手滑；自动存档仅可读取，不可手动覆盖。</p>
        <div class="save-slot-grid">${slotsHtml}</div>
        <div class="btn-row" style="margin-top:4px;">
          <button type="button" class="pixel-btn" id="btn-export-json">导出存档 JSON</button>
          <button type="button" class="pixel-btn" id="btn-import-json">导入存档 JSON</button>
          <input id="file-import-json" type="file" accept="application/json,.json" class="hidden">
          <button type="button" class="pixel-btn pixel-btn-danger" id="btn-reset-save">清空当前进度重开</button>
        </div>
        ${importErr ? `<div id="save-import-error" class="status-banner err">${esc(importErr)}</div>` : ''}
      </div>

      <div class="parch-box" id="settings-autonomy-section">
        <div class="parch-title"><span>🤖 NPC 自主互动与主动寻人控制</span></div>
        <p class="parch-sub">混合版 Generative Agents：四维关系 + 阶段/关键事件 + 记忆反思 + 主动寻人（遵守囚犯隔离、冷却与每日 API 上限；无 Key 自动模板兜底）。</p>
        <div class="field-group">
          <label for="sel-auto-freq">同区偶遇互动频率</label>
          <select id="sel-auto-freq" style="width:100%;padding:6px;border:2px solid #2b180d;border-radius:4px;background:#fffdf6;font-size:13px;">
            <option value="off" ${auto.frequency === 'off' ? 'selected' : ''}>关闭（暂停 NPC 同区偶遇）</option>
            <option value="low" ${auto.frequency === 'low' ? 'selected' : ''}>低（约每 120 游戏分钟 1 次）</option>
            <option value="medium" ${auto.frequency === 'medium' ? 'selected' : ''}>中（约每 75 游戏分钟 1 次，推荐）</option>
            <option value="high" ${auto.frequency === 'high' ? 'selected' : ''}>高（约每 40 游戏分钟 1 次）</option>
          </select>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin:4px 0 6px;cursor:pointer;">
          <input id="chk-seek-enabled" type="checkbox" ${auto.seekEnabled ? 'checked' : ''}>
          <span><strong>启用 NPC 主动寻人</strong>（按动机寻路接近目标发起交谈）</span>
        </label>
        <div class="field-group">
          <label for="sel-seek-freq">主动寻人频率</label>
          <select id="sel-seek-freq" style="width:100%;padding:6px;border:2px solid #2b180d;border-radius:4px;background:#fffdf6;font-size:13px;">
            <option value="off" ${auto.seekFrequency === 'off' ? 'selected' : ''}>关闭</option>
            <option value="low" ${auto.seekFrequency === 'low' ? 'selected' : ''}>低（约每 130 游戏分钟 1 次）</option>
            <option value="medium" ${auto.seekFrequency === 'medium' ? 'selected' : ''}>中（约每 80 游戏分钟 1 次，推荐）</option>
            <option value="high" ${auto.seekFrequency === 'high' ? 'selected' : ''}>高（约每 45 游戏分钟 1 次）</option>
          </select>
        </div>
        <div class="field-group">
          <label for="inp-auto-limit">每日 API 调用上限（今日已用 ${auto.apiCallsToday} / ${auto.dailyApiLimit} 次）</label>
          <input id="inp-auto-limit" type="number" min="0" max="60" value="${auto.dailyApiLimit}">
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin:6px 0 8px;cursor:pointer;">
          <input id="chk-auto-offscreen" type="checkbox" ${auto.offscreenSummaryOnly ? 'checked' : ''}>
          <span>玩家不在场时仅做本地摘要（不调 API，节省 Token）</span>
        </label>
        <div class="kpi-grid" style="margin-bottom:8px;">
          <div class="kpi-cell">累计互动 / 本地兜底<strong>${auto.totalInteractions} / ${auto.fallbackCount} 次</strong></div>
          <div class="kpi-cell">主动寻人（进行/累计）<strong>${Object.keys(auto.activeSeeks || {}).length} / ${auto.totalSeeks || 0} 次</strong></div>
          <div class="kpi-cell" style="grid-column:1 / -1;">最近记录<strong>${esc(auto.lastInteractionSummary || '暂无')}</strong></div>
        </div>
        <div class="btn-row">
          <button type="button" class="pixel-btn pixel-btn-primary" id="btn-save-autonomy">保存自主互动与寻人设置</button>
        </div>
      </div>

      <div class="parch-box" id="settings-usage-section">
        <div class="parch-title">
          <span>📊 Token 用量与费用统计</span>
          <span class="save-slot-pill">${esc(pricing.currency)} · 估算</span>
        </div>
        <p class="parch-sub">仅存本机 localStorage（独立于存档，清档不清统计，不含 API Key）。未返回 usage 的请求用字符数粗估并标「估算」；改价后历史费用按新价重算。</p>
        ${budgetBannerHtml}
        <div class="kpi-grid">
          <div class="kpi-cell">今日调用 / 估算费用<strong>${usage.today.calls} 次 / ${esc(formatCurrency(usage.today.cost, pricing.currency))}</strong></div>
          <div class="kpi-cell">今日 Tokens (入/出/总)<strong>${usage.today.promptTokens}/${usage.today.completionTokens}/${usage.today.totalTokens}</strong></div>
          <div class="kpi-cell">累计调用 / 估算费用<strong>${usage.total.calls} 次 / ${esc(formatCurrency(usage.total.cost, pricing.currency))}</strong></div>
          <div class="kpi-cell">累计 Tokens (入/出/总)<strong>${usage.total.promptTokens}/${usage.total.completionTokens}/${usage.total.totalTokens}</strong></div>
        </div>
        ${(usage.total.cacheHitTokens > 0 || usage.total.cacheMissTokens > 0) ? `<div class="parch-sub" style="margin:0;">累计缓存：命中 <strong>${usage.total.cacheHitTokens.toLocaleString()}</strong> / 未命中 <strong>${usage.total.cacheMissTokens.toLocaleString()}</strong> tokens</div>` : ''}

        <div class="parch-sub" style="margin:2px 0 0;"><strong>最近 7 天每日 Tokens</strong></div>
        <div class="usage-chart">${chartHtml}</div>

        <div class="parch-sub" style="margin:2px 0 0;"><strong>按用途分组</strong></div>
        <div class="btn-stack">${purposeRowsHtml}</div>

        <div class="parch-sub" style="margin:2px 0 0;"><strong>按模型分组</strong></div>
        <div class="btn-stack">${modelRowsHtml}</div>

        <div class="parch-sub" style="margin:2px 0 0;"><strong>单价表（每百万 tokens · 价格日期 ${esc(pricing.priceDate)}）</strong></div>
        <div class="parch-sub" style="margin:0;font-size:10px;">${esc(pricing.priceNote)}</div>
        <div class="price-grid">
          <div>
            <label for="sel-price-curr">币种</label>
            <select id="sel-price-curr">
              <option value="USD" ${pricing.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
              <option value="CNY" ${pricing.currency === 'CNY' ? 'selected' : ''}>CNY (¥)</option>
            </select>
          </div>
          <div>
            <label for="inp-price-hit">输入（缓存命中）/ 1M</label>
            <input id="inp-price-hit" type="number" step="0.001" min="0" value="${pricing.cacheHitInput}">
          </div>
          <div>
            <label for="inp-price-miss">输入（缓存未命中）/ 1M</label>
            <input id="inp-price-miss" type="number" step="0.001" min="0" value="${pricing.cacheMissInput}">
          </div>
          <div>
            <label for="inp-price-out">输出 / 1M</label>
            <input id="inp-price-out" type="number" step="0.001" min="0" value="${pricing.output}">
          </div>
          <div style="grid-column:1 / -1;">
            <label for="inp-daily-budget">每日费用预算上限（0 关闭提醒）</label>
            <input id="inp-daily-budget" type="number" step="0.01" min="0" value="${budgetCfg.dailyBudget}">
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:11.5px;margin:2px 0;cursor:pointer;">
          <input id="chk-budget-fallback" type="checkbox" ${budgetCfg.autoFallbackOnBudget ? 'checked' : ''}>
          <span>超预算后，自主互动与主动寻人自动切换本地模板</span>
        </label>
        <div class="btn-row">
          <button type="button" class="pixel-btn pixel-btn-primary" id="btn-save-pricing">保存单价与预算</button>
          <button type="button" class="pixel-btn" id="btn-reset-pricing">恢复官方默认价</button>
        </div>

        <div class="btn-row" style="margin-top:2px;">
          <button type="button" class="pixel-btn" id="btn-export-usage-csv">导出 CSV</button>
          <button type="button" class="pixel-btn" id="btn-export-usage-json">导出 JSON</button>
          <button type="button" class="pixel-btn pixel-btn-danger" id="btn-clear-usage">清空统计</button>
        </div>

        <div class="parch-sub" style="margin:2px 0 0;"><strong>最近 20 条调用明细</strong>（共 ${usage.total.calls} 条）</div>
        <div class="usage-log-list">${recentLogsHtml}</div>
      </div>

      <div class="parch-box">
        <div class="parch-title"><span>⏩ 节拍与测试快捷操作</span></div>
        <div class="btn-row">
          <button type="button" class="pixel-btn" id="btn-end-day">结束本日并触发批量反思</button>
          <button type="button" class="pixel-btn" id="btn-away-summary">生成「你不在时发生了什么」补叙</button>
        </div>
      </div>
    `;

    // Bind DeepSeek Key / Model
    const keyInput = container.querySelector('#inp-ds-key');
    const modelSel = container.querySelector('#sel-ds-model');

    container.querySelector('#btn-toggle-key-vis')?.addEventListener('click', () => {
      keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
    });

    container.querySelector('#btn-save-ds')?.addEventListener('click', () => {
      const typed = keyInput.value.trim();
      if (typed) setApiKey(typed);
      setModel(modelSel.value || DEFAULT_MODEL);
      testMsg = '';
      testKind = '';
      onSavedKey?.({ updatedKey: Boolean(typed), hasKey: Boolean(getApiKey()), model: getModel() });
      draw();
    });

    container.querySelector('#btn-clear-ds')?.addEventListener('click', () => {
      if (!confirm('确定清除本机保存的 DeepSeek API Key 吗？（不会影响游戏存档）')) return;
      clearApiKey();
      testMsg = '已清除本机 API Key。';
      testKind = 'warn';
      onClearedKey?.();
      draw();
    });

    container.querySelector('#btn-test-ds')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const typed = keyInput.value.trim();
      const candidateKey = typed || getApiKey();
      const candidateModel = modelSel.value || getModel();
      btn.disabled = true;
      btn.textContent = '测试中…';
      testMsg = '正在发送最小连接测试请求…';
      testKind = '';
      const statusEl = container.querySelector('#ds-test-status');
      if (statusEl) {
        statusEl.className = 'status-banner';
        statusEl.textContent = testMsg;
      }
      const res = await testDeepSeekConnection({ apiKey: candidateKey, model: candidateModel });
      testMsg = res.ok ? `✓ ${res.message}` : `✗ ${res.error}`;
      testKind = res.ok ? 'ok' : 'err';
      draw();
    });

    // Bind Custom Prompt
    const promptInput = container.querySelector('#inp-custom-prompt');
    const countEl = container.querySelector('#custom-prompt-count');
    promptInput?.addEventListener('input', () => {
      if (countEl) countEl.textContent = `${promptInput.value.length} / ${CUSTOM_PROMPT_MAX_LEN} 字`;
    });

    container.querySelector('#btn-save-prompt')?.addEventListener('click', () => {
      const saved = setCustomPrompt(promptInput.value);
      onSavedPrompt?.(saved);
      draw();
    });

    container.querySelector('#btn-clear-prompt')?.addEventListener('click', () => {
      clearCustomPrompt();
      onSavedPrompt?.('');
      draw();
    });

    container.querySelector('#btn-reset-prompt')?.addEventListener('click', () => {
      clearCustomPrompt();
      onSavedPrompt?.('');
      draw();
    });

    // Bind Save Slots
    container.querySelectorAll('[data-slot-save]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const slotKey = btn.dataset.slotSave;
        const existing = currentSlots.find((s) => s.key === slotKey);
        if (existing?.exists && !confirm(`确定覆盖「${existing.label}」（Day ${existing.meta?.day} ${existing.meta?.clockText}）吗？`)) {
          return;
        }
        const res = await onSaveSlot?.(slotKey);
        if (res?.slots) currentSlots = res.slots;
        if (res?.storageStatus) currentStorage = res.storageStatus;
        draw();
      });
    });

    container.querySelectorAll('[data-slot-load]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const slotKey = btn.dataset.slotLoad;
        const existing = currentSlots.find((s) => s.key === slotKey);
        if (!existing?.exists) return;
        const msg = existing.isAuto
          ? `确定读取「自动存档」（Day ${existing.meta?.day} ${existing.meta?.clockText}）吗？当前未保存改动将被替换。`
          : `确定读取「${existing.label}」（Day ${existing.meta?.day} ${existing.meta?.clockText}）吗？读取前会把当前进度自动备份至「自动存档」。`;
        if (!confirm(msg)) return;
        await onLoadSlot?.(slotKey);
      });
    });

    container.querySelectorAll('[data-slot-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const slotKey = btn.dataset.slotDel;
        const existing = currentSlots.find((s) => s.key === slotKey);
        if (!existing?.exists) return;
        if (!confirm(`确定删除「${existing.label}」（Day ${existing.meta?.day} ${existing.meta?.clockText}）吗？删除后无法恢复。`)) {
          return;
        }
        const res = await onDeleteSlot?.(slotKey);
        if (res?.slots) currentSlots = res.slots;
        if (res?.storageStatus) currentStorage = res.storageStatus;
        draw();
      });
    });

    // Bind JSON export/import/reset
    container.querySelector('#btn-export-json')?.addEventListener('click', () => {
      const payload = exportSavePayload(state);
      onExportSave?.(payload);
    });

    const fileInput = container.querySelector('#file-import-json');
    container.querySelector('#btn-import-json')?.addEventListener('click', () => fileInput.click());
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      importErr = '';
      try {
        const text = await file.text();
        let rawJson;
        try {
          rawJson = JSON.parse(text);
        } catch {
          throw new Error('JSON 解析失败：文件损坏或不是有效的 JSON 格式。');
        }
        const parsed = validateImportedSave(rawJson);
        await onImportSave?.(parsed);
      } catch (err) {
        importErr = `导入被拒绝：${err.message}`;
        draw();
      }
    });

    container.querySelector('#btn-reset-save')?.addEventListener('click', () => {
      if (confirm('确定清空当前进度并从 Day 1 重新开始吗？（手动槽位 1~3、API Key 与自定义 Prompt 会保留）')) {
        onResetAll?.();
      }
    });

    // Bind Autonomy
    container.querySelector('#btn-save-autonomy')?.addEventListener('click', () => {
      const frequency = container.querySelector('#sel-auto-freq').value;
      const seekEnabled = container.querySelector('#chk-seek-enabled').checked;
      const seekFrequency = container.querySelector('#sel-seek-freq').value;
      const rawLimit = Number(container.querySelector('#inp-auto-limit').value);
      const dailyApiLimit = Number.isFinite(rawLimit) ? Math.max(0, Math.min(60, Math.round(rawLimit))) : 12;
      const offscreenSummaryOnly = container.querySelector('#chk-auto-offscreen').checked;
      auto.frequency = frequency;
      auto.seekEnabled = seekEnabled;
      auto.seekFrequency = seekFrequency;
      auto.dailyApiLimit = dailyApiLimit;
      auto.offscreenSummaryOnly = offscreenSummaryOnly;
      onSaveAutonomy?.({ frequency, seekEnabled, seekFrequency, dailyApiLimit, offscreenSummaryOnly });
    });

    container.querySelector('#btn-save-pricing')?.addEventListener('click', () => {
      const nextPricing = {
        currency: container.querySelector('#sel-price-curr').value,
        cacheHitInput: container.querySelector('#inp-price-hit').value,
        cacheMissInput: container.querySelector('#inp-price-miss').value,
        output: container.querySelector('#inp-price-out').value,
        priceDate: DEFAULT_PRICING.priceDate,
        priceNote: DEFAULT_PRICING.priceNote
      };
      savePricing(nextPricing);
      saveBudgetConfig({
        dailyBudget: container.querySelector('#inp-daily-budget').value,
        autoFallbackOnBudget: container.querySelector('#chk-budget-fallback').checked
      });
      draw();
    });

    container.querySelector('#btn-reset-pricing')?.addEventListener('click', () => {
      resetPricing();
      draw();
    });

    const downloadBlob = (content, filename, mime) => {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };

    container.querySelector('#btn-export-usage-csv')?.addEventListener('click', () => {
      downloadBlob(exportUsageCsv(), `unknown-coordinates-usage-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    });

    container.querySelector('#btn-export-usage-json')?.addEventListener('click', () => {
      downloadBlob(exportUsageJson(), `unknown-coordinates-usage-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    });

    container.querySelector('#btn-clear-usage')?.addEventListener('click', () => {
      if (!confirm('确定清空本机所有 Token 用量调用记录吗？（不会影响游戏存档、API Key、自定义 Prompt 或单价表）')) return;
      clearUsageRecords();
      draw();
    });

    container.querySelector('#btn-end-day')?.addEventListener('click', () => onEndDayNow?.());
    container.querySelector('#btn-away-summary')?.addEventListener('click', () => onRunAwayTest?.());
  };

  draw();

  return {
    updateSlots(nextSlots, nextStorage) {
      currentSlots = nextSlots;
      if (nextStorage) currentStorage = nextStorage;
      draw();
    }
  };
}

export function renderWelcomeModal(container, { onSaveAndEnter, onEnterWithoutKey }) {
  container.innerHTML = `
    <div class="parch-box">
      <div class="parch-title"><span>🐉 欢迎来到《坐标不明》秘密设施 AI 小镇</span></div>
      <p class="parch-text">
        一座位于未知地点的无窗秘密设施里住着 9 名成年男性居民；另一端是天使林的日常街道与天使林武道馆。点地板移动 Justin，点居民即可开启流式对话，点底栏切换区域地图、监控加密信道与样本采集。
      </p>
      <p class="parch-sub">填入你自己的 DeepSeek API Key 即可浏览器直连对话（模型默认 <code>deepseek-flash</code>，Key 只存本机 localStorage，绝不上传其他服务器）。</p>
      <div class="field-group">
        <label for="welcome-ds-key">DeepSeek API Key</label>
        <input id="welcome-ds-key" type="password" placeholder="sk-..." autocomplete="off">
      </div>
      <div class="btn-row">
        <button type="button" class="pixel-btn pixel-btn-primary" id="btn-welcome-go">保存 Key 并进入小镇</button>
        <button type="button" class="pixel-btn" id="btn-welcome-skip">先逛小镇（稍后填 Key）</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-welcome-go').addEventListener('click', () => {
    const key = container.querySelector('#welcome-ds-key').value.trim();
    if (key) setApiKey(key);
    onSaveAndEnter(Boolean(key));
  });
  container.querySelector('#btn-welcome-skip').addEventListener('click', () => onEnterWithoutKey());
}
