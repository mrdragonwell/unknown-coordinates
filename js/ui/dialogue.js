// Stardew-style bottom dialogue sheet with live pixel portrait moods, streaming replies, memory writeback, and fade-out settlement button

import { getRelationshipStage, getActiveRelationScore, adjustRelationship, evaluateConversationImpact } from '../sim/relationships.js';
import { getTensionTier } from '../sim/settlement.js';
import { addMemory, retrieveMemories } from '../sim/memory.js';
import { formatClock } from '../sim/state.js';
import { buildDialogueMessages } from '../llm/prompts.js';
import { streamChatWithAutoDowngrade, getApiKey, getModel } from '../llm/deepseek.js';
import { MOOD_LABELS } from '../art/portraits.js';

export class DialogueController {
  constructor({ state, data, portraits, onStateChanged, onOpenSettings, onRunSettlement, onOpenDungeon }) {
    this.state = state;
    this.data = data;
    this.portraits = portraits;
    this.onStateChanged = onStateChanged;
    this.onOpenSettings = onOpenSettings;
    this.onRunSettlement = onRunSettlement;
    this.onOpenDungeon = onOpenDungeon;

    this.activeNpcId = null;
    this.streaming = false;
    this.abortController = null;

    this.sheetEl = document.getElementById('dialogue-sheet');
    this.hotbarEl = document.getElementById('hotbar');
    this.portraitEl = document.getElementById('dlg-portrait');
    this.nameEl = document.getElementById('dlg-name');
    this.stageEl = document.getElementById('dlg-stage');
    this.moodEl = document.getElementById('dlg-mood');
    this.roleEl = document.getElementById('dlg-role');
    this.tensionEl = document.getElementById('dlg-tension');
    this.messagesEl = document.getElementById('dlg-messages');
    this.quickEl = document.getElementById('dlg-quick-prompts');
    this.formEl = document.getElementById('dlg-form');
    this.inputEl = document.getElementById('dlg-input');
    this.sendBtn = document.getElementById('dlg-send');

    document.getElementById('btn-dlg-close').addEventListener('click', () => this.close());
    document.getElementById('btn-dlg-dungeon')?.addEventListener('click', () => {
      if (!this.activeNpcId || !this.onOpenDungeon) return;
      const targetId = this.activeNpcId;
      this.close();
      this.onOpenDungeon(targetId);
    });
    document.getElementById('btn-dlg-fade').addEventListener('click', () => {
      if (!this.activeNpcId) return;
      this.onRunSettlement('intimate_fade', this.activeNpcId);
    });

    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.inputEl.value.trim();
      if (!text || this.streaming) return;
      this.inputEl.value = '';
      this.sendMessage(text);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this.adjustForKeyboard());
    }
  }

  setStateRef(newState) {
    this.state = newState;
    if (this.activeNpcId) this.renderHeaderAndMessages();
  }

  adjustForKeyboard() {
    if (!window.visualViewport || this.sheetEl.classList.contains('hidden')) return;
    const kbHeight = Math.max(0, window.innerHeight - window.visualViewport.height - window.visualViewport.offsetTop);
    this.sheetEl.style.bottom = kbHeight > 40 ? `${kbHeight + 6}px` : '';
  }

  isOpen() {
    return Boolean(this.activeNpcId);
  }

  open(npcId) {
    if (npcId === 'justin') return;
    const charCard = this.data.characters.find((c) => c.id === npcId);
    const npcState = this.state.npcs[npcId];
    if (!charCard || !npcState) return;

    this.activeNpcId = npcId;
    this.sheetEl.classList.remove('hidden');
    this.hotbarEl.classList.add('hidden');
    document.body.classList.add('dialogue-open');

    if (!this.state.chats[npcId]) this.state.chats[npcId] = [];

    if (npcId === 'jason' && npcState.sedated) {
      this.renderHeaderAndMessages(
        '【安保提示 · 信息迷雾】Jason Lee Scott 目前仍处 Day 1 清晨镇静深睡状态，约束带牢固。Leon 汇报预计上午 10:00 前后苏醒；可推进时钟至上午或先查阅监控汇报。'
      );
      this.inputEl.disabled = true;
      this.sendBtn.disabled = true;
      this.quickEl.innerHTML = '';
      return;
    }

    if (npcState.sleeping) {
      this.renderHeaderAndMessages(`【作息提示】${charCard.name} 正在「${npcState.activity}」，睡眠期间不触发对话调用。可推进时间待其醒来。`);
      this.inputEl.disabled = true;
      this.sendBtn.disabled = true;
      this.quickEl.innerHTML = '';
      return;
    }

    this.inputEl.disabled = false;
    this.sendBtn.disabled = false;
    this.renderHeaderAndMessages();
    this.renderQuickPrompts(charCard);
  }

  close() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.streaming = false;
    this.activeNpcId = null;
    this.sheetEl.classList.add('hidden');
    this.sheetEl.style.bottom = '';
    this.hotbarEl.classList.remove('hidden');
    document.body.classList.remove('dialogue-open');
  }

  inferMood(npcState, history = []) {
    const lastNpc = [...history].reverse().find((m) => m.role === 'assistant')?.content || '';
    const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content || '';
    const text = `${lastNpc} ${lastUser}`;

    // Explicit emotional cues from latest conversation turn override defaults
    if (/怒|闭嘴|滚|别碰|警告|咬牙|冷着脸|威胁|凭什么|背叛|恨/.test(text)) return 'angry';
    if (/耳根|发烫|移开视线|结巴|火星|漏电|窘|尴尬|别看|别提|藏起|羞|脸红/.test(text)) return 'embarrassed';
    if (/笑|不错|谢|甜甜圈|免费|愉快|轻松|放松|干得好|点头|好心情/.test(text)) return 'happy';

    // Baseline physiological & relationship state fallback
    if (npcState.tension >= 72) return 'embarrassed';
    const rel = getActiveRelationScore(npcState, this.state.currentPersona);
    if (rel < 20) return 'angry';
    if (rel >= 48) return 'happy';
    return 'calm';
  }

  renderHeaderAndMessages(noticeText = '') {
    const npcId = this.activeNpcId;
    const charCard = this.data.characters.find((c) => c.id === npcId);
    const npcState = this.state.npcs[npcId];
    if (!charCard || !npcState) return;

    const history = this.state.chats[npcId] || [];
    const mood = this.inferMood(npcState, history);
    this.portraitEl.src = this.portraits[npcId]?.[mood] || this.portraits[npcId]?.calm || '';
    this.nameEl.textContent = npcState.shortName;
    if (this.moodEl) this.moodEl.textContent = `神情：${MOOD_LABELS[mood] || '平静'}`;

    const relScore = getActiveRelationScore(npcState, this.state.currentPersona);
    const stage = getRelationshipStage(relScore);
    this.stageEl.textContent = stage.name;
    this.stageEl.style.background = stage.color;

    const lineLabel = this.state.currentPersona === 'justin' ? '地上线·Justin' : '设施线·墨龙';
    this.roleEl.textContent = `${charCard.role}（${lineLabel}）`;

    const tension = getTensionTier(npcState.tension);
    this.tensionEl.textContent = `张力: ${tension.label}`;
    this.tensionEl.style.borderColor = tension.color;

    const items = [];

    if (history.length === 0 && !noticeText) {
      items.push(`<div class="msg-bubble msg-system">你走近了 ${charCard.cnName}（当前：${npcState.activity}）。直接输入或点选下方快捷语开聊。</div>`);
    }

    for (const msg of history.slice(-16)) {
      const cls = msg.role === 'user' ? 'msg-user' : msg.role === 'system' ? 'msg-system' : 'msg-npc';
      const metaParts = [`Day ${msg.day} ${msg.time}`];
      if (msg.downgradedTier && msg.downgradedTier > 1) {
        metaParts.push(`自动降档 T${msg.downgradedTier}`);
      }
      items.push(`<div class="msg-bubble ${cls}">${escapeHtml(msg.content)}<div class="msg-meta">${metaParts.join(' · ')}</div></div>`);
    }

    if (noticeText) {
      items.push(`<div class="msg-bubble msg-system">${escapeHtml(noticeText)}</div>`);
    }

    this.messagesEl.innerHTML = items.join('');
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  renderQuickPrompts(charCard) {
    const prompts = charCard.quickPrompts || [];
    this.quickEl.innerHTML = prompts
      .map((p, i) => `<button type="button" class="quick-chip" data-idx="${i}">${escapeHtml(p)}</button>`)
      .join('');
    this.quickEl.querySelectorAll('.quick-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.streaming) return;
        const text = prompts[Number(btn.dataset.idx)];
        if (text) this.sendMessage(text);
      });
    });
  }

  async sendMessage(playerText, options = {}) {
    const npcId = this.activeNpcId;
    if (!npcId) return;
    const charCard = this.data.characters.find((c) => c.id === npcId);
    const npcState = this.state.npcs[npcId];
    const zone = this.data.zones.find((z) => z.id === npcState.zone) || this.data.zones[0];

    const apiKey = getApiKey();
    if (!apiKey) {
      this.appendLiveBubble('msg-system', '尚未填写 DeepSeek API Key。请点击底部快捷栏「设置」填入你自己的 key（仅存本机 localStorage）。');
      if (this.onOpenSettings) this.onOpenSettings();
      return;
    }

    const timeStr = formatClock(this.state.clock);
    const history = this.state.chats[npcId] || (this.state.chats[npcId] = []);

    if (!options.isSystemAftermath) {
      history.push({
        role: 'user',
        content: playerText,
        day: this.state.clock.day,
        time: timeStr,
        persona: this.state.currentPersona
      });
    }
    this.renderHeaderAndMessages();

    // Create streaming target bubble
    const liveEl = document.createElement('div');
    liveEl.className = 'msg-bubble msg-npc';
    liveEl.textContent = '……';
    this.messagesEl.appendChild(liveEl);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;

    this.streaming = true;
    this.sendBtn.disabled = true;
    this.abortController = new AbortController();

    const retrieved = retrieveMemories(this.state, npcId, playerText, {
      limit: 6,
      personaContext: this.state.currentPersona
    });

    const result = await streamChatWithAutoDowngrade({
      buildMessagesForTier: (tier) => buildDialogueMessages({
        world: this.data.world,
        charCard,
        npcState,
        zone,
        state: this.state,
        retrievedMemories: retrieved,
        recentHistory: history.slice(0, -1),
        playerText,
        tier
      }),
      npcName: charCard.name,
      zoneName: zone.name,
      apiKey,
      model: getModel(),
      signal: this.abortController.signal,
      onTierChange: (newTier) => {
        // Silently switch stream buffer on auto-downgrade without popping any error!
        liveEl.textContent = newTier === 4 ? '（系统淡出结算中……）' : '……';
      },
      onToken: (_delta, full) => {
        liveEl.textContent = full;
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      }
    });

    this.streaming = false;
    this.sendBtn.disabled = false;
    this.abortController = null;

    if (result.aborted) return;

    if (!result.ok) {
      liveEl.className = 'msg-bubble msg-system';
      liveEl.textContent = result.error || '连接 DeepSeek 失败，请检查网络或 API Key。';
      return;
    }

    const replyText = result.content;
    history.push({
      role: 'assistant',
      content: replyText,
      day: this.state.clock.day,
      time: timeStr,
      persona: this.state.currentPersona,
      downgradedTier: result.tierUsed
    });

    // Show short overhead speech bubble on the 2D pixel town map!
    npcState.chatBubble = replyText.replace(/[「」"]/g, '').slice(0, 12);
    npcState.chatBubbleTimer = 7.5;

    // Write structured memory & evaluate relationship delta
    const memText = options.isSystemAftermath
      ? `事后反应：${replyText.slice(0, 72)}`
      : `与${this.state.currentPersona === 'justin' ? 'Justin' : '墨龙'}交谈：对方提到「${playerText.slice(0, 36)}」，我回应了「${replyText.slice(0, 42)}」。`;

    addMemory(this.state, npcId, {
      text: memText,
      importance: options.isSystemAftermath ? 8 : 7,
      personaContext: this.state.currentPersona
    });

    if (!options.isSystemAftermath) {
      const impact = evaluateConversationImpact(charCard, playerText, replyText, this.state.currentPersona);
      adjustRelationship(this.state, npcId, {
        persona: this.state.currentPersona,
        delta: impact.delta,
        affectionDelta: impact.affectionDelta,
        obedienceDelta: impact.obedienceDelta,
        suspicionDelta: impact.suspicionDelta
      });
    }

    this.renderHeaderAndMessages();
    if (this.onStateChanged) this.onStateChanged();
  }

  appendLiveBubble(cls, text) {
    const el = document.createElement('div');
    el.className = `msg-bubble ${cls}`;
    el.textContent = text;
    this.messagesEl.appendChild(el);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
