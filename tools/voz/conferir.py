"""Transcreve os áudios e acusa os que não dizem o número certo. uso: conferir.py falas.json <pasta> [nome ...]"""
import json, os, re, sys, unicodedata
from faster_whisper import WhisperModel
falas = json.load(open(sys.argv[1])); pasta = sys.argv[2]
U = ['', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']; D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta']
ext = lambda n: U[n] if n < 20 else D[n // 10] + (' e ' + U[n % 10] if n % 10 else '')
def limpa(t):
    t = re.sub(r'\d+', lambda x: ' ' + ext(int(x[0])) + ' ' if int(x[0]) < 80 else x[0], t)
    t = unicodedata.normalize('NFD', t.lower().replace('catorze', 'quatorze')); return ' '.join(re.sub(r'[^a-z ]', ' ', ''.join(c for c in t if not unicodedata.combining(c))).split())
w = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8', cpu_threads=4); ruins = []
for nome in sys.argv[3:] or [f[:-4] for f in sorted(os.listdir(pasta)) if f.endswith('.mp3')]:
    t = limpa(' '.join(s.text for s in w.transcribe(f'{pasta}/{nome}.mp3', language='pt', beam_size=1, without_timestamps=True)[0]))
    if nome.isdigit(): ok = ('numero ' + ext(int(nome))) in t and not (int(nome) % 10 == 0 and re.search(ext(int(nome)) + r' e (um|dois|tres|quatro|cinco|seis|sete|oito|nove)\b', t))
    else: a = set(limpa(falas[nome]).split()); ok = len(a & set(t.split())) / len(a) > 0.75
    print('ok  ' if ok else 'RUIM', nome, '|', t, flush=True)
    if not ok: ruins.append(nome)
print('REGRAVAR:', ' '.join(ruins) or 'nenhum')
