#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${MYSQL_BACKUP_CNF_FILE:?restricted MySQL client configuration is required}"
: "${MYSQL_RESTORE_DATABASE:?empty isolated restore database is required}"
: "${BACKUP_ENCRYPTION_KEY:?independent backup encryption key is required}"
: "${BACKUP_INPUT:?encrypted backup path is required}"
[[ "$MYSQL_RESTORE_DATABASE" =~ ^[A-Za-z0-9_]+_restore$ ]] || { echo 'Restore target must end in _restore.' >&2; exit 2; }
client_binary="${MYSQL_CLIENT_COMMAND:-$(command -v mariadb || command -v mysql)}"
count=$(DYLD_LIBRARY_PATH="${MYSQL_CLIENT_LIBRARY_PATH:-}" "$client_binary" --defaults-extra-file="$MYSQL_BACKUP_CNF_FILE" --batch --skip-column-names -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$MYSQL_RESTORE_DATABASE'")
[[ "$count" == 0 ]] || { echo 'Restore target must be empty.' >&2; exit 2; }
node scripts/backup-crypt.mjs decrypt "$BACKUP_INPUT" | gzip -d | DYLD_LIBRARY_PATH="${MYSQL_CLIENT_LIBRARY_PATH:-}" "$client_binary" --defaults-extra-file="$MYSQL_BACKUP_CNF_FILE" --default-character-set=utf8mb4 "$MYSQL_RESTORE_DATABASE"
