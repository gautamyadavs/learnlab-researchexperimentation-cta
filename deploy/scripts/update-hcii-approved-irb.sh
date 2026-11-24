#!/usr/bin/env bash
# App-only HCII update. Never enables research or touches legacy cloud projects.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run in the authorized HCII root terminal.' >&2; exit 1; }
archive=${1:?provide the reviewed payload archive}
expected=${2:?provide its reviewed SHA-256}
[[ "$archive" == /* && "$expected" =~ ^[a-f0-9]{64}$ ]]
[[ $(sha256sum "$archive" | cut -d' ' -f1) == "$expected" ]]
target=/opt/learnlab
release="$target/releases/20261104-irb13-${expected:0:12}"
node="$target/runtime/bin/node"
[[ $(cat "$target/installation/state") == active && ! -e "$release" ]]
previous=$(readlink -f "$target/current")
[[ "$previous" == "$target"/releases/*/app ]]
"$node" --env-file=/etc/learnlab/studies.env -e 'if(process.env.LEARNLAB_RESEARCH_ENABLED!=="false")process.exit(1)'
# Fresh authenticated encrypted backup before migrations or service changes.
systemctl start learnlab-mysql-backup.service
saved_archive="$target/installation/irb13-payload-${expected:0:12}.tar.gz"
install -m 600 "$archive" "$saved_archive"
install -d -m 755 "$release"
tar -xzf "$saved_archive" -C "$release"
chown -R root:root "$release"
chmod -R go-w "$release"
install -d -m 750 -o learnlab -g learnlab "$release/app/.next/cache"
cp -an "$previous/.next/static/." "$release/app/.next/static/"
recover(){
  trap - ERR
  if [[ $(readlink -f "$target/current") != "$previous" ]]; then
    ln -s "$previous" "$target/.irb13-recovery"
    mv -Tf "$target/.irb13-recovery" "$target/current"
  fi
  systemctl restart learnlab-app.service || true
  echo 'Update failed. Previous HCII app code restored against the same database; records retained. Research remains disabled. Inspect migration state before any retry.' >&2
}
trap recover ERR
systemctl stop learnlab-app.service
cd "$release/tools"
"$node" --env-file=/etc/learnlab/migration.env migrate.cjs
ln -s "$release/app" "$target/.irb13-next"
mv -Tf "$target/.irb13-next" "$target/current"
systemctl restart learnlab-app.service
ready=false
for attempt in {1..30}; do
  if curl --connect-timeout 2 --max-time 4 -fsS http://127.0.0.1:3000/researchexperimentation/api/health >"$target/installation/irb13-health.json"; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]]
"$node" -e 'const h=require("/opt/learnlab/installation/irb13-health.json");if(h.irbVersion!=="1.3"||h.consentRevision!==13||h.researchCollectionEnabled!==false)process.exit(1)'
"$node" --env-file=/etc/learnlab/studies.env --env-file=/etc/learnlab/mysql-backup.env approved-production-check.cjs >"$target/installation/irb13-operational.json"
"$node" --env-file=/etc/learnlab/studies.env mail-check.cjs >"$target/installation/irb13-mail-check.txt"
old_status=$(curl --connect-timeout 2 --max-time 4 -sS -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/researchexperimentation/irb/02_LearnLab_Online_Informed_Consent_v1.2.pdf)
[[ "$old_status" == 410 ]]
curl --noproxy '*' --connect-timeout 5 --max-time 20 --resolve learnlab.org:443:127.0.0.1 -fsS https://learnlab.org/researchexperimentation/api/health >"$target/installation/irb13-public-health.json"
printf '%s\n' "$previous" >"$target/installation/irb13-previous-release"
trap - ERR
cat "$target/installation/irb13-operational.json"
cat "$target/installation/irb13-mail-check.txt"
printf '%s\n' 'HCII v1.3 materials installed. Research collection remains disabled. No legacy cloud projects were changed.'
