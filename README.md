# ✨ Omni AI Studio (v3.1.0)

**অল-ইন-ওয়ান ক্রস-প্ল্যাটফর্ম AI ক্রিয়েটর হাব (BYOK — Bring Your Own Key + ফ্রি বাংলা ভয়েস)**  
React + Vite + Tailwind CSS + Capacitor + PWA + Cloudflare Worker দিয়ে তৈরি আধুনিক AI স্টুডিও, যেখানে **লাইভ ভয়েস চ্যাটিং**, **ফ্রি বাংলা ভয়েস ওভার (পুরুষ ও নারী কণ্ঠ)**, স্ক্রিপ্ট, ইমেজ, অ্যাভাটার, ভিডিও, মিউজিক, স্কিলস, কানেক্টরস, প্লাগিনস এবং কাস্টম ইনস্ট্রাকশন—সবকিছু এক জায়গায় ব্যবহার করা যায়।

---

## 🌐 লাইভ ও ডাউনলোড লিংক (Live Demo & Builds)

- 🔗 **লাইভ ওয়েব অ্যাপ (GitHub Pages):** https://faisaljewel60.github.io/omni-ai-studio/
- 📱 **Android APK (GitHub Actions Artifact):** [Actions ট্যাব থেকে `OmniAI-Studio-APK` ডাউনলোড করুন](https://github.com/faisaljewel60/omni-ai-studio/actions)
- 🐙 **GitHub রিপোজিটরি:** https://github.com/faisaljewel60/omni-ai-studio

---

## 🚀 মূল ফিচারসমূহ (Key Features)

### 0. 📞 Live Voice Chat (লাইভ ভয়েস চ্যাটিং — নতুন!)
- **দুই-মুখী লাইভ কথোপকথন:** আপনি সরাসরি কথা বলবেন, অ্যাপ শুনবে এবং টেক্সট না দেখিয়েই সরাসরি **পুরুষ (Male)** অথবা **নারী (Female)** কণ্ঠে আপনার সমস্যার উত্তর ও সমাধান জানাবে।
- **হ্যান্ডস-ফ্রি মোড ও Barge-in:** প্রতিটি উত্তরের পর মাইক্রোফোন অটো আবার শুনতে শুরু করে; AI কথা বলার মাঝেই ট্যাপ করে থামিয়ে নতুন প্রশ্ন করা যায়।
- **ফ্রি ভয়েস ও ফ্রি AI সাপোর্ট:** শোনা ও পুরুষ/নারী কণ্ঠে উত্তর বলা ১০০% ফ্রি (কোনো পেইড TTS লাগে না); আর AI ব্রেইন হিসেবে **Google Gemini Free Tier** (অথবা OpenAI/Claude) ব্যবহার করা যায়।

### 1. 📝 Script & Chat Studio
- **Multi-Provider AI:** Google Gemini (`2.5 Flash`, `2.5 Pro`, `2.0 Flash`), OpenAI (`GPT-4o Mini`, `GPT-4o`, `GPT-4.1 Mini`), এবং Anthropic Claude (`Claude Sonnet 4`, `3.7 Sonnet`, `3.5 Haiku` — Proxy বা ডাইরেক্ট ব্রাউজার মোড)।
- **মাল্টি-টার্ন চ্যাট ও রিয়েল-টাইম স্ট্রিমিং** (চলমান জেনারেশন `Cancel` করার সুবিধা ও ট্যাব বদলালেও চ্যাট সংরক্ষিত থাকে)।
- **প্রিসেট টোন:** YouTube Script, Shorts/Reels Hook, Storytelling, Formal, Casual।
- **ক্রিয়েটর ওয়ার্কফ্লো বাটন:** কপি, `.md` ডাউনলোড, **`.SRT` সাবটাইটেল এক্সপোর্ট**, **হ্যাশট্যাগ কপি**, **১-ক্লিকে ভয়েসওভার / ইমেজ স্টুডিওতে পাঠানো**, এবং **কানেক্টরে পুশ**।

### 2. 🧑🎨 Avatar Studio (সবার জন্য অ্যাভাটার মেকার)
- **Instant Avatar Builder (১০০% ফ্রি, কোনো API Key লাগে না):** ত্বকের রঙ, চুল/হিজাব/টুপি, চোখ/চশমা/সানগ্লাস, অভিব্যক্তি, দাড়ি/গোঁফ, পোশাক, হেডফোন/মুকুট/মাইক, ব্যাকগ্রাউন্ড গ্র্যাডিয়েন্ট ও নাম ব্যাজ কাস্টমাইজ করে **PNG (512×512)** ও **SVG** ডাউনলোড করুন।
- **AI Avatar Generator:** টেক্সট প্রম্পট অথবা **নিজের রেফারেন্স ছবি আপলোড** করে (`GPT Image 1` / `DALL-E 3`) 3D Pixar, Modern Anime, Photorealistic, Cyberpunk, Claymation ইত্যাদি স্টাইলে অ্যাভাটার তৈরি করুন।
- **Avatar Gallery & Profile Avatar:** তৈরি করা অ্যাভাটার গ্যালারিতে সেভ করুন, সাইডবার প্রোফাইল অ্যাভাটার হিসেবে সেট করুন অথবা ১-ক্লিকে Video Studio-তে পাঠান।

### 3. 🎙️ Free Bangla Voiceover, 🖼️ Image, 🎬 Video & 🎵 Music Studios
- **ফ্রি বাংলা ভয়েস ওভার (Zero Paid API):** কোনো পেইড কী ছাড়াই **পুরুষ (Male)** ও **নারী (Female)** কণ্ঠে বাংলা (`bn-BD` / `bn-IN`), English, Hindi ও Arabic ভয়েস ওভার, গতি/পিচ কন্ট্রোল, লাইভ প্লেব্যাক এবং Cloudflare Worker `/free-tts`-এর মাধ্যমে **ফ্রি MP3 ডাউনলোড**। (পাশাপাশি ElevenLabs Pro মোডও থাকছে।)
- **Image Studio:** `GPT Image 1` ও `DALL-E 3`, ইউটিউব (`16:9`), রিলস/শর্টস (`9:16`) ও স্কয়ার (`1:1`) সাইজ, এবং **PNG ডাউনলোড**।
- **Video & Music Studio:** নিরাপদ Cloudflare Worker Proxy-এর মাধ্যমে কাস্টম Video/Music API কল, **Async Job Status Polling**, ইন-অ্যাপ `<video>`/`<audio>` প্লেয়ার ও ডাউনলোড।

### 4. 🧩 Skills, Connectors & Plugins Hub
- **Skills:** কাস্টম AI স্কিল তৈরি, ক্যাটাগরি সেট ও অন/অফ টগল—সক্রিয় স্কিলগুলো স্বয়ংক্রিয়ভাবে AI কনটেক্সটে যুক্ত হয়।
- **Connectors:** Discord, Slack, Telegram Bot, Zapier / Make / n8n, Notion বা কাস্টম HTTPS Webhook যোগ করা, লাইভ **Send Test**, এবং স্টুডিও থেকে সরাসরি আউটপুট পাঠানো।
- **Plugins:** বিল্ট-ইন ও কাস্টম প্লাগিন (**Smart Prompt Enhancer**, **Auto `.SRT` Subtitle Exporter**, **Hashtag & Keyword Extractor**, **Brand Sign-Off Injector**) + সম্পূর্ণ **JSON Export/Import**।

### 5. 🎨 Style, Interests & Custom Instructions
- **Custom Instructions:** স্থায়ী ব্যক্তিগত নির্দেশনা লেখার বক্স, অন/অফ টগল এবং ৪টি কুইক টেমপ্লেট।
- **Interests & Niches:** ১৪টি প্রিসেট ইন্টারেস্ট চিপ + ইচ্ছামতো কাস্টম ইন্টারেস্ট যোগ করার সুবিধা।
- **Creative Styles:** Writing, Visual/Avatar ও Voiceover স্টাইল, টার্গেট অডিয়েন্স, ব্র্যান্ড সিগনেচার এবং **Live AI Context Preview**।

### 6. 🌍 বহুভাষিক সাপোর্ট, ভয়েস ইনপুট ও PWA
- **৫টি ভাষা ও RTL:** English (Default), বাংলা (বাংলাদেশ ও ভারত), हिन्दी (Hindi), এবং العربية (Arabic — সম্পূর্ণ `dir="rtl"` সাপোর্টসহ)।
- **Universal Voice Input:** Web Speech API (আগের লেখা না মুছে যুক্ত হয়) + ব্রাউজারে সাপোর্ট না থাকলে স্বয়ংক্রিয় **OpenAI Whisper** মাইক রেকর্ডিং ফলব্যাক।
- **PWA ও অফলাইন শেল:** Service Worker (`sw.js`), `192×192` ও `512×512` PNG আইকন, এবং মোবাইল সেফ-এরিয়া (`viewport-fit=cover`)।
- **Canva & CapCut Shortcuts:** কাস্টমাইজযোগ্য লিংকসহ সরাসরি ওপেন করার কার্ড।

---

## 🛡️ নিরাপত্তা ও প্রাইভেসি (Security & Privacy)
- **BYOK (Client-Side Keys):** আপনার API কীগুলো আপনার ব্রাউজারে (`localStorage`) থাকে—কোনো থার্ড-পার্টি ডাটাবেসে পাঠানো হয় না। (শেয়ার্ড বা পাবলিক ডিভাইসে ব্যক্তিগত কী সেভ করা থেকে বিরত থাকুন।)
- **Hardened Cloudflare Worker Proxy:**
  - Origin-ভিত্তিক CORS কন্ট্রোল ও ঐচ্ছিক `PROXY_SECRET` অথেনটিকেশন।
  - SSRF ও Open Proxy প্রতিরোধে HTTPS বাধ্যতামূলক, প্রাইভেট IP ব্লক এবং অনুমোদিত মিডিয়া ও কানেক্টর হোস্ট Allowlist।
- **Header-Based Auth:** Gemini API কী URL-এ নয়, `x-goog-api-key` হেডারে পাঠানো হয়।

---

## 📁 প্রজেক্ট স্ট্রাকচার (Project Structure)

```text
omni-ai-studio/
├── .github/workflows/
│   └── deploy-and-apk.yml       # Auto GitHub Pages deploy & Android Debug APK build
├── cloudflare-worker/
│   ├── worker.js                # Hardened proxy (/claude, /media-proxy, /connector-proxy, /health)
│   └── wrangler.toml            # Worker deployment config
├── public/
│   ├── icon.svg / icon-192.png / icon-512.png
│   ├── manifest.json            # PWA manifest
│   └── sw.js                    # Offline shell Service Worker
├── src/
│   ├── components/              # ScriptStudio, VoiceStudio, ImageStudio, AvatarStudio, MediaStudio,
│   │                            # ExtensionsHub, ProfileStylePanel, IntegrationsPanel, SettingsPanel,
│   │                            # PromptComposer, HistoryPanel
│   ├── i18n/                    # 5-language translations (en, bn-BD, bn-IN, hi-IN, ar-AE)
│   ├── services/                # apiManager.js, voiceInput.js, studioStore.js, historyStore.js
│   ├── utils/                   # download.js (safe downloads & thumbnail compression)
│   ├── App.jsx / main.jsx / index.css
├── capacitor.config.json        # Android Capacitor configuration
├── package.json
└── vite.config.js
```

---

## 🛠️ লোকাল সেটআপ ও ডিপ্লয়মেন্ট (Setup & Deployment)

### লোকাল ডেভেলপমেন্ট
```bash
git clone https://github.com/faisaljewel60/omni-ai-studio.git
cd omni-ai-studio
npm install
npm run dev
```

### প্রোডাকশন বিল্ড
```bash
npm run build
npm run preview
```

### Cloudflare Worker Proxy ডিপ্লয় (ঐচ্ছিক — Claude Proxy / Video / Music / Connectors)
```bash
cd cloudflare-worker
npx wrangler deploy
# প্রস্তাবিত: প্রাইভেট সিক্রেট সেট করুন
npx wrangler secret put PROXY_SECRET
```
তারপর Worker URL এবং `PROXY_SECRET` অ্যাপের **API & Settings** ট্যাবে বসিয়ে **Test** বাটনে চাপুন।

### GitHub Pages ও Android APK বিল্ড
1. রিপোজিটরির **Settings → Pages → Source** থেকে **GitHub Actions** সিলেক্ট করুন।
2. `main` ব্রাঞ্চে পুশ হলেই স্বয়ংক্রিয়ভাবে **GitHub Pages** ডিপ্লয় এবং **Android APK (`OmniAI-Studio-APK`)** বিল্ড হবে।
3. **iOS (iPhone/iPad):** Safari-তে লাইভ URL খুলে **Share (`⬆️`) → Add to Home Screen** চাপলে PWA অ্যাপ হিসেবে ইনস্টল হয়ে যাবে।

---

## 👨‍💻 ডেভেলপার (Developed By)

**Faisal Ahamed Jewel**  
GitHub: https://github.com/faisaljewel60

---

### ⭐ এই প্রজেক্টটি ভালো লাগলে রিপোজিটরিতে একটি স্টার (Star) দিন এবং আপনার মতামত জানান!
