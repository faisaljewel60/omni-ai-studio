import React from 'react';
import { ExternalLink, Sparkles, Settings as SettingsIcon } from 'lucide-react';
import { t } from '../i18n/translations';
import { DEFAULT_KEYS, sanitizeExternalUrl } from '../services/apiManager';

export default function IntegrationsPanel({ lang, keys, onOpenSettings }) {
  const canvaHref = sanitizeExternalUrl(keys.canvaLink, DEFAULT_KEYS.canvaLink);
  const capcutHref = sanitizeExternalUrl(keys.capcutLink, DEFAULT_KEYS.capcutLink);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">{t(lang, 'integrations.title')}</h2>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 transition"
        >
          <SettingsIcon size={14} />
          {t(lang, 'openSettings')}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <a
          href={canvaHref}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-slate-900 border border-slate-800 hover:border-indigo-500 rounded-2xl p-6 flex items-center justify-between gap-4 transition group"
        >
          <div>
            <h3 className="font-semibold text-lg group-hover:text-indigo-300 transition">
              {t(lang, 'integrations.canvaTitle')}
            </h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {t(lang, 'integrations.canvaDesc')}
            </p>
          </div>
          <span className="shrink-0 bg-indigo-600/20 text-indigo-300 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5">
            {t(lang, 'integrations.openTool')}
            <ExternalLink size={14} />
          </span>
        </a>

        <a
          href={capcutHref}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-slate-900 border border-slate-800 hover:border-indigo-500 rounded-2xl p-6 flex items-center justify-between gap-4 transition group"
        >
          <div>
            <h3 className="font-semibold text-lg group-hover:text-indigo-300 transition">
              {t(lang, 'integrations.capcutTitle')}
            </h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {t(lang, 'integrations.capcutDesc')}
            </p>
          </div>
          <span className="shrink-0 bg-indigo-600/20 text-indigo-300 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5">
            {t(lang, 'integrations.openTool')}
            <ExternalLink size={14} />
          </span>
        </a>
      </div>

      <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
          <Sparkles size={16} />
          <span>{t(lang, 'integrations.tipTitle')}</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {t(lang, 'integrations.tipBody')}
        </p>
        <p className="text-[11px] text-slate-400 pt-1">{t(lang, 'integrations.editLinksHint')}</p>
      </div>
    </div>
  );
}
