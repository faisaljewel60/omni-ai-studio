import React, { useState } from 'react';
import {
  Zap,
  Plug,
  Puzzle,
  Plus,
  Trash2,
  Send,
  Download,
  Upload,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { sendToConnector } from '../services/apiManager';
import { triggerBlobDownload } from '../utils/download';

export default function ExtensionsHub({
  lang,
  keys,
  skills,
  onChangeSkills,
  connectors,
  onChangeConnectors,
  plugins,
  onChangePlugins,
  onNotify,
}) {
  const [subTab, setSubTab] = useState('skills'); // skills | connectors | plugins
  const [testingId, setTestingId] = useState(null);

  // New Skill form
  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'all',
    description: '',
    instructions: '',
  });

  // New Connector form
  const [newConn, setNewConn] = useState({
    name: '',
    type: 'webhook',
    url: '',
    authHeader: '',
  });

  // New Plugin form
  const [newPlugin, setNewPlugin] = useState({
    name: '',
    category: 'creator',
    description: '',
  });

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!newSkill.name.trim() || !newSkill.instructions.trim()) return;
    const item = {
      id: `skill-${Date.now()}`,
      name: newSkill.name.trim(),
      category: newSkill.category,
      description: newSkill.description.trim() || newSkill.instructions.trim().slice(0, 80),
      instructions: newSkill.instructions.trim(),
      enabled: true,
      builtIn: false,
    };
    onChangeSkills([item, ...skills]);
    setNewSkill({ name: '', category: 'all', description: '', instructions: '' });
    onNotify?.('success', `${item.name} added!`);
  };

  const handleAddConnector = (e) => {
    e.preventDefault();
    if (!newConn.name.trim() || !newConn.url.trim()) return;
    const item = {
      id: `conn-${Date.now()}`,
      name: newConn.name.trim(),
      type: newConn.type,
      url: newConn.url.trim(),
      authHeader: newConn.authHeader.trim(),
      enabled: true,
      builtIn: false,
    };
    onChangeConnectors([item, ...connectors]);
    setNewConn({ name: '', type: 'webhook', url: '', authHeader: '' });
    onNotify?.('success', `${item.name} added!`);
  };

  const handleAddPlugin = (e) => {
    e.preventDefault();
    if (!newPlugin.name.trim()) return;
    const item = {
      id: `plugin-${Date.now()}`,
      name: newPlugin.name.trim(),
      category: newPlugin.category,
      description: newPlugin.description.trim() || 'Custom studio plugin',
      enabled: true,
      builtIn: false,
    };
    onChangePlugins([item, ...plugins]);
    setNewPlugin({ name: '', category: 'creator', description: '' });
    onNotify?.('success', `${item.name} added!`);
  };

  const handleTestConnector = async (conn) => {
    setTestingId(conn.id);
    try {
      await sendToConnector({
        connector: conn,
        title: 'Omni AI Studio Test',
        content: `Connection test from Omni AI Studio (${conn.name}) succeeded!`,
        keys,
        lang,
      });
      onNotify?.('success', t(lang, 'extensions.testSent'));
    } catch (err) {
      onNotify?.('error', err?.message || 'Connector test failed');
    } finally {
      setTestingId(null);
    }
  };

  const handleExportAll = () => {
    const bundle = { version: 1, skills, connectors, plugins };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `omni-extensions-${Date.now()}.json`);
  };

  const handleImportAll = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (Array.isArray(parsed.skills)) onChangeSkills(parsed.skills);
        if (Array.isArray(parsed.connectors)) onChangeConnectors(parsed.connectors);
        if (Array.isArray(parsed.plugins)) onChangePlugins(parsed.plugins);
        onNotify?.('success', t(lang, 'extensions.imported'));
      } catch {
        onNotify?.('error', t(lang, 'extensions.importError'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t(lang, 'extensions.title')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'extensions.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl text-xs transition"
          >
            <Download size={13} />
            {t(lang, 'extensions.exportJson')}
          </button>
          <label className="cursor-pointer flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl text-xs transition">
            <Upload size={13} />
            {t(lang, 'extensions.importJson')}
            <input type="file" accept="application/json" onChange={handleImportAll} className="hidden" />
          </label>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-1.5">
        {[
          { id: 'skills', icon: Zap, label: t(lang, 'extensions.tabSkills'), count: skills.filter((s) => s.enabled).length },
          { id: 'connectors', icon: Plug, label: t(lang, 'extensions.tabConnectors'), count: connectors.filter((c) => c.enabled && c.url).length },
          { id: 'plugins', icon: Puzzle, label: t(lang, 'extensions.tabPlugins'), count: plugins.filter((p) => p.enabled).length },
        ].map(({ id, icon: Icon, label, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
              subTab === id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Icon size={15} />
            <span>{label}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-black/25 text-[10px]">{count}</span>
          </button>
        ))}
      </div>

      {/* SKILLS TAB */}
      {subTab === 'skills' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddSkill}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-indigo-300 flex items-center gap-1.5">
              <Plus size={15} />
              {t(lang, 'extensions.addSkill')}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                placeholder={t(lang, 'extensions.skillName')}
                required
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
              <select
                value={newSkill.category}
                onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
              >
                <option value="all">{t(lang, 'extensions.catAll')}</option>
                <option value="script">{t(lang, 'extensions.catScript')}</option>
                <option value="image">{t(lang, 'extensions.catImage')}</option>
                <option value="video">{t(lang, 'extensions.catVideo')}</option>
              </select>
            </div>
            <input
              type="text"
              value={newSkill.description}
              onChange={(e) => setNewSkill({ ...newSkill, description: e.target.value })}
              placeholder={t(lang, 'extensions.skillDesc')}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
            <textarea
              rows={3}
              value={newSkill.instructions}
              onChange={(e) => setNewSkill({ ...newSkill, instructions: e.target.value })}
              placeholder={t(lang, 'extensions.skillInstr')}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500 resize-y"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl text-xs font-medium text-white flex items-center gap-1.5 transition"
            >
              <Plus size={14} />
              {t(lang, 'extensions.addSkill')}
            </button>
          </form>

          <div className="grid sm:grid-cols-2 gap-3">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className={`rounded-2xl p-4 border transition space-y-2 ${
                  skill.enabled
                    ? 'bg-indigo-950/25 border-indigo-500/50'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-slate-100">{skill.name}</h4>
                    <span className="inline-block mt-0.5 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {skill.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSkills(
                          skills.map((s) =>
                            s.id === skill.id ? { ...s, enabled: !s.enabled } : s
                          )
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                        skill.enabled
                          ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {skill.enabled ? t(lang, 'extensions.enabled') : t(lang, 'extensions.disabled')}
                    </button>
                    {!skill.builtIn && (
                      <button
                        type="button"
                        onClick={() => onChangeSkills(skills.filter((s) => s.id !== skill.id))}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-400">{skill.description}</p>
                <p className="text-[11px] text-slate-300/80 bg-slate-950/60 rounded-lg p-2 line-clamp-2">
                  {skill.instructions}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONNECTORS TAB */}
      {subTab === 'connectors' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddConnector}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-indigo-300 flex items-center gap-1.5">
              <Plus size={15} />
              {t(lang, 'extensions.addConnector')}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newConn.name}
                onChange={(e) => setNewConn({ ...newConn, name: e.target.value })}
                placeholder={t(lang, 'extensions.connectorName')}
                required
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
              <select
                value={newConn.type}
                onChange={(e) => setNewConn({ ...newConn, type: e.target.value })}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
              >
                <option value="webhook">Generic Webhook (Zapier / Make / n8n)</option>
                <option value="discord">Discord Webhook</option>
                <option value="slack">Slack Incoming Webhook</option>
                <option value="telegram">Telegram Bot sendMessage URL</option>
              </select>
            </div>
            <input
              type="url"
              value={newConn.url}
              onChange={(e) => setNewConn({ ...newConn, url: e.target.value })}
              placeholder={t(lang, 'extensions.connectorUrl')}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
            <input
              type="password"
              value={newConn.authHeader}
              onChange={(e) => setNewConn({ ...newConn, authHeader: e.target.value })}
              placeholder={t(lang, 'extensions.connectorAuth')}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl text-xs font-medium text-white flex items-center gap-1.5 transition"
            >
              <Plus size={14} />
              {t(lang, 'extensions.addConnector')}
            </button>
          </form>

          <div className="space-y-3">
            {connectors.map((conn) => (
              <div
                key={conn.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-slate-100">{conn.name}</h4>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">
                      {conn.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTestConnector(conn)}
                      disabled={!conn.url || testingId !== null}
                      className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-1.5 rounded-xl text-xs text-slate-200 transition"
                    >
                      {testingId === conn.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Send size={13} className="text-indigo-400" />
                      )}
                      {t(lang, 'extensions.testConnector')}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeConnectors(
                          connectors.map((c) =>
                            c.id === conn.id ? { ...c, enabled: !c.enabled } : c
                          )
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition ${
                        conn.enabled
                          ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {conn.enabled ? t(lang, 'extensions.enabled') : t(lang, 'extensions.disabled')}
                    </button>

                    {!conn.builtIn && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConnectors(connectors.filter((c) => c.id !== conn.id))
                        }
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="url"
                  value={conn.url}
                  onChange={(e) =>
                    onChangeConnectors(
                      connectors.map((c) =>
                        c.id === conn.id ? { ...c, url: e.target.value } : c
                      )
                    )
                  }
                  placeholder={t(lang, 'extensions.connectorUrl')}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PLUGINS TAB */}
      {subTab === 'plugins' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddPlugin}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-indigo-300 flex items-center gap-1.5">
              <Plus size={15} />
              {t(lang, 'extensions.addPlugin')}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newPlugin.name}
                onChange={(e) => setNewPlugin({ ...newPlugin, name: e.target.value })}
                placeholder={t(lang, 'extensions.pluginName')}
                required
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
              <select
                value={newPlugin.category}
                onChange={(e) => setNewPlugin({ ...newPlugin, category: e.target.value })}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
              >
                <option value="creator">Creator Tools</option>
                <option value="creative">Creative</option>
                <option value="growth">SEO & Growth</option>
                <option value="automation">Automation</option>
              </select>
            </div>
            <input
              type="text"
              value={newPlugin.description}
              onChange={(e) => setNewPlugin({ ...newPlugin, description: e.target.value })}
              placeholder={t(lang, 'extensions.pluginDesc')}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl text-xs font-medium text-white flex items-center gap-1.5 transition"
            >
              <Plus size={14} />
              {t(lang, 'extensions.addPlugin')}
            </button>
          </form>

          <div className="grid sm:grid-cols-2 gap-3">
            {plugins.map((plugin) => (
              <div
                key={plugin.id}
                className={`rounded-2xl p-4 border transition space-y-2 ${
                  plugin.enabled
                    ? 'bg-emerald-950/20 border-emerald-500/40'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-slate-100 flex items-center gap-1.5">
                      {plugin.enabled && <CheckCircle2 size={14} className="text-emerald-400" />}
                      {plugin.name}
                    </h4>
                    <span className="inline-block mt-0.5 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {plugin.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangePlugins(
                          plugins.map((p) =>
                            p.id === plugin.id ? { ...p, enabled: !p.enabled } : p
                          )
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                        plugin.enabled
                          ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {plugin.enabled ? t(lang, 'extensions.enabled') : t(lang, 'extensions.disabled')}
                    </button>
                    {!plugin.builtIn && (
                      <button
                        type="button"
                        onClick={() => onChangePlugins(plugins.filter((p) => p.id !== plugin.id))}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{plugin.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
