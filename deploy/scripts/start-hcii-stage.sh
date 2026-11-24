#!/usr/bin/env bash
# Private, temporary synthetic-data staging only; no public routing or mail worker.
set -euo pipefail
umask 077
[[ $(id -un) == gyadav ]] || { echo 'Start the private staging process as gyadav, not root.' >&2; exit 1; }
stage_dir=/home/gyadav/learnlab-research-stage
node="$stage_dir/runtime/node-v22.23.4-linux-x64/bin/node"
release="$stage_dir/releases/20261027-mysql-google"
[[ -f "$stage_dir/stage.env" && -f "$release/server.js" ]] || { echo 'Staging configuration or release is missing.' >&2; exit 1; }
if [[ -f "$stage_dir/stage.pid" ]] && kill -0 "$(cat "$stage_dir/stage.pid")" 2>/dev/null; then
  echo 'A private staging process is already running.'
  exit 0
fi
nohup "$node" --env-file="$stage_dir/stage.env" "$release/server.js" >"$stage_dir/stage.log" 2>&1 </dev/null &
printf '%s\n' "$!" > "$stage_dir/stage.pid"
printf '%s\n' 'Started private staging on 127.0.0.1:3101. Verify /researchexperimentation/api/health before use.'
