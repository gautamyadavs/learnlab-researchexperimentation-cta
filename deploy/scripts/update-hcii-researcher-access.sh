#!/usr/bin/env bash
# Apply the reviewed access-copy release and bootstrap the verified owner.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run from the existing root Terminal.' >&2; exit 1; }
target=/opt/learnlab
incoming=/home/gyadav/learnlab-research-stage/production
release="$target/releases/20261027-researcher-access"
archive_sha256=b052940341e1d5e5589660f13ead1ade6ced62c1ddb89ab840d002b5c817602a
[[ $(cat "$target/installation/state") == active ]] || { echo 'The HCII production route must already be active.' >&2; exit 1; }
[[ ! -e "$release" ]] || { echo 'The new release directory already exists; preserve it and review the prior attempt.' >&2; exit 1; }
[[ $(sha256sum "$incoming/researcher-access-payload.tar.gz" | cut -d' ' -f1) == "$archive_sha256" ]]
previous=$(readlink -f "$target/current")
[[ "$previous" == "$target"/releases/*/app ]] || { echo 'Unexpected current release target.' >&2; exit 1; }
install -m 600 "$incoming/researcher-access-payload.tar.gz" "$target/installation/researcher-access-payload.tar.gz"
[[ $(sha256sum "$target/installation/researcher-access-payload.tar.gz" | cut -d' ' -f1) == "$archive_sha256" ]]
install -d -m 755 "$release"
tar -xzf "$target/installation/researcher-access-payload.tar.gz" -C "$release"
chown -R root:root "$release"
chmod -R go-w "$release"
install -d -m 750 -o learnlab -g learnlab "$release/app/.next/cache"
# Retain old hashed assets for browser tabs that were open during the update.
cp -an "$previous/.next/static/." "$release/app/.next/static/"
install -m 600 "$release/tools/bootstrap-owner.cjs" "$target/tools/bootstrap-owner.cjs"
"$target/runtime/bin/node" --env-file=/etc/learnlab/migration.env "$target/tools/bootstrap-owner.cjs"
recover(){
  trap - ERR
  ln -s "$previous" "$target/.current-recovery"
  mv -Tf "$target/.current-recovery" "$target/current"
  systemctl restart learnlab-app.service || true
  echo 'Application update did not pass. The previous MySQL app release was restored; account and approval history were retained.' >&2
}
trap recover ERR
ln -s "$release/app" "$target/.current-next"
mv -Tf "$target/.current-next" "$target/current"
systemctl restart learnlab-app.service
ready=false
for attempt in {1..30}; do
  if curl --connect-timeout 2 --max-time 4 -fsS http://127.0.0.1:3000/researchexperimentation/api/health >/dev/null 2>&1; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]]
curl --noproxy '*' --connect-timeout 5 --max-time 20 --resolve learnlab.org:443:127.0.0.1 -fsS https://learnlab.org/researchexperimentation/api/health >"$target/installation/access-update-health.json"
"$target/runtime/bin/node" --env-file=/etc/learnlab/studies.env "$target/tools/production-check.cjs" >"$target/installation/access-update-database.json"
printf '%s\n' "$previous" >"$target/installation/access-update-previous-release"
trap - ERR
printf '%s\n' 'Researcher access wording is live. Verified Gautam Yadav account is the initial administrator.' 'Refresh https://learnlab.org/researchexperimentation/dashboard. Research collection remains disabled.'
