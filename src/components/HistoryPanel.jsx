import React, { useState } from 'react';
import { History, Trash2, ArrowUpLeft, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { t } from '../i18n/translations';

export default function HistoryPanel({
  lang,
  activeTab,
  items,
  onUsePrompt,
  onDeleteItem,
  onClearAll,
  onNotify,
}) {
  const [open, setOpen] = useState(false);

  const filtered = items.filter((item) => item.type === activeTab);

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.('success', t(lang, 'copied'));
    } catch {
      // ignore
    }
  };

  return (
    <div className="mt-6 bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-slate-300 hover:bg-slate-800/60 transition"
      >
        <span className="flex items-center gap-2">
          <History size={15} className="text-indigo-400" />
          {t(lang, 'history')} ({filtered.length})
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {open && (
        <div className="border-t border-slate-800 p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500">{t(lang, 'noHistory')}</p>
          ) : (
            <>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1"
                >
                  <Trash2 size={12} />
                  {t(lang, 'clearHistory')}
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pe-1">
                {filtered.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs text-slate-200 line-clamp-2">{item.prompt}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.meta ? `${item.meta} · ` : ''}
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUsePrompt?.(item.prompt)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition"
                        title={t(lang, 'promptPlaceholder')}
                      >
                        <ArrowUpLeft size={13} />
                      </button>
                      {item.output && (
                        <button
                          type="button"
                          onClick={() => handleCopy(item.output)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          title={t(lang, 'copy')}
                        >
                          <Copy size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteItem?.(item.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition"
                        title={t(lang, 'clear')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
