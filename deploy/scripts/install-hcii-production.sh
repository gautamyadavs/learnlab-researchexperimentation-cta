#!/usr/bin/env bash
# Prepare a NEW production schema/service privately. Public routing is separate.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run this installer from your root Terminal.' >&2; exit 1; }
incoming=/home/gyadav/learnlab-research-stage/production
target=/opt/learnlab
config=/etc/learnlab
phase=preflight
payload_sha256=5e8d1c05d21f3e364a88e1fda6033c249cec8d216d1409961a3d2c5230a67c01
node_sha256=1805bcd35e6815559bd2eb97db438d3fdb0eb3a5e6a977b7c1badca76337e9ce
admin_config=''
cleanup(){
  [[ -z "$admin_config" ]] || rm -f "$admin_config"
}
trap cleanup EXIT
trap 'echo "Production preparation stopped during $phase. Existing data was preserved; public routing was not changed. Do not erase the database or rerun blindly." >&2' ERR
[[ -d "$incoming" && ! -L "$incoming" ]] || { echo 'Production package is missing.' >&2; exit 1; }
[[ ! -e "$target" && ! -e "$config" ]] || { echo 'Production directories already exist. Review the saved state before continuing; nothing was overwritten.' >&2; exit 1; }
for identity in learnlab learnlab-mail learnlab-backup; do
  ! getent passwd "$identity" >/dev/null || { echo "OS identity $identity already exists; review before continuing." >&2; exit 1; }
done
[[ -z $(ss -ltnH 'sport = :3000') ]] || { echo 'Port 3000 is already in use.' >&2; exit 1; }
[[ -f "$incoming/SHA256SUMS" ]] || exit 1
(cd "$incoming" && sha256sum --check --status SHA256SUMS)
[[ $(sha256sum "$incoming/production-payload.tar.gz" | cut -d' ' -f1) == "$payload_sha256" ]]
[[ $(sha256sum "$incoming/node-v22.23.4-linux-x64.tar.xz" | cut -d' ' -f1) == "$node_sha256" ]]
printf '%s\n' 'Preparing a new production database and private service. Public website routing will remain unchanged.'
IFS= read -r -s -p 'MariaDB root password (input is hidden): ' admin_password </dev/tty
printf '\n' >&2
[[ -n "$admin_password" ]] || exit 1
admin_config=$(mktemp /run/learnlab-production-admin.XXXXXX)
escaped_password=${admin_password//\\/\\\\}
escaped_password=${escaped_password//\"/\\\"}
printf '[client]\nuser=root\npassword="%s"\n' "$escaped_password" > "$admin_config"
unset admin_password escaped_password
client=(/usr/bin/mariadb --defaults-extra-file="$admin_config" --protocol=socket --socket=/var/lib/mysql/mysql.sock --batch --skip-column-names)
"${client[@]}" -e 'SELECT 1' >/dev/null
[[ $("${client[@]}" -e "SELECT COUNT(*) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='learnlab_research'") == 0 ]] || { echo 'Production database already exists; nothing was overwritten.' >&2; exit 1; }
[[ $("${client[@]}" -e "SELECT COUNT(*) FROM mysql.user WHERE User IN ('learnlab_app','learnlab_migrate','learnlab_mail','learnlab_backup')") == 0 ]] || { echo 'A production database identity already exists; review it first.' >&2; exit 1; }
phase=files
install -d -m 755 "$target" "$target/releases" "$target/tools" "$config"
install -d -m 700 "$target/installation"
install -m 600 "$incoming/production-payload.tar.gz" "$target/installation/production-payload.tar.gz"
install -m 600 "$incoming/node-v22.23.4-linux-x64.tar.xz" "$target/installation/node-v22.23.4-linux-x64.tar.xz"
install -m 600 "$incoming/SHA256SUMS" "$target/installation/SHA256SUMS"
(cd "$target/installation" && sha256sum --check --status SHA256SUMS)
install -d -m 755 "$target/releases/20261027-hcii-production"
tar -xzf "$target/installation/production-payload.tar.gz" -C "$target/releases/20261027-hcii-production"
tar -xJf "$target/installation/node-v22.23.4-linux-x64.tar.xz" -C "$target/installation"
mv "$target/installation/node-v22.23.4-linux-x64" "$target/runtime"
ln -s "$target/releases/20261027-hcii-production/app" "$target/current"
cp -a "$target/releases/20261027-hcii-production/tools/." "$target/tools/"
chown -R root:root "$target"
chmod -R go-w "$target"
for identity in learnlab learnlab-mail learnlab-backup; do
  useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /sbin/nologin "$identity"
done
install -d -m 750 -o learnlab -g learnlab "$target/current/.next/cache"
install -d -m 750 -o learnlab-backup -g learnlab-backup /var/backups/learnlab-mysql
phase=database
app_password=$(openssl rand -hex 32)
migration_password=$(openssl rand -hex 32)
mail_password=$(openssl rand -hex 32)
backup_password=$(openssl rand -hex 32)
auth_secret=$(openssl rand -base64 48)
mail_key=$(openssl rand -base64 32)
backup_key=$(openssl rand -base64 32)
"${client[@]}" >"$target/installation/database-setup.log" 2>&1 <<SQL
CREATE DATABASE learnlab_research CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
CREATE USER 'learnlab_app'@'localhost' IDENTIFIED BY '$app_password';
CREATE USER 'learnlab_migrate'@'localhost' IDENTIFIED BY '$migration_password';
CREATE USER 'learnlab_mail'@'localhost' IDENTIFIED BY '$mail_password';
CREATE USER 'learnlab_backup'@'localhost' IDENTIFIED BY '$backup_password';
GRANT ALL PRIVILEGES ON \`learnlab\_research\`.* TO 'learnlab_migrate'@'localhost';
GRANT SELECT, SHOW VIEW, TRIGGER ON \`learnlab\_research\`.* TO 'learnlab_backup'@'localhost';
SQL
cat >"$config/migration.env" <<ENV
NODE_ENV=production
MYSQL_URL=mysql://learnlab_migrate:$migration_password@localhost/learnlab_research
MYSQL_SOCKET_PATH=/var/lib/mysql/mysql.sock
MYSQL_POOL_SIZE=2
ENV
chmod 600 "$config/migration.env"
cat >"$config/studies.env" <<ENV
NODE_ENV=production
NEXT_PUBLIC_APP_ENV=production
NEXT_PUBLIC_APP_URL=https://learnlab.org/researchexperimentation
NEXT_PUBLIC_BASE_PATH=/researchexperimentation
APP_HOSTING=cmu
BETTER_AUTH_URL=https://learnlab.org/researchexperimentation
BETTER_AUTH_SECRET=$auth_secret
MYSQL_URL=mysql://learnlab_app:$app_password@localhost/learnlab_research
MYSQL_SOCKET_PATH=/var/lib/mysql/mysql.sock
MYSQL_POOL_SIZE=4
MAIL_ENCRYPTION_KEY=$mail_key
SMTP_TRANSPORT=smtp
SMTP_HOST=relay.andrew.cmu.edu
SMTP_PORT=25
SMTP_FROM="LearnLab <gyadav@andrew.cmu.edu>"
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
TRUST_PROXY=true
LEARNLAB_WRITES_ENABLED=false
LEARNLAB_RESEARCH_ENABLED=false
ENV
cat >"$config/mail.env" <<ENV
NODE_ENV=production
MYSQL_URL=mysql://learnlab_mail:$mail_password@localhost/learnlab_research
MYSQL_SOCKET_PATH=/var/lib/mysql/mysql.sock
MYSQL_POOL_SIZE=1
MAIL_ENCRYPTION_KEY=$mail_key
SMTP_TRANSPORT=smtp
SMTP_HOST=relay.andrew.cmu.edu
SMTP_PORT=25
SMTP_FROM="LearnLab <gyadav@andrew.cmu.edu>"
ENV
cat >"$config/mysql-backup.cnf" <<ENV
[client]
user=learnlab_backup
password=$backup_password
socket=/var/lib/mysql/mysql.sock
ENV
cat >"$config/mysql-backup.env" <<ENV
MYSQL_BACKUP_CNF_FILE=/etc/learnlab/mysql-backup.cnf
MYSQL_DATABASE=learnlab_research
BACKUP_ENCRYPTION_KEY=$backup_key
BACKUP_DIR=/var/backups/learnlab-mysql
BACKUP_RETENTION_DAYS=90
ENV
chown root:learnlab "$config/studies.env"
chown root:learnlab-mail "$config/mail.env"
chown root:learnlab-backup "$config/mysql-backup.cnf" "$config/mysql-backup.env"
chmod 640 "$config/studies.env" "$config/mail.env" "$config/mysql-backup.cnf" "$config/mysql-backup.env"
unset app_password migration_password mail_password backup_password auth_secret mail_key backup_key
node="$target/runtime/bin/node"
phase=migrations
(cd "$target/tools" && "$node" --env-file="$config/migration.env" migrate.cjs) >"$target/installation/migrations.log" 2>&1
sed "s/'app-host'/'localhost'/g" "$target/tools/mysql-grants.example.sql" | "${client[@]}" >"$target/installation/runtime-grants.log" 2>&1
"${client[@]}" >>"$target/installation/runtime-grants.log" 2>&1 <<'SQL'
GRANT SELECT,UPDATE ON learnlab_research.auth_mail_outbox TO 'learnlab_mail'@'localhost';
GRANT SELECT ON learnlab_research.course_mailing_list_subscribers TO 'learnlab_mail'@'localhost';
GRANT SELECT,UPDATE ON learnlab_research.course_mailing_list_outbox TO 'learnlab_mail'@'localhost';
SQL
"$node" "$target/tools/verify-production-env.mjs" "$config/studies.env"
"$node" --env-file="$config/studies.env" "$target/tools/production-check.cjs" --empty >"$target/installation/initial-counts.json"
phase=services
install -m 644 "$target/tools/systemd/learnlab-app.service" /etc/systemd/system/learnlab-app.service
install -m 644 "$target/tools/systemd/learnlab-auth-mail.service" /etc/systemd/system/learnlab-auth-mail.service
install -m 644 "$target/tools/systemd/learnlab-auth-mail.timer" /etc/systemd/system/learnlab-auth-mail.timer
install -m 644 "$target/tools/systemd/learnlab-mysql-backup.service" /etc/systemd/system/learnlab-mysql-backup.service
install -m 644 "$target/tools/systemd/learnlab-mysql-backup.timer" /etc/systemd/system/learnlab-mysql-backup.timer
install -m 644 "$target/tools/systemd/learnlab-db-maintenance.service" /etc/systemd/system/learnlab-db-maintenance.service
install -m 644 "$target/tools/systemd/learnlab-db-maintenance.timer" /etc/systemd/system/learnlab-db-maintenance.timer
chmod 755 "$target/tools/deploy/scripts/backup-mysql.sh" "$target/tools/deploy/scripts/restore-mysql.sh"
systemctl daemon-reload
systemctl enable --now learnlab-app.service
ready=false
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:3000/researchexperimentation/api/health >"$target/installation/private-health.json" 2>/dev/null; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]] || { echo 'Private production health failed; inspect the service journal. Public routing was not changed.' >&2; exit 1; }
systemctl start learnlab-mysql-backup.service
systemctl enable --now learnlab-mysql-backup.timer
systemctl enable --now learnlab-db-maintenance.timer
phase=mail-check
"$node" --env-file="$config/mail.env" "$target/tools/mail-check.cjs" --send-setup-check
phase=source-archive-key
printf '%s\n' 'Choose a separate archive passphrase and save it in your password manager. It protects the retained cloud-history archive and is never stored in plaintext.'
while true; do
  IFS= read -r -s -p 'New archive passphrase (at least 16 characters): ' archive_password </dev/tty
  printf '\n' >&2
  IFS= read -r -s -p 'Confirm archive passphrase: ' archive_confirmation </dev/tty
  printf '\n' >&2
  if [[ ${#archive_password} -ge 16 && "$archive_password" == "$archive_confirmation" ]]; then break; fi
  printf '%s\n' 'Passphrases must match and contain at least 16 characters. Try again, or press Ctrl-C to stop.' >&2
done
install -d -m 700 "$config/source-archive-keyring" "$target/legacy-source"
printf '%s\n' "$archive_password" | gpg --homedir "$config/source-archive-keyring" --batch --pinentry-mode loopback --passphrase-fd 0 --quick-generate-key 'LearnLab HCII migration archive <gyadav@andrew.cmu.edu>' rsa3072 cert,sign 0 >"$target/installation/archive-key.log" 2>&1
archive_fingerprint=$(gpg --homedir "$config/source-archive-keyring" --with-colons --list-keys 2>/dev/null | awk -F: '$1=="fpr"{print $10;exit}')
printf '%s\n' "$archive_password" | gpg --homedir "$config/source-archive-keyring" --batch --pinentry-mode loopback --passphrase-fd 0 --quick-add-key "$archive_fingerprint" rsa3072 encr 0 >>"$target/installation/archive-key.log" 2>&1
unset archive_password archive_confirmation
gpg --homedir "$config/source-archive-keyring" --armor --export >"$config/source-archive-public.asc"
chmod 644 "$config/source-archive-public.asc"
sha256sum /etc/httpd/conf.d/ssl.conf >"$config/apache-before.sha256"
printf '%s\n' ready >"$target/installation/state"
printf '%s\n' 'Production prepared on private 127.0.0.1:3000 with a NEW empty database and restricted identities.' 'Encrypted initial backup completed; daily backup timer enabled. Authentication mail timer is still disabled.' 'One setup email was sent to gyadav@andrew.cmu.edu via the verified CMU TLS relay.' 'Public routing and existing WordPress/certificate pages are unchanged. Research collection is disabled.'
