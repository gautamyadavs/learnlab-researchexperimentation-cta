#!/usr/bin/env bash
# Switch only the research path after private installation/mail checks pass.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run from the existing root Terminal.' >&2; exit 1; }
target=/opt/learnlab
config=/etc/learnlab
incoming=/home/gyadav/learnlab-research-stage/production
case "${1:-}" in
  '') apache_action=reload ;;
  --restart-apache) apache_action=restart ;;
  *) echo 'Unknown activation option.' >&2; exit 2 ;;
esac
[[ $(cat "$target/installation/state") == ready ]] || { echo 'Private production preparation must pass first.' >&2; exit 1; }
[[ -f "$config/legacy-archive-verified.json" ]] || { echo 'Preserve and verify the existing cloud history before the public switch.' >&2; exit 1; }
sha256sum --check --status "$config/apache-before.sha256" || { echo 'Apache configuration changed since preparation; review it before activating.' >&2; exit 1; }
curl -fsS http://127.0.0.1:3000/researchexperimentation/api/health >/dev/null
cp -a /etc/httpd/conf.d/ssl.conf "$config/apache-before.conf"
cp -a "$config/studies.env" "$config/studies-before.env"
writes_may_have_started=false
apache_change_attempted=false
rollback(){
  trap - ERR
  if [[ "$writes_may_have_started" == true ]]; then
    sed -i 's/^LEARNLAB_WRITES_ENABLED=true$/LEARNLAB_WRITES_ENABLED=false/' "$config/studies.env"
    systemctl stop learnlab-auth-mail.timer || true
    systemctl restart learnlab-app.service || true
    printf '%s\n' activation_failed_after_writes >"$target/installation/state"
    echo 'Activation needs repair. HCII is held read-only and all new records are retained; traffic was not returned to the old cloud database.' >&2
    return
  fi
  cp -a "$config/apache-before.conf" /etc/httpd/conf.d/ssl.conf
  cp -a "$config/studies-before.env" "$config/studies.env"
  systemctl stop learnlab-auth-mail.timer || true
  if [[ "$apache_change_attempted" == true ]]; then
    apachectl configtest && systemctl "$apache_action" httpd || true
  fi
  echo 'Activation did not pass. The previous route was restored and database/history retained. Inspect the private installation logs.' >&2
}
trap rollback ERR
install -m 644 "$incoming/researchexperimentation-mysql.inc" "$config/researchexperimentation.conf"
python3 "$target/tools/configure-apache.py" /etc/httpd/conf.d/ssl.conf
apachectl configtest
apache_change_attempted=true
systemctl "$apache_action" httpd
curl --noproxy '*' --connect-timeout 5 --max-time 20 --resolve learnlab.org:443:127.0.0.1 -fsS https://learnlab.org/researchexperimentation/api/health >"$target/installation/public-health.json"
"$target/runtime/bin/node" -e 'const x=JSON.parse(require("fs").readFileSync("/opt/learnlab/installation/public-health.json","utf8"));if(x.status!=="ok"||x.database!=="reachable")process.exit(1)'
writes_may_have_started=true
sed -i 's/^LEARNLAB_WRITES_ENABLED=false$/LEARNLAB_WRITES_ENABLED=true/' "$config/studies.env"
systemctl restart learnlab-app.service
ready=false
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:3000/researchexperimentation/api/health >/dev/null 2>&1; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]]
curl --noproxy '*' --connect-timeout 5 --max-time 20 --resolve learnlab.org:443:127.0.0.1 -fsS https://learnlab.org/researchexperimentation/api/health >"$target/installation/public-health.json"
"$target/runtime/bin/node" -e 'const x=JSON.parse(require("fs").readFileSync("/opt/learnlab/installation/public-health.json","utf8"));if(x.status!=="ok"||x.database!=="reachable")process.exit(1)'
systemctl enable --now learnlab-auth-mail.timer
printf '%s\n' active >"$target/installation/state"
trap - ERR
printf '%s\n' 'HCII production is active at https://learnlab.org/researchexperimentation.' 'Accounts use CMU-hosted authentication and the CMU email relay. Research enrollment remains disabled.' 'The previous Apache configuration is retained in /etc/learnlab/apache-before.conf; no database or cloud service was deleted.'
