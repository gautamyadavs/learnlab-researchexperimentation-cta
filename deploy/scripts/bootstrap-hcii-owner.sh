#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ "$EUID" == 0 ]] || { echo 'Run from the existing root Terminal.' >&2; exit 1; }
incoming=/home/gyadav/learnlab-research-stage/production
install -m 600 "$incoming/bootstrap-owner.cjs" /opt/learnlab/tools/bootstrap-owner.cjs
/opt/learnlab/runtime/bin/node --env-file=/etc/learnlab/migration.env /opt/learnlab/tools/bootstrap-owner.cjs
