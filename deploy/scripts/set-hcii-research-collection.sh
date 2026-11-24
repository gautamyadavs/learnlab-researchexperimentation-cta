#!/usr/bin/env bash
# Operator helper on HCII to enable or pause public learner research collection
# (LEARNLAB_WRITES_ENABLED + LEARNLAB_RESEARCH_ENABLED in /etc/learnlab/studies.env).
set -euo pipefail
umask 077

[[ "$EUID" == 0 ]] || { echo 'Run as root via sudo on hcii-simon-02.andrew.cmu.edu.' >&2; exit 1; }
mode=${1:?Usage: sudo bash set-hcii-research-collection.sh <true|false>}
[[ "$mode" == "true" || "$mode" == "false" ]] || { echo 'Specify true or false.' >&2; exit 1; }

env_file=/etc/learnlab/studies.env
[[ -f "$env_file" ]] || { echo "Missing $env_file" >&2; exit 1; }

cp -a "$env_file" "${env_file}.bak.$(date -u +%Y%m%dT%H%M%SZ)"

if grep -q '^LEARNLAB_WRITES_ENABLED=' "$env_file"; then
  sed -i 's/^LEARNLAB_WRITES_ENABLED=.*/LEARNLAB_WRITES_ENABLED=true/' "$env_file"
else
  printf '\nLEARNLAB_WRITES_ENABLED=true\n' >> "$env_file"
fi

if grep -q '^LEARNLAB_RESEARCH_ENABLED=' "$env_file"; then
  sed -i "s/^LEARNLAB_RESEARCH_ENABLED=.*/LEARNLAB_RESEARCH_ENABLED=$mode/" "$env_file"
else
  printf "LEARNLAB_RESEARCH_ENABLED=%s\n" "$mode" >> "$env_file"
fi

chown root:learnlab "$env_file"
chmod 640 "$env_file"
systemctl restart learnlab-app.service

for attempt in {1..20}; do
  if curl -fsS http://127.0.0.1:3000/researchexperimentation/api/health; then
    printf '\n'
    exit 0
  fi
  sleep 1
done
echo 'Health check timed out after restarting learnlab-app.service.' >&2
exit 1
