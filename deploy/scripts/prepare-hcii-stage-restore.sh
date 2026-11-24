#!/usr/bin/env bash
# One-time, isolated synthetic restore target; no production/site changes.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run from the existing root shell.' >&2; exit 1; }
admin_config=''
trap '[[ -z "$admin_config" ]] || rm -f "$admin_config"' EXIT
IFS= read -r -s -p 'MariaDB root password (input is hidden): ' admin_password </dev/tty
printf '\n' >&2
[[ -n "$admin_password" ]] || exit 1
admin_config=$(mktemp /run/learnlab-stage-admin.XXXXXX)
escaped_password=${admin_password//\\/\\\\}
escaped_password=${escaped_password//\"/\\\"}
printf '[client]\nuser=root\npassword="%s"\n' "$escaped_password" > "$admin_config"
unset admin_password escaped_password
client=(/usr/bin/mariadb --defaults-extra-file="$admin_config" --protocol=socket --socket=/var/lib/mysql/mysql.sock --batch --skip-column-names)
[[ $("${client[@]}" -e "SELECT COUNT(*) FROM mysql.user WHERE User='learnlab_stage_test' AND Host='localhost'") == 1 ]] || { echo 'Expected staging identity is missing.' >&2; exit 1; }
[[ $("${client[@]}" -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='learnlab_research_stage_restore'") == 0 ]] || { echo 'Restore schema is populated; nothing was overwritten.' >&2; exit 1; }
"${client[@]}" <<'SQL'
CREATE DATABASE IF NOT EXISTS learnlab_research_stage_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
-- Escape underscores: database-wide grants otherwise treat them as wildcards.
GRANT ALL PRIVILEGES ON `learnlab\_research\_stage`.* TO 'learnlab_stage_test'@'localhost';
GRANT ALL PRIVILEGES ON `learnlab\_research\_stage\_restore`.* TO 'learnlab_stage_test'@'localhost';
SQL
wildcard_grant=$("${client[@]}" -e "SELECT COUNT(*) FROM mysql.db WHERE User='learnlab_stage_test' AND Host='localhost' AND Db='learnlab_research_stage'")
if [[ "$wildcard_grant" != 0 ]]; then
  "${client[@]}" <<'SQL'
REVOKE ALL PRIVILEGES ON learnlab_research_stage.* FROM 'learnlab_stage_test'@'localhost';
SQL
fi
printf '%s\n' 'Prepared the empty synthetic restore schema and restricted staging grants to the two exact staging schema names.' 'No existing data, WordPress, Apache, firewall or email service changed.'
