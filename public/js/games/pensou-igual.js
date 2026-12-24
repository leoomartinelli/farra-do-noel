// Enquete de Natal: não existe resposta certa; pontua quem escolher igual à maioria.
import { criaPalco } from './apoio/palco.js';

const BANCO = [ // [pergunta, 'emoji texto', ...]
  ['Uva-passa no arroz?', '😋 Adoro!', '🙅 Nem pensar', '🤷 Tanto faz'],
  ['Qual é a estrela da ceia?', '🍗 Peru', '🐟 Bacalhau', '🍖 Pernil', '🍚 Arroz'],
  ['Panetone ou chocotone?', '🍞 Panetone', '🍫 Chocotone'],
  ['Melhor sobremesa de Natal?', '🍮 Pudim', '🍨 Pavê', '🥖 Rabanada', '🍦 Sorvete'],
  ['Quando abrir os presentes?', '🌙 À meia-noite', '☀️ De manhã', '⏰ Agora mesmo!'],
  ['Quem come mais na ceia?', '👴 O vovô', '🧔 O tio', '🧒 As crianças', '🐶 O cachorro'],
  ['Presente dos sonhos?', '✈️ Viagem', '🎮 Videogame', '🚲 Bicicleta', '🛌 Dormir muito'],
  ['Melhor lugar para o Natal?', '🏖️ Praia', '🏡 Casa da vó', '⛄ Na neve', '🌳 No sítio'],
  ['A cor mais natalina?', '🔴 Vermelho', '🟢 Verde', '🟡 Dourado'],
  ['Qual bicho de estimação do Noel?', '🦌 Rena', '🐧 Pinguim', '🐻‍❄️ Urso polar'],
  ['Quem dorme primeiro na festa?', '👴 O vovô', '🧒 As crianças', '🧔 O tio'],
  ['Farofa: com ou sem fruta?', '🍌 Com fruta', '🥓 Sem fruta'],
  ['Meia de presente é...', '😍 Ótimo!', '😅 Sem graça', '🧦 Sempre útil'],
  ['Melhor parte do Natal?', '👨‍👩‍👧 A família', '🍗 A comida', '🎁 Os presentes', '😴 A folga'],
  ['Sobrou comida. E agora?', '🍽️ Comer amanhã', '📦 Levar marmita', '😋 Comer já!'],
  ['Qual fantasia você usaria?', '🎅 Papai Noel', '🧝 Duende', '🦌 Rena', '⛄ Boneco de neve'],
  ['Luzinhas da árvore?', '🌈 Coloridas', '⚪ Branquinhas'],
  ['Na árvore, o que mais importa?', '⭐ A estrela', '🔴 As bolas', '💡 As luzes', '🎁 Os presentes'],
  ['Bebida oficial da ceia?', '🥤 Refrigerante', '🧃 Suco', '💧 Água', '☕ Café'],
  ['Amigo secreto: qual presente?', '🍫 Chocolate', '📚 Livro', '☕ Caneca', '🕯️ Vela'],
  ['Como chegar à festa?', '🛷 De trenó', '🎈 De balão', '🚂 De trem', '🚀 De foguete'],
  ['Trilha sonora do Natal?', '🔔 Sininhos', '🎵 Forró', '🥁 Samba', '🎸 Rock'],
  ['O que não pode faltar?', '🤗 Abraço', '😂 Piada ruim', '📸 Foto', '🍮 Sobremesa'],
  ['Piada do pavê: “é pra ver ou pra comer?”', '😂 Sempre rio', '🙄 De novo não', '🎤 Eu que conto'],
  ['Roupa para a ceia?', '👗 Chique', '🩴 Chinelo', '😴 Pijama', '🎅 Tema de Natal'],
  ['Melhor superpoder no Natal?', '🕊️ Voar', '👻 Ficar invisível', '🍽️ Comer sem fim', '⏸️ Parar o tempo'],
  ['Biscoito de Natal ideal?', '🍪 Gengibre', '🍫 Chocolate', '🧈 Manteiga'],
  ['Quando montar a árvore?', '🎃 Novembro', '🎄 Dezembro', '📅 Fica o ano todo'],
  ['Tarefa da ceia que você escolhe?', '🍳 Cozinhar', '🧽 Lavar a louça', '🍽️ Pôr a mesa', '😋 Só comer'],
  ['Filme na noite de Natal?', '😂 Comédia', '🧸 Desenho', '💕 Romance', '🦸 Aventura'],
  ['Um dia na Terra do Noel, você...', '🧸 Faz brinquedos', '🦌 Cuida das renas', '🛷 Pilota o trenó'],
  ['Onde esconder os presentes?', '🚪 No armário', '🛏️ Embaixo da cama', '👵 Na casa da vó'],
  ['Papel de presente: como abrir?', '🐢 Com cuidado', '🐯 Rasgando tudo'],
  ['Jogo para depois da ceia?', '🃏 Cartas', '🎲 Tabuleiro', '🎤 Karaokê', '⚽ Futebol'],
  ['Salada de maionese?', '🥔 Com maçã', '🥕 Sem maçã', '🙅 Não gosto'],
  ['A que horas é a ceia perfeita?', '🕗 Às 20h', '🕙 Às 22h', '🕛 À meia-noite'],
  ['Melhor cheirinho de Natal?', '🌲 Pinheiro', '🍗 Assado', '🍪 Biscoito', '🍂 Canela'],
  ['Pedido para o Ano-Novo?', '💚 Saúde', '💰 Dinheiro', '❤️ Amor', '✈️ Viagens'],
  ['Se nevasse aqui, você faria...', '⛄ Um boneco', '☃️ Guerra de neve', '🛷 Um trenó', '🧣 Ficaria em casa'],
  ['Quem canta mais alto na festa?', '👵 A vovó', '🧔 O tio', '👩 A tia', '🧒 As crianças'],
  ['Fruta preferida da mesa?', '🍇 Uva', '🍒 Cereja', '🍑 Pêssego', '🍍 Abacaxi'],
  ['Sorvete no Natal?', '🍓 Morango', '🍫 Chocolate', '🥥 Coco', '🍦 Creme'],
  ['Foto da família?', '😁 Sorrindo', '🤪 Fazendo careta', '🙈 Me escondo'],
  ['Duende de estimação faria o quê?', '🧹 Limparia tudo', '🍳 Cozinharia', '🤪 Só bagunça'],
];
let vistas = [];

export default {
  id: 'pensou-igual', name: 'Pensou Igual?', emoji: '💭',
  desc: 'Vote como a maioria da família vai votar!', howto: 'Escolha o que você acha que todos vão escolher',
  category: 'mente', win: 'score', duration: 60, minPlayers: 3,
  controls: { kind: 'choice', prompt: 'O que a maioria escolhe?', options: [{ label: 'Panetone', emoji: '🍞' }, { label: 'Chocotone', emoji: '🍫' }] },
  create(ctx) {
    const { art, fx, sfx } = ctx; let maior = 0; let empate = false; const votos = [0, 0, 0, 0]; let aviso = '';
    if (vistas.length > BANCO.length - 8) vistas = vistas.slice(-14);
    const livres = ctx.shuffle(BANCO.filter((b) => !vistas.includes(b)));
    // com 2 opções a família se divide fácil: no máximo uma por partida
    let duplas = 0; const sorteio = livres.filter((b) => b.length > 3 || duplas++ < 1).slice(0, 5); vistas.push(...sorteio);
    const venceu = (i) => maior >= 2 && votos[i] === maior;
    const palco = criaPalco(ctx, {
      rodadas: 5, suspense: 1.5, revela: 2.4, cartas: { y: 390, h: 250, maxW: 440 },
      proxima(i) {
        const [titulo, ...ops] = sorteio[i];
        const options = ops.map((s) => { const k = s.indexOf(' '); return { emoji: s.slice(0, k), label: s.slice(k + 1) }; });
        const fav = ctx.randInt(0, ops.length - 1); aviso = '';
        return { titulo, options, pensa: 7.4, pesos: ops.map((_, j) => (j === fav ? ops.length * 0.9 : 1)), prompt: titulo };
      },
      julga(q, atores) {
        votos.fill(0); for (const a of atores) if (a.pick >= 0) votos[a.pick]++;
        maior = Math.max(...votos); empate = votos.filter((v) => v === maior).length > 1;
        aviso = maior < 2 ? 'Cada um pensou uma coisa!' : empate ? 'Empate! Os dois lados ganham metade' : maior === atores.length ? 'Todo mundo pensou igual!' : `A maioria ganhou: ${maior} votos!`;
        for (const a of atores) { a.ok = a.pick >= 0 && venceu(a.pick); if (a.ok) palco.pontos(a, empate ? 50 : 100); }
        if (maior === atores.length) { sfx('vence'); fx.burst(960, 520, { colors: art.COLORS, count: 50, type: 'confete', speed: 700 }); }
      },
    });
    return {
      update: palco.update, bot: palco.bot,
      draw(g) {
        art.background(g, 'vila', ctx.time);
        palco.desenhaPergunta(g, palco.fase === 'revela' ? aviso : ''); palco.desenhaCartas(g, venceu); palco.desenhaAtores(g);
      },
    };
  },
};
