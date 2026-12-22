from _paths import HERE, REPO, OUT
import re,subprocess,tempfile
s=open(REPO+'/index.html').read(); bad=0
for n,m in enumerate(re.finditer(r'<script>(.*?)</script>',s,re.S)):
    f=tempfile.NamedTemporaryFile('w',suffix='.js',delete=False); f.write(m.group(1)); f.close()
    r=subprocess.run(['node','--check',f.name],capture_output=True,text=True)
    if r.returncode: bad+=1; print('inline',n,r.stderr[:300])
print('inline scripts checked; bad =',bad)
