"""Feature extraction from the separated stems: vocal f0/envelope/onsets, drum band envelopes,
808 pitch track, harmonic CQT. Writes feat.npz into the work dir (cwd)."""
import numpy as np, soundfile as sf, librosa, scipy.signal as ss
sr=44100; H=256
v,_=sf.read('vocals.wav'); ins,_=sf.read('inst.wav')
vm=v.mean(1); vs=(v[:,0]-v[:,1])/2; im=ins.mean(1)
out={}
# ---- vocals
out['v_rms']=librosa.feature.rms(y=vm,frame_length=1024,hop_length=H)[0]
out['v_side']=librosa.feature.rms(y=vs,frame_length=1024,hop_length=H)[0]
f0,vf,vp=librosa.pyin(vm,fmin=70,fmax=700,sr=sr,frame_length=2048,hop_length=H)
out['v_f0']=f0; out['v_vp']=vp
out['v_cent']=librosa.feature.spectral_centroid(y=vm,sr=sr,n_fft=1024,hop_length=H)[0]
out['v_flat']=librosa.feature.spectral_flatness(y=vm,n_fft=1024,hop_length=H)[0]
ve=librosa.onset.onset_strength(y=vm,sr=sr,hop_length=H)
out['v_on']=librosa.onset.onset_detect(onset_envelope=ve,sr=sr,hop_length=H,units='time',delta=0.07,wait=4)
# ---- instrumental: HPSS
D=librosa.stft(im,n_fft=2048,hop_length=H)
Hh,Pp=librosa.decompose.hpss(D,margin=(1.0,2.0))
freqs=librosa.fft_frequencies(sr=sr,n_fft=2048)
P=np.abs(Pp); Hm=np.abs(Hh); A=np.abs(D)
def band(S,lo,hi): return S[(freqs>=lo)&(freqs<hi)].sum(0)
out['kick_env']=band(A,25,130); out['snare_env']=band(P,1500,6000)+band(P,180,350)*0.5; out['hat_env']=band(P,7000,16000)
out['low_env']=band(A,25,200)
for k in ['kick','snare','hat']:
    e=out[k+'_env']; on=np.maximum(0,np.diff(np.log(e+1e-3),prepend=0))
    on=ss.medfilt(on,1); out[k+'_odf']=on
# bass pitch from lowpassed instrumental (harmonic)
yh=librosa.istft(Hh,hop_length=H,length=len(im))
b,a=ss.butter(4,220/(sr/2)); low=ss.filtfilt(b,a,yh)
lowd=librosa.resample(low,orig_sr=sr,target_sr=11025)
bf0,_,bvp=librosa.pyin(lowd,fmin=28,fmax=220,sr=11025,frame_length=2048,hop_length=64)
out['b_f0']=bf0; out['b_vp']=bvp
# harmonic CQT (pads/melody)
b,a=ss.butter(4,120/(sr/2),'high'); yhh=ss.filtfilt(b,a,yh)
C=np.abs(librosa.cqt(yhh,sr=sr,hop_length=H*2,fmin=librosa.note_to_hz('C2'),n_bins=72,bins_per_octave=12))
out['cqt']=C
# side-channel harmonic of instrumental (lead synths often wide)
np.savez('feat.npz',**out)
print({k:np.shape(x) for k,x in out.items()})
