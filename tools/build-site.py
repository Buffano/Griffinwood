#!/usr/bin/env python3
"""Griffinwood Village - tools/build-site.py (v23)
Builds the deployed copy of the site into _site/ (used by .github/workflows/pages.yml):
  * every js/*.js is minified on its own with esbuild (plain scripts, so top-level names are kept as they are);
  * each <script src="js/..."> in index.html gets ?v=<content hash>, so a new release is never served from an old cache (iPad Safari).
If esbuild is not available the files are copied unminified; the site still works.
Usage: python3 tools/build-site.py [esbuild command, default "npx --yes esbuild@0.28.2"]
"""
import hashlib, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '_site')
ESB = sys.argv[1] if len(sys.argv) > 1 else 'npx --yes esbuild@0.28.2'

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, 'js'))
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
names = sorted(f for f in os.listdir(os.path.join(ROOT, 'js')) if f.endswith('.js'))
before = after = 0
for f in names:
    src, dst = os.path.join(ROOT, 'js', f), os.path.join(OUT, 'js', f)
    before += os.path.getsize(src)
    ok = False
    try:
        r = subprocess.run(ESB + ' ' + src + ' --minify --target=es2017 --charset=utf8 --log-level=error --outfile=' + dst, shell=True, capture_output=True, text=True, timeout=180)
        ok = r.returncode == 0 and os.path.exists(dst) and os.path.getsize(dst) > 0
        if not ok: print('esbuild failed for', f, r.stderr[:400])
    except Exception as e:
        print('esbuild error for', f, e)
    if not ok: shutil.copyfile(src, dst)
    after += os.path.getsize(dst)
def bust(m):
    p = os.path.join(OUT, m.group(1))
    h = hashlib.sha1(open(p, 'rb').read()).hexdigest()[:10] if os.path.exists(p) else 'x'
    return '<script src="' + m.group(1) + '?v=' + h + '"></script>'
html = re.sub(r'<script src="(js/[^"?]+\.js)"></script>', bust, html)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(OUT, '.nojekyll'), 'w').close()
# The Duchess's Crown storybook: a page of its own, copied as it is to <site>/storybook/
if os.path.isdir(os.path.join(ROOT, 'storybook')):
    shutil.copytree(os.path.join(ROOT, 'storybook'), os.path.join(OUT, 'storybook'))
print('js: %d files, %.0f KB -> %.0f KB' % (len(names), before / 1024, after / 1024))
