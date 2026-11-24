#!/usr/bin/env sh
set -eu

: "${BACKUP_DIR:?BACKUP_DIR is required}"
: "${HCII_BACKUP_TARGET:?HCII_BACKUP_TARGET is required}"
: "${BACKUP_RETENTION_DAYS:=30}"
: "${SUPABASE_DB_CONTAINER:=supabase-db}"
: "${POSTGRES_DATABASE:=postgres}"
: "${POSTGRES_USER:=postgres}"
: "${BACKUP_AGE_RECIPIENT:?BACKUP_AGE_RECIPIENT is required}"

umask 077
mkdir -p "$BACKUP_DIR" "$HCII_BACKUP_TARGET"

timestamp=$(date -u +%Y%m%dT%H%M%SZ)
filename="learnlab-${timestamp}.dump.age"
temporary="$BACKUP_DIR/.${filename}.tmp"
final="$BACKUP_DIR/$filename"

docker exec "$SUPABASE_DB_CONTAINER" pg_dump \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DATABASE" \
  --format custom \
  --no-owner \
  --no-privileges \
  | age --recipient "$BACKUP_AGE_RECIPIENT" --output "$temporary"

test -s "$temporary"
mv "$temporary" "$final"
sha256sum "$final" > "$final.sha256"

cp "$final" "$final.sha256" "$HCII_BACKUP_TARGET/"

find "$BACKUP_DIR" -type f -name 'learnlab-*.dump.age' -mtime "+$BACKUP_RETENTION_DAYS" -delete
find "$BACKUP_DIR" -type f -name 'learnlab-*.dump.age.sha256' -mtime "+$BACKUP_RETENTION_DAYS" -delete
find "$HCII_BACKUP_TARGET" -type f -name 'learnlab-*.dump.age' -mtime "+$BACKUP_RETENTION_DAYS" -delete
find "$HCII_BACKUP_TARGET" -type f -name 'learnlab-*.dump.age.sha256' -mtime "+$BACKUP_RETENTION_DAYS" -delete

printf 'Backup completed: %s\n' "$final"
