"""Prepare a static copy for a new site root. Run from a clean checkout.
Example: python3 glp-me/_tools/domain.py https://example.com/
Review the diff, then deploy the contents of glp-me/ to that HTTPS root.
Point DNS at the new host, set its custom domain, and keep the old legal
and support paths available. Submit the new sitemap in Search Console.
Do not point the entire shared legal repository at a single app domain.
"""
from pathlib import Path
from urllib.parse import urlsplit
import sys
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parent.parent
old = ET.parse(root/'sitemap.xml').findtext('.//{*}loc')
new = sys.argv[1].rstrip('/') + '/' if len(sys.argv) == 2 else ''
url = urlsplit(new)
if not (url.scheme == 'https' and url.hostname and not url.query and not url.fragment and not url.username and all(c.isalnum() or c in ':/.-_' for c in new)):
    raise SystemExit('Supply the new HTTPS site root, including any subdirectory.')
for file in sorted(root.rglob('*')):
    if file.suffix in ('.html', '.css', '.js', '.xml', '.json', '.txt'):
        source = file.read_text(encoding='utf-8')
        result = source.replace(old, new).replace(old.split('://')[1], new.split('://')[1])
        if result != source:
            file.write_text(result, encoding='utf-8')
            print(file.relative_to(root))
