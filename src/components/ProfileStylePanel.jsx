import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Plus,
  X,
  Sparkles,
  Sliders,
  Heart,
  ScrollText,
  UserCircle2,
  Brain,
  Trash2,
  Download,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  PRESET_INTERESTS,
  WRITING_STYLES,
  VISUAL_STYLES,
  VOICE_STYLES,
  buildPersonalizationContext,
} from '../services/studioStore';
import {
  loadMemory,
  setAutoLearnEnabled,
  deleteMemoryFact,
  clearAllMemory,
} from '../services/memoryEngine';
import { triggerBlobDownload } from '../utils/download';

const INSTRUCTION_PRESETS = [
  {
    label: 'YouTube Creator (BN/EN)',
    text: 'Always open with a 3-second curiosity hook, use short punchy sentences for voiceover, include [B-ROLL] visual cues, and end with 2 thumbnail title ideas.',
  },
  {
    label: 'Short Reels / Shorts Coach',
    text: 'Keep scripts under 130 words (45 seconds), high energy, direct second-person ("you"), zero fluff, and finish with a sharp call-to-comment.',
  },
  {
    label: 'Clear Educator',
    text: 'Explain concepts step-by-step using simple everyday analogies, bullet points, and a 3-point takeaway summary at the bottom.',
  },
  {
    label: 'Concise Executive',
    text: 'Be crisp, structured, and data-minded. Avoid hype, filler adjectives, or repetition. Deliver actionable points first.',
  },
];

export default function ProfileStylePanel({
  lang,
  profile,
  skills,
  onChangeProfile,
  onSaveProfile,
  onOpenAvatarStudio,
}) {
  const [customInterest, setCustomInterest] = useState('');
  const [memory, setMemory] = useState(loadMemory);

  useEffect(() => {
    setMemory(loadMemory());
  }, []);

  const handleToggleAutoLearn = (checked) => {
    setMemory(setAutoLearnEnabled(checked));
  };

  const handleDeleteFact = (id) => {
    setMemory(deleteMemoryFact(id));
  };

  const handleClearMemory = () => {
    setMemory(clearAllMemory());
  };

  const handleExportMemory = () => {
    const blob = new Blob([JSON.stringify(memory, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `omni-ai-memory-${Date.now()}.json`);
  };

  const toggleInterest = (tag) => {
    const exists = profile.interests.includes(tag);
    const next = exists
      ? profile.interests.filter((i) => i !== tag)
      : [...profile.interests, tag];
    onChangeProfile({ ...profile, interests: next });
  };

  const handleAddInterest = (e) => {
    e.preventDefault();
    const cleaned = customInterest.trim();
    if (!cleaned) return;
    if (!profile.interests.includes(cleaned)) {
      onChangeProfile({ ...profile, interests: [...profile.interests, cleaned] });
    }
    setCustomInterest('');
  };

  const allInterestOptions = [
    ...new Set([...PRESET_INTERESTS, ...(profile.interests || [])]),
  ];

  const contextPreview = buildPersonalizationContext({
    profile,
    skills,
    category: 'script',
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t(lang, 'profile.title')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'profile.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={onSaveProfile}
          className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl text-xs font-medium text-white flex items-center gap-1.5 transition"
        >
          <CheckCircle2 size={15} />
          {t(lang, 'profile.saveProfile')}
        </button>
      </div>

      {/* Creator Identity & Active Avatar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <button
          type="button"
          onClick={onOpenAvatarStudio}
          className="shrink-0 group relative"
          title={t(lang, 'tabs.avatar')}
        >
          {profile.activeAvatarUrl ? (
            <img
              src={profile.activeAvatarUrl}
              alt="Profile Avatar"
              className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500/60 group-hover:border-indigo-400 transition"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 group-hover:border-indigo-500 transition">
              <UserCircle2 size={34} />
            </div>
          )}
        </button>

        <div className="grid sm:grid-cols-3 gap-3 flex-1 w-full">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t(lang, 'profile.displayName')}
            </label>
            <input
              type="text"
              value={profile.displayName}
              onChange={(e) => onChangeProfile({ ...profile, displayName: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t(lang, 'profile.audience')}
            </label>
            <input
              type="text"
              value={profile.audience}
              onChange={(e) => onChangeProfile({ ...profile, audience: e.target.value })}
              placeholder="e.g. Young Tech Lovers, Students"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t(lang, 'profile.brandSignature')}
            </label>
            <input
              type="text"
              value={profile.brandSignature}
              onChange={(e) => onChangeProfile({ ...profile, brandSignature: e.target.value })}
              placeholder="Subscribe for more!"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* CUSTOM INSTRUCTIONS CARD */}
      <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
            <ScrollText size={16} />
            <span>{t(lang, 'profile.customInstrTitle')}</span>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(profile.customInstructionsEnabled)}
              onChange={(e) =>
                onChangeProfile({ ...profile, customInstructionsEnabled: e.target.checked })
              }
              className="accent-indigo-500 w-4 h-4 rounded"
            />
            {t(lang, 'profile.customInstrToggle')}
          </label>
        </div>

        <p className="text-xs text-slate-400">{t(lang, 'profile.customInstrHint')}</p>

        <textarea
          rows={4}
          value={profile.customInstructions || ''}
          onChange={(e) => onChangeProfile({ ...profile, customInstructions: e.target.value })}
          placeholder={t(lang, 'profile.customInstrPlaceholder')}
          className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl p-3 text-xs leading-relaxed text-slate-100 outline-none resize-y"
        />

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-slate-400 me-1">{t(lang, 'profile.presetsLabel')}</span>
          {INSTRUCTION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onChangeProfile({
                  ...profile,
                  customInstructionsEnabled: true,
                  customInstructions: preset.text,
                })
              }
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-500/50 text-[11px] text-slate-300 transition"
            >
              + {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* INTERESTS CARD */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-rose-300">
          <Heart size={16} />
          <span>{t(lang, 'profile.interestsTitle')}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {allInterestOptions.map((tag) => {
            const active = profile.interests.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleInterest(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition border ${
                  active
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span>{tag}</span>
                {active && <X size={12} />}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddInterest} className="flex gap-2 pt-1">
          <input
            type="text"
            value={customInterest}
            onChange={(e) => setCustomInterest(e.target.value)}
            placeholder={t(lang, 'profile.addInterestPlaceholder')}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="bg-slate-800 hover:bg-indigo-600 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1 transition"
          >
            <Plus size={14} />
            {t(lang, 'profile.addBtn')}
          </button>
        </form>
      </div>

      {/* STYLES CARD */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <Sliders size={16} />
            <span>{t(lang, 'profile.stylesTitle')}</span>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(profile.applyToAll)}
              onChange={(e) => onChangeProfile({ ...profile, applyToAll: e.target.checked })}
              className="accent-indigo-500 w-4 h-4 rounded"
            />
            {t(lang, 'profile.applyToAll')}
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              {t(lang, 'profile.writingStyle')}
            </label>
            <select
              value={profile.writingStyle}
              onChange={(e) => onChangeProfile({ ...profile, writingStyle: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
            >
              {WRITING_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              {t(lang, 'profile.visualStyle')}
            </label>
            <select
              value={profile.visualStyle}
              onChange={(e) => onChangeProfile({ ...profile, visualStyle: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
            >
              {VISUAL_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              {t(lang, 'profile.voiceStyle')}
            </label>
            <select
              value={profile.voiceStyle}
              onChange={(e) => onChangeProfile({ ...profile, voiceStyle: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
            >
              {VOICE_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* SELF-LEARNING AI MEMORY & KNOWLEDGE CARD */}
      <div className="bg-slate-900 border border-violet-500/40 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-300">
              <Brain size={16} />
              <span>
                {lang.startsWith('bn')
                  ? 'স্বয়ংক্রিয় এআই মেমোরি ও নলেজ (Auto-Learning Memory)'
                  : 'Self-Learning AI Memory & Knowledge'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lang.startsWith('bn')
                ? `আপনি যত কথা বলবেন, AI নিজে থেকেই আপনার তথ্য, পছন্দ, লক্ষ্য ও আলোচনার বিষয় শিখে প্রতিদিন আপডেট করবে। (মোট ${memory.totalInteractions}টি আলোচনা বিশ্লেষিত)`
                : `Automatically analyzes every conversation to learn your facts, preferences, goals, and topics day by day. (${memory.totalInteractions} interactions analyzed)`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(memory.autoLearn)}
                onChange={(e) => handleToggleAutoLearn(e.target.checked)}
                className="accent-violet-500 w-4 h-4 rounded"
              />
              {lang.startsWith('bn') ? 'অটো লার্নিং চালু' : 'Auto-Learn'}
            </label>
            <button
              type="button"
              onClick={handleExportMemory}
              className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-200 transition"
            >
              <Download size={12} />
              JSON
            </button>
            {memory.facts.length > 0 && (
              <button
                type="button"
                onClick={handleClearMemory}
                className="flex items-center gap-1 bg-slate-800 hover:bg-rose-600/80 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-300 hover:text-white transition"
              >
                <Trash2 size={12} />
                {t(lang, 'clear')}
              </button>
            )}
          </div>
        </div>

        {/* Learned Facts */}
        {memory.facts.length === 0 ? (
          <p className="text-xs text-slate-500 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
            {lang.startsWith('bn')
              ? 'এখনো কোনো মেমোরি সেভ হয়নি। Live Voice Chat বা Script-এ কথা বলুন (যেমন: "আমার নাম ...", "আমি ঢাকায় থাকি", "আমি ইউটিউব চ্যানেল বানাতে চাই") — AI নিজে থেকেই মনে রাখবে!'
              : 'No learned memories yet. Just talk naturally in Live Voice Chat or Script & Chat (e.g. "My name is...", "I want to build...") — AI will learn and save automatically!'}
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-2">
            {memory.facts.map((fact) => (
              <div
                key={fact.id}
                className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2.5 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-violet-300 font-semibold">
                    {fact.type} · {fact.key} {fact.count > 1 ? `(${fact.count}×)` : ''}
                  </span>
                  <p className="text-xs text-slate-200 mt-0.5 break-words">{fact.value}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteFact(fact.id)}
                  className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 shrink-0"
                  title={t(lang, 'clear')}
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Day-by-Day Gathered Topic Knowledge */}
        {Object.keys(memory.topics || {}).length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <span className="text-[11px] text-slate-400 block">
              {lang.startsWith('bn') ? 'অটো শেখা আলোচনার বিষয়সমূহ:' : 'Automatically Gathered Knowledge Topics:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(memory.topics)
                .sort((a, b) => b[1].count - a[1].count)
                .map(([topic, info]) => (
                  <span
                    key={topic}
                    className="px-2.5 py-1 rounded-full bg-violet-600/20 border border-violet-500/35 text-[11px] text-violet-200"
                  >
                    {topic} · {info.count}×
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Live AI Context Preview */}
      {contextPreview && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-300">
            <Sparkles size={14} />
            <span>{t(lang, 'profile.livePreview')}</span>
          </div>
          <pre className="text-[11px] text-slate-400 whitespace-pre-wrap leading-relaxed">
            {contextPreview}
          </pre>
        </div>
      )}
    </div>
  );
}
