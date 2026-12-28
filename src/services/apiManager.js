import { t } from '../i18n/translations.js';
import { generateFreeAiReply, THINKING_ADVISOR_PROMPT } from './freeLiveBrain.js';

const STORAGE_KEY = 'omni_ai_api_keys_v1';

export const DEFAULT_KEYS = {
  openai: '',
  anthropic: '',
  gemini: '',
  elevenlabs: '',
  elevenVoiceId: '21m00Tcm4TlvDq8ikWAM',
  removebg: '',
  proxyBase: '',
  proxySecret: '',
  videoEndpoint: '',
  videoApiKey: '',
  musicEndpoint: '',
  musicApiKey: '',
  canvaLink: 'https://www.canva.com/',
  capcutLink: 'https://www.capcut.com/editor',
};

export const SCRIPT_MODELS = {
  free: [{ id: 'free-ai', label: 'Free AI (No Key Needed)' }],
  gemini: [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Recommended)' },
    { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
    { id: 'gemini-3.5-pro', label: 'Gemini 3.5 Pro' },
    { id: 'gemini-3.0-flash', label: 'Gemini 3.0 Flash' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Legacy)' },
  ],
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { id: 'gpt-4o', label: 'GPT-4o' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini' },
  ],
  claude: [
    { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
    { id: 'claude-3-7-sonnet-20250219', label: 'Claude 3.7 Sonnet' },
    { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
  ],
};

export const TONE_SYSTEM_PROMPTS = {
  default: '',
  youtube:
    'You are an expert YouTube scriptwriter. Structure output with a strong Hook (0-15s), Intro, clear numbered Main Points, visual/B-roll cues in [brackets], and a concise Call-to-Action.',
  reels:
    'You are a short-form video creator for YouTube Shorts, Reels, and TikTok. Write punchy, high-retention 30-60 second scripts starting with an immediate scroll-stopping hook.',
  story:
    'You are a master narrator and storyteller. Write vivid, emotionally engaging, smooth voiceover-ready narration with natural pacing.',
  formal: 'Respond in a clear, structured, professional, and formal tone.',
  casual: 'Respond in a warm, conversational, easy-to-understand friendly tone.',
};

export const ELEVENLABS_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', label: 'Rachel (Calm Female)' },
  { id: 'pNInz6obpgDQGcFmaJgB', label: 'Adam (Deep Male)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Bella (Expressive Female)' },
  { id: 'ErXwobaYiN019PkySvjV', label: 'Antoni (Warm Male)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', label: 'Josh (Narrative Male)' },
];

export const IMAGE_MODELS = [
  { id: 'gpt-image-1', label: 'GPT Image 1' },
  { id: 'dall-e-3', label: 'DALL-E 3' },
];

export const IMAGE_ASPECT_RATIOS = [
  { id: '1:1', label: '1:1 (Square)' },
  { id: '16:9', label: '16:9 (YouTube / Landscape)' },
  { id: '9:16', label: '9:16 (Reels / Shorts)' },
];

export function sanitizeExternalUrl(url, fallback) {
  try {
    const parsed = new URL((url || '').trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fall through to fallback
  }
  return fallback;
}

export function loadApiKeys() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...DEFAULT_KEYS, ...raw };
  } catch {
    return { ...DEFAULT_KEYS };
  }
}

export function saveApiKeys(keys) {
  const cleaned = {
    ...DEFAULT_KEYS,
    ...keys,
    canvaLink: sanitizeExternalUrl(keys.canvaLink, DEFAULT_KEYS.canvaLink),
    capcutLink: sanitizeExternalUrl(keys.capcutLink, DEFAULT_KEYS.capcutLink),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
  return cleaned;
}

export function clearApiKeys() {
  localStorage.removeItem(STORAGE_KEY);
  return { ...DEFAULT_KEYS };
}

async function safeParseJson(res, lang) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      res.ok
        ? t(lang, 'errors.invalidResponse')
        : `HTTP ${res.status}: ${text.slice(0, 180)}`
    );
  }
}

async function consumeSSEStream(res, onEvent, signal) {
  const reader = res.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          onEvent(JSON.parse(payload));
        } catch {
          // ignore partial or non-JSON keep-alive lines
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function generateScript({
  provider,
  model,
  messages,
  tone = 'default',
  thinkingMode = false,
  extraSystemContext = '',
  keys,
  lang = 'en',
  signal,
  onChunk,
}) {
  const tonePrompt = TONE_SYSTEM_PROMPTS[tone] || '';
  const systemPrompt = [
    thinkingMode ? THINKING_ADVISOR_PROMPT : '',
    tonePrompt,
    extraSystemContext,
  ]
    .filter(Boolean)
    .join('\n\n');
  const selectedModel = model || SCRIPT_MODELS[provider]?.[0]?.id;

  if (provider === 'free') {
    return generateFreeAiReply({
      messages,
      systemPrompt,
      lang,
      thinkingMode,
      signal,
      onChunk,
    });
  }

  if (provider === 'openai') {
    if (!keys.openai) throw new Error(t(lang, 'errors.missingOpenAI'));

    const apiMessages = [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const useStream = Boolean(onChunk);
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${keys.openai.trim()}`,
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: apiMessages,
        stream: useStream,
      }),
      signal,
    });

    if (!res.ok) {
      const errData = await safeParseJson(res, lang);
      throw new Error(errData?.error?.message || `OpenAI Error (${res.status})`);
    }

    if (useStream && res.body) {
      let fullText = '';
      await consumeSSEStream(
        res,
        (json) => {
          const delta = json?.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            onChunk(fullText);
          }
        },
        signal
      );
      return fullText || t(lang, 'errors.invalidResponse');
    }

    const data = await safeParseJson(res, lang);
    return data?.choices?.[0]?.message?.content || t(lang, 'errors.invalidResponse');
  }

  if (provider === 'gemini') {
    if (!keys.gemini) throw new Error(t(lang, 'errors.missingGemini'));

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const payload = {
      contents,
      ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
    };

    const callGeminiModel = async (modelId) => {
      const useStream = Boolean(onChunk);
      const endpoint = useStream
        ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            modelId
          )}:streamGenerateContent?alt=sse`
        : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            modelId
          )}:generateContent`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': keys.gemini.trim(),
        },
        body: JSON.stringify(payload),
        signal,
      });

      if (!res.ok) {
        const errData = await safeParseJson(res, lang);
        const errMsg = errData?.error?.message || `Gemini Error (${res.status})`;
        const err = new Error(errMsg);
        err.status = res.status;
        throw err;
      }

      if (useStream && res.body) {
        let fullText = '';
        await consumeSSEStream(
          res,
          (json) => {
            const parts = json?.candidates?.[0]?.content?.parts || [];
            for (const part of parts) {
              if (part?.text) {
                fullText += part.text;
                onChunk(fullText);
              }
            }
          },
          signal
        );
        return fullText || t(lang, 'errors.invalidResponse');
      }

      const data = await safeParseJson(res, lang);
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || t(lang, 'errors.invalidResponse');
    };

    const discoverAvailableGeminiModel = async (excludeModel) => {
      try {
        const listRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
          headers: { 'x-goog-api-key': keys.gemini.trim() },
          signal,
        });
        if (!listRes.ok) return null;
        const listData = await safeParseJson(listRes, lang);
        const available = (listData?.models || [])
          .filter(
            (m) =>
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes('generateContent')
          )
          .map((m) => String(m.name || '').replace(/^models\//, ''))
          .filter((name) => name && name !== excludeModel && name.startsWith('gemini'));

        const preferredOrder = [
          'gemini-3.5-flash-lite',
          'gemini-3.5-flash',
          'gemini-3.0-flash-lite',
          'gemini-3.0-flash',
          'gemini-2.5-flash-lite',
          'gemini-2.5-flash',
          'gemini-2.0-flash',
        ];
        for (const pref of preferredOrder) {
          if (available.includes(pref)) return pref;
        }
        return (
          available.find((n) => n.includes('flash-lite')) ||
          available.find((n) => n.includes('flash')) ||
          available[0] ||
          null
        );
      } catch {
        return null;
      }
    };

    const cachedModel =
      typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem('omni_gemini_working_model')
        : null;
    const primaryModel =
      !model && cachedModel ? cachedModel : selectedModel || 'gemini-3.5-flash-lite';

    try {
      const result = await callGeminiModel(primaryModel);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('omni_gemini_working_model', primaryModel);
      }
      return result;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      const isModelIssue =
        err?.status === 400 ||
        err?.status === 404 ||
        /no longer available|not found|deprecated|not supported/i.test(err?.message || '');

      if (!isModelIssue) throw err;

      // Extract suggested model from error message if Google explicitly names one (e.g. models/gemini-3.5-flash-lite)
      const suggestedMatch = (err?.message || '').match(/models\/(gemini-[a-z0-9.-]+)/i);
      const suggested =
        suggestedMatch?.[1] && suggestedMatch[1] !== primaryModel
          ? suggestedMatch[1]
          : null;

      const fallbackModel = suggested || (await discoverAvailableGeminiModel(primaryModel));
      if (!fallbackModel || fallbackModel === primaryModel) {
        throw err;
      }

      const retryResult = await callGeminiModel(fallbackModel);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('omni_gemini_working_model', fallbackModel);
      }
      return retryResult;
    }
  }

  if (provider === 'claude') {
    if (!keys.anthropic) throw new Error(t(lang, 'errors.missingAnthropic'));

    const hasProxy = Boolean(keys.proxyBase?.trim());
    const endpoint = hasProxy
      ? `${keys.proxyBase.trim().replace(/\/$/, '')}/claude`
      : 'https://api.anthropic.com/v1/messages';

    const headers = {
      'Content-Type': 'application/json',
      'x-api-key': keys.anthropic.trim(),
    };

    if (hasProxy) {
      if (keys.proxySecret?.trim()) {
        headers['x-proxy-secret'] = keys.proxySecret.trim();
      }
    } else {
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
    }

    const useStream = Boolean(onChunk);
    const body = {
      model: selectedModel,
      max_tokens: 2048,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: useStream,
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    });

    if (!res.ok) {
      const errData = await safeParseJson(res, lang);
      throw new Error(errData?.error?.message || errData?.error || `Claude API Error (${res.status})`);
    }

    if (useStream && res.body && res.headers.get('Content-Type')?.includes('text/event-stream')) {
      let fullText = '';
      await consumeSSEStream(
        res,
        (json) => {
          if (json?.type === 'error') {
            throw new Error(json?.error?.message || 'Claude stream error');
          }
          if (json?.type === 'content_block_delta' && json?.delta?.text) {
            fullText += json.delta.text;
            onChunk(fullText);
          }
        },
        signal
      );
      return fullText || t(lang, 'errors.invalidResponse');
    }

    const data = await safeParseJson(res, lang);
    return data?.content?.[0]?.text || t(lang, 'errors.invalidResponse');
  }

  throw new Error(t(lang, 'errors.unsupportedProvider'));
}

export async function generateVoiceover({
  text,
  keys,
  voiceId,
  modelId = 'eleven_multilingual_v2',
  stability = 0.5,
  lang = 'en',
  signal,
}) {
  if (!keys.elevenlabs) throw new Error(t(lang, 'errors.missingElevenLabs'));
  const targetVoice = (voiceId || keys.elevenVoiceId || DEFAULT_KEYS.elevenVoiceId).trim();

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoice)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
        'xi-api-key': keys.elevenlabs.trim(),
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: Number(stability),
          similarity_boost: 0.75,
        },
      }),
      signal,
    }
  );

  if (!res.ok) {
    const errData = await safeParseJson(res, lang).catch(() => null);
    throw new Error(
      errData?.detail?.message || errData?.detail || `ElevenLabs API Error (${res.status})`
    );
  }

  const blob = await res.blob();
  return { blob, url: URL.createObjectURL(blob) };
}

function mapImageSize(model, aspectRatio) {
  if (model === 'gpt-image-1') {
    if (aspectRatio === '16:9') return '1536x1024';
    if (aspectRatio === '9:16') return '1024x1536';
    return '1024x1024';
  }
  if (aspectRatio === '16:9') return '1792x1024';
  if (aspectRatio === '9:16') return '1024x1792';
  return '1024x1024';
}

export async function generateImage({
  prompt,
  styleContext = '',
  keys,
  model = 'gpt-image-1',
  aspectRatio = '1:1',
  quality = 'standard',
  lang = 'en',
  signal,
}) {
  if (!keys.openai) throw new Error(t(lang, 'errors.missingOpenAI'));

  const finalPrompt = (
    styleContext ? `${prompt.trim()}. ${styleContext.replace(/\n+/g, ' ').trim()}` : prompt.trim()
  ).slice(0, 3800);

  const payload = {
    model,
    prompt: finalPrompt,
    size: mapImageSize(model, aspectRatio),
  };
  if (model === 'dall-e-3') {
    payload.quality = quality === 'high' ? 'hd' : 'standard';
  } else {
    payload.quality = quality === 'high' ? 'high' : 'medium';
  }

  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${keys.openai.trim()}`,
    },
    body: JSON.stringify(payload),
    signal,
  });

  const data = await safeParseJson(res, lang);
  if (!res.ok) {
    throw new Error(data?.error?.message || `Image Generation Error (${res.status})`);
  }

  const first = data?.data?.[0];
  if (first?.b64_json) {
    return {
      url: `data:image/png;base64,${first.b64_json}`,
      revisedPrompt: first.revised_prompt || '',
      isDataUrl: true,
    };
  }
  if (first?.url) {
    return {
      url: first.url,
      revisedPrompt: first.revised_prompt || '',
      isDataUrl: false,
    };
  }

  throw new Error(t(lang, 'errors.invalidResponse'));
}

export async function generateAvatar({
  description,
  avatarStyle = '3D Stylized Pixar-like',
  mood = 'Confident & Friendly',
  background = 'Soft Indigo Studio Glow',
  styleContext = '',
  referenceFile = null,
  keys,
  model = 'gpt-image-1',
  lang = 'en',
  signal,
}) {
  if (!keys.openai) throw new Error(t(lang, 'errors.missingOpenAI'));

  const fullPrompt = [
    `Create a centered high-resolution profile avatar portrait (${avatarStyle} style).`,
    description?.trim() ? `Subject details: ${description.trim()}.` : '',
    `Expression & vibe: ${mood}.`,
    `Background: ${background}.`,
    'Clean framing suitable for circular social profile pictures, sharp focus on face, studio lighting.',
    styleContext ? `Additional creator aesthetic: ${styleContext}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (referenceFile && model === 'gpt-image-1') {
    const formData = new FormData();
    formData.append('model', 'gpt-image-1');
    formData.append('image', referenceFile, referenceFile.name || 'reference.png');
    formData.append('prompt', fullPrompt);
    formData.append('size', '1024x1024');

    const res = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${keys.openai.trim()}`,
      },
      body: formData,
      signal,
    });

    const data = await safeParseJson(res, lang);
    if (!res.ok) {
      throw new Error(data?.error?.message || `Avatar Edit Error (${res.status})`);
    }
    const first = data?.data?.[0];
    if (first?.b64_json) {
      return { url: `data:image/png;base64,${first.b64_json}`, isDataUrl: true, prompt: fullPrompt };
    }
    if (first?.url) {
      return { url: first.url, isDataUrl: false, prompt: fullPrompt };
    }
    throw new Error(t(lang, 'errors.invalidResponse'));
  }

  const img = await generateImage({
    prompt: fullPrompt,
    keys,
    model,
    aspectRatio: '1:1',
    quality: 'high',
    lang,
    signal,
  });
  return { ...img, prompt: fullPrompt };
}

function extractMediaFields(data) {
  if (!data || typeof data !== 'object') return { mediaUrl: '', pollUrl: '', status: '' };

  const findUrl = (candidates) => {
    for (const c of candidates) {
      if (typeof c === 'string' && /^https?:\/\//i.test(c)) return c;
      if (Array.isArray(c)) {
        const firstStr = c.find((item) => typeof item === 'string' && /^https?:\/\//i.test(item));
        if (firstStr) return firstStr;
        const firstObj = c.find((item) => item && typeof item.url === 'string');
        if (firstObj) return firstObj.url;
      }
    }
    return '';
  };

  const mediaUrl = findUrl([
    data.video_url,
    data.audio_url,
    data.media_url,
    data.url,
    data.output,
    data.video?.url,
    data.audio?.url,
    data.data?.video_url,
    data.data?.audio_url,
    data.data?.url,
    data.data?.[0]?.video_url,
    data.data?.[0]?.audio_url,
    data.data?.[0]?.url,
    data.result?.url,
  ]);

  const pollUrl = findUrl([
    data.status_url,
    data.poll_url,
    data.urls?.get,
    data.data?.status_url,
    data.data?.poll_url,
  ]);

  const status = data.status || data.state || data.data?.status || '';
  return { mediaUrl, pollUrl, status };
}

export async function generateCustomMedia({
  type,
  prompt,
  style = '',
  duration = 5,
  keys,
  lang = 'en',
  signal,
}) {
  const proxyBase = keys.proxyBase?.trim();
  const endpoint = (type === 'video' ? keys.videoEndpoint : keys.musicEndpoint)?.trim();
  const authToken = (type === 'video' ? keys.videoApiKey : keys.musicApiKey)?.trim();

  if (!proxyBase) throw new Error(t(lang, 'errors.missingProxy'));
  if (!endpoint) throw new Error(t(lang, 'errors.missingEndpoint'));

  const headers = {
    'Content-Type': 'application/json',
    'x-target-url': endpoint,
  };
  if (keys.proxySecret?.trim()) {
    headers['x-proxy-secret'] = keys.proxySecret.trim();
  }
  if (authToken) {
    headers.Authorization = authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`;
  }

  const payload = {
    prompt,
    ...(style.trim() ? { style: style.trim() } : {}),
    ...(duration ? { duration: Number(duration) } : {}),
  };

  const res = await fetch(`${proxyBase.replace(/\/$/, '')}/media-proxy`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
  });

  const contentType = res.headers.get('Content-Type') || '';
  if (res.ok && (contentType.startsWith('video/') || contentType.startsWith('audio/'))) {
    const blob = await res.blob();
    return {
      mediaUrl: URL.createObjectURL(blob),
      isBlob: true,
      pollUrl: '',
      status: 'completed',
      raw: { contentType, sizeBytes: blob.size },
    };
  }

  const data = await safeParseJson(res, lang);
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.error || `Media API Error (${res.status})`);
  }

  const extracted = extractMediaFields(data);
  return { ...extracted, isBlob: false, raw: data };
}

export async function pollCustomMedia({ pollUrl, type, keys, lang = 'en', signal }) {
  const proxyBase = keys.proxyBase?.trim();
  const authToken = (type === 'video' ? keys.videoApiKey : keys.musicApiKey)?.trim();

  if (!proxyBase) throw new Error(t(lang, 'errors.missingProxy'));
  if (!pollUrl?.trim()) throw new Error(t(lang, 'errors.missingEndpoint'));

  const headers = {
    'x-target-url': pollUrl.trim(),
  };
  if (keys.proxySecret?.trim()) {
    headers['x-proxy-secret'] = keys.proxySecret.trim();
  }
  if (authToken) {
    headers.Authorization = authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`;
  }

  const res = await fetch(`${proxyBase.replace(/\/$/, '')}/media-proxy`, {
    method: 'GET',
    headers,
    signal,
  });

  const data = await safeParseJson(res, lang);
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.error || `Status Poll Error (${res.status})`);
  }

  const extracted = extractMediaFields(data);
  return { ...extracted, isBlob: false, raw: data };
}

export async function sendToConnector({
  connector,
  title = 'Omni AI Studio Output',
  content = '',
  mediaUrl = '',
  keys = {},
  lang = 'en',
}) {
  const target = (connector?.url || '').trim();
  if (!/^https:\/\//i.test(target)) {
    throw new Error(t(lang, 'errors.invalidUrl'));
  }

  let bodyObj;
  if (connector.type === 'discord') {
    const bodyText = `**${title}**\n${content}${mediaUrl ? `\n${mediaUrl}` : ''}`.slice(0, 1950);
    bodyObj = { content: bodyText };
  } else if (connector.type === 'slack' || connector.type === 'telegram') {
    const bodyText = `*${title}*\n${content}${mediaUrl ? `\n${mediaUrl}` : ''}`.slice(0, 2900);
    bodyObj = { text: bodyText };
  } else {
    bodyObj = {
      source: 'Omni AI Studio',
      title,
      content,
      mediaUrl: mediaUrl || undefined,
      timestamp: new Date().toISOString(),
    };
  }

  const proxyBase = keys.proxyBase?.trim();
  const useProxy = Boolean(proxyBase);
  const fetchUrl = useProxy ? `${proxyBase.replace(/\/$/, '')}/connector-proxy` : target;

  const headers = { 'Content-Type': 'application/json' };
  if (useProxy) {
    headers['x-target-url'] = target;
    if (keys.proxySecret?.trim()) {
      headers['x-proxy-secret'] = keys.proxySecret.trim();
    }
  }
  if (connector.authHeader?.trim()) {
    headers.Authorization = connector.authHeader.trim();
  }

  const res = await fetch(fetchUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(bodyObj),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Connector HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`);
  }
  return true;
}

export async function testConnection({ target, keys, lang = 'en' }) {
  if (target === 'openai') {
    if (!keys.openai) throw new Error(t(lang, 'errors.missingOpenAI'));
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${keys.openai.trim()}` },
    });
    if (!res.ok) {
      const data = await safeParseJson(res, lang).catch(() => ({}));
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }
    return true;
  }

  if (target === 'gemini') {
    if (!keys.gemini) throw new Error(t(lang, 'errors.missingGemini'));
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': keys.gemini.trim() },
    });
    if (!res.ok) {
      const data = await safeParseJson(res, lang).catch(() => ({}));
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }
    return true;
  }

  if (target === 'elevenlabs') {
    if (!keys.elevenlabs) throw new Error(t(lang, 'errors.missingElevenLabs'));
    const res = await fetch('https://api.elevenlabs.io/v1/user', {
      headers: { 'xi-api-key': keys.elevenlabs.trim() },
    });
    if (!res.ok) {
      const data = await safeParseJson(res, lang).catch(() => ({}));
      throw new Error(data?.detail?.message || `HTTP ${res.status}`);
    }
    return true;
  }

  if (target === 'proxy') {
    if (!keys.proxyBase) throw new Error(t(lang, 'errors.missingProxy'));
    const res = await fetch(`${keys.proxyBase.trim().replace(/\/$/, '')}/health`);
    const data = await safeParseJson(res, lang);
    if (!res.ok || data?.status !== 'ok') {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return true;
  }

  return false;
}
