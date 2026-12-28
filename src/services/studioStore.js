const KEYS = {
  skills: 'omni_ai_skills_v1',
  connectors: 'omni_ai_connectors_v1',
  plugins: 'omni_ai_plugins_v1',
  profile: 'omni_ai_profile_v1',
  avatars: 'omni_ai_avatars_v1',
};

export const DEFAULT_SKILLS = [
  {
    id: 'skill-viral-hook',
    name: 'Viral Hook Strategist',
    category: 'script',
    description: 'Opens every script with a curiosity gap and 3-second scroll-stopper.',
    instructions:
      'Always start with a bold, high-retention 3-second hook, keep sentences punchy, and include pacing cues.',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'skill-bangla-natural',
    name: 'Natural Bangla Creator',
    category: 'script',
    description: 'Writes smooth, modern conversational Bengali without robotic translations.',
    instructions:
      'When writing in Bengali, use natural spoken Bangladeshi/Bengali phrasing, crisp rhythm, and avoid stiff literal translations.',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'skill-cinematic-visuals',
    name: 'Cinematic Visual Director',
    category: 'image',
    description: 'Enriches visual prompts with lighting, lens, composition, and color grading.',
    instructions:
      'Use volumetric lighting, shallow depth of field, 35mm cinematic composition, crisp textures, and balanced color grading.',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'skill-seo-packager',
    name: 'YouTube SEO Packager',
    category: 'script',
    description: 'Appends clickable title ideas, meta description, and relevant hashtags.',
    instructions:
      'At the end of every script, add 3 clickable title options, a concise SEO description, and 8 relevant hashtags.',
    enabled: false,
    builtIn: true,
  },
];

export const DEFAULT_CONNECTORS = [
  {
    id: 'conn-discord',
    name: 'Discord Webhook',
    type: 'discord',
    url: '',
    authHeader: '',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'conn-slack',
    name: 'Slack Incoming Webhook',
    type: 'slack',
    url: '',
    authHeader: '',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'conn-zapier',
    name: 'Zapier / Make / n8n Webhook',
    type: 'webhook',
    url: '',
    authHeader: '',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'conn-notion',
    name: 'Custom Notion / Sheets Bridge',
    type: 'webhook',
    url: '',
    authHeader: '',
    enabled: false,
    builtIn: true,
  },
];

export const DEFAULT_PLUGINS = [
  {
    id: 'plugin-prompt-enhancer',
    name: 'Smart Prompt Enhancer',
    category: 'creative',
    description: 'One-click expands short ideas into rich, structured prompts using your Style & Interests.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'plugin-srt-exporter',
    name: 'Auto Subtitle (.SRT) Exporter',
    category: 'creator',
    description: 'Converts any generated script into timestamped .srt subtitle files ready for CapCut.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'plugin-hashtag-pack',
    name: 'Hashtag & Keyword Extractor',
    category: 'growth',
    description: 'Automatically builds ready-to-paste hashtags from your script and Interests.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'plugin-auto-brand',
    name: 'Brand Sign-Off Injector',
    category: 'creator',
    description: 'Appends your custom brand outro/CTA from Style Profile to generated scripts.',
    enabled: false,
    builtIn: true,
  },
];

export const PRESET_INTERESTS = [
  'Technology & AI',
  'Content Creation',
  'Education',
  'Gaming',
  'Business & Finance',
  'Storytelling',
  'Travel & Vlog',
  'Motivation',
  'Design & Art',
  'Music & Audio',
  'Health & Fitness',
  'Cooking & Food',
  'News & Commentary',
  'Coding & Dev',
];

export const WRITING_STYLES = [
  'Balanced & Clear',
  'Energetic & Hype',
  'Calm & Storytelling',
  'Minimal & Punchy',
  'Academic & Detailed',
  'Humorous & Witty',
  'Cinematic & Poetic',
];

export const VISUAL_STYLES = [
  'Cinematic Photorealistic',
  '3D Stylized (Pixar-like)',
  'Modern Anime',
  'Cyberpunk Neon',
  'Minimal Flat Vector',
  'Editorial Studio Portrait',
  'Watercolor Illustration',
  'Dark Moody Aesthetic',
];

export const VOICE_STYLES = [
  'Natural & Warm',
  'Energetic YouTuber',
  'Deep Documentary',
  'Calm Podcast Host',
  'News Anchor Crisp',
];

export const DEFAULT_PROFILE = {
  displayName: 'Creator',
  bio: '',
  interests: ['Technology & AI', 'Content Creation'],
  writingStyle: 'Balanced & Clear',
  visualStyle: 'Cinematic Photorealistic',
  voiceStyle: 'Natural & Warm',
  audience: 'General Audience',
  brandSignature: '',
  customInstructions: '',
  customInstructionsEnabled: true,
  applyToAll: true,
  activeAvatarUrl: '',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSkills() {
  const stored = readStorage(KEYS.skills, null);
  return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_SKILLS;
}

export function saveSkills(skills) {
  writeStorage(KEYS.skills, skills);
  return skills;
}

export function loadConnectors() {
  const stored = readStorage(KEYS.connectors, null);
  return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_CONNECTORS;
}

export function saveConnectors(connectors) {
  writeStorage(KEYS.connectors, connectors);
  return connectors;
}

export function loadPlugins() {
  const stored = readStorage(KEYS.plugins, null);
  return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_PLUGINS;
}

export function savePlugins(plugins) {
  writeStorage(KEYS.plugins, plugins);
  return plugins;
}

export function loadProfile() {
  const stored = readStorage(KEYS.profile, {});
  return { ...DEFAULT_PROFILE, ...stored };
}

export function saveProfile(profile) {
  const merged = { ...DEFAULT_PROFILE, ...profile };
  writeStorage(KEYS.profile, merged);
  return merged;
}

export function loadSavedAvatars() {
  const stored = readStorage(KEYS.avatars, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveAvatarsList(list) {
  const trimmed = list.slice(0, 16);
  writeStorage(KEYS.avatars, trimmed);
  return trimmed;
}

/**
 * Builds a clean personalization block combining user Custom Instructions,
 * Interests, Style Profile, and active Skills for the given category.
 */
export function buildPersonalizationContext({ profile, skills, category = 'script' }) {
  const parts = [];

  if (profile?.customInstructionsEnabled && profile?.customInstructions?.trim()) {
    parts.push(`User Custom Instructions (Follow carefully):\n${profile.customInstructions.trim()}`);
  }

  if (profile?.applyToAll) {
    if (profile.interests?.length) {
      parts.push(`Creator Interests / Niche: ${profile.interests.join(', ')}.`);
    }
    if (category === 'script') {
      if (profile.writingStyle) parts.push(`Preferred Writing Style: ${profile.writingStyle}.`);
      if (profile.audience) parts.push(`Target Audience: ${profile.audience}.`);
      if (profile.brandSignature) {
        parts.push(`Brand Sign-off / Signature (use when appropriate): ${profile.brandSignature}`);
      }
    } else if (category === 'image' || category === 'video' || category === 'avatar') {
      if (profile.visualStyle) parts.push(`Preferred Visual Aesthetic: ${profile.visualStyle}.`);
    }
  }

  const activeSkills = (skills || []).filter(
    (s) => s.enabled && (s.category === 'all' || s.category === category)
  );
  if (activeSkills.length > 0) {
    const skillLines = activeSkills
      .map((s) => `- [${s.name}]: ${s.instructions}`)
      .join('\n');
    parts.push(`Active Skills to follow:\n${skillLines}`);
  }

  return parts.join('\n');
}

/**
 * Built-in Plugin helper: converts a script into timestamped .srt subtitle text
 * ready for CapCut / Premiere / YouTube.
 */
export function convertScriptToSrt(text, wordsPerSecond = 2.6) {
  const clean = (text || '')
    .replace(/[#*_`>]/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .trim();
  if (!clean) return '';

  const sentences = clean
    .split(/(?<=[.!?।؟\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const formatTime = (sec) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  };

  let cursor = 0;
  return sentences
    .map((line, idx) => {
      const words = line.split(/\s+/).filter(Boolean).length;
      const duration = Math.max(1.8, Math.min(7, words / wordsPerSecond));
      const start = formatTime(cursor);
      cursor += duration;
      const end = formatTime(cursor);
      return `${idx + 1}\n${start} --> ${end}\n${line}\n`;
    })
    .join('\n');
}

/**
 * Built-in Plugin helper: generates hashtag suggestions from text + profile interests.
 */
export function extractHashtags(text, interests = []) {
  const tags = new Set();
  for (const interest of interests) {
    const cleaned = interest.replace(/[^a-zA-Z0-9\u0980-\u09FF\u0900-\u097F\u0600-\u06FF]+/g, '');
    if (cleaned.length >= 2) tags.add(`#${cleaned}`);
  }

  const words = (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F\u0600-\u06FF\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);

  const freq = {};
  for (const w of words) {
    freq[w] = (freq[w] || 0) + 1;
  }

  Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .forEach(([w]) => tags.add(`#${w}`));

  return [...tags].slice(0, 12).join(' ');
}

/**
 * Built-in Plugin helper: enriches a raw prompt locally using active Skills & Style Profile.
 */
export function enhancePromptLocally({ prompt, profile, skills, category = 'script' }) {
  const base = (prompt || '').trim();
  if (!base) return '';

  const hints = [];
  if (category === 'image' || category === 'video' || category === 'avatar') {
    if (profile?.visualStyle) hints.push(`Style: ${profile.visualStyle}`);
    hints.push('high detail, crisp lighting, clean composition');
  } else {
    if (profile?.writingStyle) hints.push(`Tone: ${profile.writingStyle}`);
    if (profile?.interests?.length) hints.push(`Niche context: ${profile.interests.slice(0, 3).join(', ')}`);
  }

  const activeSkills = (skills || [])
    .filter((s) => s.enabled && (s.category === 'all' || s.category === category))
    .map((s) => s.instructions);

  const additions = [...hints, ...activeSkills].filter(Boolean);
  if (additions.length === 0) return base;
  return `${base}\n\n[${additions.join(' | ')}]`;
}
