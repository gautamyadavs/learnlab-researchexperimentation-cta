#!/usr/bin/env python3
"""Install the LearnLab studies reverse proxy in the existing HTTPS vhost."""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path


APACHE_CONFIG = Path("/etc/httpd/conf.d/ssl.conf")
BEGIN_MARKER = "    # BEGIN LearnLab research experimentation proxy"
END_MARKER = "    # END LearnLab research experimentation proxy"
PROXY_BLOCK = f"""{BEGIN_MARKER}
    SSLProxyEngine On
    ProxyRequests Off
    ProxyPreserveHost Off

    ProxyPass \"/researchexperimentation\" \"https://learnlab-studies-staging.vercel.app/researchexperimentation\" connectiontimeout=5 timeout=60 retry=0
    ProxyPassReverse \"/researchexperimentation\" \"https://learnlab-studies-staging.vercel.app/researchexperimentation\"
{END_MARKER}
"""


def run(command: list[str], *, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(command, check=check, text=True, capture_output=True)


def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)


if os.geteuid() != 0:
    fail("run this installer with sudo")

if not APACHE_CONFIG.is_file():
    fail(f"Apache config not found: {APACHE_CONFIG}")

modules = run(["apachectl", "-M"])
module_output = f"{modules.stdout}\n{modules.stderr}"
required_modules = ("proxy_module", "proxy_http_module", "ssl_module")
missing_modules = [module for module in required_modules if module not in module_output]
if missing_modules:
    fail(f"Apache is missing required modules: {', '.join(missing_modules)}")

original = APACHE_CONFIG.read_text(encoding="utf-8")
vhost_pattern = re.compile(
    r"<VirtualHost\b[^>]*\*:443[^>]*>.*?</VirtualHost>",
    flags=re.DOTALL | re.IGNORECASE,
)
server_name_pattern = re.compile(
    r"^\s*ServerName\s+learnlab\.org\s*$",
    flags=re.MULTILINE | re.IGNORECASE,
)
learnlab_vhosts = [
    match for match in vhost_pattern.finditer(original)
    if server_name_pattern.search(match.group(0))
]
if len(learnlab_vhosts) != 1:
    fail(f"expected one learnlab.org HTTPS vhost, found {len(learnlab_vhosts)}")

vhost_match = learnlab_vhosts[0]
vhost = vhost_match.group(0)
marker_pattern = re.compile(
    rf"^\s*{re.escape(BEGIN_MARKER.strip())}.*?^\s*{re.escape(END_MARKER.strip())}\s*\n?",
    flags=re.DOTALL | re.MULTILINE,
)

if marker_pattern.search(vhost):
    updated_vhost = marker_pattern.sub(PROXY_BLOCK, vhost, count=1)
else:
    closing_tag = "</VirtualHost>"
    closing_index = vhost.lower().rfind(closing_tag.lower())
    if closing_index == -1:
        fail("could not find the closing tag for the learnlab.org HTTPS vhost")
    prefix = vhost[:closing_index].rstrip()
    updated_vhost = f"{prefix}\n\n{PROXY_BLOCK}{closing_tag}"

updated = f"{original[:vhost_match.start()]}{updated_vhost}{original[vhost_match.end():]}"
if updated == original:
    run(["apachectl", "configtest"])
    print("LearnLab studies proxy is already installed and Apache configuration is valid.")
    raise SystemExit(0)

timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
backup = APACHE_CONFIG.with_name(f"{APACHE_CONFIG.name}.before-learnlab-studies-{timestamp}")
shutil.copy2(APACHE_CONFIG, backup)

try:
    APACHE_CONFIG.write_text(updated, encoding="utf-8")
    configtest = run(["apachectl", "configtest"])
    reload_result = run(["systemctl", "reload", "httpd"])
except (OSError, subprocess.CalledProcessError) as error:
    shutil.copy2(backup, APACHE_CONFIG)
    run(["apachectl", "configtest"], check=False)
    run(["systemctl", "reload", "httpd"], check=False)
    detail = ""
    if isinstance(error, subprocess.CalledProcessError):
        detail = (error.stderr or error.stdout or "").strip()
    fail(f"installation failed and the backup was restored. {detail}".strip())

print((configtest.stdout or configtest.stderr).strip())
print((reload_result.stdout or reload_result.stderr).strip())
print(f"Installed LearnLab studies proxy. Backup: {backup}")
