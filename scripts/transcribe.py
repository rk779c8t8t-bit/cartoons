import json, sys
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[1], device="cpu", compute_type="int8", cpu_threads=4)
import subprocess, numpy as np
raw=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[2],"-f","s16le","-ac","1","-ar","16000","-"],capture_output=True).stdout
audio=np.frombuffer(raw,np.int16).astype(np.float32)/32768
segs, info = m.transcribe(audio, language="ru", word_timestamps=True, beam_size=5, vad_filter=False,
  initial_prompt="Эминем, Маршалл Мэтерс, Детройт, Dr. Dre, The Slim Shady LP, The Marshall Mathers LP, 8 Mile, Lose Yourself, Recovery, Relapse, Encore, The Eminem Show.")
out=[]
for s in segs:
    out.append({"start":s.start,"end":s.end,"text":s.text,"words":[{"w":w.word,"s":round(w.start,3),"e":round(w.end,3)} for w in s.words]})
    print(f"[{s.start:7.2f}-{s.end:7.2f}] {s.text}", flush=True)
json.dump(out, open(sys.argv[3],"w"), ensure_ascii=False, indent=1)
