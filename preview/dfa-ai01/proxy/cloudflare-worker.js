/**
 * Study AI 01 (Quantitative CTA: DFA) — Cloudflare Worker Gemini 2.5 Flash Proxy
 * Enables zero-login GitHub Pages think-alouds (`https://gautamyadavs.github.io/dfa-ai01-study-preview/`)
 * and automated CLI Socratic evaluations WITHOUT putting GEMINI_API_KEY in URLs, Git, or browser storage.
 *
 * Deploy in 30 seconds from your local terminal:
 *   cd preview/dfa-ai01/proxy
 *   npx wrangler secret put GEMINI_API_KEY
 *   npx wrangler secret put SHARED_ACCESS_CODE   # set to: CMU-DFA-ThinkAloud-2026
 *   npx wrangler deploy
 */

const ipWindowMap = new Map();
let globalDayKey = '';
let globalDayCount = 0;

function getUtcDayKey() {
  return new Date().toISOString().slice(0, 10);
}

function constantTimeEqual(aStr, bStr) {
  const enc = new TextEncoder();
  const a = enc.encode(String(aStr || ''));
  const b = enc.encode(String(bStr || ''));
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function parseAllowedOrigins(env) {
  const raw =
    env.ALLOWED_ORIGINS ||
    'https://gautamyadavs.github.io,http://localhost:3000,http://127.0.0.1:3000';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-DFA-Access-Code',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(origin ? corsHeaders(origin) : {}),
    },
  });
}

function checkRateLimits(ip, env) {
  const maxPerHour = Number(env.MAX_TURNS_PER_IP_PER_HOUR || 120);
  const maxDailyGlobal = Number(env.MAX_DAILY_GLOBAL_TURNS || 1500);
  const today = getUtcDayKey();
  if (globalDayKey !== today) {
    globalDayKey = today;
    globalDayCount = 0;
  }
  if (globalDayCount >= maxDailyGlobal) {
    return { allowed: false, reason: 'Daily think-aloud quota reached. Resets at 00:00 UTC.' };
  }
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const timestamps = (ipWindowMap.get(ip) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxPerHour) {
    return { allowed: false, reason: `Hourly limit (${maxPerHour} turns/hr) reached.` };
  }
  timestamps.push(now);
  ipWindowMap.set(ip, timestamps);
  globalDayCount += 1;
  return { allowed: true };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowedOrigins = parseAllowedOrigins(env);
    const matchedOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(matchedOrigin) });
    }

    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse(
        {
          ok: true,
          service: 'dfa-ai01-tutor-proxy',
          geminiConfigured: Boolean(env.GEMINI_API_KEY),
        },
        200,
        matchedOrigin
      );
    }

    if (origin && !allowedOrigins.includes(origin)) {
      return jsonResponse({ error: 'Origin not allowed.' }, 403, matchedOrigin);
    }

    const expectedCode = env.SHARED_ACCESS_CODE || 'CMU-DFA-ThinkAloud-2026';
    const providedCode = request.headers.get('X-DFA-Access-Code') || '';
    if (!constantTimeEqual(providedCode, expectedCode)) {
      return jsonResponse({ error: 'Invalid X-DFA-Access-Code.' }, 401, matchedOrigin);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: 'GEMINI_API_KEY secret not set on Worker.' }, 503, matchedOrigin);
    }

    // Only permit bounded Gemini generateContent path for DFA tutor schema
    const match = url.pathname.match(/^\/v1beta\/models\/(gemini-[a-z0-9.-]+):generateContent$/i);
    if (request.method !== 'POST' || !match) {
      return jsonResponse({ error: 'Unsupported endpoint.' }, 404, matchedOrigin);
    }

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rate = checkRateLimits(ip, env);
    if (!rate.allowed) {
      return jsonResponse({ error: rate.reason }, 429, matchedOrigin);
    }

    const rawBody = await request.text();
    if (rawBody.length > 24_000 || !rawBody.includes('"satisfiedKcIds"')) {
      return jsonResponse({ error: 'Payload rejected by DFA schema lock.' }, 400, matchedOrigin);
    }

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(match[1])}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.GEMINI_API_KEY,
        },
        body: rawBody,
      }
    );

    const respText = await upstream.text();
    return new Response(respText, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders(matchedOrigin),
      },
    });
  },
};
