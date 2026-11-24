#!/usr/bin/env bash
set -euo pipefail

source_index="/home/gyadav/researchexperimentation-index.php"
source_htaccess="/home/gyadav/researchexperimentation.htaccess"
target_dir="/var/www/html/learnlab/researchexperimentation"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_dir="/home/gyadav/researchexperimentation-backup-${timestamp}"

if [[ "${EUID}" -ne 0 ]]; then
  echo "ERROR: run this installer with sudo" >&2
  exit 1
fi

if [[ ! -f "${source_index}" || ! -f "${source_htaccess}" ]]; then
  echo "ERROR: staged wrapper files are missing from /home/gyadav" >&2
  exit 1
fi

install -d -o gyadav -g users -m 0700 "${backup_dir}"
if [[ -f "${target_dir}/index.php" ]]; then
  cp -a "${target_dir}/index.php" "${backup_dir}/index.php"
fi
if [[ -f "${target_dir}/.htaccess" ]]; then
  cp -a "${target_dir}/.htaccess" "${backup_dir}/.htaccess"
fi
chown -R gyadav:users "${backup_dir}"

install -d -o apache -g apache -m 0700 "${target_dir}"
install -o apache -g apache -m 0644 "${source_index}" "${target_dir}/index.php"
install -o apache -g apache -m 0644 "${source_htaccess}" "${target_dir}/.htaccess"

echo "Installed the no-redirect LearnLab studies wrapper."
echo "Backup: ${backup_dir}"
