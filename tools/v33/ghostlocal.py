# local ghost detector: per 15x15 block (480x270), the middle in-between is near the 50/50
# blend of its rendered neighbours while the neighbours differ strongly there (object moved
# further than the flow could follow -> semi-transparent double image).
import sys,glob
import numpy as np
from PIL import Image
O=sys.argv[1]; fs=sorted(glob.glob(O+'/*.png')); N=len(fs)
def L(f): return np.asarray(Image.open(f).convert('L').resize((480,270)),dtype=np.float32)
def blocks(x): return x.reshape(18,15,32,15).mean(axis=(1,3))
rows=[]
for a in range(0,N-4,4):
    A=L(fs[a]);B=L(fs[a+4]);M=L(fs[a+2])
    ab=blocks(np.abs(A-B)); bl=blocks(np.abs(M-(A+B)/2)); nr=np.minimum(blocks(np.abs(M-A)),blocks(np.abs(M-B)))
    g=(ab>40)&(bl<0.45*nr)
    rows.append((int(g.sum()),a+1))
rows.sort(reverse=True)
print(O.split('/')[-2],'ghost-like blocks per pair, top:',rows[:12])
