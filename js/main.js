// Main application orchestrator: boots data, pixel renderer, simulation loop, PWA SW, idle/background pause, and UI controllers

import { TownRenderer } from './art/renderer.js';
import { buildPortraits } from './art/portraits.js';
import { createInitialState, formatClock, validateImportedSave } from './sim/state.js';
import {
  stepSimulation,
  findNearestWalkable,
  resolveBuyerChoice,
  triggerNextBuyerEvent,
  advanceClockByMinutes
} from './sim/simulation.js';
import { runSystemSettlement, runTrainingSession, getTensionTier } from './sim/settlement.js';
import { ensureDungeonState, executeDungeonAction, useDungeonConsumable } from './sim/dungeon.js';
import {
  refineEssence,
  exportEssenceForFunds,
  purchaseDungeonUpgrade,
  fulfillEssenceOrder,
  spendEssenceSkill,
  formatMl
} from './sim/economy.js';
import {
  ensureAutonomyState,
  canCallAutonomyApi,
  generateFallbackInteraction,
  applyInteractionOutcome,
  getNpcRelation,
  describeRelationTone
} from './sim/npc_autonomy.js';
import { addMemory, retrieveMemories, runFallbackDailyReflection } from './sim/memory.js';
import {
  AUTOSAVE_KEY,
  loadGameState,
  saveGameState,
  clearGameState,
  saveSlot,
  saveManualSlot,
  loadSlot,
  deleteManualSlot,
  listSaveSlots,
  getStorageStatus
} from './storage/db.js';
import { getApiKey, completeDeepSeek, getModel } from './llm/deepseek.js';
import { setUsageListener, markBudgetWarned, shouldAutoFallbackForBudget, formatCurrency } from './llm/usage.js';
import { buildNpcInteractionMessages, buildDailyReflectionMessages, buildAwaySummaryMessages } from './llm/prompts.js';
import { renderHud, showToast } from './ui/hud.js';
import { renderZoneMapModal } from './ui/mapview.js';
import { DialogueController } from './ui/dialogue.js';
import {
  renderMonitorModal,
  renderCollectionModal,
  renderDossierModal,
  renderSettingsModal,
  renderWelcomeModal
} from './ui/modals.js';

const IDLE_PAUSE_MS = 90_000;
const AWAY_SUMMARY_MIN_MS = 5 * 60_000;

class UnknownCoordinatesApp {
  constructor() {
    this.data = null;
    this.state = null;
    this.portraits = null;
    this.renderer = null;
    this.dialogue = null;
    this.lastFrameTime = performance.now();
    this.lastActivityTime = Date.now();
    this.autosaveAcc = 0;
    this.hudAcc = 0;
    this.dpadDir = null;
    this.pendingAftermathNpc = null;
    this.pendingAftermathHint = '';
  }

  async init() {
    // Register PWA Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Load all locked world & character JSON files directly from repository
    const [world, characters, zones, schedules, events, dungeon] = await Promise.all([
      fetch('./data/world.json').then((r) => r.json()),
      fetch('./data/characters.json').then((r) => r.json()),
      fetch('./data/zones.json').then((r) => r.json()),
      fetch('./data/schedules.json').then((r) => r.json()),
      fetch('./data/events.json').then((r) => r.json()),
      fetch('./data/dungeon.json').then((r) => r.json())
    ]);
    this.data = { world, characters, zones, schedules, events, dungeon };

    this.portraits = buildPortraits();
    const canvas = document.getElementById('town-canvas');
    this.renderer = new TownRenderer(canvas);

    // Load saved IndexedDB state or initialize Day 1 (migrating legacy saves cleanly)
    const saved = await loadGameState();
    const fresh = createInitialState(world, characters, zones, schedules, events, dungeon);
    this.state = saved && saved.npcs && saved.npcs.justin ? saved : fresh;
    ensureDungeonState(this.state, dungeon);
    ensureAutonomyState(this.state);

    // Initialize Dialogue Controller
    this.dialogue = new DialogueController({
      state: this.state,
      data: this.data,
      portraits: this.portraits,
      onStateChanged: () => {
        this.persistNow();
        renderHud(this.state, this.data, this.portraits);
      },
      onOpenSettings: () => this.openModal('settings'),
      onRunSettlement: (type, npcId, mode) => this.executeSettlement(type, npcId, mode),
      onOpenDungeon: (npcId) => this.openModal('collection', { tab: 'dungeon', npcId })
    });

    this.bindInputs(canvas);
    if (this.state.controlMode === 'control') {
      this.syncJustinZoneActivity(this.getActiveZone());
    }
    renderHud(this.state, this.data, this.portraits);

    // Expose safe debug/testing hook on window (contains NO API key)
    window.__UC_APP__ = this;

    // Daily API cost budget alert (fires once per day per browser)
    setUsageListener((_rec, budget) => {
      if (budget?.shouldToastOnce) {
        markBudgetWarned(budget.todayKey);
        showToast(
          `⚠ 今日 API 估算费用已达 ${formatCurrency(budget.todayCost, budget.currency)}，超过预算 ${formatCurrency(budget.budget, budget.currency)}`,
          5200
        );
      }
    });

    // Check away catch-up narration if returning after page close
    if (saved && saved.lastClosedAt && Date.now() - saved.lastClosedAt >= AWAY_SUMMARY_MIN_MS) {
      this.runAwaySummary((Date.now() - saved.lastClosedAt) / 60000);
    }

    // Prompt API key gently on first visit if missing
    if (!getApiKey()) {
      this.openModal('welcome');
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  bindInputs(canvas) {
    const markActive = () => {
      this.lastActivityTime = Date.now();
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    window.addEventListener('resize', () => this.renderer.resize());

    // Pause ticks & save timestamp when backgrounded (iPhone Safari / PWA lifecycle)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.state.lastClosedAt = Date.now();
        this.persistNow();
      } else {
        this.lastFrameTime = performance.now();
        this.lastActivityTime = Date.now();
      }
    });
    window.addEventListener('pagehide', () => {
      this.state.lastClosedAt = Date.now();
      this.persistNow();
    });

    // Canvas pointer tap / pan in observe mode
    let dragStart = null;
    let dragged = false;

    canvas.addEventListener('pointerdown', (e) => {
      if (this.dialogue.isOpen()) return;
      dragStart = { x: e.clientX, y: e.clientY, panX: this.renderer.manualPanX, panY: this.renderer.manualPanY };
      dragged = false;
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragStart) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 10) {
        dragged = true;
        if (this.state.controlMode === 'observe') {
          this.renderer.manualPanX = dragStart.panX - dx;
          this.renderer.manualPanY = dragStart.panY - dy;
        }
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!dragStart) return;
      const wasDrag = dragged;
      dragStart = null;
      if (wasDrag || this.dialogue.isOpen()) return;
      this.handleCanvasTap(e.clientX, e.clientY);
    });

    // HUD buttons
    document.getElementById('btn-pause').addEventListener('click', () => {
      this.state.paused = !this.state.paused;
      renderHud(this.state, this.data, this.portraits);
      showToast(this.state.paused ? '小镇时钟已暂停' : '小镇时钟恢复运行');
    });

    document.getElementById('btn-speed').addEventListener('click', () => {
      const cycle = [1, 2, 4];
      const next = cycle[(cycle.indexOf(this.state.speed) + 1) % cycle.length];
      this.state.speed = next;
      this.state.paused = false;
      renderHud(this.state, this.data, this.portraits);
      showToast(`时间流速切换为 ${next}×`);
    });

    document.getElementById('btn-control-mode').addEventListener('click', () => {
      this.state.controlMode = this.state.controlMode === 'control' ? 'observe' : 'control';
      this.renderer.manualPanX = 0;
      this.renderer.manualPanY = 0;
      renderHud(this.state, this.data, this.portraits);
      showToast(this.state.controlMode === 'control' ? '已切换：操控 Justin（点击地板走动）' : '已切换：观察模式（小镇与 Justin 自主按作息运行）');
    });

    document.getElementById('btn-dpad-toggle').addEventListener('click', () => {
      document.getElementById('touch-dpad').classList.toggle('hidden');
    });

    // Touch D-Pad hold movement
    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        if (dir === 'interact') {
          this.interactNearestResident();
        } else {
          this.dpadDir = dir;
        }
      };
      const stop = () => {
        if (this.dpadDir === dir) this.dpadDir = null;
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('pointerleave', stop);
    });

    // Keyboard WASD / Arrows for desktop convenience
    window.addEventListener('keydown', (e) => {
      if (this.dialogue.isOpen() || !document.getElementById('modal-backdrop').classList.contains('hidden')) return;
      const map = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
      if (map[e.key]) {
        this.movePlayerStep(map[e.key]);
      } else if (e.key === ' ' || e.key === 'Enter') {
        this.interactNearestResident();
      }
    });

    // Bottom Hotbar slots
    document.querySelectorAll('.hotbar-slot').forEach((slot) => {
      slot.addEventListener('click', () => {
        const action = slot.dataset.action;
        if (action === 'map') this.openModal('map');
        else if (action === 'monitor') this.openModal('monitor');
        else if (action === 'collection') this.openModal('collection');
        else if (action === 'dossier') this.openModal('dossier');
        else if (action === 'settings') this.openModal('settings');
        else if (action === 'domain') this.toggleDomain();
        else if (action === 'advance') this.advanceNextPeriod();
      });
    });

    // Modal close
    document.getElementById('btn-modal-close').addEventListener('click', () => this.closeModal());
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') this.closeModal();
    });

    // Fade curtain continue
    document.getElementById('btn-fade-continue').addEventListener('click', () => {
      document.getElementById('fade-curtain').classList.add('hidden');
      if (this.pendingAftermathNpc && this.pendingAftermathHint) {
        const npcId = this.pendingAftermathNpc;
        const hint = this.pendingAftermathHint;
        this.pendingAftermathNpc = null;
        this.pendingAftermathHint = '';
        this.dialogue.open(npcId);
        if (getApiKey()) {
          this.dialogue.sendMessage(hint, { isSystemAftermath: true });
        }
      }
    });
  }

  handleCanvasTap(clientX, clientY) {
    const hit = this.renderer.hitTest(clientX, clientY);
    if (hit.type === 'character') {
      if (hit.id === 'justin') {
        showToast(this.state.currentPersona === 'justin' ? '当前操控：Justin（天使林地上身份）' : '当前操控：墨龙（秘密设施黑面具身份）');
      } else {
        this.dialogue.open(hit.id);
      }
      return;
    }

    if (hit.type === 'exit') {
      this.enterZone(hit.exit.target, Boolean(hit.exit.crossDomain));
      return;
    }

    // Floor tap -> move Justin in control mode
    if (this.state.controlMode === 'control') {
      const zone = this.getActiveZone();
      const safe = findNearestWalkable(zone, hit.tx, hit.ty);
      const justin = this.state.npcs.justin;
      justin.zone = zone.id;
      justin.targetX = safe.x;
      justin.targetY = safe.y;
      this.renderer.triggerTapRipple(safe.x, safe.y);
    }
  }

  movePlayerStep(dir) {
    if (this.state.controlMode !== 'control') return;
    const zone = this.getActiveZone();
    const justin = this.state.npcs.justin;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    if (!d) return;
    const safe = findNearestWalkable(zone, justin.x + d[0] * 1.1, justin.y + d[1] * 1.1);
    justin.targetX = safe.x;
    justin.targetY = safe.y;
    justin.dir = dir;
  }

  interactNearestResident() {
    const justin = this.state.npcs.justin;
    let best = null;
    let bestDist = 3.2;
    for (const [id, npc] of Object.entries(this.state.npcs)) {
      if (id === 'justin' || npc.zone !== this.state.activeZoneId) continue;
      const d = Math.hypot(npc.x - justin.x, npc.y - justin.y);
      if (d < bestDist) {
        bestDist = d;
        best = id;
      }
    }
    if (best) this.dialogue.open(best);
    else showToast('附近没有居民，靠近或直接点击居民对话');
  }

  getActiveZone() {
    return this.data.zones.find((z) => z.id === this.state.activeZoneId) || this.data.zones[0];
  }

  syncJustinZoneActivity(targetZone) {
    const justin = this.state.npcs.justin;
    if (!justin || !targetZone) return;
    const zoneActivity = {
      ag_street: ['漫步天使林街道', '☀'],
      ag_dojo: ['天使林武道馆练拳', '🥋'],
      ag_office: ['处理专利法务', '⚖'],
      containment: ['巡视收容层', '👁'],
      atrium: ['中庭巡查', '🐉'],
      kitchen: ['查看餐食补给', '☕'],
      laboratory: ['核查监控传感', '🖥'],
      collection_bay: ['检查采集冷链', '🧪'],
      study: ['书房核对密档', '🔐']
    }[targetZone.id];
    if (zoneActivity) {
      justin.activity = zoneActivity[0];
      justin.activityIcon = zoneActivity[1];
    } else {
      justin.activity = `巡视${targetZone.name}`;
      justin.activityIcon = targetZone.persona === 'justin' ? '⚖' : '🐉';
    }
  }

  enterZone(zoneId, showCrossCurtain = false) {
    const targetZone = this.data.zones.find((z) => z.id === zoneId);
    if (!targetZone) return;
    const prevZone = this.getActiveZone();
    const switchingDomain = (prevZone.group === 'surface_angel_grove') !== (targetZone.group === 'surface_angel_grove');

    this.state.activeZoneId = targetZone.id;
    this.state.currentPersona = targetZone.persona || 'molong';
    const justin = this.state.npcs.justin;
    justin.zone = targetZone.id;
    const spawn = findNearestWalkable(targetZone, (targetZone.spawn?.x ?? 8) + 0.5, (targetZone.spawn?.y ?? 7) + 0.5);
    justin.x = spawn.x;
    justin.y = spawn.y;
    justin.targetX = spawn.x;
    justin.targetY = spawn.y;
    justin.moving = false;
    justin.sleeping = false;
    this.syncJustinZoneActivity(targetZone);
    this.renderer.manualPanX = 0;
    this.renderer.manualPanY = 0;

    renderHud(this.state, this.data, this.portraits);
    this.persistNow();

    if (switchingDomain || showCrossCurtain) {
      const toSurface = targetZone.group === 'surface_angel_grove';
      this.showFadeCurtain(
        toSurface ? '身份切换 · 天使林（地上线）' : '身份切换 · 秘密设施（墨龙）',
        toSurface
          ? '经独立通道离开未知坐标设施，摘下黑面具换回细黑框眼镜。天使林阳光照常，设施与小镇之间不显示任何距离与路径。'
          : '经权限通道返回秘密设施，戴上无表情暗刻龙纹黑面具。居民视角对通道位置永远锁死。'
      );
    } else {
      showToast(`进入：${targetZone.name}`);
    }
  }

  toggleDomain() {
    const cur = this.getActiveZone();
    if (cur.group === 'surface_angel_grove') {
      this.enterZone('atrium', true);
    } else {
      this.enterZone('ag_dojo', true);
    }
  }

  advanceNextPeriod() {
    // Advance 2 in-game hours cleanly to see schedule transitions & events
    const emitted = advanceClockByMinutes(this.state, this.data, 120);
    this.handleSimEvents(emitted);
    renderHud(this.state, this.data, this.portraits);
    this.persistNow();
    showToast(`时钟推进 2 小时 → Day ${this.state.clock.day} ${formatClock(this.state.clock)}`);
  }

  executeSettlement(type, npcId, mode = 'measured') {
    this.closeModal();
    if (this.dialogue.isOpen()) this.dialogue.close();

    const result = runSystemSettlement(this.state, { type, npcId, mode, dungeonData: this.data.dungeon });
    if (!result.ok) {
      showToast(result.message);
      return;
    }

    this.pendingAftermathNpc = npcId;
    this.pendingAftermathHint = result.aftermathPromptHint;
    this.showFadeCurtain(result.fadeTitle, result.summary);
    renderHud(this.state, this.data, this.portraits);
    this.persistNow();
  }

  showFadeCurtain(title, text) {
    document.getElementById('fade-title').textContent = title;
    document.getElementById('fade-text').textContent = text;
    document.getElementById('fade-curtain').classList.remove('hidden');
  }

  openModal(kind, opts = {}) {
    const backdrop = document.getElementById('modal-backdrop');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    backdrop.classList.remove('hidden');

    if (kind === 'map') {
      titleEl.textContent = '🗺 区域地图总览';
      renderZoneMapModal(bodyEl, this.state, this.data, this.portraits, (zoneId) => {
        this.closeModal();
        this.enterZone(zoneId);
      });
    } else if (kind === 'monitor') {
      titleEl.textContent = '📡 监控分屏与加密信道';
      renderMonitorModal(bodyEl, this.state, {
        onTriggerBuyerNow: () => {
          triggerNextBuyerEvent(this.state, this.data.events);
          renderHud(this.state, this.data, this.portraits);
          this.persistNow();
          showToast('收到一条新的买家加密讯息！');
        },
        onResolveBuyer: (evId, choiceId) => {
          const res = resolveBuyerChoice(this.state, evId, choiceId);
          if (!res.ok) showToast(res.message);
          else {
            showToast(`已结算：资金 $${res.funds.toLocaleString()} · 暴露度 ${res.exposure}`);
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        }
      });
    } else if (kind === 'collection') {
      titleEl.textContent = '⛓ 地牢互动与能量精华（ml）经济';
      renderCollectionModal(bodyEl, this.state, this.data, {
        initialTab: opts.tab || 'dungeon',
        initialNpcId: opts.npcId || 'jason',
        onDungeonAction: (npcId, actionId, nonce) => {
          const res = executeDungeonAction(this.state, this.data, { npcId, actionId, nonce });
          if (!res.ok) {
            showToast(res.message);
            return false;
          }
          renderHud(this.state, this.data, this.portraits);
          this.persistNow();
          if (res.fadeSettlement) {
            this.closeModal();
            this.pendingAftermathNpc = npcId;
            this.pendingAftermathHint = res.aftermathPromptHint;
            this.showFadeCurtain(res.fadeTitle, res.summary);
            return true;
          }
          const deltaMsg = res.yieldDeciml > 0 ? ` +${formatMl(res.yieldDeciml)}` : '';
          showToast(`${res.fadeTitle.split(' · ')[0]}${deltaMsg}`);
          return false;
        },
        onRefineEssence: (batches) => {
          const res = refineEssence(this.state, this.data.dungeon, batches);
          if (!res.ok) showToast(res.message);
          else {
            showToast(`提纯完成：消耗 ${formatMl(res.rawCostDeciml)} → +${formatMl(res.refinedGainDeciml, { unit: '高纯 ml' })}`);
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        },
        onExportEssence: (rawDeciml) => {
          const res = exportEssenceForFunds(this.state, this.data.dungeon, rawDeciml);
          if (!res.ok) showToast(res.message);
          else {
            showToast(`冷链出货 ${formatMl(res.exportedDeciml)} → +$${res.usdGain.toLocaleString()}（暴露 +${res.exposureDelta}）`);
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        },
        onBuyUpgrade: (upgradeId) => {
          const res = purchaseDungeonUpgrade(this.state, this.data.dungeon, upgradeId);
          if (!res.ok) showToast(res.message);
          else {
            showToast(`设施升级至 Lv.${res.newLevel}`);
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        },
        onUseConsumable: (consumableId, targetNpcId) => {
          const res = useDungeonConsumable(this.state, this.data, consumableId, targetNpcId);
          if (!res.ok) showToast(res.message);
          else {
            showToast('补给耗材已生效');
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        },
        onFulfillOrder: (orderId) => {
          const res = fulfillEssenceOrder(this.state, this.data.dungeon, orderId);
          if (!res.ok) showToast(res.message);
          else {
            showToast(`订单已交付：资金 $${res.funds.toLocaleString()} · 暴露度 ${res.exposure}`);
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        },
        onUseSkill: (skillId) => {
          const res = spendEssenceSkill(this.state, this.data, skillId);
          if (!res.ok) showToast(res.message);
          else {
            showToast('设施技能已激活（能量精华已扣减）');
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
          }
        },
        onRunSettlement: (type, npcId, mode) => this.executeSettlement(type, npcId, mode),
        onRunTraining: (track, npcId, strictness) => {
          const res = runTrainingSession(this.state, { track, npcId, strictness, dungeonData: this.data.dungeon });
          if (!res.ok) showToast(res.message);
          else {
            showToast(res.summary.slice(0, 44) + '…');
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
            this.openModal('collection', { tab: 'collection', npcId });
          }
        },
        onToggleGear: (action) => {
          if (action === 'feed_jason') {
            this.state.npcs.jason.hunger = 'ok';
            this.state.metrics.funds = Math.max(0, this.state.metrics.funds - 300);
            addMemory(this.state, 'jason', {
              text: '厨房送来足量双倍高蛋白热餐，饿意总算压下去一点，这家伙至少在伙食上没亏待人。',
              importance: 6,
              personaContext: 'molong'
            });
            showToast('已送去双倍高蛋白热餐，Jason 饥饿状态缓解');
            renderHud(this.state, this.data, this.portraits);
            this.persistNow();
            this.openModal('collection', { tab: 'collection' });
          }
        }
      });
    } else if (kind === 'dossier') {
      titleEl.textContent = '📓 居民档案与记忆流';
      renderDossierModal(bodyEl, this.state, this.data, this.portraits, {
        onJumpToNpc: (npcId) => {
          const zId = this.state.npcs[npcId]?.zone;
          this.closeModal();
          if (zId) this.enterZone(zId);
          this.dialogue.open(npcId);
        }
      });
    } else if (kind === 'settings') {
      titleEl.textContent = '⚙ 设置与存档管理';
      const modalHandle = renderSettingsModal(bodyEl, this.state, {
        slots: [],
        storageStatus: getStorageStatus(),
        onSaveAutonomy: (cfg) => {
          const labelMap = { off: '关', low: '低', medium: '中', high: '高' };
          const seekNote = cfg.seekEnabled ? `寻人:${labelMap[cfg.seekFrequency] || cfg.seekFrequency}` : '寻人:关';
          showToast(`自主互动已保存：偶遇 ${labelMap[cfg.frequency] || cfg.frequency} · ${seekNote} · API 上限 ${cfg.dailyApiLimit}/天`);
          this.persistNow();
        },
        onSavedKey: ({ updatedKey, model }) => {
          showToast(updatedKey ? `API Key 已保存并掩码隐藏，模型：${model}` : `已更新模型：${model}（原 Key 保留不变）`);
        },
        onClearedKey: () => {
          showToast('已清除本机 API Key（游戏存档不受影响）');
        },
        onSavedPrompt: (saved) => {
          showToast(saved ? `自定义 Prompt 已保存（${saved.length} 字，仅存本机）` : '自定义 Prompt 已清空并恢复默认');
        },
        onSaveSlot: async (slotKey) => {
          const res = await saveManualSlot(slotKey, this.state);
          if (!res.ok) showToast(res.message || '保存失败');
          else showToast(`已保存至「${slotKey.replace('slot', '槽位 ')}」`);
          const slots = await listSaveSlots(this.data.zones);
          return { slots, storageStatus: getStorageStatus() };
        },
        onLoadSlot: async (slotKey) => {
          const raw = await loadSlot(slotKey);
          if (!raw) {
            showToast('该槽位为空或读取失败');
            return;
          }
          try {
            const loaded = validateImportedSave(raw);
            if (slotKey !== AUTOSAVE_KEY) {
              await saveSlot(AUTOSAVE_KEY, this.state);
            }
            ensureDungeonState(loaded, this.data.dungeon);
            ensureAutonomyState(loaded);
            this.state = loaded;
            this.dialogue.setStateRef(this.state);
            // Give a ~30s safety window before the 8s autosave replaces the pre-load backup
            this.autosaveAcc = slotKey !== AUTOSAVE_KEY ? -22 : 0;
            renderHud(this.state, this.data, this.portraits);
            this.closeModal();
            showToast(
              slotKey === AUTOSAVE_KEY
                ? `已读取自动存档：Day ${this.state.clock.day} ${formatClock(this.state.clock)}`
                : `已读取存档（原进度已备份至自动存档，30 秒内可撤销）：Day ${this.state.clock.day} ${formatClock(this.state.clock)}`,
              4200
            );
          } catch (err) {
            showToast(`读取失败：${err.message}`, 4500);
          }
        },
        onDeleteSlot: async (slotKey) => {
          const res = await deleteManualSlot(slotKey);
          if (!res.ok) showToast(res.message || '删除失败');
          else showToast(`已删除「${slotKey.replace('slot', '槽位 ')}」`);
          const slots = await listSaveSlots(this.data.zones);
          return { slots, storageStatus: getStorageStatus() };
        },
        onExportSave: (payload) => {
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `unknown-coordinates-day${this.state.clock.day}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('存档 JSON 已导出（不含 API Key 与自定义 Prompt）');
        },
        onImportSave: async (importedState) => {
          await saveSlot(AUTOSAVE_KEY, this.state);
          ensureDungeonState(importedState, this.data.dungeon);
          ensureAutonomyState(importedState);
          this.state = importedState;
          this.dialogue.setStateRef(this.state);
          // Hold pre-import backup in autosave for ~30s before next periodic autosave
          this.autosaveAcc = -22;
          renderHud(this.state, this.data, this.portraits);
          this.closeModal();
          showToast(`已导入存档（原进度已备份至自动存档，30 秒内可撤销）：Day ${this.state.clock.day} ${formatClock(this.state.clock)}`, 4500);
        },
        onResetAll: async () => {
          await clearGameState();
          this.state = createInitialState(this.data.world, this.data.characters, this.data.zones, this.data.schedules, this.data.events, this.data.dungeon);
          this.dialogue.setStateRef(this.state);
          await saveGameState(this.state);
          renderHud(this.state, this.data, this.portraits);
          this.closeModal();
          showToast('当前进度已重置为 Day 1（手动槽位、Key 与自定义 Prompt 已保留）');
        },
        onEndDayNow: async () => {
          this.closeModal();
          const minsToMidnight = (24 - this.state.clock.hour) * 60 - this.state.clock.minute + 7 * 60 + 30;
          const emitted = advanceClockByMinutes(this.state, this.data, minsToMidnight);
          await this.runDailyReflection(this.state.clock.day - 1);
          this.handleSimEvents(emitted.filter((e) => e.type !== 'day_end'));
          renderHud(this.state, this.data, this.portraits);
          this.persistNow();
          showToast(`已进入 Day ${this.state.clock.day} 清晨并完成隔夜反思记忆写入`);
        },
        onRunAwayTest: async () => {
          this.closeModal();
          await this.runAwaySummary(180);
        }
      });
      listSaveSlots(this.data.zones).then((slots) => {
        if (titleEl.textContent === '⚙ 设置与存档管理') {
          modalHandle?.updateSlots(slots, getStorageStatus());
        }
      }).catch(() => {});
    } else if (kind === 'welcome') {
      titleEl.textContent = '坐标不明 · Unknown Coordinates';
      renderWelcomeModal(bodyEl, {
        onSaveAndEnter: (hasKey) => {
          this.closeModal();
          showToast(hasKey ? 'Key 已保存在本机，点击任意居民开始流式对话' : '可随时在底部「设置」填写 DeepSeek Key');
        },
        onEnterWithoutKey: () => {
          this.closeModal();
          showToast('先逛小镇吧！点居民或点底部「设置」可随时填 Key');
        }
      });
    }
  }

  closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  async handleSimEvents(events) {
    for (const ev of events) {
      if (ev.type === 'jason_awake') {
        showToast('⚡ Leon 紧急汇报：Jason Lee Scott 已苏醒！', 4800);
      } else if (ev.type === 'buyer_event') {
        showToast(`🔐 收到买家加密讯息（${ev.event.type}），请点底栏「监控」处理`, 4800);
      } else if (ev.type === 'exposure_alert') {
        showToast('🚨 警告：设施暴露度过高，外部调查线索逼近！', 5500);
      } else if (ev.type === 'overflow') {
        showToast(`🔺 监控记录：${ev.log.text.slice(0, 34)}…`, 4200);
      } else if (ev.type === 'passive_essence') {
        if (ev.overflowLossDeciml > 0) {
          showToast(`💧 储液槽已满，被动收集 +${formatMl(ev.gainDeciml)}（溢出损耗 ${formatMl(ev.overflowLossDeciml)}）`, 3600);
        } else if (ev.gainDeciml > 0) {
          showToast(`💧 周期契约被动提取 +${formatMl(ev.gainDeciml)}`, 2800);
        }
      } else if (ev.type === 'backlog_loss') {
        showToast(`⚠ 积压损耗：${ev.log.text.slice(0, 32)}…（损 ${formatMl(ev.lossDeciml)}，未入账）`, 4200);
      } else if (ev.type === 'seek_started') {
        const s = ev.seek;
        const aName = this.state.npcs[s.actorId]?.shortName || s.actorId;
        const tName = s.targetId === 'justin' ? '墨龙' : (this.state.npcs[s.targetId]?.shortName || s.targetId);
        showToast(`🚶 ${aName} 主动去找 ${tName}（${s.motive}）`, 2800);
      } else if (ev.type === 'day_end') {
        await this.runDailyReflection(ev.completedDay);
      } else if (ev.type === 'npc_interaction' || ev.type === 'ambient_chat') {
        this.runAmbientNpcChat(ev.pair);
      }
    }
  }

  async runAmbientNpcChat(pair) {
    if (!pair) return;
    const auto = ensureAutonomyState(this.state);
    if (auto.frequency === 'off') return;
    const charA = this.data.characters.find((c) => c.id === pair.a);
    const charB = this.data.characters.find((c) => c.id === pair.b);
    const npcA = this.state.npcs[pair.a];
    const npcB = this.state.npcs[pair.b];
    if (!charA || !charB || !npcA || !npcB) return;

    const personaCtx = pair.zoneGroup === 'surface_angel_grove' ? 'justin' : 'molong';
    let lineA = '';
    let lineB = '';
    let summary = '';
    let usedApi = false;

    if (!document.hidden && !shouldAutoFallbackForBudget() && canCallAutonomyApi(this.state, pair.playerPresent, Boolean(getApiKey()))) {
      auto.apiCallsToday += 1;
      const relTone = describeRelationTone(getNpcRelation(this.state, pair.a, pair.b));
      const memsA = retrieveMemories(this.state, pair.a, `${pair.label} ${npcB.shortName}`, {
        limit: 2,
        personaContext: personaCtx
      });
      const memsB = retrieveMemories(this.state, pair.b, `${pair.label} ${npcA.shortName}`, {
        limit: 2,
        personaContext: personaCtx
      });
      const stressVal = this.state.dungeon?.sessions?.[pair.b]?.stress ?? 25;
      const discVal = npcB.disciplineTraining ?? 20;
      const stressLabelB = stressVal >= 75 ? '紧绷' : stressVal >= 45 ? '偏高' : '平稳';
      const discLabelB = discVal >= 65 ? '熟练服从' : discVal >= 35 ? '基本配合' : '仍有抵触';
      const tensionLabelB = getTensionTier(npcB.tension ?? 30).label;

      const msgs = buildNpcInteractionMessages({
        charA,
        charB,
        pair,
        relTone,
        memsA,
        memsB,
        tensionLabelB,
        stressLabelB,
        discLabelB,
        day: this.state.clock.day,
        timeStr: formatClock(this.state.clock),
        crossLineMerged: Boolean(this.state.flags?.crossLineTriggered)
      });

      const callPurpose = pair.seekMotive ? 'proactive_seek' : 'npc_interaction';
      const res = await completeDeepSeek({ messages: msgs, purpose: callPurpose, model: getModel(), maxTokens: 110, temperature: 0.8 })
        .catch(() => ({ ok: false }));
      if (res.ok && res.content) {
        const lines = res.content.split('\n').map((s) => s.trim()).filter(Boolean);
        lineA = (lines.find((l) => /^A[:：]/i.test(l)) || lines[0] || '').replace(/^A[:：]\s*/i, '').trim();
        lineB = (lines.find((l) => /^B[:：]/i.test(l)) || lines[1] || '').replace(/^B[:：]\s*/i, '').trim();
        if (lineA && lineB) usedApi = true;
      }
    }

    if (!usedApi) {
      const fb = generateFallbackInteraction(this.state, this.data, pair);
      lineA = fb.lineA;
      lineB = fb.lineB;
      summary = fb.summary;
    }

    const rec = applyInteractionOutcome(this.state, this.data, pair, lineA, lineB, { usedApi, summary });
    if (rec && pair.playerPresent) {
      const mlNote = rec.essenceDeciml > 0 ? ` · +${formatMl(rec.essenceDeciml)}` : '';
      showToast(`💬 ${npcA.shortName} ↔ ${npcB.shortName} · ${pair.label}${mlNote}`, 2800);
    }
    this.persistNow();
  }

  async runDailyReflection(completedDay) {
    if (this.state.lastReflectionDay >= completedDay) return;
    const msgs = buildDailyReflectionMessages(this.state, this.data.characters);
    if (!msgs || !getApiKey()) {
      runFallbackDailyReflection(this.state);
      return;
    }

    try {
      const res = await completeDeepSeek({ messages: msgs, purpose: 'daily_reflection', model: getModel(), maxTokens: 420, temperature: 0.45 });
      if (res.ok && res.content) {
        const cleaned = res.content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const items = JSON.parse(cleaned);
        if (Array.isArray(items)) {
          for (const item of items) {
            if (item.npcId && item.text && this.state.npcs[item.npcId]) {
              addMemory(this.state, item.npcId, {
                day: completedDay,
                time: '23:55',
                text: item.text,
                importance: item.importance || 8,
                personaContext: 'molong'
              });
            }
          }
          this.state.lastReflectionDay = completedDay;
          return;
        }
      }
    } catch {
      // Fall back cleanly if response wasn't valid JSON
    }
    runFallbackDailyReflection(this.state);
  }

  async runAwaySummary(elapsedMinutes) {
    let summaryText = '';
    if (getApiKey()) {
      const msgs = buildAwaySummaryMessages(this.state, elapsedMinutes);
      const res = await completeDeepSeek({ messages: msgs, purpose: 'away_summary', model: getModel(), maxTokens: 220, temperature: 0.7 }).catch(() => ({ ok: false }));
      if (res.ok && res.content) summaryText = res.content;
    }
    if (!summaryText) {
      summaryText = `你离开期间设施时间保持冻结。Felix 监控摘要显示人工天光与收容传感均运行平稳，Leon 已完成例行交接巡检，各居民按既定作息活动，静候墨龙指令。`;
    }

    this.state.logs.unshift({
      id: `away_${Date.now()}`,
      day: this.state.clock.day,
      time: formatClock(this.state.clock),
      source: '重开补叙 · 离线期间摘要',
      text: summaryText,
      category: 'briefing'
    });
    addMemory(this.state, 'felix', {
      text: `向刚恢复接入的墨龙汇报了离线期间的设施监控余波。`,
      importance: 5,
      personaContext: 'molong'
    });
    this.showFadeCurtain('重开补叙 · 你不在时发生了什么', summaryText);
    this.persistNow();
  }

  persistNow() {
    saveGameState(this.state).catch(() => {});
  }

  loop(now) {
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    // Auto-pause on prolonged user idle or tab background
    const idleTooLong = Date.now() - this.lastActivityTime > IDLE_PAUSE_MS;
    const modalOpen = !document.getElementById('modal-backdrop').classList.contains('hidden');
    const fadeOpen = !document.getElementById('fade-curtain').classList.contains('hidden');

    if (!document.hidden && !idleTooLong && !modalOpen && !fadeOpen && !this.dialogue.isOpen()) {
      if (this.dpadDir) this.movePlayerStep(this.dpadDir);
      const emitted = stepSimulation(this.state, this.data, dt);
      if (emitted.length > 0) this.handleSimEvents(emitted);
    }

    const activeZone = this.getActiveZone();
    const residentsInZone = Object.values(this.state.npcs).filter((n) => {
      if (n.zone !== activeZone.id) return false;
      return true;
    });

    this.renderer.render(activeZone, this.state, residentsInZone, now / 1000, dt);

    this.hudAcc += dt;
    if (this.hudAcc >= 0.35) {
      this.hudAcc = 0;
      renderHud(this.state, this.data, this.portraits);
    }

    this.autosaveAcc += dt;
    if (this.autosaveAcc >= 8) {
      this.autosaveAcc = 0;
      this.persistNow();
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

const app = new UnknownCoordinatesApp();
app.init().catch((err) => {
  console.error('Failed to boot Unknown Coordinates:', err);
  document.body.innerHTML = `<div style="padding:24px;color:#f5e5c4;font-family:sans-serif;">启动失败：${err.message}</div>`;
});
