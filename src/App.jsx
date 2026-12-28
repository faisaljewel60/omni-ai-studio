import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Phone,
  Mic,
  Image,
  LayoutTemplate,
  Video,
  Music,
  UserCircle2,
  Blocks,
  Sliders,
  Link2,
  Settings,
  Sparkles,
  Globe,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
} from 'lucide-react';
import { LANGUAGES, getLanguageMeta, t } from './i18n/translations';
import { loadApiKeys, saveApiKeys, clearApiKeys } from './services/apiManager';
import {
  loadHistory,
  addHistoryItem,
  deleteHistoryItem,
  clearHistory,
} from './services/historyStore';
import {
  loadSkills,
  saveSkills,
  loadConnectors,
  saveConnectors,
  loadPlugins,
  savePlugins,
  loadProfile,
  saveProfile,
  loadSavedAvatars,
  saveAvatarsList,
} from './services/studioStore';
import ScriptStudio from './components/ScriptStudio';
import LiveVoiceChat from './components/LiveVoiceChat';
import VoiceStudio from './components/VoiceStudio';
import ImageStudio from './components/ImageStudio';
import ThumbnailStudio from './components/ThumbnailStudio';
import MediaStudio from './components/MediaStudio';
import AvatarStudio from './components/AvatarStudio';
import ExtensionsHub from './components/ExtensionsHub';
import ProfileStylePanel from './components/ProfileStylePanel';
import IntegrationsPanel from './components/IntegrationsPanel';
import SettingsPanel from './components/SettingsPanel';
import HistoryPanel from './components/HistoryPanel';

const NAV_ITEMS = [
  { id: 'liveChat', icon: Phone },
  { id: 'script', icon: FileText },
  { id: 'voice', icon: Mic },
  { id: 'thumbnail', icon: LayoutTemplate },
  { id: 'image', icon: Image },
  { id: 'avatar', icon: UserCircle2 },
  { id: 'video', icon: Video },
  { id: 'music', icon: Music },
  { id: 'extensions', icon: Blocks },
  { id: 'profile', icon: Sliders },
  { id: 'integrations', icon: Link2 },
  { id: 'settings', icon: Settings },
];

const INITIAL_PROMPTS = {
  script: '',
  voice: '',
  image: '',
  video: '',
  music: '',
};

export default function App() {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('omni_lang');
    if (saved) return saved;
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('bn')) {
      return 'bn-BD';
    }
    return 'en';
  });
  const [activeTab, setActiveTab] = useState('liveChat');
  const [keys, setKeys] = useState(loadApiKeys);
  const [prompts, setPrompts] = useState(INITIAL_PROMPTS);
  const [scriptMessages, setScriptMessages] = useState([]);
  const [history, setHistory] = useState(loadHistory);
  const [skills, setSkills] = useState(loadSkills);
  const [connectors, setConnectors] = useState(loadConnectors);
  const [plugins, setPlugins] = useState(loadPlugins);
  const [profile, setProfile] = useState(loadProfile);
  const [savedAvatars, setSavedAvatars] = useState(loadSavedAvatars);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const meta = getLanguageMeta(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
  }, [lang]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  const changeLanguage = (code) => {
    setLang(code);
    localStorage.setItem('omni_lang', code);
  };

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setToast(null);
  };

  const setTabPrompt = (tabId, value) => {
    setPrompts((prev) => ({ ...prev, [tabId]: value }));
  };

  const handleSaveSettings = () => {
    const cleaned = saveApiKeys(keys);
    setKeys(cleaned);
    notify('success', t(lang, 'saved'));
  };

  const handleResetSettings = () => {
    const fresh = clearApiKeys();
    setKeys(fresh);
    notify('info', t(lang, 'cleared'));
  };

  const handleSkillsChange = (next) => {
    setSkills(saveSkills(next));
  };

  const handleConnectorsChange = (next) => {
    setConnectors(saveConnectors(next));
  };

  const handlePluginsChange = (next) => {
    setPlugins(savePlugins(next));
  };

  const handleProfileChange = (next) => {
    setProfile(saveProfile(next));
  };

  const handleSaveProfile = () => {
    setProfile(saveProfile(profile));
    notify('success', t(lang, 'profile.savedProfile'));
  };

  const handleSetProfileAvatar = (url) => {
    const updated = saveProfile({ ...profile, activeAvatarUrl: url });
    setProfile(updated);
  };

  const handleSaveAvatar = (entry) => {
    setSavedAvatars(saveAvatarsList([entry, ...savedAvatars]));
  };

  const handleDeleteAvatar = (id) => {
    setSavedAvatars(saveAvatarsList(savedAvatars.filter((a) => a.id !== id)));
  };

  const handleAddHistory = useCallback((entry) => {
    setHistory(addHistoryItem(entry));
  }, []);

  const handleDeleteHistory = (id) => {
    setHistory(deleteHistoryItem(id));
  };

  const handleClearHistory = () => {
    setHistory(clearHistory());
  };

  const handleSendToVoice = (scriptText) => {
    setTabPrompt('voice', scriptText);
    setActiveTab('voice');
    notify('info', t(lang, 'script.sendToVoice'));
  };

  const handleSendToImage = (snippet) => {
    setTabPrompt('image', `Cinematic visual thumbnail for: ${snippet}`);
    setActiveTab('image');
    notify('info', t(lang, 'script.sendToImage'));
  };

  const handleUseAvatarInVideo = (videoPrompt) => {
    setTabPrompt('video', videoPrompt);
    setActiveTab('video');
    notify('info', t(lang, 'avatar.useInVideo'));
  };

  const isStudioTab = ['script', 'voice', 'thumbnail', 'image', 'video', 'music'].includes(activeTab);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans safe-area-shell">
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-e border-slate-800 p-4 flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => switchTab('avatar')}
              title={t(lang, 'tabs.avatar')}
              className="shrink-0"
            >
              {profile.activeAvatarUrl ? (
                <img
                  src={profile.activeAvatarUrl}
                  alt={profile.displayName}
                  className="w-9 h-9 rounded-xl object-cover border border-indigo-500/60"
                />
              ) : (
                <Sparkles className="text-indigo-400" size={26} />
              )}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-base leading-tight truncate">{t(lang, 'appName')}</h1>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-600/25 text-indigo-300 font-semibold">
                  v3.6
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {profile.displayName || t(lang, 'subtitle')}
              </p>
            </div>
          </div>

          <div className="flex md:hidden items-center gap-1.5">
            <Globe size={15} className="text-slate-400" />
            <select
              value={lang}
              onChange={(e) => changeLanguage(e.target.value)}
              aria-label={t(lang, 'language')}
              className="bg-slate-800 text-xs rounded-lg px-2 py-1 border border-slate-700 max-w-[125px]"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
          {NAV_ITEMS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                activeTab === id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span>{t(lang, `tabs.${id}`)}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-4 border-t border-slate-800 hidden md:flex items-center gap-2">
          <Globe size={16} className="text-slate-400 shrink-0" />
          <select
            value={lang}
            onChange={(e) => changeLanguage(e.target.value)}
            aria-label={t(lang, 'language')}
            className="bg-slate-800 text-xs rounded-lg px-2 py-1.5 flex-1 border border-slate-700"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
        {toast && (
          <div
            role="status"
            className={`mb-4 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3 border ${
              toast.type === 'error'
                ? 'bg-rose-950/70 border-rose-500/40 text-rose-200'
                : toast.type === 'success'
                ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
                : 'bg-indigo-950/70 border-indigo-500/40 text-indigo-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'error' ? (
                <AlertCircle size={15} className="shrink-0 text-rose-400" />
              ) : toast.type === 'success' ? (
                <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
              ) : (
                <Info size={15} className="shrink-0 text-indigo-400" />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100"
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {activeTab === 'liveChat' && (
          <LiveVoiceChat
            lang={lang}
            keys={keys}
            profile={profile}
            skills={skills}
            onOpenProfile={() => switchTab('profile')}
            onNotify={notify}
          />
        )}

        {activeTab === 'script' && (
          <ScriptStudio
            lang={lang}
            keys={keys}
            profile={profile}
            skills={skills}
            connectors={connectors}
            plugins={plugins}
            prompt={prompts.script}
            onPromptChange={(v) => setTabPrompt('script', v)}
            messages={scriptMessages}
            onMessagesChange={setScriptMessages}
            onNotify={notify}
            onAddHistory={handleAddHistory}
            onSendToVoice={handleSendToVoice}
            onSendToImage={handleSendToImage}
            onOpenExtensions={() => switchTab('extensions')}
            onOpenProfile={() => switchTab('profile')}
          />
        )}

        {activeTab === 'voice' && (
          <VoiceStudio
            lang={lang}
            keys={keys}
            prompt={prompts.voice}
            onPromptChange={(v) => setTabPrompt('voice', v)}
            onOpenSettings={() => switchTab('settings')}
            onNotify={notify}
            onAddHistory={handleAddHistory}
          />
        )}

        {activeTab === 'thumbnail' && (
          <ThumbnailStudio
            lang={lang}
            keys={keys}
            profile={profile}
            onNotify={notify}
            onAddHistory={handleAddHistory}
          />
        )}

        {activeTab === 'image' && (
          <ImageStudio
            lang={lang}
            keys={keys}
            profile={profile}
            skills={skills}
            connectors={connectors}
            plugins={plugins}
            prompt={prompts.image}
            onPromptChange={(v) => setTabPrompt('image', v)}
            onNotify={notify}
            onAddHistory={handleAddHistory}
          />
        )}

        {activeTab === 'avatar' && (
          <AvatarStudio
            lang={lang}
            keys={keys}
            profile={profile}
            skills={skills}
            savedAvatars={savedAvatars}
            onSaveAvatar={handleSaveAvatar}
            onDeleteAvatar={handleDeleteAvatar}
            onSetProfileAvatar={handleSetProfileAvatar}
            onUseInVideo={handleUseAvatarInVideo}
            onNotify={notify}
          />
        )}

        {(activeTab === 'video' || activeTab === 'music') && (
          <MediaStudio
            type={activeTab}
            lang={lang}
            keys={keys}
            profile={profile}
            skills={skills}
            connectors={connectors}
            plugins={plugins}
            prompt={prompts[activeTab]}
            onPromptChange={(v) => setTabPrompt(activeTab, v)}
            onOpenSettings={() => switchTab('settings')}
            onNotify={notify}
            onAddHistory={handleAddHistory}
          />
        )}

        {activeTab === 'extensions' && (
          <ExtensionsHub
            lang={lang}
            keys={keys}
            skills={skills}
            onChangeSkills={handleSkillsChange}
            connectors={connectors}
            onChangeConnectors={handleConnectorsChange}
            plugins={plugins}
            onChangePlugins={handlePluginsChange}
            onNotify={notify}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileStylePanel
            lang={lang}
            profile={profile}
            skills={skills}
            onChangeProfile={handleProfileChange}
            onSaveProfile={handleSaveProfile}
            onOpenAvatarStudio={() => switchTab('avatar')}
          />
        )}

        {activeTab === 'integrations' && (
          <IntegrationsPanel
            lang={lang}
            keys={keys}
            onOpenSettings={() => switchTab('settings')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPanel
            lang={lang}
            onChangeLanguage={changeLanguage}
            keys={keys}
            onChangeKeys={setKeys}
            onSave={handleSaveSettings}
            onReset={handleResetSettings}
            onNotify={notify}
          />
        )}

        {isStudioTab && (
          <HistoryPanel
            lang={lang}
            activeTab={activeTab}
            items={history}
            onUsePrompt={(text) => setTabPrompt(activeTab, text)}
            onDeleteItem={handleDeleteHistory}
            onClearAll={handleClearHistory}
            onNotify={notify}
          />
        )}
      </main>
    </div>
  );
}
