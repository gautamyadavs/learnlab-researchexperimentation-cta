#!/usr/bin/env bash
# Execute locally on the owner's Mac. Credentials stay in that terminal.
set -euo pipefail
umask 077
source_root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$source_root"
release_dir="$source_root/build/irb13"
expected=9c17e40928c36e1abadac1388bcfe778efd77f2fa9c7f7325d0f8c44973e3457
installer_expected=9daffddf339220b63a02b792ec7886ebd6939660169b9ce271d0705c2212d97e
host=gyadav@hcii-simon-02.andrew.cmu.edu
incoming=/home/gyadav/learnlab-research-stage/production
remote_archive="$incoming/irb13-payload-${expected:0:12}.tar.gz"
validation="/home/gyadav/learnlab-research-stage/irb13-validation-${expected:0:12}"
[[ $(shasum -a 256 "$release_dir/payload-final.tar.gz" | cut -d' ' -f1) == "$expected" ]]
[[ $(shasum -a 256 deploy/scripts/update-hcii-approved-irb.sh | cut -d' ' -f1) == "$installer_expected" ]]
[[ $(node "$release_dir/backend-fingerprint.mjs") == $(cat "$release_dir/backend.sha256") ]]
rg -q 'pass 15' docs/testing/approved-2026-11-04/hcii-integration.tap
rg -q 'fail 0' docs/testing/approved-2026-11-04/hcii-integration.tap
node "$release_dir/verify-package.mjs" "$release_dir/payload-final.tar.gz"
# macOS limits Unix socket paths to 104 bytes; OpenSSH appends a random suffix.
# Its long per-user TMPDIR cannot be used for the control socket.
control_dir=$(mktemp -d /private/tmp/ll13.XXXXXX)
control="$control_dir/s"
cleanup(){ ssh -S "$control" -o BatchMode=yes -O exit "$host" >/dev/null 2>&1 || true; rm -rf "$control_dir"; }
trap cleanup EXIT
printf '%s\n' 'Enter the SSH password here. The HCII administrator/Kerberos prompt comes after upload and the synthetic restore check. Wait for the final result.'
ssh -M -S "$control" -o ControlPersist=600 -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -fN "$host"
scp -o ControlPath="$control" -o BatchMode=yes "$release_dir/payload-final.tar.gz" "$host:$remote_archive"
scp -o ControlPath="$control" -o BatchMode=yes deploy/scripts/update-hcii-approved-irb.sh "$host:$incoming/update-hcii-approved-irb.sh"
ssh -S "$control" -o BatchMode=yes "$host" "printf '%s\n' '$installer_expected  $incoming/update-hcii-approved-irb.sh' | sha256sum -c -"
printf '%s\n' 'Reusing the passing 15 HCII integration tests for identical backend source. Checking encrypted HCII restore before activation...'
ssh -S "$control" -o BatchMode=yes "$host" "printf '%s\n' '$expected  $remote_archive' | sha256sum -c - && mkdir -p '$validation' && tar -xzf '$remote_archive' -C '$validation' tools && cd '$validation/tools' && export HCII_STAGE_TEST=true NODE_ENV=test PATH=/opt/learnlab/runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin && node --env-file=/home/gyadav/learnlab-research-stage/stage.env prepare-hcii-synthetic-restore.cjs && node --env-file=/home/gyadav/learnlab-research-stage/stage.env mysql-backup-verify.cjs '$validation/backup-report.json'" | tee "$release_dir/hcii-backup-restore.log"
scp -o ControlPath="$control" -o BatchMode=yes "$host:$validation/backup-report.json" docs/testing/approved-2026-11-04/hcii-backup-restore.json
printf '%s\n' 'Restore verified. Enter the HCII administrator/Kerberos password at the following sudo prompt.'
ssh -S "$control" -o BatchMode=yes -tt "$host" "sudo bash '$incoming/update-hcii-approved-irb.sh' '$remote_archive' '$expected'" | tee "$release_dir/activation-${expected:0:12}.log"
node "$release_dir/save-operational.mjs" "$expected" "$release_dir/activation-${expected:0:12}.log"
node scripts/verify-irb-serving.mjs https://learnlab.org/researchexperimentation docs/testing/approved-2026-11-04/production-serving.json
printf '%s\n' 'HCII approved v1.3 release verified publicly. Research remains disabled pending the real OLI condition-course test.'
