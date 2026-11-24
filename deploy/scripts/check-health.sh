#!/usr/bin/env sh
set -eu

: "${APP_HEALTH_URL:=https://studies.learnlab.org/api/health}"
: "${AUTH_HEALTH_URL:=https://studies-api.learnlab.org/auth/v1/health}"
: "${DISK_PATH:=/var/lib/docker}"
: "${DISK_LIMIT_PERCENT:=85}"

curl --fail --silent --show-error --max-time 15 "$APP_HEALTH_URL" >/dev/null
curl --fail --silent --show-error --max-time 15 "$AUTH_HEALTH_URL" >/dev/null

disk_used=$(df -P "$DISK_PATH" | awk 'NR == 2 { gsub(/%/, "", $5); print $5 }')
if [ -z "$disk_used" ] || [ "$disk_used" -ge "$DISK_LIMIT_PERCENT" ]; then
  printf 'Disk threshold exceeded or unavailable: %s%%\n' "${disk_used:-unknown}" >&2
  exit 1
fi

backup_result=$(systemctl show learnlab-backup.service --property=Result --value 2>/dev/null || true)
if [ "$backup_result" = "failed" ]; then
  printf 'The most recent LearnLab backup failed.\n' >&2
  exit 1
fi

printf 'LearnLab health checks passed. Disk usage: %s%%\n' "$disk_used"
