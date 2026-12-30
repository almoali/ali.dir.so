import glob,re,sys,subprocess,os
from fontTools.ttLib import TTFont
R='./'; used=set()  # run from the main folder, after a build, with the original @fontsource-variable/inter latin-ext file in place
for f in glob.glob(R+'*.html')+glob.glob(R+'surahs/*.html')+glob.glob(R+'assets/js/**/*.js',recursive=True)+glob.glob(R+'assets/data/**/*.json',recursive=True): used|=set(open(f,encoding='utf8').read())
src=R+'assets/fonts/inter-latin-ext.woff2'; cm=set(TTFont(src).getBestCmap()); need={ord(c) for c in used}&cm
keep=need|{c for c in cm if 0x100<=c<=0x17F}|{ord(c) for c in 'ḌḍḤḥḪḫṢṣṬṭẒẓẔẕḎḏṮṯʾʿʼʻˈ' if ord(c) in cm}
print(len(cm),'glyph codes ->',len(keep),'; outside Latin-A:',''.join(chr(c) for c in sorted(need) if not 0x100<=c<=0x17F)[:120])
open('/tmp/uni.txt','w').write(','.join(f'U+{c:04X}' for c in sorted(keep)))
subprocess.check_call([os.path.dirname(sys.executable)+'/pyftsubset',src,'--unicodes-file=/tmp/uni.txt','--flavor=woff2','--layout-features=*','--output-file=/tmp/inter-ext.woff2']); print(os.path.getsize(src),os.path.getsize('/tmp/inter-ext.woff2'))
a=TTFont('/tmp/inter-ext.woff2'); print('axes',[x.axisTag for x in a['fvar'].axes])
