"""Sound library (free starter taste): 10 synthesized sound effects plus music helpers. No samples, no downloads.

The full Block Town Studio kit ships the complete library (112 sounds) with an audition tool.

Every generator returns a mono float32 numpy array at SR (44.1 kHz). Use them through a Session (bottom of file), which
keys every sound to the narration's word timings, so picture, voice and sound stay frame-locked.

    from soundlib import *
    s = Session("src/episodes/starter/starterWords.ts", "STARTER")   # sections are read from the words file
    s.put(whoosh(0.24), s.t("hook", s.w("hook", "waves")) - 0.1, 0.12)
    s.pad(WARM, s.t("hook", 0), s.t("hook", s.end("hook")), 2.4, 0.04)
    s.save("episodes/starter/audio", prefix="starter")

Sounds in this starter: whoosh, boom, ding, birds, cloth, swish, engine, steps, pop, chime.
"""
import json, os, re, subprocess, wave
import numpy as np
from scipy.signal import lfilter

SR = 44100
rng = np.random.default_rng(13)

# chord tables (MIDI notes) used by the music helpers
WARM = [[48, 55, 60, 64], [53, 57, 60, 65], [45, 52, 57, 60], [43, 50, 55, 59]]

# ===================== HELPERS =====================
def tv(d): return np.arange(int(d * SR)) / SR

def noise(n): return rng.standard_normal(n)

def lp(x, k): return lfilter([k], [1, k - 1], x)

def hp(x, k): return x - lp(x, k)

def env(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)

def tone(f, t): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape) if np.ndim(f) else np.full(t.shape, f)) / SR)

def mix(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)

def bong(f=98, d=3.0):
    t = tv(d); x = sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t / (1.4 / m)) / (1 + i) for i, m in enumerate([1, 2.0, 2.76, 5.4])); return 0.6 * x * np.minimum(1, t / 0.005)

# ===================== SOUND EFFECT GENERATORS =====================
def whoosh(d=0.3):
    t = tv(d); x = noise(len(t)); k = 0.02 + 0.25 * np.sin(np.pi * t / d); y = np.empty_like(x); a = 0.0
    for i in range(0, len(x)): a += k[i] * (x[i] - a); y[i] = a
    return 0.9 * y * np.sin(np.pi * t / d) ** 1.5

def boom(d=1.2, f=80):
    t = tv(d); return 0.9 * np.sin(2 * np.pi * (f * np.exp(-t / 0.08) + 36) * t) * np.exp(-t / 0.35) + 0.45 * lp(noise(len(t)), 0.06) * np.exp(-t / 0.25)

def ding(f=2093, d=0.6):
    t = tv(d); return 0.4 * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t / 0.25)

def birds(d):
    t = tv(d); out = np.zeros_like(t)
    for k in range(int(d * 2.5)):
        s = rng.uniform(0, d - 0.3); i = int(s * SR); ct = tv(0.12); f = 3200 + 1500 * np.sin(2 * np.pi * 14 * ct) + rng.uniform(-400, 400)
        c = 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * ct / 0.12); out[i:i + len(c)] += c[: len(out) - i]
    return out

def cloth(d=0.5):
    t = tv(d); return 0.6 * lp(hp(noise(len(t)), 0.05), 0.3) * np.sin(np.pi * t / d) ** 2

def swish(d=0.35):
    t = tv(d); return 0.5 * hp(noise(len(t)), 0.15) * np.sin(np.pi * t / d) ** 3

def engine(d, f=42):
    t = tv(d); x = np.sign(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 3 * t))); return 0.4 * lp(x, 0.04) + 0.25 * lp(noise(len(t)), 0.02)

def steps(d, rate=2.2, gain=0.5, rev=False):
    out = np.zeros(int(d * SR))
    for c in np.arange(0.05, d - 0.15, 1 / rate):
        s = lp(noise(int(0.09 * SR)), 0.12) * np.exp(-tv(0.09) / 0.025) * gain
        if rev: s = s[::-1]
        i = int(c * SR); out[i:i + len(s)] += s[: len(out) - i]
    return out

def pop(d=0.12, f=900):
    t = tv(d); fr = f * (1 + 2.5 * np.exp(-t / 0.015)); return 0.6 * np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.03)

def chime(d=3.0): return bong(196, d) * 0.8 + np.pad(bong(392, 1.6), (0, int(d * SR) - int(1.6 * SR))) * 0.3

# ===================== MUSIC NOTES =====================
def note(midi, d=0.25, a=0.15, dec=0.09, bright=0.4):
    f = 440 * 2 ** ((midi - 69) / 12); t = tv(d)
    return a * (np.sin(2 * np.pi * f * t) + bright * np.sin(2 * np.pi * 2 * f * t) + 0.2 * np.sign(np.sin(2 * np.pi * f * t))) * np.exp(-t / dec)


# ===================== SESSION: an episode's sound timeline =====================
class Session:
    """Loads <name>Words.ts (the word-timing file next to the episode) and lays the sections end to end on one timeline."""

    def __init__(self, words_ts, const, sections=None, fps=30):
        txt = open(words_ts, encoding="utf-8").read()
        self.T = json.loads(re.search(const + r" = (.*) as const", txt).group(1))
        self.fps = fps
        self.secs = sections or list(self.T.keys())
        self.off, o = {}, 0.0
        for s in self.secs: self.off[s] = o; o += self.T[s]["frames"] / fps
        self.dur = o
        self.sfx = np.zeros(int(self.dur * SR) + SR)
        self.music = np.zeros_like(self.sfx)
        self._gain = np.clip(np.arange(len(self.music)) / SR / 0.3, 0, 1)

    # --- timing ---
    def w(self, sec, word, after=-1):
        """frame (within section) of the first narration word `word` after frame `after`"""
        for t_, fr, _ in self.T[sec]["words"]:
            if re.sub(r"[^a-z0-9]", "", t_.lower()) == word.lower() and fr > after: return fr
        raise KeyError(f"{sec}: word {word!r} not found after frame {after}")
    def end(self, sec): return self.T[sec]["frames"]
    def t(self, sec, frame): return self.off[sec] + frame / self.fps          # seconds on the full timeline

    # --- placing sound ---
    def put(self, sig, t0, gain=1.0):
        i = max(0, int(t0 * SR)); j = min(len(self.sfx), i + len(sig)); self.sfx[i:j] += gain * sig[: max(0, j - i)]
    def add(self, sig, t0):
        i = max(0, int(t0 * SR)); j = min(len(self.music), i + len(sig)); self.music[i:j] += sig[: max(0, j - i)]

    # --- music beds ---
    def pad(self, chords, t0, t1, seg=2.0, amp=0.05):
        """sustained chords, one every `seg` seconds"""
        tt, i = t0, 0
        while tt < t1:
            ch = chords[i % len(chords)]; d = min(seg + 0.6, t1 - tt + 0.6); x = tv(d)
            self.add(sum(np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * x) for m in ch) * amp * np.minimum(1, x / 0.5) * np.minimum(1, (d - x) / 0.6), tt)
            tt += seg; i += 1
    def pizz(self, t0, t1, chords, bpm=112, amp=0.12):
        """light plucked pattern: playful / sneaky"""
        beat, tp, k = 60 / bpm, t0, 0
        while tp < t1:
            ch = chords[int((tp - t0) / (4 * beat)) % len(chords)]; idx = k % 8
            self.add(note(ch[0] - 12, 0.3, amp * 1.4, 0.12) if idx % 2 == 0 else note(ch[[1, 2, 3, 2][idx // 2]] + 12, 0.2, amp, 0.07), tp); k += 1; tp += beat / 2
    def strut(self, t0, t1, bpm=118, amp=0.1):
        """swaggering bass + stabs (F major I-IV-V-I): confident / comic"""
        beat, tp, k = 60 / bpm, t0, 0; CH = [[41, 53, 57, 60], [46, 53, 58, 62], [48, 55, 60, 64], [41, 53, 57, 60]]
        while tp < t1:
            ch = CH[int((tp - t0) / (4 * beat)) % 4]; idx = k % 8
            self.add(note(ch[0] - 12 + (7 if idx in (3, 7) else 0), 0.25, amp * 1.5, 0.1, 0.2), tp)
            if idx in (2, 6): self.add(sum(note(m + 12, 0.15, amp * 0.5, 0.05, 0.5) for m in ch[1:]), tp)
            k += 1; tp += beat / 2
    def duck(self, a, b, depth=0.85, fade=0.25):
        """pull the music down between a and b (seconds): let a dramatic line land dry"""
        t = np.arange(len(self.music)) / SR
        self._gain = np.where((t > a) & (t < b), self._gain * (1 - depth * np.clip(np.minimum(t - a, b - t) / fade, 0, 1)), self._gain)

    # --- output ---
    def _write(self, path, x, norm=True):
        x = x[: int(round(self.dur * SR))]
        if norm: x = x / (np.abs(x).max() + 1e-9) * 0.89
        with wave.open(path, "wb") as wv:
            wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    def save(self, out_dir, voice_files=None, prefix="episode"):
        """writes <prefix>_sfx.wav, <prefix>_music.wav and (if voice_files={section: wav}) <prefix>_voice_full.wav"""
        os.makedirs(out_dir, exist_ok=True)
        self._write(os.path.join(out_dir, f"{prefix}_sfx.wav"), self.sfx)
        self._write(os.path.join(out_dir, f"{prefix}_music.wav"), self.music * self._gain)
        if voice_files:
            voice = np.zeros(int(round(self.dur * SR)) + SR)
            for sec, f in voice_files.items():
                raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
                x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; i = int(round(self.off[sec] * SR)); n = min(len(x), int(round(self.T[sec]["frames"] / self.fps * SR)))
                voice[i:i + n] += x[:n]
            self._write(os.path.join(out_dir, f"{prefix}_voice_full.wav"), voice, norm=False)
        print("sound ok", round(self.dur, 2), "s ->", out_dir)
