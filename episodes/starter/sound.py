"""Starter episode sound: a template for every episode's sound script. Run from the kit folder:
    python episodes/starter/sound.py
Every cue is keyed to a narration word (s.w) or a shot-start frame, so it stays locked to the picture.
Writes episodes/starter/audio/starter_{sfx,music}.wav (and starter_voice_full.wav if you add a narration take).
Needs Python 3.10+ with numpy and scipy:  pip install -r tools/requirements.txt
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools", "audio"))
from soundlib import *  # noqa: F401,F403

HERE = os.path.dirname(os.path.abspath(__file__))
s = Session(os.path.join(HERE, "..", "..", "src", "episodes", "starter", "starterWords.ts"), "STARTER")
H = "hook"
WAVE = s.w(H, "waves")                                      # the shot change in Starter.tsx (S.wave)

# ---- SFX: town bed, a whoosh into every cut, the wave ripple ----
s.put(birds(s.dur), 0, 0.12)                                # ambience under everything
s.put(engine(2.0), s.t(H, 0), 0.08)                         # a car passing in the street shot
s.put(steps(s.t(H, WAVE), 2.2, 0.6), 0, 0.25)               # the hero's footsteps until the cut
s.put(whoosh(0.24), s.t(H, WAVE) - 0.1, 0.14)               # whoosh INTO the cut, not after it
for i in range(6):                                          # one cloth swish per neighbour as they turn (3 frames apart, like the picture)
    s.put(swish(0.18), s.t(H, WAVE + i * 3 + 4), 0.18)
s.put(chime(2.0), s.t(H, s.w(H, "met")), 0.25)              # the button on the last word

# ---- MUSIC: a confident strut, then let the last line land on a warm pad ----
s.strut(s.t(H, 0) + 0.05, s.t(H, s.w(H, "even")) - 0.05, 120, 0.08)
s.pad(WARM, s.t(H, s.w(H, "even")), s.dur, 1.2, 0.04)
s.duck(s.t(H, s.w(H, "met")) - 0.05, s.dur, 0.6, 0.1)

VOICE = os.path.join(HERE, "voice", "starter_hook_t1.wav")   # your narration take (optional for this demo)
s.save(os.path.join(HERE, "audio"), voice_files={H: VOICE} if os.path.exists(VOICE) else None, prefix="starter")
