"""Grava as falas do bingo com o OmniVoice do Voice-Studio (tudo local).
uso: node tools/voz/lista.mjs > falas.json
     cd ~/Projetos/Voice-Studio && HF_HUB_OFFLINE=1 .venv/bin/python <aqui>/gravar.py falas.json <pasta-voz> <vovo|moca> [nome ...]
Sem nomes, grava só o que falta."""
import json, os, subprocess, sys, tempfile, time
import torch
from omnivoice.models.omnivoice import OmniVoice
from omnivoice.utils.audio import save_audio
from omnivoice.utils.dtype import tts_dtype_name

falas = json.load(open(sys.argv[1])); pasta = os.path.join(sys.argv[2], sys.argv[3]); quais = sys.argv[4:]
ESTILO = {'vovo': 'male, elderly, low pitch', 'moca': 'female, young adult, high pitch'}[sys.argv[3]]
REF = 'Atenção, família! Vai começar o nosso bingo de Natal! Peguem as suas folhas e boa sorte para todo mundo!'
d = 'mps' if torch.backends.mps.is_available() else 'cpu'
m = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map=d, dtype=getattr(torch, tts_dtype_name(d)), allow_tokenizer_fallback=True)
tmp = tempfile.mkdtemp(); ref = os.path.join(tmp, 'ref.wav')
save_audio(ref, m.generate(text=REF, language='pt', instruct=ESTILO, seed=7)[0], m.sampling_rate)
fila = quais or [k for k in falas if not os.path.exists(f'{pasta}/{k}.mp3')]
fila.sort(key=lambda k: len(falas[k]))  # falas de tamanho parecido no mesmo lote
prompt = m.create_voice_clone_prompt(ref_audio=ref, ref_text=REF)
LOTE = 8
for i in range(0, len(fila), LOTE):
    nomes = fila[i:i + LOTE]; t = time.time()
    # 'quais' regrava: outra semente, para não repetir o mesmo defeito
    sons = m.generate(text=[falas[n] for n in nomes], language=['pt'] * len(nomes), voice_clone_prompt=[prompt] * len(nomes), seed=int(time.time()) if quais else 11, num_step=24)
    for nome, a in zip(nomes, sons):
        w = os.path.join(tmp, 'x.wav'); save_audio(w, a, m.sampling_rate)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5', '-ar', '44100', '-ac', '1', '-b:a', '80k', f'{pasta}/{nome}.mp3'], check=True)
    print(sys.argv[3], *nomes, f'{time.time() - t:.0f}s', flush=True)
print('PRONTO', flush=True)
