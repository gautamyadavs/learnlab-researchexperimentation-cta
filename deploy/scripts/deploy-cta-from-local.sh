#!/usr/bin/env bash
# Execute locally on the owner's Mac/Linux machine while Cisco AnyConnect VPN is connected.
# Credentials remain strictly inside your local terminal (never logged or saved).
set -euo pipefail
umask 077

sha256_calc() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  else
    shasum -a 256 "$1" | awk '{print $1}'
  fi
}

source_root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$source_root"

release_dir="$source_root/build/cta-v1.1"
payload="$release_dir/cta-native-payload.tar.gz"
installer="$source_root/deploy/scripts/update-hcii-cta-native-course.sh"
toggle_helper="$source_root/deploy/scripts/set-hcii-research-collection.sh"
gemini_helper="$source_root/deploy/scripts/set-hcii-gemini-key.sh"
checksum_manifest="$release_dir/SHA256SUMS"

[[ -f "$payload" && -f "$installer" && -f "$toggle_helper" && -f "$gemini_helper" && -f "$checksum_manifest" ]] || {
  echo "Release artifacts missing under $release_dir. Run: NEXT_PUBLIC_BASE_PATH=/researchexperimentation npm run build && bash deploy/scripts/package-hcii-cta-release.sh \"$payload\" \"\$LINUX_NODE_MODULES\"" >&2
  exit 1
}

expected=$(awk '/cta-native-payload\.tar\.gz$/ {print $1}' "$checksum_manifest")
installer_expected=$(awk '/update-hcii-cta-native-course\.sh$/ {print $1}' "$checksum_manifest")
toggle_expected=$(awk '/set-hcii-research-collection\.sh$/ {print $1}' "$checksum_manifest")
gemini_expected=$(awk '/set-hcii-gemini-key\.sh$/ {print $1}' "$checksum_manifest")

[[ "$(sha256_calc "$payload")" == "$expected" ]] || { echo 'Local payload SHA-256 mismatch!' >&2; exit 1; }
[[ "$(sha256_calc "$installer")" == "$installer_expected" ]] || { echo 'Local installer SHA-256 mismatch!' >&2; exit 1; }
[[ "$(sha256_calc "$toggle_helper")" == "$toggle_expected" ]] || { echo 'Local research-toggle helper SHA-256 mismatch!' >&2; exit 1; }
[[ "$(sha256_calc "$gemini_helper")" == "$gemini_expected" ]] || { echo 'Local Gemini-key helper SHA-256 mismatch!' >&2; exit 1; }

host=${HCII_SSH_HOST:-gyadav@hcii-simon-02.andrew.cmu.edu}
incoming=/home/gyadav/learnlab-research-stage/production
remote_archive="$incoming/cta-v1.1-payload-${expected:0:12}.tar.gz"
validation="/home/gyadav/learnlab-research-stage/cta-validation-${expected:0:12}"
seed_arg=${1:---seed-all-studies}

tmp_base="/tmp"
[[ -d /private/tmp ]] && tmp_base="/private/tmp"
control_dir=$(mktemp -d "$tmp_base/llcta.XXXXXX")
control="$control_dir/s"
cleanup() {
  ssh -S "$control" -o BatchMode=yes -O exit "$host" >/dev/null 2>&1 || true
  rm -rf "$control_dir"
}
trap cleanup EXIT

printf '%s\n' "Connecting to $host over your active Cisco AnyConnect VPN..."
printf '%s\n' '1) Enter your SSH password when prompted.'
ssh -M -S "$control" -o ControlPersist=600 -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -fN "$host"

ssh -S "$control" -o BatchMode=yes "$host" "mkdir -p '$incoming'"
printf '%s\n' 'Uploading pre-built Linux x64 release payload and HCII update scripts...'
scp -o ControlPath="$control" -o BatchMode=yes "$payload" "$host:$remote_archive"
scp -o ControlPath="$control" -o BatchMode=yes "$installer" "$host:$incoming/update-hcii-cta-native-course.sh"
scp -o ControlPath="$control" -o BatchMode=yes "$toggle_helper" "$host:$incoming/set-hcii-research-collection.sh"
scp -o ControlPath="$control" -o BatchMode=yes "$gemini_helper" "$host:$incoming/set-hcii-gemini-key.sh"

ssh -S "$control" -o BatchMode=yes "$host" "printf '%s  %s\n%s  %s\n%s  %s\n%s  %s\n' '$expected' '$remote_archive' '$installer_expected' '$incoming/update-hcii-cta-native-course.sh' '$toggle_expected' '$incoming/set-hcii-research-collection.sh' '$gemini_expected' '$incoming/set-hcii-gemini-key.sh' | sha256sum -c -"

if [[ "${SKIP_STAGE_RESTORE_CHECK:-false}" != "true" ]]; then
  printf '%s\n' 'Verifying encrypted HCII staging backup/restore before touching production...'
  ssh -S "$control" -o BatchMode=yes "$host" "if [[ -f /home/gyadav/learnlab-research-stage/stage.env ]]; then mkdir -p '$validation' && tar -xzf '$remote_archive' -C '$validation' tools && cd '$validation/tools' && export HCII_STAGE_TEST=true NODE_ENV=test PATH=/opt/learnlab/runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin && node --env-file=/home/gyadav/learnlab-research-stage/stage.env prepare-hcii-synthetic-restore.cjs && node --env-file=/home/gyadav/learnlab-research-stage/stage.env mysql-backup-verify.cjs '$validation/backup-report.json'; else echo 'stage.env not present; skipping optional staging restore rehearsal.'; fi"
fi

printf '%s\n' '2) Applying production update on HCII (enter your sudo password and, if prompted, MariaDB root password):'
ssh -S "$control" -o BatchMode=yes -tt "$host" "sudo bash '$incoming/update-hcii-cta-native-course.sh' '$remote_archive' '$expected' '$seed_arg'" | tee "$release_dir/activation-${expected:0:12}.log"

printf '%s\n' 'Verifying public HTTPS endpoints on https://learnlab.org/researchexperimentation ...'
curl -fsS https://learnlab.org/researchexperimentation/api/health
printf '\n'
curl -fsSI https://learnlab.org/researchexperimentation/courses/theoretical-cta-v1/media/topic1.mp4 | head -n 5
printf '%s\n' 'Deployment complete! Sign in at https://learnlab.org/researchexperimentation/auth/login to inspect the Researcher Dashboard & Exports.'
