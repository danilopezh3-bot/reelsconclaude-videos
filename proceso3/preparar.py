"""Prepara voz, tiempos de palabras, onda y efectos para el reel 'proceso' (Remotion).
Uso: python3 proceso/preparar.py   (después: render en remotion/ y mezcla, ver README del final)."""
import json, wave, subprocess, numpy as np, os
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, "..", "remotion")
SR = 48000; FPS = 30; DUR = 33.4
words = json.load(open(f"{D}/voz/palabras.json"))
# voz a wav
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{D}/voz/toma1.mp3", "-ac", "1", "-ar", str(SR), f"{D}/voz/voz.wav"], check=True)
with wave.open(f"{D}/voz/voz.wav") as w: v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
# energía por fotograma para la onda
hop = SR // FPS; n = int(DUR * FPS)
rms = [float(np.sqrt(np.mean(v[i*hop:(i+1)*hop] ** 2))) if i*hop < len(v) else 0.0 for i in range(n)]
m = max(rms); rms = [round(min(1, r / m * 1.3), 3) for r in rms]
json.dump({"words": [{"w": x["text"], "s": x["start"], "e": x["end"]} for x in words], "rms": rms},
          open(f"{R}/src/proceso3.json", "w"), ensure_ascii=False)
# efectos (mismos sonidos que el promo)
rng = np.random.default_rng(3)
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def lowpass(x, alpha):
    y = np.zeros_like(x); acc = 0.0
    for i, val in enumerate(x): acc += alpha[i] * (val - acc); y[i] = acc
    return y
def snd(k):
    if k == "whoosh":
        n = int(SR * .45); t = np.arange(n) / n; return lowpass(rng.standard_normal(n), .02 + .25 * np.sin(np.pi * t) ** 2) * np.sin(np.pi * t) ** 2 * 2.2
    if k == "pop":
        n = int(SR * .12); t = np.arange(n) / SR; f = 900 * np.exp(-t * 18) + 280; return np.sin(2*np.pi*np.cumsum(f)/SR) * env(n, .002, .035) * .9
    if k == "tick":
        n = int(SR * .025); x = rng.standard_normal(n); x = x - lowpass(x, np.full(n, .3)); return x * env(n, .0005, .004) * .5
    if k == "ding":
        n = int(SR * 1.2); t = np.arange(n) / SR; return (np.sin(2*np.pi*1318*t) + .5*np.sin(2*np.pi*2637*t) + .25*np.sin(2*np.pi*3951*t)) * env(n, .003, .35) * .45
    if k == "boom":
        n = int(SR * .6); t = np.arange(n) / SR; f = 120 * np.exp(-t * 6) + 45; return np.sin(2*np.pi*np.cumsum(f)/SR) * env(n, .004, .18)
W = {x["text"].strip(".,:").lower() + str(i): x for i, x in enumerate(words)}
import re
def nrm(t): return re.sub(r"[^\wáéíóúñü]","",t.lower())
def at(word, nth=0): return [x for x in words if nrm(x["text"]) == word][nth]["start"]
sfx = [(0, "whoosh"), (at("instala"), "pop")]
sfx += [(at("uno") - 0.12, "whoosh"), (at("zip"), "pop"), (at("descomprímelo") + 0.3, "whoosh"), (at("escritorio"), "pop")]
sfx += [(at("dos") - 0.12, "whoosh"), (at("claude"), "pop"), (at("code"), "tick"), (at("carpeta"), "pop")]
sfx += [(at("tres") - 0.12, "whoosh")] + [(at("configúrame") + i * 0.06, "tick") for i in range(12)]
sfx += [(at("instala", 1) + i * 0.35, "pop") for i in range(3)] + [(at("permitir"), "ding")]
sfx += [(at("cuatro") - 0.12, "whoosh")] + [(at("clave") + 0.2 + i * 0.05, "tick") for i in range(14)] + [(at("nunca"), "boom")]
sfx += [(at("cinco") - 0.12, "whoosh")] + [(at("hazme") + i * 0.06, "tick") for i in range(18)]
sfx += [(at("apruebas"), "pop"), (at("listo"), "ding"), (at("tienes") - 0.1, "whoosh"), (at("escríbeme"), "pop")]
mix = np.zeros(int((DUR + 1) * SR))
for t, k in sfx:
    x = snd(k); i = int(t * SR); mix[i:i + len(x)] += x[:len(mix) - i]
mix = mix / np.abs(mix).max() * .5
with wave.open(f"{D}/voz/sfx.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("OK", len(words), "palabras,", len(sfx), "efectos")
