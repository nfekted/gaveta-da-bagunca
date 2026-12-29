"""Corta um áudio em partes nas pausas e confere cada parte com o Whisper.

uso: python -I cortar.py entrada.mp3 pasta_saida rotulo1,rotulo2,...
O rótulo "-" descarta aquele trecho (ex.: a palavra "Começando").
"""
import re, subprocess, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

entrada, saida, rotulos = sys.argv[1], Path(sys.argv[2]), sys.argv[3].split(",")
saida.mkdir(parents=True, exist_ok=True)

def rodar(*args):
    return subprocess.run(args, capture_output=True, text=True, check=True)

duracao = float(rodar("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", entrada).stdout)
log = rodar("ffmpeg", "-hide_banner", "-i", entrada, "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-").stderr
inicios = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
fins = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
fins += [duracao] * (len(inicios) - len(fins))

trechos, cursor = [], 0.0
for a, b in zip(inicios, fins):
    if a - cursor > 0.1:
        trechos.append((cursor, a))
    cursor = b
if duracao - cursor > 0.1:
    trechos.append((cursor, duracao))
if len(trechos) != len(rotulos):
    sys.exit(f"esperava {len(rotulos)} trechos, achei {len(trechos)}: {trechos}")

modelo = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
for rotulo, (a, b) in zip(rotulos, trechos):
    if rotulo == "-":
        continue
    a, b = max(0, a - 0.03), min(duracao, b + 0.06)  # folga para não comer consoante
    destino = saida / f"{rotulo}.mp3"
    rodar("ffmpeg", "-y", "-v", "error", "-i", entrada, "-af",
          f"atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={b-a-0.03}:d=0.03",
          "-c:a", "libmp3lame", "-b:a", "64k", str(destino))
    # o áudio vai já decodificado, para não depender da biblioteca "av" do faster-whisper
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(destino), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    partes, _ = modelo.transcribe(np.frombuffer(pcm, np.int16).astype(np.float32) / 32768, language="pt")
    print(f"{rotulo:>6}  {b-a:.2f}s  {destino.stat().st_size/1024:.1f} KB  whisper: {' '.join(p.text.strip() for p in partes)!r}")
