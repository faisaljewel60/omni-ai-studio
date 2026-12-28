import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutGrid,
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
  Menu,
  ArrowLeft,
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
import HomeDashboard from './components/HomeDashboard';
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
  { id: 'home', icon: LayoutGrid },
  { id: 'liveChat', icon: Phone },
  { id: 'thumbnail', icon: LayoutTemplate },
  { id: 'voice', icon: Mic },
  { id: 'script', icon: FileText },
  { id: 'video', icon: Video },
  { id: 'image', icon: Image },
  { id: 'avatar', icon: UserCircle2 },
  { id: 'music', icon: Music },
  { id: 'extensions', icon: Blocks },
  { id: 'profile', icon: Sliders },
  { id: 'integrations', icon: Link2 },
  { id: 'settings', icon: Settings },
];

const MOBILE_BOTTOM_NAV = [
  { id: 'home', icon: LayoutGrid, labelBn: 'সব টুলস', labelEn: 'All Tools' },
  { id: 'liveChat', icon: Phone, labelBn: 'লাইভ চ্যাট', labelEn: 'Live' },
  { id: 'thumbnail', icon: LayoutTemplate, labelBn: 'থাম্বনেইল', labelEn: 'Thumb' },
  { id: 'voice', icon: Mic, labelBn: 'ভয়েস', labelEn: 'Voice' },
  { id: 'script', icon: FileText, labelBn: 'স্ক্রিপ্ট', labelEn: 'Script' },
];

const INITIAL_PROMPTS = {
  script: '',
  voice: '',
  image: '',
  video: '',
  music: '',
};

class StudioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-200">Something went wrong in this tool.</p>
          <p className="text-xs text-rose-300/80">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-semibold"
          >
            Back to All Tools
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('omni_lang');
    if (saved) return saved;
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('bn')) {
      return 'bn-BD';
    }
    return 'bn-BD';
  });
  const [activeTab, setActiveTab] = useState('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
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

  const isBn = lang.startsWith('bn');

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

  const getTabLabel = (id) => {
    if (id === 'home') return isBn ? 'সব টুলস (হোম)' : 'All Tools (Home)';
    return t(lang, `tabs.${id}`);
  };

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setDrawerOpen(false);
    setToast(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
    switchTab('voice');
    notify('info', t(lang, 'script.sendToVoice'));
  };

  const handleSendToImage = (snippet) => {
    setTabPrompt('image', `Cinematic visual thumbnail for: ${snippet}`);
    switchTab('image');
    notify('info', t(lang, 'script.sendToImage'));
  };

  const handleUseAvatarInVideo = (videoPrompt) => {
    setTabPrompt('video', videoPrompt);
    switchTab('video');
    notify('info', t(lang, 'avatar.useInVideo'));
  };

  const isStudioTab = ['script', 'voice', 'thumbnail', 'image', 'video', 'music'].includes(activeTab);

  return (
    <div className="min-h-screen bg-[#050816] text-slate-100 flex flex-col md:flex-row font-sans relative overflow-x-clip">
      {/* Full-Screen Gemini-Style Living NEX AI Aurora Background */}
      <div className="nex-aurora-bg" aria-hidden="true" />

      {/* Mobile Top App Bar (Android Status-Bar Safe Padding + Full Menu Drawer Button) */}
      <header className="md:hidden sticky top-0 z-40 nex-glass border-b border-cyan-400/20 px-4 pb-3 android-safe-top">
        <div className="h-[2.5px] nex-shimmer-bar absolute top-0 inset-x-0" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open All Tools Menu"
              className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 active:scale-95 transition shrink-0"
            >
              <Menu size={20} />
            </button>

            <button
              type="button"
              onClick={() => switchTab('home')}
              className="flex items-center gap-2 min-w-0 text-start"
            >
              {profile.activeAvatarUrl ? (
                <img
                  src={profile.activeAvatarUrl}
                  alt={profile.displayName}
                  className="w-8 h-8 rounded-xl object-cover border border-cyan-400/60 shrink-0"
                />
              ) : (
                <img
                  src="./icon-192.png"
                  alt="NEX AI Icon"
                  className="w-8 h-8 rounded-xl object-cover shadow-md shadow-cyan-500/25 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm leading-tight truncate nex-gradient-text">
                    {t(lang, 'appName')}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 font-semibold">
                    v3.8
                  </span>
                </div>
                <p className="text-[11px] text-slate-300/80 truncate">{getTabLabel(activeTab)}</p>
              </div>
            </button>
          </div>

          <select
            value={lang}
            onChange={(e) => changeLanguage(e.target.value)}
            aria-label={t(lang, 'language')}
            className="bg-slate-900/90 text-xs rounded-xl px-2 py-1.5 border border-purple-400/30 max-w-[115px] shrink-0"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        {/* Instant Back-to-All-Tools Bar whenever inside any specific studio on mobile */}
        {activeTab !== 'home' && (
          <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => switchTab('home')}
              className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              <ArrowLeft size={14} />
              <span>{isBn ? 'সব টুলস (হোম)' : 'All Tools (Home)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900/80 text-slate-100 border border-cyan-400/30"
            >
              {isBn ? 'অন্য টুল বেছে নিন ▾' : 'Switch Tool ▾'}
            </button>
          </div>
        )}
      </header>

      {/* Mobile Full-Height Slide-Out Menu Drawer (All 12 Tools + Vertical Scroll) */}
      {drawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] nex-glass border-e border-cyan-400/25 h-full flex flex-col android-safe-top pb-6 px-4 shadow-2xl">
            <div className="h-[2.5px] nex-shimmer-bar absolute top-0 inset-x-0" aria-hidden="true" />
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <img src="./icon-192.png" alt="NEX AI Icon" className="w-7 h-7 rounded-lg object-cover" />
                <span className="font-bold text-sm nex-gradient-text">
                  {isBn ? 'সব টুলস (১২টি)' : 'All Studio Tools'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-200"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto space-y-1 py-1">
              {NAV_ITEMS.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTab(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition ${
                    activeTab === id
                      ? 'nex-gradient-btn shadow-md'
                      : 'text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  <span className="truncate">{getTabLabel(id)}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex relative z-20 w-64 nex-glass border-e border-cyan-400/20 p-4 flex-col gap-3 shrink-0 min-h-screen sticky top-0 max-h-screen">
        <div className="h-[2.5px] nex-shimmer-bar absolute top-0 inset-x-0" aria-hidden="true" />
        <div className="flex items-center gap-2.5 min-w-0 pt-1">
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
                className="w-9 h-9 rounded-xl object-cover border border-cyan-400/60"
              />
            ) : (
              <img
                src="./icon-192.png"
                alt="NEX AI Icon"
                className="w-9 h-9 rounded-xl object-cover shadow-md shadow-cyan-500/25"
              />
            )}
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-base leading-tight truncate nex-gradient-text">
                {t(lang, 'appName')}
              </h1>
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 font-semibold">
                v3.8
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {profile.displayName || t(lang, 'subtitle')}
            </p>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto pe-1">
          {NAV_ITEMS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                activeTab === id
                  ? 'nex-gradient-btn shadow-md'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span className="truncate">{getTabLabel(id)}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-3 border-t border-white/10 flex items-center gap-2">
          <Globe size={16} className="text-cyan-400 shrink-0" />
          <select
            value={lang}
            onChange={(e) => changeLanguage(e.target.value)}
            aria-label={t(lang, 'language')}
            className="bg-slate-900/90 text-xs rounded-lg px-2 py-1.5 flex-1 border border-purple-400/30"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </aside>

      {/* Main Content Area (extra bottom padding on mobile for sticky bottom nav) */}
      <main className="relative z-10 flex-1 p-4 pb-28 md:p-8 md:pb-10 max-w-5xl mx-auto w-full">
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

        <StudioErrorBoundary key={activeTab} onReset={() => switchTab('home')}>
          {activeTab === 'home' && (
            <HomeDashboard lang={lang} profile={profile} onSelectTab={switchTab} />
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
        </StudioErrorBoundary>
      </main>

      {/* Mobile Sticky Bottom Navigation Bar (Always Visible in Android APK & Phone Browsers) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 nex-glass border-t border-cyan-400/20 px-2 pt-2 android-safe-bottom"
      >
        <div className="h-[2px] nex-shimmer-bar absolute top-0 inset-x-0" aria-hidden="true" />
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_BOTTOM_NAV.map(({ id, icon: Icon, labelBn, labelEn }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? 'nex-gradient-btn text-white shadow-sm' : 'text-slate-400 hover:text-cyan-200'
                }`}
              >
                <Icon size={18} />
                <span className="text-[10px] font-medium mt-0.5 truncate max-w-full px-0.5">
                  {isBn ? labelBn : labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
