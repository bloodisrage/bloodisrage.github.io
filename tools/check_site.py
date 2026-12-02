"""Check generated internal links, metadata, CSP script hashes and image references.
Run after Jekyll build: python tools/check_site.py _site
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import sys, hashlib, base64, json, re, xml.etree.ElementTree as ET
root = Path(sys.argv[1] if len(sys.argv)>1 else '_site').resolve()
errors=[]
class Page(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True);self.links=[];self.csp='';self.canonical='';self.title=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta' and a.get('http-equiv','').lower()=='content-security-policy':self.csp=a.get('content','')
        if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href','')
        if tag=='title':self.title=True
        for key in ['href','src']:
            if key in a and not (tag=='link' and a.get('rel')=='canonical'):self.links.append(a[key])
for p in root.rglob('*.html'):
    data=p.read_text(encoding='utf-8');doc=Page();doc.feed(data)
    if p.name=='index.html' and (p.parent==root or 'reviews' in p.relative_to(root).parts):
        if not doc.title or not doc.canonical:errors.append(f'{p}: missing title or canonical URL')
        if not doc.csp:errors.append(f'{p}: missing CSP')
    if doc.csp:
        for script in re.findall(r'<script>(.*?)</script>',data,re.S):
            digest=base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
            if f'sha256-{digest}' not in doc.csp:errors.append(f'{p}: inline script hash mismatch')
    for href in doc.links:
        u=urlsplit(href)
        if u.scheme or u.netloc or not u.path:continue
        path=(root/unquote(u.path).lstrip('/') if u.path.startswith('/') else p.parent/unquote(u.path)).resolve()
        if not path.is_relative_to(root):errors.append(f'{p}: path outside site: {href}');continue
        if path.is_dir():path=path/'index.html'
        if not path.exists():errors.append(f'{p.relative_to(root)}: missing {href}')
for name in ['feed.xml','sitemap.xml']:
    try:ET.parse(root/name)
    except Exception as e:errors.append(f'{name}: {e}')
try:json.loads((root/'lists-index.json').read_text())
except Exception as e:errors.append(f'lists-index.json: {e}')
if errors:
    print('\n'.join(errors[:100]));print(f'{len(errors)} problems');sys.exit(1)
print('Built site links, metadata, script hashes, feed and sitemap passed.')
