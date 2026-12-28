const DEFAULT_MEDIA_HOSTS = [
  'generativelanguage.googleapis.com',
  'api.runwayml.com',
  'api.dev.runwayml.com',
  'api.lumalabs.ai',
  'api.replicate.com',
  'api.fal.ai',
  'queue.fal.run',
  'fal.run',
  'api.stability.ai',
  'api.piapi.ai',
  'api.aimlapi.com',
  'api.sunoapi.org',
  'api.kie.ai',
  'api.klingai.com',
  'api.minimax.chat',
  'api.openai.com',
];

const DEFAULT_CONNECTOR_HOSTS = [
  'discord.com',
  'discordapp.com',
  'hooks.slack.com',
  'hooks.zapier.com',
  'hook.eu1.make.com',
  'hook.eu2.make.com',
  'hook.us1.make.com',
  'hook.us2.make.com',
  'api.telegram.org',
  'api.notion.com',
  'script.google.com',
];

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^\[?fc/i,
  /^\[?fd/i,
  /^\[?fe80:/i,
  /\.local$/i,
  /\.internal$/i,
];

function isAllowedOrigin(origin, env) {
  if (!origin) return false;
  const configured = (env?.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (configured.length > 0) {
    if (configured.includes('*')) return true;
    return configured.includes(origin);
  }

  // Safe defaults when ALLOWED_ORIGINS is not configured:
  // Capacitor Android/iOS WebView, local Vite dev/preview, and GitHub Pages
  try {
    const parsed = new URL(origin);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.github.io')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function buildCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = isAllowedOrigin(origin, env);
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'null',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, x-api-key, x-target-url, x-proxy-secret, x-custom-auth-header',
    Vary: 'Origin',
  };
}

function jsonResponse(payload, status, corsHeaders) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function validateTargetUrl(rawUrl, env, mode = 'media') {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid x-target-url format' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTPS target URLs are permitted' };
  }

  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    return { ok: false, reason: 'Private or loopback hosts are blocked' };
  }

  const baseHosts = mode === 'connector' ? DEFAULT_CONNECTOR_HOSTS : DEFAULT_MEDIA_HOSTS;
  const envVar =
    mode === 'connector' ? env?.ALLOWED_CONNECTOR_HOSTS : env?.ALLOWED_MEDIA_HOSTS;

  const extraHosts = (envVar || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const allowlist = new Set([...baseHosts, ...extraHosts]);

  const allowed = [...allowlist].some(
    (entry) => host === entry || host.endsWith(`.${entry}`)
  );
  if (!allowed) {
    const varName = mode === 'connector' ? 'ALLOWED_CONNECTOR_HOSTS' : 'ALLOWED_MEDIA_HOSTS';
    return {
      ok: false,
      reason: `Host "${host}" is not in the proxy allowlist. Add it to ${varName} in wrangler.toml if needed.`,
    };
  }

  return { ok: true, url: parsed.toString() };
}

function verifyProxySecret(request, env) {
  if (!env?.PROXY_SECRET) return true;
  const provided = request.headers.get('x-proxy-secret') || '';
  return provided === env.PROXY_SECRET;
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (origin && !isAllowedOrigin(origin, env)) {
      return jsonResponse({ error: 'Origin not allowed by proxy policy' }, 403, corsHeaders);
    }

    const url = new URL(request.url);

    if (url.pathname === '/' || url.pathname === '/health') {
      return jsonResponse(
        {
          status: 'ok',
          service: 'Omni AI Studio Proxy',
          version: '3.0.0',
          authRequired: Boolean(env?.PROXY_SECRET),
        },
        200,
        corsHeaders
      );
    }

    if (!verifyProxySecret(request, env)) {
      return jsonResponse({ error: 'Unauthorized: invalid or missing x-proxy-secret' }, 401, corsHeaders);
    }

    try {
      if (url.pathname === '/claude') {
        if (request.method !== 'POST') {
          return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405, corsHeaders);
        }

        const apiKey = request.headers.get('x-api-key');
        if (!apiKey) {
          return jsonResponse({ error: 'Missing x-api-key header' }, 400, corsHeaders);
        }

        const body = await request.text();
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body,
        });

        const contentType = res.headers.get('Content-Type') || 'application/json';
        return new Response(res.body, {
          status: res.status,
          headers: { ...corsHeaders, 'Content-Type': contentType },
        });
      }

      if (url.pathname === '/media-proxy' || url.pathname === '/connector-proxy') {
        const mode = url.pathname === '/connector-proxy' ? 'connector' : 'media';
        if (request.method !== 'POST' && (mode === 'connector' || request.method !== 'GET')) {
          return jsonResponse(
            { error: mode === 'connector' ? 'Method not allowed. Use POST.' : 'Method not allowed. Use GET or POST.' },
            405,
            corsHeaders
          );
        }

        const rawTargetUrl = request.headers.get('x-target-url');
        if (!rawTargetUrl) {
          return jsonResponse({ error: 'Missing x-target-url header' }, 400, corsHeaders);
        }

        const check = validateTargetUrl(rawTargetUrl, env, mode);
        if (!check.ok) {
          return jsonResponse({ error: check.reason }, 403, corsHeaders);
        }

        const forwardHeaders = {};
        if (request.method === 'POST') {
          forwardHeaders['Content-Type'] =
            request.headers.get('Content-Type') || 'application/json';
        }

        const auth = request.headers.get('Authorization');
        if (auth) forwardHeaders['Authorization'] = auth;

        const customHeaderName = request.headers.get('x-custom-auth-header');
        const apiKey = request.headers.get('x-api-key');
        if (apiKey) {
          const safeHeaderName =
            customHeaderName && /^[a-z0-9-]+$/i.test(customHeaderName)
              ? customHeaderName
              : 'x-api-key';
          forwardHeaders[safeHeaderName] = apiKey;
        }

        const fetchOptions = {
          method: request.method,
          headers: forwardHeaders,
        };
        if (request.method === 'POST') {
          fetchOptions.body = await request.text();
        }

        const res = await fetch(check.url, fetchOptions);
        const contentType = res.headers.get('Content-Type') || 'application/json';
        return new Response(res.body, {
          status: res.status,
          headers: { ...corsHeaders, 'Content-Type': contentType },
        });
      }

      if (url.pathname === '/free-tts') {
        if (request.method !== 'POST') {
          return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405, corsHeaders);
        }

        const payload = await request.json().catch(() => ({}));
        const text = String(payload?.text || '').trim().slice(0, 200);
        const rawLang = String(payload?.lang || 'bn').toLowerCase().replace(/[^a-z-]/g, '');
        const allowedLangs = new Set(['bn', 'en', 'hi', 'ar']);
        const tl = allowedLangs.has(rawLang) ? rawLang : 'bn';

        if (!text) {
          return jsonResponse({ error: 'Missing text for TTS' }, 400, corsHeaders);
        }

        const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(
          tl
        )}&q=${encodeURIComponent(text)}`;

        const res = await fetch(ttsUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0',
            Referer: 'https://translate.google.com/',
          },
        });

        if (!res.ok) {
          return jsonResponse({ error: `Upstream Free TTS error (${res.status})` }, 502, corsHeaders);
        }

        return new Response(res.body, {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'no-store',
          },
        });
      }

      return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
    } catch (err) {
      return jsonResponse({ error: err?.message || 'Proxy request failed' }, 502, corsHeaders);
    }
  },
};
