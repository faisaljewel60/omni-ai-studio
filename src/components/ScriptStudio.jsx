import React, { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Check,
  Download,
  Mic,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  User,
  Zap,
  ScrollText,
  Sliders,
  Subtitles,
  Hash,
  Send,
  Brain,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { SCRIPT_MODELS, generateScript, sendToConnector } from '../services/apiManager';
import { parseThinkingReply } from '../services/freeLiveBrain';
import { buildMemoryContext, learnFromInteraction, getSmartSuggestions } from '../services/memoryEngine';
import {
  buildPersonalizationContext,
  convertScriptToSrt,
  extractHashtags,
  enhancePromptLocally,
} from '../services/studioStore';
import { triggerBlobDownload } from '../utils/download';
import PromptComposer from './PromptComposer';

const TONE_KEYS = ['default', 'youtube', 'reels', 'story', 'formal', 'casual'];

export default function ScriptStudio({
  lang,
  keys,
  profile,
  skills,
  connectors,
  plugins,
  prompt,
  onPromptChange,
  messages,
  onMessagesChange,
  onNotify,
  onAddHistory,
  onSendToVoice,
  onSendToImage,
  onOpenExtensions,
  onOpenProfile,
}) {
  // Always default to Free Zero-API AI on load/refresh; user can manually switch to BYOK anytime
  const [provider, setProvider] = useState('free');
  const [model, setModel] = useState(SCRIPT_MODELS.free[0].id);
  const [tone, setTone] = useState('default');
  const [thinkingMode, setThinkingMode] = useState(true);
  const [openThinkingIds, setOpenThinkingIds] = useState({});
  const [streamingText, setStreamingText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [suggestions, setSuggestions] = useState(() => getSmartSuggestions('script', lang));
  const abortRef = useRef(null);

  useEffect(() => {
    setSuggestions(getSmartSuggestions('script', lang));
  }, [lang, messages.length]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const isPluginOn = (id) => Boolean(plugins?.some((p) => p.id === id && p.enabled));
  const activeSkillsCount = (skills || []).filter(
    (s) => s.enabled && (s.category === 'all' || s.category === 'script')
  ).length;
  const activeConnector = (connectors || []).find((c) => c.enabled && c.url?.trim());

  const handleProviderChange = (nextProvider) => {
    setProvider(nextProvider);
    setModel(SCRIPT_MODELS[nextProvider][0].id);
  };

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    onMessagesChange(nextMessages);
    onPromptChange('');
    setStreamingText('');
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const personalContext = buildPersonalizationContext({
        profile,
        skills,
        category: 'script',
      });
      const memoryContext = buildMemoryContext(trimmed);
      const extraSystemContext = [memoryContext, personalContext].filter(Boolean).join('\n\n');

      let reply = await generateScript({
        provider,
        model,
        messages: nextMessages,
        tone,
        thinkingMode,
        extraSystemContext,
        keys,
        lang,
        signal: controller.signal,
        onChunk: (partial) => setStreamingText(partial),
      });

      if (
        isPluginOn('plugin-auto-brand') &&
        profile?.brandSignature?.trim() &&
        !reply.includes(profile.brandSignature.trim())
      ) {
        reply = `${reply.trim()}\n\n— ${profile.brandSignature.trim()}`;
      }

      // Automatically update AI Long-Term Memory from this interaction
      learnFromInteraction({ userText: trimmed, aiReply: reply });

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        provider,
        model,
      };
      onMessagesChange([...nextMessages, assistantMsg]);
      setStreamingText('');
      onAddHistory?.({
        type: 'script',
        prompt: trimmed,
        output: reply,
        meta: `${provider} · ${model}`,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        onNotify?.('info', t(lang, 'cancelled'));
      } else {
        onNotify?.('error', err?.message || 'Script generation failed');
        onPromptChange(trimmed);
        onMessagesChange(messages);
      }
      setStreamingText('');
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify?.('success', t(lang, 'copied'));
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify?.('error', 'Clipboard unavailable');
    }
  };

  const handleDownloadText = (text) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, `omni-script-${Date.now()}.md`);
  };

  const handleExportSrt = (text) => {
    const srt = convertScriptToSrt(text);
    if (!srt) return;
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, `omni-subtitles-${Date.now()}.srt`);
  };

  const handleCopyHashtags = async (text) => {
    const tags = extractHashtags(text, profile?.interests || []);
    if (!tags) return;
    try {
      await navigator.clipboard.writeText(tags);
      onNotify?.('success', `${t(lang, 'copied')} ${tags}`);
    } catch {
      onNotify?.('info', tags);
    }
  };

  const handlePushToConnector = async (text) => {
    if (!activeConnector) {
      onNotify?.('info', t(lang, 'studioBadges.noActiveConnector'));
      return;
    }
    try {
      await sendToConnector({
        connector: activeConnector,
        title: `Script (${model})`,
        content: text,
        keys,
        lang,
      });
      onNotify?.('success', `${activeConnector.name}: ${t(lang, 'studioBadges.sentToConnector')}`);
    } catch (err) {
      onNotify?.('error', err?.message || 'Connector error');
    }
  };

  const handleEnhance = () => {
    const enhanced = enhancePromptLocally({
      prompt,
      profile,
      skills,
      category: 'script',
    });
    if (enhanced) onPromptChange(enhanced);
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    onMessagesChange([]);
    setStreamingText('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t(lang, 'tabs.script')}</h2>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value)}
            aria-label={t(lang, 'script.provider')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="free">Free AI (Default · No Key)</option>
            <option value="gemini">Google Gemini{keys.gemini?.trim() ? ' ✓' : ''}</option>
            <option value="openai">OpenAI ChatGPT{keys.openai?.trim() ? ' ✓' : ''}</option>
            <option value="claude">Anthropic Claude{keys.anthropic?.trim() ? ' ✓' : ''}</option>
          </select>

          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            aria-label={t(lang, 'script.model')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
          >
            {SCRIPT_MODELS[provider].map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            aria-label={t(lang, 'script.tone')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
          >
            {TONE_KEYS.map((key) => (
              <option key={key} value={key}>
                {t(lang, `script.tones.${key}`)}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 transition"
            >
              <RotateCcw size={13} />
              {t(lang, 'script.newChat')}
            </button>
          )}
        </div>
      </div>

      {/* Live Personalization, Thinking & Active Skills Bar */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => setThinkingMode((v) => !v)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full border transition ${
            thinkingMode
              ? 'bg-violet-600/25 border-violet-500/50 text-violet-200'
              : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Brain size={12} />
          {t(lang, 'thinking.toggle')}: {thinkingMode ? 'ON' : 'OFF'}
        </button>

        {activeSkillsCount > 0 && (
          <button
            type="button"
            onClick={onOpenExtensions}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/30 transition"
          >
            <Zap size={12} />
            {t(lang, 'studioBadges.activeSkills')}: {activeSkillsCount}
          </button>
        )}
        {profile?.customInstructionsEnabled && profile?.customInstructions?.trim() && (
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 transition"
          >
            <ScrollText size={12} />
            {t(lang, 'studioBadges.customInstrOn')}
          </button>
        )}
        {profile?.applyToAll && (
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 hover:border-indigo-500/50 transition"
          >
            <Sliders size={12} />
            {profile.writingStyle}
          </button>
        )}
      </div>

      {/* Auto-Updated Smart Memory Topic Suggestions */}
      {messages.length === 0 && suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="flex items-center gap-1 text-violet-300 font-medium me-1">
            <Sparkles size={12} />
            {lang.startsWith('bn') ? 'স্মার্ট সাজেশন:' : 'Smart Ideas:'}
          </span>
          {suggestions.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onPromptChange(item)}
              className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500/40 text-slate-300 hover:text-indigo-200 transition"
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {provider === 'claude' && (
        <p className="text-xs text-indigo-300/80">{t(lang, 'script.directClaudeHint')}</p>
      )}

      <PromptComposer
        lang={lang}
        value={prompt}
        onChange={onPromptChange}
        placeholder={t(lang, 'promptPlaceholder')}
        loading={loading}
        onGenerate={handleGenerate}
        onCancel={handleCancel}
        onEnhancePrompt={isPluginOn('plugin-prompt-enhancer') ? handleEnhance : undefined}
        openAiKey={keys.openai}
        onNotify={onNotify}
      />

      <p className="text-xs text-slate-400">{t(lang, 'voiceNote')}</p>

      {(messages.length > 0 || streamingText) && (
        <div className="space-y-3">
          {messages.map((msg) => {
            const parsed =
              msg.role === 'assistant'
                ? parseThinkingReply(msg.content)
                : { thinking: '', answer: msg.content };
            const isThinkingOpen = Boolean(openThinkingIds[msg.id]);

            return (
              <div
                key={msg.id}
                className={`rounded-2xl p-4 border ${
                  msg.role === 'user'
                    ? 'bg-indigo-950/30 border-indigo-500/30'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                    {msg.role === 'user' ? (
                      <User size={14} className="text-indigo-400" />
                    ) : (
                      <Sparkles size={14} className="text-emerald-400" />
                    )}
                    <span>
                      {msg.role === 'user'
                        ? t(lang, 'script.you')
                        : `${t(lang, 'script.assistant')} (${msg.model})`}
                    </span>
                  </div>

                  {msg.role === 'assistant' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, parsed.answer)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition"
                      >
                        {copiedId === msg.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        {t(lang, 'copy')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadText(parsed.answer)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition"
                      >
                        <Download size={13} />
                        .md
                      </button>
                      {isPluginOn('plugin-srt-exporter') && (
                        <button
                          type="button"
                          onClick={() => handleExportSrt(parsed.answer)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 text-amber-300 text-xs transition"
                        >
                          <Subtitles size={13} />
                          {t(lang, 'studioBadges.exportSrt')}
                        </button>
                      )}
                      {isPluginOn('plugin-hashtag-pack') && (
                        <button
                          type="button"
                          onClick={() => handleCopyHashtags(parsed.answer)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/35 text-sky-300 text-xs transition"
                        >
                          <Hash size={13} />
                          {t(lang, 'studioBadges.copyHashtags')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSendToVoice?.(parsed.answer)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 text-xs transition"
                      >
                        <Mic size={13} />
                        {t(lang, 'script.sendToVoice')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendToImage?.(parsed.answer.slice(0, 450))}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-600/20 hover:bg-fuchsia-600/40 text-fuchsia-300 text-xs transition"
                      >
                        <ImageIcon size={13} />
                        {t(lang, 'script.sendToImage')}
                      </button>
                      {activeConnector && (
                        <button
                          type="button"
                          onClick={() => handlePushToConnector(parsed.answer)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-xs transition"
                        >
                          <Send size={13} />
                          {activeConnector.name}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {parsed.thinking && (
                  <div className="mb-3 bg-violet-950/30 border border-violet-500/30 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenThinkingIds((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                      }
                      className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-medium text-violet-300 hover:bg-violet-950/50 transition"
                    >
                      <span className="flex items-center gap-1.5">
                        <Brain size={13} />
                        {t(lang, 'thinking.processLabel')}
                      </span>
                      {isThinkingOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {isThinkingOpen && (
                      <div className="px-3 pb-3 pt-1 text-xs text-violet-200/85 whitespace-pre-wrap leading-relaxed border-t border-violet-500/20">
                        {parsed.thinking}
                      </div>
                    )}
                  </div>
                )}

                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                  {parsed.answer}
                </div>
              </div>
            );
          })}

          {streamingText && (
            <div className="rounded-2xl p-4 border bg-slate-900 border-indigo-500/40">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300 mb-2">
                <Sparkles size={14} className="animate-pulse" />
                <span>{t(lang, 'generating')}</span>
              </div>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                {streamingText}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
