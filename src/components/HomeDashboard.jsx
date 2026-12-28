import React from 'react';
import {
  Phone,
  LayoutTemplate,
  Mic,
  FileText,
  Video,
  Image,
  UserCircle2,
  Music,
  Blocks,
  Sliders,
  Link2,
  Settings,
  Sparkles,
  Brain,
  ArrowRight,
} from 'lucide-react';
import { loadMemory } from '../services/memoryEngine';

const TOOL_CARDS = [
  {
    id: 'liveChat',
    icon: Phone,
    color: 'from-cyan-500/20 via-blue-600/15 to-slate-950/60 border-cyan-400/35 hover:border-cyan-300/70',
    iconColor: 'text-cyan-300',
    badge: 'FREE LIVE',
    titleBn: 'লাইভ ভয়েস চ্যাট',
    titleEn: 'Live Voice Chat',
    descBn: 'ইয়ারফোন/স্পিকারে পুরুষ ও নারী কণ্ঠে সরাসরি কথা ও সমাধান',
    descEn: 'Two-way spoken AI call (Male & Female) with auto language detect',
  },
  {
    id: 'thumbnail',
    icon: LayoutTemplate,
    color: 'from-orange-500/20 via-pink-600/15 to-slate-950/60 border-orange-400/35 hover:border-orange-300/70',
    iconColor: 'text-orange-300',
    badge: 'AUTO PRO',
    titleBn: 'অটো থাম্বনেইল মেকার',
    titleEn: 'Thumbnail & Poster Maker',
    descBn: '১ ইনপুটে ৩ ভাইরাল কনসেপ্ট, টপিক ব্যাকগ্রাউন্ড ও হাই-রেজ এক্সপোর্ট',
    descEn: 'Faisal Jewel System: 3 viral concepts, auto scenes, any ratio',
  },
  {
    id: 'voice',
    icon: Mic,
    color: 'from-blue-500/20 via-purple-600/15 to-slate-950/60 border-blue-400/35 hover:border-blue-300/70',
    iconColor: 'text-sky-300',
    badge: 'FREE BANGLA',
    titleBn: 'ভয়েস ওভার জেনারেটর',
    titleEn: 'Voiceover Studio',
    descBn: 'ফ্রি বাংলা ও বহুভাষিক ভয়েস ওভার (পুরুষ ও নারী) + ElevenLabs Pro',
    descEn: 'Free Bangla Male/Female voiceover + optional ElevenLabs Pro',
  },
  {
    id: 'script',
    icon: FileText,
    color: 'from-purple-500/20 via-fuchsia-600/15 to-slate-950/60 border-purple-400/35 hover:border-purple-300/70',
    iconColor: 'text-purple-300',
    badge: 'THINKING AI',
    titleBn: 'স্ক্রিপ্ট ও ডিপ থিংকিং',
    titleEn: 'Script & Thinking Chat',
    descBn: 'ইউটিউব/রিলস স্ক্রিপ্ট, পরামর্শ, .SRT সাবটাইটেল ও হ্যাশট্যাগ',
    descEn: 'Scripts, step-by-step advisor, .SRT subtitles & hashtags',
  },
  {
    id: 'video',
    icon: Video,
    color: 'from-pink-500/20 via-orange-500/15 to-slate-950/60 border-pink-400/35 hover:border-pink-300/70',
    iconColor: 'text-pink-300',
    badge: 'FREE EDITOR',
    titleBn: 'ভিডিও এডিটর ও রিলস মেকার',
    titleEn: 'Video & Reel Studio',
    descBn: 'ফ্রি ছবি থেকে ভিডিও/রিলস এডিটর + CapCut শর্টকাট ও Pro Video API',
    descEn: 'Free photo-to-video reel creator + CapCut & Pro Video API',
  },
  {
    id: 'image',
    icon: Image,
    color: 'from-fuchsia-500/20 via-purple-600/15 to-slate-950/60 border-fuchsia-400/35 hover:border-fuchsia-300/70',
    iconColor: 'text-fuchsia-300',
    badge: 'BG REMOVE',
    titleBn: 'ইমেজ ও ব্যাকগ্রাউন্ড রিমুভার',
    titleEn: 'Image & BG Remover',
    descBn: 'ফ্রি ইমেজ জেনারেশন, ভিজ্যুয়াল কার্ড ও ১-ক্লিক ব্যাকগ্রাউন্ড রিমুভ',
    descEn: 'Free image gen, offline graphic cards & 1-click BG remover',
  },
  {
    id: 'avatar',
    icon: UserCircle2,
    color: 'from-cyan-500/20 via-teal-500/15 to-slate-950/60 border-cyan-400/35 hover:border-cyan-300/70',
    iconColor: 'text-cyan-300',
    badge: 'FREE AVATAR',
    titleBn: 'অ্যাভাটার স্টুডিও',
    titleEn: 'Avatar Studio',
    descBn: 'নিজের কাস্টম অ্যাভাটার (SVG/PNG) ও AI অ্যাভাটার তৈরি করুন',
    descEn: 'Instant free custom avatar builder (512×512) + AI Avatar',
  },
  {
    id: 'music',
    icon: Music,
    color: 'from-violet-500/20 via-blue-600/15 to-slate-950/60 border-violet-400/35 hover:border-violet-300/70',
    iconColor: 'text-violet-300',
    badge: 'FREE BEATS',
    titleBn: 'মিউজিক ও বিট স্টুডিও',
    titleEn: 'Music & Beat Studio',
    descBn: 'ফ্রি ব্যাকগ্রাউন্ড মিউজিক/বিট জেনারেটর (WAV) + Pro Music API',
    descEn: 'Free ambient/lo-fi/cinematic WAV music generator + Pro API',
  },
  {
    id: 'extensions',
    icon: Blocks,
    color: 'from-slate-900/80 via-blue-950/40 to-slate-950/70 border-cyan-500/25 hover:border-cyan-400/60',
    iconColor: 'text-orange-300',
    badge: 'EXTENSIBLE',
    titleBn: 'স্কিলস, কানেক্টর ও প্লাগিনস',
    titleEn: 'Skills, Connectors & Plugins',
    descBn: 'কাস্টম AI স্কিল, Discord/Slack/Zapier কানেক্টর ও প্লাগিনস',
    descEn: 'Custom skills, webhook connectors & built-in creator plugins',
  },
  {
    id: 'profile',
    icon: Sliders,
    color: 'from-slate-900/80 via-purple-950/40 to-slate-950/70 border-purple-500/25 hover:border-purple-400/60',
    iconColor: 'text-purple-300',
    badge: 'AI MEMORY',
    titleBn: 'স্টাইল, ইনস্ট্রাকশন ও মেমোরি',
    titleEn: 'Style, Instructions & Memory',
    descBn: 'সেল্ফ-লার্নিং AI মেমোরি, ইন্টারেস্ট, স্টাইল ও কাস্টম ইনস্ট্রাকশন',
    descEn: 'Self-learning AI memory, interests, style & custom instructions',
  },
  {
    id: 'integrations',
    icon: Link2,
    color: 'from-slate-900/80 via-cyan-950/40 to-slate-950/70 border-sky-500/25 hover:border-sky-400/60',
    iconColor: 'text-sky-300',
    badge: 'SHORTCUTS',
    titleBn: 'ক্যানভা ও ক্যাপকাট এডিটর',
    titleEn: 'Canva & CapCut Shortcuts',
    descBn: '১ ক্লিকে Canva ডিজাইন ও CapCut ভিডিও এডিটিং ওপেন করুন',
    descEn: 'Quick launch Canva & CapCut for finishing your designs & videos',
  },
  {
    id: 'settings',
    icon: Settings,
    color: 'from-slate-900/80 via-pink-950/30 to-slate-950/70 border-pink-500/25 hover:border-pink-400/60',
    iconColor: 'text-pink-300',
    badge: 'OPTIONAL API',
    titleBn: 'API ও সেটিংস',
    titleEn: 'API Keys & Settings',
    descBn: 'ঐচ্ছিক Gemini, OpenAI, Claude, ElevenLabs ও Remove.bg কী সেটআপ',
    descEn: 'Optional BYOK keys (app works 100% free without any key)',
  },
];

export default function HomeDashboard({ lang, profile, onSelectTab }) {
  const isBn = lang.startsWith('bn');
  const mem = loadMemory();

  return (
    <div className="space-y-5">
      {/* NEX AI Living Aurora Hero Banner */}
      <div className="relative overflow-hidden nex-glass nex-card-glow border rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="h-[3px] nex-shimmer-bar absolute top-0 inset-x-0" aria-hidden="true" />
        <div className="flex items-start gap-3.5">
          <img
            src="./icon-192.png"
            alt="NEX AI"
            className="w-14 h-14 rounded-2xl object-cover shadow-lg shadow-cyan-500/25 border border-white/15 shrink-0 hidden sm:block"
          />
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
              <Sparkles size={12} />
              {isBn
                ? 'NEX AI থিম · সব ১২টি টুল ফ্রি ডিফল্ট!'
                : 'NEX AI Aurora · All 12 Creator Tools Free!'}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold nex-gradient-text">
              {isBn
                ? `স্বাগতম${profile?.displayName && profile.displayName !== 'Creator' ? `, ${profile.displayName}` : ''}! কী তৈরি করবেন?`
                : `Welcome${profile?.displayName && profile.displayName !== 'Creator' ? `, ${profile.displayName}` : ''}! Choose a Studio`}
            </h2>
            <p className="text-xs text-slate-300/85">
              {isBn
                ? 'যেকোনো কার্ডে ট্যাপ করে শুরু করুন—লাইভ চ্যাট, থাম্বনেইল, ভয়েস ওভার, স্ক্রিপ্ট, ভিডিও এডিটর, মিউজিক ও মেমোরি সব একসাথে!'
                : 'Tap any studio card below to start—Live Chat, Thumbnail Maker, Voiceover, Script, Video Editor, Music & AI Memory.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-100 text-xs font-medium transition"
        >
          <Brain size={15} className="text-cyan-300" />
          <span>
            {isBn
              ? `AI মেমোরি: ${mem.facts.length}টি তথ্য শেখা`
              : `AI Memory: ${mem.facts.length} learned`}
          </span>
        </button>
      </div>

      {/* All 12 Tools Card Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {TOOL_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectTab(card.id)}
              className={`group text-start rounded-2xl p-4 nex-glass bg-gradient-to-br ${card.color} border hover:scale-[1.015] active:scale-[0.985] transition-all flex flex-col justify-between gap-3`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-slate-950/75 border border-white/15 flex items-center justify-center shadow-inner">
                    <Icon size={20} className={card.iconColor} />
                  </div>
                  <span className="text-[9px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-950/70 text-cyan-100 border border-white/15">
                    {card.badge}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-white group-hover:text-cyan-200 transition leading-snug">
                    {isBn ? card.titleBn : card.titleEn}
                  </h3>
                  <p className="text-[11px] text-slate-300/80 mt-1 leading-relaxed line-clamp-2">
                    {isBn ? card.descBn : card.descEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[11px] font-semibold text-cyan-300 group-hover:text-orange-300 group-hover:translate-x-0.5 transition">
                <span>{isBn ? 'ওপেন করুন' : 'Open Studio'}</span>
                <ArrowRight size={12} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
