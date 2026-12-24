// O que o locutor diz em cada bola. Os áudios ficam em /voz/<nome>.mp3 (gerados por tools/voz).
import { letraDe } from './regras.js';
export const GRACAS = {
  1: 'Começou o jogo!', 2: 'Um par de meias na lareira!', 3: 'Os três Reis Magos!', 4: 'As quatro velas do Advento!', 5: 'Toca aqui!', 6: 'Meia dúzia de rabanadas!', 7: 'O número da sorte!', 8: 'Parece um boneco de neve!', 9: 'As renas do Papai Noel!',
  10: 'Nota dez!', 11: 'Um atrás do outro!', 12: 'Uma dúzia de panetones!', 13: 'Dizem que é azar, mas hoje é sorte!', 15: 'Festa de debutante!', 18: 'Já pode dirigir o trenó!', 20: 'Quem tá com sorte aí?', 22: 'Dois patinhos na lagoa!',
  24: 'Véspera de Natal!', 25: 'É Natal! Feliz Natal, família!', 29: 'Tá esquentando!', 31: 'Feliz Ano-Novo!', 33: 'A idade de Cristo!', 36: 'Três dúzias de brigadeiros!', 40: 'Quarentou!', 44: 'Quá, quá!', 47: 'Olha essa folha com carinho!',
  50: 'Meio século de história!', 51: 'Uma boa ideia!', 55: 'Dois cachorrinhos sentados!', 60: 'Sessentou com saúde!', 64: 'Alguém marcou aí?', 66: 'Meia, meia, de Papai Noel!', 67: 'Farmou aura!', 70: 'Setentou dançando!', 73: 'Tá quase, tá quase!', 75: 'O maior número do bingo!',
};
const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta'];
export const extenso = (n) => (n < 20 ? U[n] : D[Math.floor(n / 10)] + (n % 10 ? ' e ' + U[n % 10] : ''));
const SOM = { B: 'bê', I: 'í', N: 'ene', G: 'gê', O: 'ó' };
export const falaDe = (n) => `Letra ${SOM[letraDe(n)]}, número ${extenso(n)}! ${GRACAS[n] || ''}`.trim();
export const AVISOS = {
  entrega: 'Atenção, família! Vai começar o bingo de Natal! Olha as folhas chegando!',
  escolha: 'Olhem bem a folha de vocês. Não gostou? Pode trocar! Escolha a sua folha da sorte!',
  valendo: 'Folhas escolhidas! Tá valendo! Boa sorte para todo mundo!',
  linha: 'Bingo! Bingo! Temos uma linha completa! Parabéns!',
  agoracheia: 'E o jogo continua! Agora só vale a cartela cheia!',
  bingo: 'Bingo! Bingo! Bingo! Cartela cheia! Temos um campeão! Parabéns!',
  empate: 'Bingo! E olha só, deu empate! Parabéns para todo mundo que bateu!',
  porum: 'Olha a tensão! Tem gente esperando só uma bolinha!',
};
