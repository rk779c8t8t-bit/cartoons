"""Music analysis: BPM grid, bass hits, sections and 30fps envelopes -> data/music.json
usage: analyze.py song.wav data/music.json"""
import sys,json,numpy as np,librosa
y,sr=librosa.load(sys.argv[1],sr=22050,mono=True);hop=128
S=np.abs(librosa.stft(y,n_fft=1024,hop_length=hop));f=librosa.fft_frequencies(sr=sr,n_fft=1024);t=np.arange(S.shape[1])*hop/sr
band=lambda a,b:np.sqrt((S[(f>=a)&(f<b)]**2).sum(0))
low,voc,hi=band(20,130),band(300,3400),band(5000,11000)
flux=np.maximum(0,np.diff(np.log1p(S),axis=1,prepend=0)).sum(0);lf=np.maximum(0,np.diff(low,prepend=0))
# best constant grid: maximise onset energy on beats
best=(0,)
w=np.convolve(flux/flux.max(),np.hanning(9),'same')+np.convolve(lf/lf.max(),np.hanning(9),'same')
sel=(t>9)&(t<83)
for bpm in np.arange(95,112,.02):
    p=60/bpm
    ph=((t[sel]/p)%1*48).astype(int);h=np.bincount(ph,w[sel],48)/np.bincount(ph,minlength=48)
    k=h.argmax();c=h[k]
    if c>best[0]:best=(c,bpm,k/48*p,h.mean())
_,bpm,off,m=best;print('BPM %.2f offset %.3f score %.3f vs mean %.3f'%(bpm,off,best[0],m))
import scipy.signal as ss
pk,_=ss.find_peaks(np.convolve(lf,np.hanning(7),'same'),height=.28*np.percentile(lf,99.8)*3,distance=int(.16*sr/hop))
hits=[round(float(t[i]),3) for i in pk];print(len(hits),'bass hits',hits)
al,_=ss.find_peaks(np.convolve(flux,np.hanning(7),'same'),prominence=np.percentile(flux,97),distance=int(.12*sr/hop))
on=[round(float(t[i]),3) for i in al];print('onsets intro/outro',[o for o in on if o<9.6 or 45<o<51 or 64.5<o<68 or o>82])
n=int(np.ceil(len(y)/sr*30));ft=np.arange(n)/30
def env(e,p=97,sm=5):
    e=np.convolve(e,np.ones(sm)/sm,'same');return [round(float(v),3) for v in np.clip(np.interp(ft,t,e)/np.percentile(e,p),0,1.3)]
json.dump(dict(duration=len(y)/sr,bpm=round(float(bpm),3),offset=round(float(off),4),hits=hits,onsets=on,frames=n,bass=env(low),voice=env(voc),high=env(hi)),open(sys.argv[2],'w'))
