"""Carves puppet heads as signed-distance fields -> meshes (pos,normal,ao) in data/*.bin
usage: sculpt.py hero|doll|clown|mech|bird|horse|giant outdir"""
import sys,json,numpy as np
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,np.float32)
def ell(p,c,r):
    q=p-V(*c);r=V(*r);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1)+1e-6;return k0*(k0-1)/k1
sph=lambda p,c,r:np.linalg.norm(p-V(*c),axis=-1)-r
def cap(p,a,b,r1,r2=None):
    r2=r1 if r2 is None else r2;a,b=V(*a),V(*b);ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1)
    return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(r1+(r2-r1)*h)
def su(a,b,k):h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def ss(a,b,k):return -su(-a,b,k)       # smooth subtract b from a
def box(p,c,h,r=.0):
    q=abs(p-V(*c))-V(*h);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def sx(p):q=p.copy();q[...,0]=abs(q[...,0]);return q
MW=.31
def mouth(x):return -.545+.9*x*x
def human(p,o):
    q=sx(p);g=o.get
    d=ell(p,(0,.27,-.12),(g('cw',.73),.78,.82))
    d=su(d,ell(p,(0,-.28,.12),(g('fw',.55),.70,.62)),.25)
    d=su(d,sph(p,(0,-.86,g('chz',.44)),g('ch',.17)),.22)
    d=su(d,cap(q,(.52,-.1,.1),(.28,-.72,.36),.13),.2)
    d=su(d,sph(q,(.43,-.16,.47),g('cheek',.18)),.16)
    d=su(d,ell(q,(.75,-.03,-.06),(.07,.2,.13)),.05); d=ss(d,ell(q,(.83,-.02,-.02),(.05,.12,.07)),.05)
    if g('brow',1):
        b=np.minimum(cap(q,(.10,.215,.79),(.32,.335,.70),.058,.066),cap(q,(.32,.335,.70),(.56,.22,.47),.066,.04));d=su(d,b,.09)
    d=ss(d,sph(q,(.275,.05,.83),g('sock',.2)),.10)
    n=g('nose',1)
    d=su(d,cap(p,(0,.2,.70),(0,-.18,.90+.06*n),.06,.085*n),.09)
    d=su(d,sph(p,(0,-.21,.90+.07*n),.105*n),.06)
    d=su(d,sph(q,(.105*n,-.245,.85),.07*n),.05)
    d=ss(d,sph(q,(.05,-.32,.93),.032),.03)
    d=ss(d,cap(q,(.17,-.24,.84),(.36,-.50,.66),.018),.07)
    d=su(d,cap(q,(0,-.485,.80),(.27,-.475,.66),.052,.022),.05)
    d=su(d,cap(q,(0,-.615,.775),(.22,-.555,.68),.06,.025),.05)
    if g('tache',0):
        m=np.minimum(cap(q,(.035,-.385,.86),(.19,-.415,.80),.02,.036),cap(q,(.19,-.415,.80),(.37,-.315,.665),.036,.011));d=su(d,m,.02)
        d=su(d,cap(p,(0,-.72,.70),(0,-.99,.62),.028,.045),.05)
    return d
def jawreg(p,pad):
    my=mouth(p[...,0]);return np.maximum(np.maximum(abs(p[...,0])-MW+pad,p[...,1]-my+pad),.14-p[...,2]+pad)
def split(d,p,part):
    if part=='jaw':return np.maximum(d,jawreg(p,.007))
    d=np.maximum(d,-jawreg(p,-.004))
    return np.maximum(d,-ell(p,(0,-.35,.2),(.42,.42,.42)))      # mouth cavity
def eyes(d,p):return np.maximum(d,-sph(sx(p),(.275,.05,.545),.205))
def hero(p,part='head'):
    d=human(p,dict(tache=1));return split(eyes(d,p),p,part)
def doll(p,part='head'):
    d=human(p,dict(cw=.76,fw=.58,ch=.12,cheek=.22,brow=0,nose=.62,chz=.42));return split(eyes(d,p),p,part)
def clown(p,part='head'):
    d=human(p,dict(cw=.8,fw=.72,ch=.24,cheek=.27,nose=.8));d=su(d,sph(p,(0,-.2,.99),.2),.02);return split(eyes(d,p),p,part)
def mech(p,part='head'):
    d=human(p,dict(cw=.72,fw=.5,ch=.15,cheek=.2,nose=.55,sock=.27));q=sx(p)
    d=ss(d,ell(q,(.09,-.24,.9),(.06,.13,.16)),.04);d=ss(d,ell(q,(.5,-.42,.4),(.12,.22,.25)),.12)
    d=np.maximum(d,-(abs(abs(p[...,0])-.02)-.006)*1.0) if 0 else d
    d=su(d,cap(p,(0,.35,.72),(0,1.06,-.1),.035),.03)
    return split(eyes(d,p),p,part)
def bird(p,part='head'):
    q=sx(p);d=ell(p,(0,.2,-.08),(.7,.78,.78));d=su(d,ell(p,(0,-.2,.15),(.5,.6,.6)),.2)
    b=np.minimum(cap(p,(0,.0,.5),(0,-.25,1.25),.3,.17),su(cap(p,(0,-.25,1.25),(0,-.75,1.8),.17,.03),cap(p,(0,.0,.5),(0,-.25,1.25),.3,.17),.15));d=su(d,b,.16)
    d=ss(d,cap(q,(.32,-.1,.6),(.05,-.75,1.8),.014),.03)
    d=su(d,abs(np.linalg.norm((q-V(.33,.15,.55))*V(1,1,.55),axis=-1)-.2)-.03,.05)
    return eyes(d,p)
def horse(p,part='head'):
    q=sx(p);d=ell(p,(0,0,0),(.36,.42,.85));d=su(d,ell(p,(0,.05,-.6),(.37,.42,.4)),.15)
    d=su(d,cap(p,(0,.15,.6),(0,1.0,1.05),.3,.17),.2);d=su(d,cap(p,(0,1.05,1.05),(0,.75,1.6),.18,.11),.1)
    d=su(d,cap(q,(.09,1.2,.98),(.11,1.42,.98),.05,.015),.04)
    d=su(d,cap(p,(0,.4,.42),(0,1.28,.86),.07,.06),.05)
    for a,b,c in(((.2,-.2,.6),(.22,-.55,1.05),(.22,-.95,.8)),((.2,-.2,-.6),(.22,-.7,-.55),(.22,-1.15,-.95))):
        d=su(d,cap(q,a,b,.14,.085),.1);d=su(d,cap(q,b,c,.08,.055),.03);d=su(d,sph(q,c,.085),.02)
    s=(p[...,1]>-.05);d=su(d,box(p,(0,.36,-.05),(.25,.05,.26),.05),.03)
    for i in range(6):
        u=i/5;d=su(d,cap(p,(0,.2-.1*u,-.85-.5*u),(0,.1-.75*u*u-.1,-.95-.42*u),.085),.08)
    return d
def giant(p,part='head'):
    d=human(p,dict(tache=1));reg=lambda pad:np.maximum(np.maximum(abs(p[...,0])-.36+pad,p[...,1]-mouth(p[...,0])+pad),.14-p[...,2]+pad)
    d=np.maximum(d,-sph(sx(p),(.275,.05,.545),.205))
    if part=='jaw':return np.maximum(np.maximum(d,reg(.007)),-ell(p,(0,-.3,.1),(.6,.42,.5)))
    d=np.maximum(d,-reg(-.004));return np.maximum(d,-ell(p,(0,-.2,.0),(.52,.66,.66)))
def mesh(fn,part,lo,hi,h):
    ax=[np.arange(a,b,h,dtype=np.float32) for a,b in zip(lo,hi)];G=np.empty([len(a) for a in ax],np.float32)
    for i in range(0,len(ax[0]),12):
        X=np.stack(np.meshgrid(ax[0][i:i+12],ax[1],ax[2],indexing='ij'),-1);G[i:i+12]=fn(X,part)
    v,f,_,_=marching_cubes(G,0,spacing=(h,)*3);v=(v+V(*lo)).astype(np.float32)
    e=h*.6;n=np.stack([fn(v+V(*(e*np.eye(3)[k])),part)-fn(v-V(*(e*np.eye(3)[k])),part) for k in range(3)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    ao=np.ones(len(v),np.float32);
    for d,w in((.03,.8),(.08,.7),(.2,.5)):ao-=w*np.clip((d-fn(v+n*d,part))/d,0,1)*.6
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]
    if (np.cross(b-a,c-a)*n[f[:,0]]).sum()<0:f=f[:,::-1]
    return v,n.astype(np.float32),np.clip(ao,.12,1).astype(np.float32),f.astype(np.uint32)
name,out=sys.argv[1:3];LOD=len(sys.argv)>3;H=.036 if LOD else dict(hero=.0125,giant=.0125,horse=.035).get(name,.022)
lo,hi=((-.95,-1.2,-1.05),(.95,1.2,1.2))
if name=='bird':hi=(.95,1.2,2)
if name=='horse':lo,hi=(-.6,-1.4,-1.7),(.6,1.6,1.9)
parts=['head'] if name in('bird','horse') else ['head','jaw'];meta={};blob=b''
for part in parts:
    v,n,a,f=mesh(globals()[name],part,lo,hi,H);meta[part]=dict(off=len(blob),nv=len(v),ni=f.size);blob+=v.tobytes()+n.tobytes()+a.tobytes()+f.tobytes();print(name,part,len(v),len(f))
open(f'{out}/{name}{"_lo" if LOD else ""}.bin','wb').write(blob);json.dump(meta,open(f'{out}/{name}{"_lo" if LOD else ""}.json','w'))
