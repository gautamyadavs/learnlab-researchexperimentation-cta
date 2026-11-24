#!/usr/bin/env bash
# Correct archive compatibility, verify retained source history, then activate.
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run from the existing root Terminal.' >&2; exit 1; }
target=/opt/learnlab
config=/etc/learnlab
incoming=/home/gyadav/learnlab-research-stage/production
keyring="$config/source-archive-keyring-v2"
[[ $(cat "$target/installation/state") == ready ]] || { echo 'Private production must be ready first.' >&2; exit 1; }
[[ -d "$keyring" || ! -e "$incoming/source-archive.ready" ]] || { echo 'A source archive handoff already exists without the corrected key; review it before proceeding.' >&2; exit 1; }
IFS= read -r -s -p 'Your archive passphrase (input is hidden): ' archive_password </dev/tty
printf '\n' >&2
[[ ${#archive_password} -ge 16 ]] || { echo 'Use the archive passphrase you saved during setup.' >&2; exit 1; }
trap 'unset archive_password' EXIT
install -d -m 700 "$target/legacy-source"
if [[ ! -d "$keyring" ]]; then
  install -d -m 700 "$keyring"
  printf '%s\n' "$archive_password" | gpg --homedir "$keyring" --batch --pinentry-mode loopback --passphrase-fd 0 --quick-generate-key 'LearnLab HCII source archive <gyadav@andrew.cmu.edu>' rsa3072 cert,sign 0 >"$target/installation/archive-key-v2.log" 2>&1
  fingerprint=$(gpg --homedir "$keyring" --with-colons --list-keys 2>/dev/null | awk -F: '$1=="fpr"{print $10;exit}')
  printf '%s\n' "$archive_password" | gpg --homedir "$keyring" --batch --pinentry-mode loopback --passphrase-fd 0 --quick-add-key "$fingerprint" rsa3072 encr 0 >>"$target/installation/archive-key-v2.log" 2>&1
fi
subkeys=$(gpg --homedir "$keyring" --with-colons --list-keys 2>/dev/null | awk -F: '$1=="sub" && $12 ~ /e/ {n++} END {print n+0}')
[[ "$subkeys" == 1 ]] || { echo 'The corrected key needs exactly one encryption subkey; preserve it and inspect the private setup log.' >&2; exit 1; }
gpg --homedir "$keyring" --armor --export >"$config/.source-archive-public.asc"
chmod 644 "$config/.source-archive-public.asc"
mv "$config/.source-archive-public.asc" "$config/source-archive-public.asc"
printf '%s\n' 'Compatible protected archive key ready. Waiting for Codex to transfer the encrypted source snapshot. Keep this Terminal open.'
ready=false
for attempt in {1..300}; do
  if [[ -f "$incoming/source-archive.ready" && ! -L "$incoming/source-archive.ready" ]]; then ready=true; break; fi
  sleep 2
done
[[ "$ready" == true ]] || { echo 'Archive transfer did not arrive. Public routing remains unchanged; the corrected key is retained.' >&2; exit 1; }
for file in legacy-source.pgp legacy-source-metadata.json; do
  [[ -f "$incoming/$file" && ! -L "$incoming/$file" ]] || { echo 'Archive handoff file is missing or unexpected.' >&2; exit 1; }
  if [[ -e "$target/legacy-source/$file" ]]; then
    cmp -s "$incoming/$file" "$target/legacy-source/$file" || { echo 'A different retained archive already exists. Nothing was overwritten.' >&2; exit 1; }
  else
    install -m 600 "$incoming/$file" "$target/legacy-source/$file"
  fi
done
"$target/runtime/bin/node" -e '
const fs=require("fs"),crypto=require("crypto"),assert=require("assert/strict");
const meta=JSON.parse(fs.readFileSync("/opt/learnlab/legacy-source/legacy-source-metadata.json","utf8"));
const sha=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
assert.equal(meta.sourceProject,"iihvcmlpcnfpmzdvinvo");
assert.equal(meta.publicKeySha256,sha("/etc/learnlab/source-archive-public.asc"));
assert.equal(meta.ciphertextSha256,sha("/opt/learnlab/legacy-source/legacy-source.pgp"));
'
printf '%s\n' "$archive_password" | gpg --homedir "$keyring" --batch --pinentry-mode loopback --passphrase-fd 0 --decrypt "$target/legacy-source/legacy-source.pgp" | "$target/runtime/bin/node" "$target/tools/legacy-archive-check.cjs" >"$target/legacy-source/verification.json"
unset archive_password
"$target/runtime/bin/node" -e '
const fs=require("fs"),assert=require("assert/strict");
const meta=JSON.parse(fs.readFileSync("/opt/learnlab/legacy-source/legacy-source-metadata.json","utf8"));
const verified=JSON.parse(fs.readFileSync("/opt/learnlab/legacy-source/verification.json","utf8"));
const sorted=o=>Object.entries(o).sort(([a],[b])=>a.localeCompare(b));
assert.equal(verified.verified,true);
assert.equal(verified.plaintextSha256,meta.plaintextSha256);
assert.deepEqual(sorted(verified.tableCounts),sorted(meta.tableCounts));
fs.writeFileSync("/etc/learnlab/legacy-archive-verified.json",JSON.stringify(verified,null,2),{mode:0o600});
console.log("Encrypted source history verified against source checksums and every table count.");
'
bash "$incoming/activate-hcii-production.sh"
