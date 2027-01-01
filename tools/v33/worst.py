# rank interpolated frames by detail loss vs the mean of their two rendered neighbours
import sys,glob
from PIL import Image, ImageFilter, ImageStat
fs=sorted(glob.glob(sys.argv[1]+'/*.png')); N=len(fs)
def ev(f):
    im=Image.open(f).convert('L').resize((960,540)); return ImageStat.Stat(im.filter(ImageFilter.FIND_EDGES)).var[0]
E=[ev(f) for f in fs]
rows=[]
for k in range(N):
    if k%4==0: continue
    a=(k//4)*4; b=min(a+4,N-1)
    ref=(E[a]+E[b])/2
    if ref>0: rows.append((E[k]/ref,k+1))
rows.sort()
print('interpolated frames',len(rows),'mean detail ratio %.2f'%(sum(r for r,_ in rows)/len(rows)),'p5 %.2f'%rows[len(rows)//20][0],'worst',[(round(r,2),k) for r,k in rows[:8]])
