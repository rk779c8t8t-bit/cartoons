"""Vocal/instrumental split of the reference with UVR-MDX-NET-Voc_FT (ONNX).
Used ONLY to extract control data (timing, pitch, envelopes) - no audio of it reaches the remix.
Run inside the work dir containing orig.wav and voc_ft.onnx."""
import numpy as np, soundfile as sf, librosa, onnxruntime as ort
nfft,hop,dimf,dimt=7680,1024,3072,256
s=ort.InferenceSession('voc_ft.onnx',providers=['CPUExecutionProvider'])
mix,sr=sf.read('orig.wav'); mix=mix.T.astype(np.float32)
n=mix.shape[1]; trim=nfft//2; chunk=hop*(dimt-1); gen=chunk-2*trim
pad=gen-n%gen
mp=np.concatenate([np.zeros((2,trim),np.float32),mix,np.zeros((2,pad+trim),np.float32)],1)
out=[]
for i in range(0,n+pad,gen):
    w=mp[:,i:i+chunk]
    X=np.stack([librosa.stft(c,n_fft=nfft,hop_length=hop,window='hann',center=True,pad_mode='reflect') for c in w])[:,:dimf]
    inp=np.stack([X[0].real,X[0].imag,X[1].real,X[1].imag])[None].astype(np.float32)
    o=s.run(None,{'input':inp})[0][0]
    Y=np.zeros((2,nfft//2+1,dimt),np.complex64); Y[0,:dimf]=o[0]+1j*o[1]; Y[1,:dimf]=o[2]+1j*o[3]
    yy=np.stack([librosa.istft(Y[c],n_fft=nfft,hop_length=hop,window='hann',center=True,length=chunk) for c in range(2)])
    out.append(yy[:,trim:-trim])
v=np.concatenate(out,1)[:,:n]*1.021
sf.write('vocals.wav',v.T,sr); sf.write('inst.wav',(mix-v).T,sr)
print('done', np.std(v), np.std(mix))
