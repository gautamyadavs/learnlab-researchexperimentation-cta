#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${MYSQL_BACKUP_CNF_FILE:?restricted MySQL client configuration is required}"
: "${MYSQL_DATABASE:?database name is required}"
: "${BACKUP_ENCRYPTION_KEY:?independent backup encryption key is required}"
: "${BACKUP_DIR:=/var/backups/learnlab-mysql}"
: "${BACKUP_OUTPUT:=$BACKUP_DIR/learnlab-$(date -u +%Y%m%dT%H%M%SZ).sql.gz.enc}"
[[ "$MYSQL_DATABASE" =~ ^[A-Za-z0-9_]+$ ]] || exit 2
backup_tmp_dir=$(mktemp -d "$(dirname "$BACKUP_OUTPUT")/.learnlab-backup.XXXXXX")
trap 'rm -rf "$backup_tmp_dir"' EXIT
dump_binary="${MYSQL_DUMP_COMMAND:-$(command -v mariadb-dump || command -v mysqldump)}"
dump_version=$(DYLD_LIBRARY_PATH="${MYSQL_CLIENT_LIBRARY_PATH:-}" "$dump_binary" --version)
dump_options=()
case "$dump_version" in *MariaDB*|*mariadb*) ;; *) dump_options+=(--set-gtid-purged=OFF --no-tablespaces) ;; esac
DYLD_LIBRARY_PATH="${MYSQL_CLIENT_LIBRARY_PATH:-}" "$dump_binary" --defaults-extra-file="$MYSQL_BACKUP_CNF_FILE" --default-character-set=utf8mb4 --single-transaction --triggers --hex-blob "${dump_options[@]}" "$MYSQL_DATABASE" | gzip | node scripts/backup-crypt.mjs encrypt "$backup_tmp_dir/backup.enc"
ln "$backup_tmp_dir/backup.enc" "$BACKUP_OUTPUT"
