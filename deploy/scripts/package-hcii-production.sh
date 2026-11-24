#!/usr/bin/env bash
# Run after the production Next build on the development/build host.
# Linux dependencies come from a locked npm ci --os=linux --cpu=x64 --libc=glibc.
set -euo pipefail
umask 077
output=${1:?provide an absolute output archive path}
linux_modules=${2:?provide the Linux x64 node_modules directory}
[[ "$output" == /* && -f .next/standalone/server.js && -d "$linux_modules/@img/sharp-linux-x64" ]] || { echo 'Build and Linux dependency prerequisites are missing.' >&2; exit 1; }
[[ -s "$linux_modules/sharp/package.json" && -s "$linux_modules/@img/sharp-linux-x64/package.json" && -s "$linux_modules/@img/sharp-libvips-linux-x64/package.json" ]] || { echo 'Linux dependency files are missing; restore the lockfile-pinned dependencies.' >&2; exit 1; }
package_dir=$(mktemp -d "${TMPDIR:-/private/tmp}/learnlab-production-package.XXXXXX")
trap 'rm -rf "$package_dir"' EXIT
mkdir -p "$package_dir/app" "$package_dir/tools/mysql" "$package_dir/tools/scripts" "$package_dir/tools/deploy/scripts" "$package_dir/tools/systemd"
rsync -a --exclude='.env*' .next/standalone/ "$package_dir/app/"
rsync -a .next/static/ "$package_dir/app/.next/static/"
rsync -a public/ "$package_dir/app/public/"
rsync -a --delete "$linux_modules/sharp/" "$package_dir/app/node_modules/sharp/"
rsync -a --delete "$linux_modules/@img/" "$package_dir/app/node_modules/@img/"
cp -R mysql/migrations "$package_dir/tools/mysql/"
cp deploy/mysql-grants.example.sql scripts/verify-production-env.mjs deploy/tools/configure-apache.py deploy/apache/researchexperimentation-mysql.inc "$package_dir/tools/"
cp scripts/backup-crypt.mjs "$package_dir/tools/scripts/"
cp deploy/scripts/backup-mysql.sh deploy/scripts/restore-mysql.sh "$package_dir/tools/deploy/scripts/"
cp deploy/systemd/learnlab-app.service deploy/systemd/learnlab-auth-mail.service deploy/systemd/learnlab-auth-mail.timer deploy/systemd/learnlab-mysql-backup.service deploy/systemd/learnlab-mysql-backup.timer "$package_dir/tools/systemd/"
./node_modules/.bin/esbuild deploy/tools/migrate.ts deploy/tools/auth-mail.ts deploy/tools/mail-check.ts deploy/tools/production-check.ts deploy/tools/legacy-archive-check.ts deploy/tools/bootstrap-owner.ts deploy/tools/irb12-production-check.ts deploy/tools/approved-production-check.ts --bundle --platform=node --target=node22 --format=cjs --outbase=deploy/tools --outdir="$package_dir/tools" --out-extension:.js=.cjs
./node_modules/.bin/esbuild scripts/mysql-backup-verify.ts scripts/prepare-hcii-synthetic-restore.ts --bundle --platform=node --target=node22 --format=cjs --outbase=scripts --outdir="$package_dir/tools" --out-extension:.js=.cjs
for utility in migrate auth-mail mail-check production-check legacy-archive-check bootstrap-owner irb12-production-check approved-production-check mysql-backup-verify prepare-hcii-synthetic-restore; do
  [[ -s "$package_dir/tools/$utility.cjs" ]] || { echo "Missing packaged utility: $utility" >&2; exit 1; }
  node --check "$package_dir/tools/$utility.cjs"
done
cp docs/testing/approved-2026-11-04/pdf-verification.json "$package_dir/tools/material-manifest.json"
chmod -R a+rX "$package_dir/app" "$package_dir/tools"
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$output" -C "$package_dir" app tools
shasum -a 256 "$output"
