// Browser-direct DeepSeek SSE streaming client with localStorage-only API key & 3-tier refusal auto-downgrade

import { recordApiUsage } from './usage.js';

export const DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/chat/completions';
export const DEFAULT_MODEL = 'deepseek-flash';
export const CUSTOM_PROMPT_MAX_LEN = 1200;

const KEY_STORAGE = 'uc_deepseek_api_key';
const MODEL_STORAGE = 'uc_deepseek_model';
const CUSTOM_PROMPT_STORAGE = 'uc_custom_prompt';

export function getApiKey() {
  try {
    return (localStorage.getItem(KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setApiKey(key) {
  try {
    const clean = (key || '').trim();
    if (clean) localStorage.setItem(KEY_STORAGE, clean);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // ignore storage quota errors
  }
}

export function clearApiKey() {
  try {
    localStorage.removeItem(KEY_STORAGE);
  } catch {
    // ignore
  }
}

export function maskApiKey(key) {
  const clean = String(key || '').trim();
  if (!clean) return '';
  if (clean.length <= 4) return '•'.repeat(clean.length);
  return `••••••••${clean.slice(-4)}`;
}

export function getModel() {
  try {
    return (localStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  } catch {
    return DEFAULT_MODEL;
  }
}

export function setModel(model) {
  try {
    const clean = (model || '').trim() || DEFAULT_MODEL;
    localStorage.setItem(MODEL_STORAGE, clean);
  } catch {
    // ignore
  }
}

export function getCustomPrompt() {
  try {
    return String(localStorage.getItem(CUSTOM_PROMPT_STORAGE) || '').trim().slice(0, CUSTOM_PROMPT_MAX_LEN);
  } catch {
    return '';
  }
}

export function setCustomPrompt(text) {
  try {
    const clean = String(text || '').trim().slice(0, CUSTOM_PROMPT_MAX_LEN);
    if (clean) localStorage.setItem(CUSTOM_PROMPT_STORAGE, clean);
    else localStorage.removeItem(CUSTOM_PROMPT_STORAGE);
    return clean;
  } catch {
    return '';
  }
}

export function clearCustomPrompt() {
  try {
    localStorage.removeItem(CUSTOM_PROMPT_STORAGE);
  } catch {
    // ignore
  }
}

/**
 * Minimal connectivity verification call against DeepSeek chat/completions endpoint.
 * Never echoes the API key in returned error messages.
 */
export async function testDeepSeekConnection({
  apiKey = getApiKey(),
  model = getModel(),
  endpoint = DEEPSEEK_ENDPOINT,
  fetchImpl = globalThis.fetch,
  timeoutMs = 12000
} = {}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return { ok: false, error: '未填写 API Key，请先输入并保存后再测试。' };
  }
  const safeModel = String(model || '').trim() || DEFAULT_MODEL;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const startedAt = Date.now();
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify({
        model: safeModel,
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 4,
        temperature: 0,
        stream: false
      }),
      signal: controller?.signal
    });
    const latencyMs = Math.max(0, Date.now() - startedAt);
    if (!res.ok) {
      const rawErr = (await res.text().catch(() => '')).replaceAll(key, '[REDACTED]').slice(0, 140);
      let reason = `HTTP ${res.status}${rawErr ? `：${rawErr}` : ''}`;
      if (res.status === 401) reason = '认证失败（HTTP 401）：API Key 无效或已过期。';
      else if (res.status === 402) reason = '配额不足（HTTP 402）：账户余额不足。';
      else if (res.status === 404) reason = `模型不可用（HTTP 404）：未找到模型 ${safeModel}。`;
      else if (res.status === 429) reason = '请求受限（HTTP 429）：触发频率限制，请稍后重试。';
      return { ok: false, status: res.status, latencyMs, error: reason };
    }
    let rawUsage = null;
    let outText = '';
    try {
      const json = await res.json();
      rawUsage = json?.usage || null;
      outText = json?.choices?.[0]?.message?.content || '';
    } catch {
      // ignore non-json test response body
    }
    recordApiUsage({
      purpose: 'connection_test',
      model: safeModel,
      rawUsage,
      messages: [{ role: 'user', content: 'ping' }],
      outputText: outText
    });
    return {
      ok: true,
      status: res.status,
      model: safeModel,
      latencyMs,
      message: `连接成功（${safeModel} · ${latencyMs} ms）`
    };
  } catch (err) {
    const msg = err?.name === 'AbortError'
      ? `请求超时（>${Math.round(timeoutMs / 1000)}s），请检查网络。`
      : `网络异常：${String(err?.message || err).replaceAll(key, '[REDACTED]').slice(0, 120)}`;
    return { ok: false, error: msg };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const REFUSAL_PATTERNS = [
  /content\s*exists\s*risk/i,
  /content_filter/i,
  /safety\s*(policy|guideline|filter)/i,
  /i\s*(cannot|can't|am unable to)\s*(fulfill|comply|generate|assist|write|provide)/i,
  /as an ai/i,
  /抱歉[，, ]*我(无法|不能)/,
  /我(无法|不能)(生成|提供|满足|继续|回应|创作)/,
  /不符合(相关)?(安全|内容|政策|合规)/,
  /涉及(敏感|违规|不当|成人|色情)/
];

export function isRefusalText(text) {
  if (!text) return false;
  return REFUSAL_PATTERNS.some((re) => re.test(text));
}

export function isRefusalHttpError(status, bodyText = '') {
  if (status === 400 || status === 422 || status === 451) {
    if (!bodyText) return true;
    return /content|risk|safety|policy|filter|sensitive|inappropriate|violation|违规|风险|敏感/i.test(bodyText);
  }
  return false;
}

/**
 * Low-level SSE stream reader for OpenAI/DeepSeek compatible chat/completions responses
 */
export async function streamDeepSeekOnce({
  messages,
  apiKey,
  model = DEFAULT_MODEL,
  temperature = 0.82,
  maxTokens = 260,
  endpoint = DEEPSEEK_ENDPOINT,
  fetchImpl = globalThis.fetch,
  signal,
  onToken
}) {
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
      stream_options: { include_usage: true }
    }),
    signal
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    if (isRefusalHttpError(response.status, errText)) {
      return { ok: false, refused: true, status: response.status, error: errText, usage: null };
    }
    return { ok: false, refused: false, status: response.status, error: errText || `HTTP ${response.status}`, usage: null };
  }

  // Handle non-stream JSON fallback gracefully if a proxy/mock returns plain JSON
  const contentType = response.headers?.get?.('content-type') || '';
  if (contentType.includes('application/json') && !contentType.includes('text/event-stream')) {
    const data = await response.json();
    const choice = data.choices?.[0];
    const content = choice?.message?.content || '';
    const finishReason = choice?.finish_reason || '';
    const usage = data.usage || null;
    if (finishReason === 'content_filter' || isRefusalText(content)) {
      return { ok: false, refused: true, content, finishReason, usage };
    }
    if (onToken && content) onToken(content, content);
    return { ok: true, refused: false, content, finishReason, usage };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';
  let finishReason = '';
  let capturedUsage = null;
  let bufferedForGuard = '';
  let guardReleased = false;

  const flushGuard = () => {
    if (!guardReleased && bufferedForGuard) {
      guardReleased = true;
      if (onToken) onToken(bufferedForGuard, fullText);
      bufferedForGuard = '';
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIdx;
    while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);
      if (!line || !line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') break;

      try {
        const parsed = JSON.parse(payload);
        if (parsed.usage) capturedUsage = parsed.usage;
        const choice = parsed.choices?.[0];
        if (choice?.finish_reason) finishReason = choice.finish_reason;
        const delta = choice?.delta?.content || '';
        if (delta) {
          fullText += delta;
          if (!guardReleased) {
            bufferedForGuard += delta;
            if (isRefusalText(fullText)) {
              try { await reader.cancel(); } catch { /* ignore */ }
              return { ok: false, refused: true, content: fullText, finishReason: 'refusal_text', usage: capturedUsage };
            }
            if (bufferedForGuard.length >= 24) {
              flushGuard();
            }
          } else {
            if (onToken) onToken(delta, fullText);
          }
        }
      } catch {
        // Incomplete JSON fragment; ignore malformed comment line
      }
    }
  }

  if (finishReason === 'content_filter' || isRefusalText(fullText) || !fullText.trim()) {
    return { ok: false, refused: true, content: fullText, finishReason: finishReason || 'empty', usage: capturedUsage };
  }

  flushGuard();
  return { ok: true, refused: false, content: fullText.trim(), finishReason, usage: capturedUsage };
}

/**
 * High-level streaming conversation call with automatic 3-tier refusal downgrade & never-deadlock local aftermath fallback.
 */
export async function streamChatWithAutoDowngrade({
  buildMessagesForTier,
  npcName,
  zoneName,
  purpose = 'dialogue',
  apiKey = getApiKey(),
  model = getModel(),
  endpoint = DEEPSEEK_ENDPOINT,
  fetchImpl = globalThis.fetch,
  signal,
  onToken,
  onTierChange
}) {
  if (!apiKey) {
    return {
      ok: false,
      needsKey: true,
      content: '',
      tierUsed: 0,
      error: '请先在设置中填写 DeepSeek API Key。'
    };
  }

  let lastError = '';
  for (let tier = 1; tier <= 3; tier++) {
    if (tier > 1 && onTierChange) {
      onTierChange(tier);
    }
    const messages = buildMessagesForTier(tier);
    let result;
    try {
      result = await streamDeepSeekOnce({
        messages,
        apiKey,
        model,
        temperature: tier === 1 ? 0.82 : tier === 2 ? 0.65 : 0.5,
        maxTokens: tier === 3 ? 160 : 260,
        endpoint,
        fetchImpl,
        signal,
        onToken
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { ok: false, aborted: true, content: '', tierUsed: tier };
      }
      lastError = err?.message || String(err);
      // Network failure shouldn't spin needlessly, break out cleanly
      break;
    }

    if (result.status !== 401 && result.status !== 402) {
      recordApiUsage({
        purpose,
        model,
        rawUsage: result.usage || null,
        messages,
        outputText: result.content || ''
      });
    }

    if (result.ok) {
      return {
        ok: true,
        content: result.content,
        tierUsed: tier,
        downgraded: tier > 1
      };
    }

    if (result.refused) {
      lastError = result.error || 'content_filter';
      continue; // Automatically downgrade to next tier without popping error!
    }

    // Auth error (401) or rate limit (429) — return clear status without pretending it's a refusal
    if (result.status === 401 || result.status === 402) {
      return {
        ok: false,
        authError: true,
        status: result.status,
        content: '',
        tierUsed: tier,
        error: result.status === 401 ? 'DeepSeek API Key 无效或已过期，请在设置页检查。' : 'DeepSeek 账户余额不足，请检查配额。'
      };
    }

    lastError = result.error || `HTTP ${result.status}`;
    // Try one safer tier before falling back cleanly
  }

  // Final never-deadlock fade-to-black aftermath fallback when all 3 tiers are refused
  const fallbackText = `（系统淡出结算：${zoneName}内的高张力片刻已平稳落幕。）${npcName}移开视线，调整了一下呼吸，抬手整理好衣领，低声道：「这一页就先揭过去吧，正事还没说完。」`;
  if (onTierChange) onTierChange(4);
  if (onToken) onToken(fallbackText, fallbackText);
  return {
    ok: true,
    content: fallbackText,
    tierUsed: 4,
    downgraded: true,
    fallbackAfterRefusal: true,
    lastError
  };
}

/**
 * Simple non-streaming utility call (used for ambient chats, proactive seeking, daily reflection & away catch-up summary)
 */
export async function completeDeepSeek({
  messages,
  purpose = 'npc_interaction',
  apiKey = getApiKey(),
  model = getModel(),
  maxTokens = 360,
  temperature = 0.6,
  endpoint = DEEPSEEK_ENDPOINT,
  fetchImpl = globalThis.fetch
}) {
  if (!apiKey) return { ok: false, needsKey: true, content: '' };
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: false
    })
  });
  if (!res.ok) {
    return { ok: false, status: res.status, content: '', error: await res.text().catch(() => '') };
  }
  const json = await res.json();
  const content = json.choices?.[0]?.message?.content?.trim() || '';
  recordApiUsage({
    purpose,
    model,
    rawUsage: json.usage || null,
    messages,
    outputText: content
  });
  return { ok: Boolean(content), content, usage: json.usage || null };
}
