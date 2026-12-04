#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${MYSQL_BACKUP_CNF_FILE:?restricted MySQL client configuration is required}"
: "${MYSQL_DATABASE:?database name is required}"
: "${BACKUP_ENCRYPTION_KEY:?independent backup encryption key is required}"
: "${BACKUP_DIR:=/var/backups/learnlab-mysql}"
default_output="$BACKUP_DIR/learnlab-$(date -u +%Y%m%dT%H%M%SZ).sql.gz.enc"
custom_output="${BACKUP_OUTPUT:-}"
BACKUP_OUTPUT="${custom_output:-$default_output}"
[[ "$MYSQL_DATABASE" =~ ^[A-Za-z0-9_]+$ ]] || exit 2
backup_tmp_dir=$(mktemp -d "$(dirname "$BACKUP_OUTPUT")/.learnlab-backup.XXXXXX")
trap 'rm -rf "$backup_tmp_dir"' EXIT
dump_binary="${MYSQL_DUMP_COMMAND:-$(command -v mariadb-dump || command -v mysqldump)}"
dump_version=$(DYLD_LIBRARY_PATH="${MYSQL_CLIENT_LIBRARY_PATH:-}" "$dump_binary" --version)
dump_options=()
case "$dump_version" in *MariaDB*|*mariadb*) ;; *) dump_options+=(--set-gtid-purged=OFF --no-tablespaces) ;; esac
DYLD_LIBRARY_PATH="${MYSQL_CLIENT_LIBRARY_PATH:-}" "$dump_binary" --defaults-extra-file="$MYSQL_BACKUP_CNF_FILE" --default-character-set=utf8mb4 --single-transaction --triggers --hex-blob "${dump_options[@]}" "$MYSQL_DATABASE" | gzip | node scripts/backup-crypt.mjs encrypt "$backup_tmp_dir/backup.enc"
ln "$backup_tmp_dir/backup.enc" "$BACKUP_OUTPUT"

# Grandfather-Father-Son (GFS) retention when writing timestamped backups into BACKUP_DIR:
# Keeps all daily backups for BACKUP_RETENTION_DAYS (default 90 when configured) AND keeps
# every 1st-of-month snapshot (learnlab-YYYYMM01T*.sql.gz.enc) permanently.
retention_days="${BACKUP_RETENTION_DAYS:-0}"
if [[ -z "$custom_output" && "$retention_days" =~ ^[0-9]+$ && "$retention_days" -gt 0 && -d "$BACKUP_DIR" ]]; then
  while IFS= read -r -d '' old_file; do
    base=$(basename "$old_file")
    if [[ "$base" =~ ^learnlab-[0-9]{6}01T[0-9]{6}Z\.sql\.gz\.enc$ ]]; then
      continue
    fi
    rm -f "$old_file"
  done < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'learnlab-*.sql.gz.enc' -mtime +"$retention_days" -print0)
fi
