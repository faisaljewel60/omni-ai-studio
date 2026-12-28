import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldAlert,
  Trash2,
  Wifi,
  Loader2,
} from 'lucide-react';
import { LANGUAGES, t } from '../i18n/translations';
import { testConnection } from '../services/apiManager';

const FIELD_SECTIONS = [
  {
    titleKey: 'settings.sectionAi',
    fields: [
      { key: 'openai', secret: true, testTarget: 'openai', placeholderKey: 'key' },
      { key: 'gemini', secret: true, testTarget: 'gemini', placeholderKey: 'key' },
      { key: 'anthropic', secret: true, placeholderKey: 'key' },
      { key: 'elevenlabs', secret: true, testTarget: 'elevenlabs', placeholderKey: 'key' },
      { key: 'elevenVoiceId', secret: false, placeholderKey: 'voiceId' },
      { key: 'removebg', secret: true, placeholderKey: 'key' },
    ],
  },
  {
    titleKey: 'settings.sectionProxy',
    fields: [
      { key: 'proxyBase', secret: false, testTarget: 'proxy', placeholderKey: 'url' },
      { key: 'proxySecret', secret: true, placeholderKey: 'secret' },
      { key: 'videoEndpoint', secret: false, placeholderKey: 'url' },
      { key: 'videoApiKey', secret: true, placeholderKey: 'key' },
      { key: 'musicEndpoint', secret: false, placeholderKey: 'url' },
      { key: 'musicApiKey', secret: true, placeholderKey: 'key' },
    ],
  },
  {
    titleKey: 'settings.sectionLinks',
    fields: [
      { key: 'canvaLink', secret: false, placeholderKey: 'url' },
      { key: 'capcutLink', secret: false, placeholderKey: 'url' },
    ],
  },
];

export default function SettingsPanel({
  lang,
  onChangeLanguage,
  keys,
  onChangeKeys,
  onSave,
  onReset,
  onNotify,
}) {
  const [revealed, setRevealed] = useState({});
  const [testingTarget, setTestingTarget] = useState(null);

  const toggleReveal = (field) => {
    setRevealed((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleTest = async (target) => {
    setTestingTarget(target);
    try {
      await testConnection({ target, keys, lang });
      onNotify?.('success', `${target.toUpperCase()}: ${t(lang, 'settings.testOk')}`);
    } catch (err) {
      onNotify?.('error', `${target.toUpperCase()}: ${err?.message || 'Failed'}`);
    } finally {
      setTestingTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">{t(lang, 'tabs.settings')}</h2>

      <div className="bg-amber-950/40 border border-amber-500/35 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-200 leading-relaxed">
        <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
        <span>{t(lang, 'settings.storageWarning')}</span>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2">
        <label className="block text-xs font-medium text-slate-300">{t(lang, 'language')}</label>
        <select
          value={lang}
          onChange={(e) => onChangeLanguage(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      {FIELD_SECTIONS.map((section) => (
        <div
          key={section.titleKey}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-indigo-300">{t(lang, section.titleKey)}</h3>

          {section.fields.map(({ key, secret, testTarget, placeholderKey }) => (
            <div key={key}>
              <label className="block text-xs text-slate-400 mb-1.5">
                {t(lang, `settings.fields.${key}`)}
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={secret && !revealed[key] ? 'password' : 'text'}
                    value={keys[key] || ''}
                    onChange={(e) => onChangeKeys({ ...keys, [key]: e.target.value })}
                    placeholder={t(lang, `settings.placeholders.${placeholderKey}`)}
                    autoComplete="off"
                    spellCheck="false"
                    className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm outline-none pe-10"
                  />
                  {secret && (
                    <button
                      type="button"
                      onClick={() => toggleReveal(key)}
                      aria-label={revealed[key] ? t(lang, 'settings.hide') : t(lang, 'settings.show')}
                      className="absolute inset-y-0 end-2 flex items-center text-slate-400 hover:text-slate-200 px-1"
                    >
                      {revealed[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>

                {testTarget && (
                  <button
                    type="button"
                    onClick={() => handleTest(testTarget)}
                    disabled={testingTarget !== null}
                    className="shrink-0 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 flex items-center gap-1.5 transition"
                  >
                    {testingTarget === testTarget ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Wifi size={14} className="text-emerald-400" />
                    )}
                    {testingTarget === testTarget
                      ? t(lang, 'settings.testing')
                      : t(lang, 'settings.testKey')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onSave}
          className="bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition"
        >
          <CheckCircle2 size={16} />
          {t(lang, 'saveKeys')}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition"
        >
          <Trash2 size={14} />
          {t(lang, 'clearKeys')}
        </button>
      </div>
    </div>
  );
}
