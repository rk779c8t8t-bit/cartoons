"""Процедурная генерация всех звуков презентации (royalty-free, создано с нуля).
Запуск: python3 tools/generate_audio.py  -> Red_Bull_Racing_Web/assets/audio/*.mp3
Требует numpy и ffmpeg."""
import numpy as np, subprocess, os, wave
SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "Red_Bull_Racing_Web", "assets", "audio")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def t(sec): return np.arange(int(sec * SR)) / SR
def env_adsr(n, a, d, s, r):
    a, d, r = int(a*SR), int(d*SR), int(r*SR); sus = max(n-a-d-r, 0)
    e = np.concatenate([np.linspace(0,1,a,False), np.linspace(1,s,d,False), np.full(sus,s), np.linspace(s,0,r)])
    return np.pad(e,(0,max(0,n-len(e))))[:n]
def lowpass(x, cutoff):
    """Однополюсный ФНЧ; cutoff может быть массивом."""
    cutoff = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    a = 1 - np.exp(-2*np.pi*cutoff/SR); y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a[i]*(x[i]-acc); y[i] = acc
    return y
def phase(freq): return 2*np.pi*np.cumsum(np.broadcast_to(freq, freq.shape))/SR
def saw(ph): return 2*((ph/(2*np.pi)) % 1) - 1
def write(name, x, stereo_width=0.0):
    x = np.asarray(x, float); x = x/ (np.max(np.abs(x))+1e-9) * 0.89
    if x.ndim == 1:
        d = int(0.012*SR*stereo_width)
        L = x; R = np.concatenate([np.zeros(d), x[:len(x)-d]]) if d else x
        x = np.stack([L, R], 1)
    wav = os.path.join(OUT, name + ".wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x*32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",wav,"-codec:a","libmp3lame","-b:a","160k",os.path.join(OUT,name+".mp3")],check=True)
    os.remove(wav); print("ok", name)

def engine(freq, n_cyl_harm=(1,2,3,4,6,8), rough=0.15):
    ph = phase(freq); y = np.zeros_like(freq)
    for k,h in enumerate(n_cyl_harm):
        y += np.sin(h*ph + rough*np.sin(ph*0.5)) / (1+k*0.7)
    y += 0.35*saw(ph*2)
    return y

# 1. Запуск двигателя + рёв
T = t(5.5); n = len(T)
starter = (T < 0.9) * np.sin(phase(np.full(n, 180.0)+40*np.sin(2*np.pi*14*T))) * 0.4
rpm = np.interp(T, [0,0.9,1.05,1.6,2.2,2.6,3.6,4.3,5.5], [0,0,55,60,58,190,330,360,90])
eng = engine(rpm) * np.interp(T,[0,0.85,1.0,5.0,5.5],[0,0,1,1,0])
noise = lowpass(rng.standard_normal(n), 400+rpm*8) * 0.5 * (rpm>1)
crack = np.zeros(n); i = int(1.0*SR); crack[i:i+2000] = rng.standard_normal(2000)*np.exp(-np.arange(2000)/300)
write("engine_start", lowpass(eng+noise, 900+rpm*14) + starter + crack*1.5, 0.5)

# 2. Пролёт болида (doppler whoosh) – переход слайдов
T = t(1.6); n = len(T)
f = np.interp(T,[0,0.7,0.85,1.6],[420,470,260,220])
amp = np.exp(-((T-0.78)/0.28)**2)
w = (engine(f)*0.6 + lowpass(rng.standard_normal(n), 1500+2500*amp)*1.2) * amp
write("whoosh", w, 1.0)

# 3. Переключение передачи
T = t(0.45); n = len(T)
f = np.interp(T,[0,0.06,0.07,0.45],[380,400,300,350])
g = engine(f) * np.interp(T,[0,0.05,0.065,0.09,0.45],[1,1,0.15,1,0])
click = np.zeros(n); click[int(0.062*SR):int(0.062*SR)+600] = rng.standard_normal(600)*np.exp(-np.arange(600)/80)
write("gear_shift", lowpass(g, 2500) + click*2)

# 4. Удар/импакт для логотипов
T = t(2.5); n = len(T)
boom = np.sin(phase(45+120*np.exp(-T*9))) * np.exp(-T*2.2)
hit = lowpass(rng.standard_normal(n), 3000*np.exp(-T*6)+80) * np.exp(-T*5)
write("impact", boom*1.2 + hit*0.8, 0.6)

# 5. Пневмогайковёрт (пит-стоп)
T = t(0.6); n = len(T)
gun = saw(phase(np.full(n, 95.0))) * (0.5+0.5*np.sign(np.sin(2*np.pi*48*T))) * env_adsr(n,0.005,0.05,0.8,0.15)
write("pit_gun", lowpass(gun + 0.4*rng.standard_normal(n)*env_adsr(n,0.002,0.1,0.3,0.2), 3500))

# 6. Фоновая музыка: кинематографичный электронный луп, 126 BPM, 16 тактов
BPM = 126; beat = 60/BPM; bars = 16; L = int(bars*4*beat*SR)
mix = np.zeros(L); mixR = np.zeros(L)
def place(buf, x, start):
    s = int(start*SR); e = min(L, s+len(x)); buf[s:e] += x[:e-s]
kick_t = t(0.45); kick = np.sin(phase(48+110*np.exp(-kick_t*28))) * np.exp(-kick_t*7)
hat_t = t(0.08); hat = rng.standard_normal(len(hat_t)) * np.exp(-hat_t*60); hat = hat - lowpass(hat, 6000)
clap_t = t(0.3); clap = lowpass(rng.standard_normal(len(clap_t)),2500)*np.exp(-clap_t*16)
chords = [(38,50,53,57),(34,46,50,53),(41,48,53,57),(36,48,52,55)]  # Dm Bb F C (MIDI)
mtof = lambda m: 440*2**((m-69)/12)
for bar in range(bars):
    for b in range(4):
        tb = (bar*4+b)*beat
        if bar >= 1: place(mix, kick*1.0, tb)
        if bar >= 2 and b in (1,3): place(mix, clap*0.35, tb)
        for h in (0.5,):
            if bar >= 1: place(mix, hat*0.25, tb+h*beat)
    root = chords[(bar//2) % 4][0]
    # пульсирующий бас восьмыми
    for e8 in range(8):
        st = (bar*4)*beat + e8*beat/2; bt = t(beat/2*0.9)
        ph = phase(np.full(len(bt), mtof(root)))
        b = (saw(ph)+0.6*np.sin(ph/2)) * env_adsr(len(bt),0.004,0.08,0.5,0.05)
        place(mix, lowpass(b, 380 + 900*(e8%2==0))*0.55, st)
    # пэд (сустейн на 2 такта)
    if bar % 2 == 0:
        pt = t(8*beat); pad = np.zeros(len(pt))
        for m in chords[(bar//2)%4][1:]:
            for det in (-0.12, 0.12):
                pad += saw(phase(np.full(len(pt), mtof(m+12)*(1+det/100))))
        pad = lowpass(pad, 900 + 500*np.sin(np.pi*pt/pt[-1])) * env_adsr(len(pt),1.2,0.5,0.8,1.5) * 0.12
        place(mix, pad, bar*4*beat); place(mixR, np.roll(pad, 400), bar*4*beat)
    # арпеджио на второй половине
    if bar >= 8:
        notes = [chords[(bar//2)%4][i] + 24 for i in (1,2,3,2)]
        for s16 in range(16):
            at = t(beat/4*0.8); ph = phase(np.full(len(at), mtof(notes[s16%4])))
            a = np.sign(np.sin(ph)) * env_adsr(len(at),0.002,0.05,0.3,0.03)
            place(mix if s16%2 else mixR, lowpass(a, 2200)*0.09, bar*4*beat + s16*beat/4)
mixL = mix + mixR*0.4; mixR2 = mix + mixR
music = np.stack([mixL, mixR2], 1)
fade = int(0.02*SR); music[:fade] *= np.linspace(0,1,fade)[:,None]; music[-fade:] *= np.linspace(1,0,fade)[:,None]
music = np.tanh(music*1.4)
write("music_loop", music)
