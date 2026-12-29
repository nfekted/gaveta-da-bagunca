"""Transcreve cada arquivo de final/ com o Whisper e lista os que não batem com o nome."""
import re, subprocess, unicodedata
import numpy as np
from faster_whisper import WhisperModel

U = "zero um dois tres quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split()
D = {20: "vinte", 30: "trinta", 40: "quarenta", 50: "cinquenta", 60: "sessenta", 70: "setenta", 80: "oitenta", 90: "noventa"}
def extenso(n):
    if n < 20: return U[n]
    return D[n - n % 10] + ("" if n % 10 == 0 else " e " + U[n % 10])
def limpar(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9 ]", " ", t).split()

m = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
def ouvir(nome):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", f"final/{nome}.mp3", "-af", "adelay=300,apad=pad_dur=0.5",
                          "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    partes, _ = m.transcribe(np.frombuffer(pcm, np.int16).astype(np.float32) / 32768, language="pt",
                             initial_prompt="Números do bingo: 7, 23, 58.", condition_on_previous_text=False)
    return " ".join(p.text.strip() for p in partes)

for nome in ["inicio", "metade"]:
    print(f"{nome}: {ouvir(nome)!r}")
ruins = []
for n in range(1, 100):
    t = ouvir(n)
    p = " ".join(limpar(t))
    if p.replace("catorze", "quatorze") not in (str(n), extenso(n)) and not (n == 1 and p == "uma"):
        ruins.append((n, t))
print("bateram:", 99 - len(ruins), "de 99")
for n, t in ruins:
    print(f"  {n}: {t!r}")
