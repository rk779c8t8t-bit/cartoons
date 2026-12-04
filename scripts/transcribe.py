"""Word-level timing of the vocal with faster-whisper (used to build src/lyrics.js).

  pip install faster-whisper
  ffmpeg -i assets/yumorist_fragment.mp3 -ac 1 -ar 16000 /tmp/frag16k.wav
  python3 scripts/transcribe.py /tmp/frag16k.wav <whisper-model-dir-or-name>
"""
import sys
import wave

import numpy as np
from faster_whisper import WhisperModel

w = wave.open(sys.argv[1])
audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
model = WhisperModel(sys.argv[2], device="cpu", compute_type="int8")
segs, _ = model.transcribe(audio, language="ru", word_timestamps=True, beam_size=5,
                           initial_prompt="FACE — Юморист. Gold on my wrist, я юморист. Blacklist.")
for s in segs:
    print(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text}")
    print("   " + " ".join(f"{x.word.strip()}@{x.start:.2f}-{x.end:.2f}" for x in s.words))
