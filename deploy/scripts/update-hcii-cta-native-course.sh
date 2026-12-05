#!/usr/bin/env bash
# HCII root installer for Native CTA + Quantitative CTA (DFA AI 01 v1.3.0) with Gemini AI Tutor telemetry.
# Preserves existing database records, takes an encrypted pre-migration backup,
# applies versioned migrations (through 011), grants runtime access on native-course & AI tables/views to learnlab_app,
# switches /opt/learnlab/current atomically, and optionally seeds CTA and/or AI 01 (DFA) studies in draft mode.
set -euo pipefail
umask 077

[[ "$EUID" == 0 ]] || { echo 'Run in the authorized HCII root terminal (via sudo).' >&2; exit 1; }
archive=${1:?provide the reviewed payload archive path}
expected=${2:?provide its reviewed 64-hex SHA-256}
seed_flag=${3:-}

[[ "$archive" == /* && "$expected" =~ ^[a-f0-9]{64}$ ]]
[[ $(sha256sum "$archive" | awk '{print $1}') == "$expected" ]] || {
  echo 'Archive SHA-256 mismatch; aborting without changes.' >&2
  exit 1
}

target=/opt/learnlab
release="$target/releases/20261201-cta-dfa-ai01-v1.3-${expected:0:12}"
node="$target/runtime/bin/node"
[[ $(cat "$target/installation/state") == active && ! -e "$release" ]] || {
  echo "Unexpected installation state or release directory already exists: $release" >&2
  exit 1
}
previous=$(readlink -f "$target/current")
[[ "$previous" == "$target"/releases/*/app ]]

admin_config=''
cleanup_admin() {
  [[ -z "$admin_config" ]] || rm -f "$admin_config"
}
trap cleanup_admin EXIT

# Check MariaDB root access BEFORE stopping learnlab-app.service so any password typo aborts cleanly with zero downtime.
mariadb_socket=/var/lib/mysql/mysql.sock
if /usr/bin/mariadb --protocol=socket --socket="$mariadb_socket" --batch --skip-column-names -e 'SELECT 1' >/dev/null 2>&1; then
  mariadb_client=(/usr/bin/mariadb --protocol=socket --socket="$mariadb_socket" --batch --skip-column-names)
else
  IFS= read -r -s -p 'MariaDB root password for verifying migrations 010–012 and applying runtime table grants (input is hidden): ' admin_password </dev/tty
  printf '\n' >&2
  [[ -n "$admin_password" ]] || { echo 'MariaDB root password cannot be empty.' >&2; exit 1; }
  admin_config=$(mktemp /run/learnlab-cta-grants.XXXXXX)
  chmod 600 "$admin_config"
  escaped_password=${admin_password//\\/\\\\}
  escaped_password=${escaped_password//\"/\\\"}
  printf '[client]\nuser=root\npassword="%s"\n' "$escaped_password" > "$admin_config"
  unset admin_password escaped_password
  mariadb_client=(/usr/bin/mariadb --defaults-extra-file="$admin_config" --protocol=socket --socket="$mariadb_socket" --batch --skip-column-names)
  "${mariadb_client[@]}" -e 'SELECT 1' >/dev/null
fi

# 1. Fresh authenticated encrypted backup before migrations or service changes.
printf '%s\n' 'Taking fresh encrypted MariaDB backup before migration...'
systemctl start learnlab-mysql-backup.service

# 2. Unpack release safely alongside previous release.
saved_archive="$target/installation/cta-v1.1-payload-${expected:0:12}.tar.gz"
install -m 600 "$archive" "$saved_archive"
install -d -m 755 "$release"
tar -xzf "$saved_archive" -C "$release"
chown -R root:root "$release"
chmod -R go-w "$release"
install -d -m 750 -o learnlab -g learnlab "$release/app/.next/cache"
cp -an "$previous/.next/static/." "$release/app/.next/static/"

recover() {
  trap - ERR
  cleanup_admin
  if [[ $(readlink -f "$target/current") != "$previous" ]]; then
    ln -s "$previous" "$target/.cta-recovery"
    mv -Tf "$target/.cta-recovery" "$target/current"
  fi
  systemctl restart learnlab-app.service || true
  echo 'Update failed. Previous HCII app code restored against the same database; records retained. Inspect migration state before any retry.' >&2
}
trap recover ERR

# 3. Stop app, apply versioned SQL migrations (including 010–015), and grant runtime & mail-worker permissions on native-course, AI, certificate, mailing-list & manual-grading tables/views.
systemctl stop learnlab-app.service
cd "$release/tools"
"$node" --env-file=/etc/learnlab/migration.env migrate.cjs
for mig_file in 010_assessment_answer_timing.sql 011_ai_tutor_telemetry.sql 012_course_certificates.sql 013_multi_study_schema_standardization.sql 014_course_mailing_list.sql 015_manual_worksheet_grading.sql; do
  mig_hash=$(sha256sum "mysql/migrations/$mig_file" | awk '{print $1}')
  applied_hash=$("${mariadb_client[@]}" learnlab_research -e "SELECT checksum FROM schema_migrations WHERE version='$mig_file' AND state='complete'")
  [[ "$applied_hash" == "$mig_hash" ]]
  printf 'Verified %s complete (SHA-256 %s).\n' "$mig_file" "$applied_hash"
done
"${mariadb_client[@]}" < "$release/tools/mysql-grants-009-cta-telemetry.sql"
"${mariadb_client[@]}" < "$release/tools/mysql-grants-011-ai-tutor.sql"
"${mariadb_client[@]}" < "$release/tools/mysql-grants-012-certificates.sql"
"${mariadb_client[@]}" < "$release/tools/mysql-grants-014-mailing-list.sql"
"${mariadb_client[@]}" < "$release/tools/mysql-grants-015-manual-grading.sql"
cleanup_admin
admin_config=''

# 4. Atomically switch /opt/learnlab/current, install maintenance timer & GFS retention default, and restart services.
ln -s "$release/app" "$target/.cta-next"
mv -Tf "$target/.cta-next" "$target/current"
cp -a "$release/tools/." "$target/tools/"
chown -R root:root "$target/tools"
chmod -R go-w "$target/tools"
chmod 755 "$target/tools/deploy/scripts/backup-mysql.sh" "$target/tools/deploy/scripts/restore-mysql.sh"

if [[ -f /etc/learnlab/mysql-backup.env ]] && ! grep -q '^BACKUP_RETENTION_DAYS=' /etc/learnlab/mysql-backup.env; then
  printf '\nBACKUP_RETENTION_DAYS=90\n' >> /etc/learnlab/mysql-backup.env
fi
install -m 644 "$target/tools/systemd/learnlab-db-maintenance.service" /etc/systemd/system/learnlab-db-maintenance.service
install -m 644 "$target/tools/systemd/learnlab-db-maintenance.timer" /etc/systemd/system/learnlab-db-maintenance.timer
systemctl daemon-reload
systemctl enable --now learnlab-db-maintenance.timer
systemctl enable --now learnlab-auth-mail.timer

systemctl restart learnlab-app.service
ready=false
for attempt in {1..30}; do
  if curl --connect-timeout 2 --max-time 4 -fsS http://127.0.0.1:3000/researchexperimentation/api/health >"$target/installation/cta-v1.1-health.json"; then
    ready=true
    break
  fi
  sleep 1
done
[[ "$ready" == true ]]

"$node" -e 'const h=require("/opt/learnlab/installation/cta-v1.1-health.json");if(h.irbVersion!=="1.3"||h.consentRevision!==13||h.status!=="ok")process.exit(1)'
"$node" --env-file=/etc/learnlab/studies.env --env-file=/etc/learnlab/mysql-backup.env cta-production-check.cjs >"$target/installation/cta-v1.1-operational.json"
"$node" --env-file=/etc/learnlab/mail.env -e '
const mysql=require("/opt/learnlab/current/node_modules/mysql2/promise");
(async()=>{
  const u=new URL(process.env.MYSQL_URL);
  const c=await mysql.createConnection({host:u.hostname,user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:u.pathname.slice(1),...(process.env.MYSQL_SOCKET_PATH?{socketPath:process.env.MYSQL_SOCKET_PATH}:{})});
  try{
    await c.query("SELECT id FROM auth_mail_outbox LIMIT 0");
    await c.query("SELECT id, status FROM course_mailing_list_subscribers LIMIT 0");
    await c.query("SELECT id, broadcast_id FROM course_mailing_list_outbox LIMIT 0");
  }finally{await c.end();}
})().catch(e=>{console.error("Mail worker DB grant check failed:",e.message);process.exit(1);});
'
"$node" --env-file=/etc/learnlab/studies.env mail-check.cjs >"$target/installation/cta-v1.1-mail-check.txt"

# Verify retired v1.2 PDF returns 410, native CTA Topic 1 video serves HTTP 200, and Study 4 SVG visual asset serves HTTP 200
old_status=$(curl --connect-timeout 2 --max-time 4 -sS -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/researchexperimentation/irb/02_LearnLab_Online_Informed_Consent_v1.2.pdf)
[[ "$old_status" == 410 ]]
video_status=$(curl --connect-timeout 2 --max-time 6 -sS -I -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/researchexperimentation/courses/theoretical-cta-v1/media/topic1.mp4)
[[ "$video_status" == 200 ]]
svg_status=$(curl --connect-timeout 2 --max-time 6 -sS -I -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/researchexperimentation/courses/typo-grid-v1/visuals/lo1/q1_a.svg)
[[ "$svg_status" == 200 ]]

curl --noproxy '*' --connect-timeout 5 --max-time 20 --resolve learnlab.org:443:127.0.0.1 -fsS https://learnlab.org/researchexperimentation/api/health >"$target/installation/cta-v1.1-public-health.json"
printf '%s\n' "$previous" >"$target/installation/cta-v1.1-previous-release"

if [[ "$seed_flag" == "--seed-cta-study" || "$seed_flag" == "--seed-all-studies" ]]; then
  printf '%s\n' 'Ensuring Theoretical CTA 2-condition study exists (1,000 seats) in learnlab_research...'
  "$node" --env-file=/etc/learnlab/studies.env seed-production-cta-study.cjs | tee "$target/installation/cta-v1.1-study-seed.json"
fi

if [[ "$seed_flag" == "--seed-ai01-study" || "$seed_flag" == "--seed-all-studies" ]]; then
  printf '%s\n' 'Ensuring Study AI 01 (Quantitative CTA: Difficulty Factors Assessment, dfa_ai01_v1, 1,000 seats) exists in learnlab_research...'
  "$node" --env-file=/etc/learnlab/studies.env seed-production-ai01-study.cjs | tee "$target/installation/ai01-dfa-v1.3-study-seed.json"
fi

if [[ "$seed_flag" == "--seed-lo-study" || "$seed_flag" == "--seed-all-studies" ]]; then
  printf '%s\n' 'Ensuring Study 3 (Writing Measurable Learning Objectives, writing_los_v1, 1,000 seats) exists in learnlab_research...'
  "$node" --env-file=/etc/learnlab/studies.env seed-production-lo-study.cjs | tee "$target/installation/lo-ai01-v1.0-study-seed.json"
fi

if [[ "$seed_flag" == "--seed-typo-grid-study" || "$seed_flag" == "--seed-all-studies" ]]; then
  printf '%s\n' 'Ensuring Study 4 (Typography, Hierarchy, and Grid Systems for Mobile Readability, typo_grid_v1, 1,000 seats) exists in learnlab_research...'
  "$node" --env-file=/etc/learnlab/studies.env seed-production-typo-grid-study.cjs | tee "$target/installation/typo-grid-v1.0-study-seed.json"
fi

trap - ERR
cat "$target/installation/cta-v1.1-operational.json"
cat "$target/installation/cta-v1.1-mail-check.txt"
printf '%s\n' 'HCII Native Theoretical CTA + DFA AI 01 + Writing LOs + Typography & Grid Systems (typo_grid_v1) + Migrations 008–015 installed and verified.'
