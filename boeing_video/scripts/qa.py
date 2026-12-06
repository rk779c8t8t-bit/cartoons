"""Stage: QA of output/boeing_final.mp4. Writes output/qa_report.json and exits non-zero on failure."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))


def probe(p):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                                   "stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate:format=duration",
                                   "-of", "json", str(p)])
    return json.loads(out)


def main():
    final = ROOT / "output/boeing_final.mp4"
    info = probe(final)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    dur = float(info["format"]["duration"])
    checks = {}
    checks["duration_40_50s"] = (40 <= dur <= 50, round(dur, 2))
    checks["resolution_1080x1920"] = ((v["width"], v["height"]) == (1080, 1920), f"{v['width']}x{v['height']}")
    checks["fps_30"] = (v["r_frame_rate"] == "30/1", v["r_frame_rate"])
    checks["h264_aac_48k"] = (v["codec_name"] == "h264" and a["codec_name"] == "aac" and a["sample_rate"] == "48000",
                              f"{v['codec_name']}/{a['codec_name']}/{a['sample_rate']}")
    # black frames
    bd = subprocess.run(["ffmpeg", "-i", str(final), "-vf", "blackdetect=d=0.05:pix_th=0.08", "-an", "-f", "null", "-"],
                        capture_output=True, text=True).stderr
    checks["no_black_frames"] = ("black_start" not in bd, bd.count("black_start"))
    # audio presence & loudness jumps (momentary loudness per 0.5 s)
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(final), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"])
    y = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    win = 8000
    rms_db = np.array([20 * np.log10(np.sqrt(np.mean(y[i:i + win] ** 2)) + 1e-9) for i in range(0, len(y) - win, win)])
    checks["audio_present_everywhere"] = (bool((rms_db > -50).all()), round(float(rms_db.min()), 1))
    jumps = np.abs(np.diff(rms_db))
    checks["no_loudness_spikes"] = (bool(jumps.max() < 18), round(float(jumps.max()), 1))
    peak = float(np.abs(y).max())
    checks["no_clipping"] = (peak < 0.99, round(peak, 3))
    lufs = subprocess.run(["ffmpeg", "-i", str(final), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = [l for l in lufs.splitlines() if l.strip().startswith("I:")][-1].split()[1]
    checks["integrated_loudness_LUFS"] = (-17 <= float(I) <= -12, float(I))
    # voice lines fit in timeline and are not cut
    tl = json.loads((ROOT / "config/timeline.json").read_text())
    man = {(m["scene"], m["index"]): m for m in json.loads((ROOT / "assets/audio/voice/manifest.json").read_text())}
    ends = [t + man[(s, i)]["duration"] for s, i, t in tl["voice"]]
    overlaps = [round(ends[k] - tl["voice"][k + 1][2], 2) for k in range(len(ends) - 1) if ends[k] > tl["voice"][k + 1][2]]
    checks["voice_not_truncated"] = (max(ends) <= dur and not overlaps, {"last_voice_end": round(max(ends), 2), "overlaps": overlaps})
    # grandma line present & intelligible in the final mix (ASR on the final audio)
    from asr_check import recognizer
    rec = recognizer()
    s0 = int(tl["voice"][-1][2] * 16000); seg = y[s0 - 4000:s0 + int(3.6 * 16000)]
    st = rec.create_stream(); st.set_option("max_tokens_per_second", "20"); st.accept_waveform(16000, seg); rec.decode_stream(st)
    txt = st.result.text.lower()
    checks["grandma_line_in_final_mix"] = ("молодой человек" in txt and "свет" in txt, st.result.text)
    # narration intelligibility over music: ASR on the first line in the mix
    seg = y[int(0.3 * 16000):int(6.6 * 16000)]
    st = rec.create_stream(); st.set_option("max_tokens_per_second", "20"); st.accept_waveform(16000, seg); rec.decode_stream(st)
    checks["narration_intelligible_in_mix"] = ("научимся" in st.result.text.lower() and "двор" in st.result.text.lower(), st.result.text)
    # subtitles inside duration and ordered
    ch = json.loads((ROOT / "subtitles/chunks.json").read_text())
    checks["subtitles_synced"] = (all(c["start"] < c["end"] <= dur for c in ch) and
                                  all(a_["end"] <= b["start"] + 1e-3 for a_, b in zip(ch, ch[1:])), len(ch))
    ok = all(v_[0] for v_ in checks.values())
    rep = {k: {"pass": bool(p), "value": val} for k, (p, val) in checks.items()}
    (ROOT / "output/qa_report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=2))
    for k, r in rep.items():
        print(("PASS " if r["pass"] else "FAIL ") + k, r["value"])
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
