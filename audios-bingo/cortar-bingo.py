"""Corta a gravação completa do bingo em inicio.mp3, metade.mp3 e 1.mp3 ... 99.mp3.

uso: python -I cortar-bingo.py originais/deus-completo.mp3 final
Os inícios aproximados de cada trecho vêm dos tempos que a ElevenLabs devolveu;
o corte real é feito no ponto mais silencioso perto de cada um.
"""
import subprocess, sys
from pathlib import Path
import numpy as np

TAXA = 44100
PASSO = TAXA // 200  # 5 ms
# começo de cada trecho, em segundos: frase inicial, frase da metade e os 99 números
INICIOS = [0.0, 3.12, 5.2,
    6.16,7.04,7.88,8.8,9.68,10.64,11.48,12.32,13.12,14.08,14.84,15.64,16.28,17.32,18.12,19.24,20.36,21.36,22.56,
    23.24,24.2,25.24,26.28,27.2,28.36,29.4,30.44,31.32,32.36,33.12,34.16,35.2,36.24,37.28,38.4,39.48,40.56,41.52,
    42.72,43.44,44.48,45.56,46.56,47.6,48.72,49.84,50.88,51.84,52.96,53.8,54.88,55.92,57.04,58.08,59.24,60.36,
    61.44,62.44,63.6,64.48,65.64,66.76,67.84,68.96,70.16,71.28,72.4,73.44,74.64,75.52,76.64,77.76,78.96,80.08,
    81.36,82.56,83.68,84.72,85.96,86.64,87.52,88.48,89.44,90.48,91.52,92.56,93.52,94.4,95.44,96.28,97.32,98.4,
    99.44,100.56,101.68,102.8,103.92,104.88]
NOMES = ["inicio", "metade"] + [str(n) for n in range(1, 100)]
# para um lote: ... <entrada> <saida> 21,22,23 0,1.24,2.52
if len(sys.argv) > 3:
    NOMES = sys.argv[3].split(",")
    INICIOS = [float(v) for v in sys.argv[4].split(",")]
assert len(INICIOS) == len(NOMES), (len(INICIOS), len(NOMES))

entrada, saida = sys.argv[1], Path(sys.argv[2])
saida.mkdir(parents=True, exist_ok=True)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", entrada, "-f", "f32le", "-ac", "1", "-ar", str(TAXA), "-"],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32)
nivel = np.array([np.sqrt(np.mean(x[i:i + PASSO] ** 2)) for i in range(0, len(x), PASSO)])

def quietos(t):  # meio da pausa mais longa e silenciosa perto de t
    a, b = max(0, int((t - .3) * 200)), min(len(nivel), int((t + .2) * 200))
    suave = np.convolve(nivel[a:b], np.ones(9) / 9, mode="same")
    return a + int(np.argmin(suave))

cortes = [0] + [quietos(t) for t in INICIOS[1:]] + [len(nivel)]
limiar = 10 ** (-38 / 20)
duracoes, coladas = [], []
for nome, a, b in zip(NOMES, cortes, cortes[1:]):
    som = np.where(nivel[a:b] > limiar)[0]
    ini = max(0, (a + som[0]) * PASSO - int(.01 * TAXA))
    fim = min(len(x), (a + som[-1] + 1) * PASSO + int(.04 * TAXA))
    y = x[ini:fim].copy()
    r = int(.008 * TAXA)
    y[:r] *= np.linspace(0, 1, r); y[-r:] *= np.linspace(1, 0, r)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(TAXA), "-ac", "1", "-i", "-",
                    "-b:a", "64k", str(saida / f"{nome}.mp3")], input=y.tobytes(), check=True)
    duracoes.append((len(y) / TAXA, nome))
    if max(nivel[max(0, b - 2):b + 2], default=0) > limiar and b < len(nivel):
        coladas.append(nome)

print("arquivos:", len(duracoes))
print("mais curtos:", [(n, round(d, 2)) for d, n in sorted(duracoes)[:5]])
print("mais longos:", [(n, round(d, 2)) for d, n in sorted(duracoes)[-5:]])
print("corte sem pausa depois de:", coladas or "nenhum")
