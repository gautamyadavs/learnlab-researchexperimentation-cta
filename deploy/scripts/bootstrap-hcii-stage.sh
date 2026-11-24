#!/usr/bin/env bash
# Creates only a NEW, synthetic-data staging database and private configuration.
# Does not change WordPress, Apache, firewall rules, root credentials or services.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run this staging bootstrap with sudo or from your root shell.' >&2; exit 1; }
stage_dir=/home/gyadav/learnlab-research-stage
socket_path=/var/lib/mysql/mysql.sock
schema_name=learnlab_research_stage
stage_user=learnlab_stage_test
admin_config=''
error_file=''
config_file=''
cleanup() {
  [[ -z "$admin_config" ]] || rm -f "$admin_config"
  [[ -z "$error_file" ]] || rm -f "$error_file"
  [[ -z "$config_file" ]] || rm -f "$config_file"
}
trap cleanup EXIT
client=(/usr/bin/mariadb --no-defaults --protocol=socket --socket="$socket_path" -u root --batch --skip-column-names)
if ! "${client[@]}" -e 'SELECT 1' >/dev/null 2>&1; then
  IFS= read -r -s -p 'MariaDB root password (the phpMyAdmin password; input is hidden): ' admin_password </dev/tty
  printf '\n' >&2
  [[ -n "$admin_password" ]] || { echo 'No database password entered; no changes were made.' >&2; exit 1; }
  admin_config=$(mktemp /run/learnlab-stage-admin.XXXXXX)
  escaped_password=${admin_password//\\/\\\\}
  escaped_password=${escaped_password//\"/\\\"}
  printf '[client]\nuser=root\npassword="%s"\n' "$escaped_password" > "$admin_config"
  unset admin_password escaped_password
  client=(/usr/bin/mariadb --defaults-extra-file="$admin_config" --protocol=socket --socket="$socket_path" -u root --batch --skip-column-names)
  "${client[@]}" -e 'SELECT 1' >/dev/null || { echo 'MariaDB administrator login failed; no changes were made.' >&2; exit 1; }
fi
[[ -d "$stage_dir" && ! -L "$stage_dir" && $(stat -c %U "$stage_dir") == gyadav ]] || { echo 'Expected private staging directory is missing or has unexpected ownership.' >&2; exit 1; }
[[ ! -e "$stage_dir/stage.env" ]] || { echo 'Staging configuration already exists; refusing to overwrite it.' >&2; exit 1; }
existing_schema=$("${client[@]}" -e "SELECT COUNT(*) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='$schema_name'")
existing_user=$("${client[@]}" -e "SELECT COUNT(*) FROM mysql.user WHERE User='$stage_user'")
[[ "$existing_schema" == 0 && "$existing_user" == 0 ]] || { echo 'The staging database or account already exists; review it before continuing. Nothing was overwritten.' >&2; exit 1; }
db_password=$(/usr/bin/openssl rand -hex 32)
auth_secret=$(/usr/bin/openssl rand -base64 48)
mail_key=$(/usr/bin/openssl rand -base64 32)
error_file=$(mktemp "$stage_dir/.bootstrap-errors.XXXXXX")
if ! "${client[@]}" 2>"$error_file" <<SQL
CREATE DATABASE learnlab_research_stage CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
CREATE USER 'learnlab_stage_test'@'localhost' IDENTIFIED BY '$db_password';
GRANT ALL PRIVILEGES ON \`learnlab\_research\_stage\`.* TO 'learnlab_stage_test'@'localhost';
SQL
then
  echo 'Staging initialization did not complete. Existing data was not deleted. Review the new staging database/account before retrying.' >&2
  exit 1
fi
config_file=$(mktemp "$stage_dir/.stage-env.XXXXXX")
cat > "$config_file" <<ENV
NODE_ENV=production
HOSTNAME=127.0.0.1
PORT=3101
NEXT_PUBLIC_APP_ENV=staging
NEXT_PUBLIC_BASE_PATH=/researchexperimentation
NEXT_PUBLIC_APP_URL=http://127.0.0.1:43101/researchexperimentation
BETTER_AUTH_URL=http://127.0.0.1:43101/researchexperimentation
BETTER_AUTH_SECRET=$auth_secret
MYSQL_URL=mysql://learnlab_stage_test:$db_password@localhost/learnlab_research_stage
MYSQL_SOCKET_PATH=$socket_path
MYSQL_POOL_SIZE=4
MAIL_ENCRYPTION_KEY=$mail_key
SMTP_TRANSPORT=sendmail
SENDMAIL_PATH=/usr/sbin/sendmail
SMTP_FROM=learnlab-staging@example.invalid
APP_HOSTING=cmu
TRUST_PROXY=false
LEARNLAB_WRITES_ENABLED=true
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
ENV
chown gyadav:users "$config_file"
chmod 600 "$config_file"
mv -T "$config_file" "$stage_dir/stage.env"
chmod 700 "$stage_dir"
printf '%s\n' 'Created isolated learnlab_research_stage with utf8mb4 and a staging-only database account.' 'Private configuration: /home/gyadav/learnlab-research-stage/stage.env' 'No website routing changed. No mail worker was started. Production requires separate restricted runtime and backup identities.'
