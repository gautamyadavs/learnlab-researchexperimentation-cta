#!/usr/bin/env bash
# Operator & Codex helper on HCII (hcii-simon-02.andrew.cmu.edu) to configure or probe
# GEMINI_API_KEY and GEMINI_MODEL in /etc/learnlab/studies.env without ever printing secrets,
# restart learnlab-app.service, and verify live Gemini 2.5 Flash API reachability.
set -euo pipefail
umask 077

[[ "$EUID" == 0 ]] || { echo 'Run as root via sudo on hcii-simon-02.andrew.cmu.edu.' >&2; exit 1; }

from_stdin=false
probe_only=false
model="gemini-2.5-flash"
base_url=""
https_proxy_val=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --from-stdin)
      from_stdin=true
      shift
      ;;
    --probe-only)
      probe_only=true
      shift
      ;;
    --model)
      model=${2:?Specify a Gemini model name after --model}
      shift 2
      ;;
    --api-base-url)
      base_url=${2:?Specify an https:// URL after --api-base-url}
      [[ "$base_url" == https://* ]] || { echo '--api-base-url must start with https://' >&2; exit 1; }
      shift 2
      ;;
    --https-proxy)
      https_proxy_val=${2:?Specify proxy URL after --https-proxy}
      shift 2
      ;;
    *)
      echo "Unknown option: $1" >&2
      echo "Usage: sudo bash set-hcii-gemini-key.sh [--from-stdin | --probe-only] [--model gemini-2.5-flash] [--api-base-url https://...] [--https-proxy http://...]" >&2
      exit 1
      ;;
  esac
done

env_file=/etc/learnlab/studies.env
node=/opt/learnlab/runtime/bin/node
[[ -f "$env_file" && -x "$node" ]] || { echo "Missing $env_file or $node" >&2; exit 1; }

if [[ "$probe_only" == false ]]; then
  api_key=""
  if [[ "$from_stdin" == true ]]; then
    IFS= read -r api_key
  else
    IFS= read -r -s -p 'Enter GEMINI_API_KEY for /etc/learnlab/studies.env (input is hidden): ' api_key </dev/tty
    printf '\n' >&2
  fi
  api_key=${api_key//$'\r'/}
  [[ -n "$api_key" && ! "$api_key" =~ [[:space:]] && ${#api_key} -ge 20 ]] || {
    echo 'Invalid GEMINI_API_KEY (must be >= 20 non-whitespace characters). Nothing modified.' >&2
    exit 1
  }

  backup="${env_file}.bak.$(date -u +%Y%m%dT%H%M%SZ)"
  cp -a "$env_file" "$backup"

  NEW_KEY="$api_key" NEW_MODEL="$model" NEW_BASE_URL="$base_url" NEW_HTTPS_PROXY="$https_proxy_val" \
  "$node" -e '
    const fs = require("node:fs");
    const envPath = "/etc/learnlab/studies.env";
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    const updates = new Map([
      ["GEMINI_API_KEY", process.env.NEW_KEY],
      ["GEMINI_MODEL", process.env.NEW_MODEL],
    ]);
    if (process.env.NEW_BASE_URL) {
      updates.set("GEMINI_API_BASE_URL", process.env.NEW_BASE_URL);
    }
    if (process.env.NEW_HTTPS_PROXY) {
      updates.set("HTTPS_PROXY", process.env.NEW_HTTPS_PROXY);
      updates.set("NODE_USE_ENV_PROXY", "1");
      updates.set("NO_PROXY", "127.0.0.1,localhost,learnlab.org");
    }
    const seen = new Set();
    const nextLines = lines.map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) return line;
      const key = trimmed.slice(0, trimmed.indexOf("=")).trim();
      if (updates.has(key)) {
        seen.add(key);
        return `${key}=${updates.get(key)}`;
      }
      return line;
    });
    for (const [k, v] of updates.entries()) {
      if (!seen.has(k)) nextLines.push(`${k}=${v}`);
    }
    const body = nextLines.join("\n").replace(/\n+$/, "\n");
    fs.writeFileSync(envPath, body, { mode: 0o640 });
  '
  unset api_key

  if ! "$node" /opt/learnlab/tools/verify-production-env.mjs "$env_file" >/dev/null; then
    cp -a "$backup" "$env_file"
    chown root:learnlab "$env_file"
    chmod 640 "$env_file"
    echo 'Environment validation failed; restored previous /etc/learnlab/studies.env.' >&2
    exit 1
  fi

  chown root:learnlab "$env_file"
  chmod 640 "$env_file"
  systemctl restart learnlab-app.service

  healthy=false
  for attempt in {1..25}; do
    if curl --connect-timeout 2 --max-time 4 -fsS http://127.0.0.1:3000/researchexperimentation/api/health >/dev/null; then
      healthy=true
      break
    fi
    sleep 1
  done
  [[ "$healthy" == true ]] || { echo 'learnlab-app.service health check timed out after restart.' >&2; exit 1; }

  (cd /opt/learnlab/tools && "$node" --env-file="$env_file" --env-file=/etc/learnlab/mysql-backup.env cta-production-check.cjs >/dev/null)
fi

# Live zero-secret Gemini 2.5 Flash API probe from HCII host (matching systemd EnvironmentFile behavior)
proxy_flag=()
if grep -q '^NODE_USE_ENV_PROXY=1$' "$env_file"; then
  proxy_flag=(--use-env-proxy)
fi
"$node" "${proxy_flag[@]}" --env-file="$env_file" -e '
  (async () => {
    const key = (process.env.GEMINI_API_KEY || "").trim();
    const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
    const baseUrl = (process.env.GEMINI_API_BASE_URL || "https://generativelanguage.googleapis.com").trim().replace(/\/+$/, "");
    if (!key) {
      console.log(JSON.stringify({ geminiKeyConfigured: false, liveGeminiProbeOk: false, reason: "GEMINI_API_KEY is empty" }));
      process.exit(1);
    }
    const started = Date.now();
    try {
      const res = await fetch(`${baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": key,
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Reply with {\"ok\":true}" }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 16,
            responseMimeType: "application/json",
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      });
      console.log(JSON.stringify({
        geminiKeyConfigured: true,
        model,
        apiBaseUrl: baseUrl,
        usingEnvProxy: process.env.NODE_USE_ENV_PROXY === "1",
        liveGeminiProbeOk: res.ok,
        httpStatus: res.status,
        latencyMs: Date.now() - started,
      }));
      if (!res.ok) process.exit(2);
    } catch (err) {
      const msg = err && err.cause && err.cause.code ? `${err.message} (${err.cause.code})` : (err instanceof Error ? err.message : "network_error");
      console.log(JSON.stringify({
        geminiKeyConfigured: true,
        model,
        apiBaseUrl: baseUrl,
        usingEnvProxy: process.env.NODE_USE_ENV_PROXY === "1",
        liveGeminiProbeOk: false,
        error: msg,
        latencyMs: Date.now() - started,
      }));
      process.exit(2);
    }
  })();
'
