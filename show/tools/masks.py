"""Cuts the supplied mask photos out of their background -> RGBA texture + height map (work dir, not committed)
usage: masks.py photo1 photo2 outdir"""
import sys,cv2,numpy as np
from scipy import ndimage as nd
def go(src,out,rect,kind):
    im=cv2.imread(src)[:,:,:3];h,w=im.shape[:2]
    m=np.full((h,w),cv2.GC_PR_BGD,np.uint8);x0,y0,x1,y1=[int(v) for v in(rect[0]*w,rect[1]*h,rect[2]*w,rect[3]*h)]
    if kind==1:
        g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);a=nd.binary_fill_holes(nd.binary_closing(g>38,iterations=6));l,n=nd.label(a);a=l==1+np.argmax(nd.sum(a,l,range(1,n+1)));a=nd.binary_erosion(a,iterations=2);xs=np.where(a)[1];cx=(xs.min()+xs.max())//2;L=a[:,:cx+1];a=np.zeros_like(a);a[:,:cx+1]=L;W_=min(cx,w-cx-1);a[:,cx:cx+W_]=L[:,::-1][:,:W_]
    else:
        m[:]=0;poly=(np.array([[.10,.12],[.45,.055],[.66,.03],[.87,.09],[.90,.45],[.80,.66],[.70,.80],[.50,.925],[.36,.90],[.20,.72],[.09,.48]])*[w,h]).astype(np.int32)
        a=np.zeros((h,w),np.uint8);cv2.fillPoly(a,[poly],1);a=a>0
    ys,xs=np.where(a);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    c=im[y0:y1,x0:x1];a=a[y0:y1,x0:x1].astype(np.float32);N=768;c=cv2.resize(c,(N,N),interpolation=cv2.INTER_CUBIC);a=cv2.GaussianBlur(cv2.resize(a,(N,N)),(0,0),2.5)
    if kind==2:
        c=cv2.fastNlMeansDenoisingColored(c,None,5,8,7,15);f=c.astype(np.float32)/255;f=np.clip(f*1.9,0,1)**.8;c=(f*255).astype(np.uint8)
    g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    Y,X=np.mgrid[-1:1:N*1j,-1:1:N*1j];dome=np.sqrt(np.clip(1-.8*X**2-.45*Y**2,0,1))
    nose=np.exp(-(X/.13)**2-((Y-.12)/.30)**2)*.22
    H=dome*.72+nose+.16*cv2.GaussianBlur(g,(0,0),9)+.05*g
    cv2.imwrite(f'{out}/mask{kind}.png',np.dstack([c,(np.clip((a-.35)/.3,0,1)*255).astype(np.uint8)]))
    cv2.imwrite(f'{out}/mask{kind}_h.png',(np.clip(H/1.2,0,1)*255).astype(np.uint8));print(kind,(x1-x0)/(y1-y0))
o=sys.argv[3];go(sys.argv[1],o,(0,0,1,1),1);go(sys.argv[2],o,(0,0,1,1),2)
