#!/usr/bin/env python3
"""Edit exactly the existing LearnLab HTTPS block; preserve other vhosts."""
import os
import re
import stat
import sys
import tempfile


def updated_configuration(source):
    selected = []

    def update(match):
        block = match.group(0)
        if not re.search(r"(?m)^\s*ServerName\s+learnlab\.org\s*$", block):
            return block
        selected.append(True)
        if 'researchexperimentation.conf' in block:
            raise ValueError('Research route already configured; review rather than adding it twice.')
        expected = '    CustomLog /var/log/httpd/learnlab.net_access.log combined'
        if block.count(expected) != 1:
            raise ValueError('LearnLab access-log configuration differs from the reviewed host.')
        block = block.replace(expected, expected + ' env=!learnlab_research_request')
        return block.replace('</VirtualHost>', '    Include /etc/learnlab/researchexperimentation.conf\n</VirtualHost>')

    updated = re.sub(r'<VirtualHost\b[^>]*>[\s\S]*?</VirtualHost>', update, source)
    if len(selected) != 1:
        raise ValueError('Expected exactly one existing LearnLab virtual host.')
    return updated


if __name__ == '__main__':
    target = sys.argv[1]
    with open(target, encoding='utf-8') as original:
        content = updated_configuration(original.read())
    metadata = os.stat(target)
    fd, temporary = tempfile.mkstemp(prefix='.learnlab-apache-', dir=os.path.dirname(target))
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as output:
            output.write(content)
        os.chmod(temporary, stat.S_IMODE(metadata.st_mode))
        os.chown(temporary, metadata.st_uid, metadata.st_gid)
        os.replace(temporary, target)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
