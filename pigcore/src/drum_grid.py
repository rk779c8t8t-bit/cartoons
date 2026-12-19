"""Fixed tempo grids found by onset-alignment search (part 1: 140.0 BPM, part 2: 155.0 BPM)
and per-16th drum feature strengths -> slots.pkl (cwd)."""
import numpy as np, librosa, soundfile as sf
sr=44100;H=128; fps=sr/H
ins,_=sf.read('inst.wav'); im=ins.mean(1)
D=librosa.stft(im,n_fft=2048,hop_length=H)
_,Pp=librosa.decompose.hpss(D,margin=(1.0,1.5))
fr=librosa.fft_frequencies(sr=sr,n_fft=2048)
def fl(S,lo,hi):
    L=np.log1p(100*np.abs(S[(fr>=lo)&(fr<hi)])); f=np.maximum(0,L[:,3:]-L[:,:-3]).mean(0); return np.pad(f,(3,0))
feats={'kick':fl(D,30,110),'snare':fl(Pp,1200,5000)*0.6+fl(Pp,160,350)*0.4,'hat':fl(Pp,8000,18000),'clap':fl(Pp,800,2500)}
secs=[(140.0,0.584,0.0,54.6),(155.0,60.078,58.5,150.5)]
allslots=[]
for bpm,ph,lo,hi in secs:
    per=60/bpm/4; k0=int(np.ceil((lo-ph)/per)); k1=int((hi-ph)/per)
    ts=ph+np.arange(k0,k1)*per
    F={}
    for nm,e in feats.items():
        v=[]
        for t in ts:
            i=int(t*fps); w=int(0.025*fps); v.append(e[max(0,i-w):i+w].max() if i<len(e) else 0)
        v=np.array(v); F[nm]=v/np.percentile(v,97)
    allslots.append((ts,F,bpm))
    for nm in ['kick','snare','hat']:
        v=F[nm]; n=len(v)//32*32; pat=v[:n].reshape(-1,32).mean(0)
        print(bpm,nm,' '.join(f'{x:.1f}' for x in pat))
import pickle; pickle.dump(allslots,open('slots.pkl','wb'))
