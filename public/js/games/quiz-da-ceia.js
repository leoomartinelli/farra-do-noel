// Quiz de Natal: 5 perguntas sorteadas; a primeira opção de cada linha é a certa (embaralhada na hora).
import { criaPalco } from './apoio/palco.js';

const BANCO = [
  ['De que cor é a roupa clássica do Papai Noel?', 'Vermelha', 'Azul', 'Roxa', 'Preta'],
  ['Que animais puxam o trenó do Papai Noel?', 'Renas', 'Cavalos', 'Camelos', 'Pinguins'],
  ['Em que dia é comemorado o Natal no Brasil?', '25 de dezembro', '31 de dezembro', '12 de outubro', '1º de janeiro'],
  ['Como é chamado o dia 24 de dezembro?', 'Véspera de Natal', 'Ano-Novo', 'Dia de Reis', 'Dia das Crianças'],
  ['Na brincadeira, o que ganha quem se comportou mal?', 'Carvão', 'Bicicleta', 'Panetone', 'Videogame'],
  ['Como se chama a rena do nariz vermelho?', 'Rodolfo', 'Bambi', 'Dumbo', 'Simba'],
  ['O que costuma ir no topo da árvore de Natal?', 'Uma estrela', 'Um peru', 'Uma bota', 'Um relógio'],
  ['Qual fruta seca causa polêmica no arroz de Natal?', 'Uva-passa', 'Ameixa', 'Banana-passa', 'Tâmara'],
  ['O panetone nasceu em qual país?', 'Itália', 'Japão', 'México', 'Brasil'],
  ['Qual destes é o ingrediente principal da rabanada?', 'Pão', 'Arroz', 'Batata', 'Milho'],
  ['O chocotone é um panetone com...', 'Gotas de chocolate', 'Queijo ralado', 'Milho verde', 'Coco queimado'],
  ['Em que dia é comemorado o Dia de Reis?', '6 de janeiro', '15 de novembro', '7 de setembro', '24 de junho'],
  ['Na tradição, quantos são os Reis Magos?', '3', '5', '7', '12'],
  ['Qual destes foi um presente dos Reis Magos?', 'Ouro', 'Chocolate', 'Bicicleta', 'Guarda-chuva'],
  ['Qual destes NÃO foi presente dos Reis Magos?', 'Panetone', 'Ouro', 'Incenso', 'Mirra'],
  ['Segundo a Bíblia, em que cidade Jesus nasceu?', 'Belém', 'Roma', 'Atenas', 'Paris'],
  ['Na história do Natal, o que guiou os Reis Magos?', 'Uma estrela', 'Um mapa', 'Uma lanterna', 'Um farol'],
  ['Pela tradição, quem criou o primeiro presépio?', 'São Francisco de Assis', 'Leonardo da Vinci', 'Santos Dumont', 'Dom Pedro II'],
  ['Como se chama a missa da noite de 24 de dezembro?', 'Missa do Galo', 'Missa do Peru', 'Missa do Sino', 'Missa da Lua'],
  ['Qual destes é o nome de um Rei Mago?', 'Baltazar', 'Golias', 'Noé', 'Sansão'],
  ['A canção “Noite Feliz” nasceu em qual país?', 'Áustria', 'Brasil', 'China', 'Egito'],
  ['Em que língua foi escrita a letra original de “Noite Feliz”?', 'Alemão', 'Português', 'Japonês', 'Árabe'],
  ['A canção “Jingle Bells” fala de um passeio de...', 'Trenó', 'Avião', 'Bicicleta', 'Barco'],
  ['Qual santo inspirou a figura do Papai Noel?', 'São Nicolau', 'São Jorge', 'Santo Antônio', 'São João'],
  ['São Nicolau viveu na região que hoje é qual país?', 'Turquia', 'Austrália', 'Canadá', 'Chile'],
  ['Como o Papai Noel é chamado em Portugal?', 'Pai Natal', 'Vovô Neve', 'Seu Nicolau', 'Rei do Gelo'],
  ['O que quer dizer “Merry Christmas”?', 'Feliz Natal', 'Boa noite', 'Muito obrigado', 'Feliz aniversário'],
  ['Como se diz “Feliz Natal” em espanhol?', 'Feliz Navidad', 'Buenas noches', 'Muchas gracias', 'Hasta luego'],
  ['“Joyeux Noël” é “Feliz Natal” em qual língua?', 'Francês', 'Inglês', 'Russo', 'Grego'],
  ['“Buon Natale” é “Feliz Natal” em qual língua?', 'Italiano', 'Alemão', 'Coreano', 'Inglês'],
  ['Em que estação do ano cai o Natal no Brasil?', 'Verão', 'Inverno', 'Outono', 'Primavera'],
  ['Em Nova York, em que estação cai o Natal?', 'Inverno', 'Verão', 'Primavera', 'Outono'],
  ['Em qual destes países o Natal também cai no verão?', 'Austrália', 'Canadá', 'Noruega', 'Alemanha'],
  ['Rovaniemi, a “cidade do Papai Noel”, fica em qual país?', 'Finlândia', 'Argentina', 'Índia', 'Marrocos'],
  ['Por onde o Papai Noel costuma entrar nas casas?', 'Pela chaminé', 'Pela torneira', 'Pela geladeira', 'Pelo ralo'],
  ['Nos filmes, onde as meias de Natal são penduradas?', 'Na lareira', 'No fogão', 'No chuveiro', 'No carro'],
  ['Em muitos países, o que se deixa para o Papai Noel comer?', 'Leite e biscoitos', 'Feijoada', 'Sushi', 'Pastel e caldo'],
  ['Quem ajuda o Papai Noel a fazer os brinquedos?', 'Duendes', 'Piratas', 'Robôs', 'Sereias'],
  ['Embaixo de qual planta existe a tradição do beijo?', 'Visco', 'Cacto', 'Bananeira', 'Girassol'],
  ['Qual planta de folhas vermelhas enfeita o Natal?', 'Bico-de-papagaio', 'Girassol', 'Samambaia', 'Cacto'],
  ['Como se chama o menino de “Esqueceram de Mim”?', 'Kevin', 'Harry', 'Peter', 'Bob'],
  ['De que cor é o Grinch?', 'Verde', 'Azul', 'Rosa', 'Laranja'],
  ['O que o Grinch tenta roubar?', 'O Natal', 'A Lua', 'Um banco', 'Um navio'],
  ['Em “O Expresso Polar”, as crianças viajam de...', 'Trem', 'Avião', 'Ônibus', 'Submarino'],
  ['Em “Um Conto de Natal”, Scrooge recebe a visita de...', 'Fantasmas', 'Dinossauros', 'Piratas', 'Astronautas'],
  ['O Olaf, de “Frozen”, é um...', 'Boneco de neve', 'Pinguim', 'Urso polar', 'Duende'],
  ['Qual legume vira o nariz do boneco de neve?', 'Cenoura', 'Batata', 'Abóbora', 'Chuchu'],
  ['Qual é outro nome do amigo secreto?', 'Amigo oculto', 'Amigo da onça', 'Amigo de fé', 'Amigo do peito'],
  ['Qual cantor é famoso pelo especial de fim de ano na TV?', 'Roberto Carlos', 'Luiz Gonzaga', 'Raul Seixas', 'Tim Maia'],
  ['Qual cantora ficou famosa com “Então É Natal”?', 'Simone', 'Anitta', 'Ivete Sangalo', 'Elis Regina'],
  ['“O Quebra-Nozes” é um famoso...', 'Balé', 'Time de futebol', 'Prato de peixe', 'Carro antigo'],
  ['Quem compôs a música do balé “O Quebra-Nozes”?', 'Tchaikovsky', 'Tom Jobim', 'Mozart', 'Beethoven'],
  ['Quantos dias depois do Natal chega o Ano-Novo?', '7', '3', '15', '30'],
  ['Qual é a risada do Papai Noel?', 'Ho ho ho!', 'Hi hi hi!', 'Kkkkk!', 'Quá quá quá!'],
  ['Qual tempero vai no famoso bonequinho de biscoito?', 'Gengibre', 'Alho', 'Orégano', 'Cebolinha'],
  ['Qual árvore é a mais usada como árvore de Natal?', 'Pinheiro', 'Coqueiro', 'Bananeira', 'Mangueira'],
  ['O calendário do Advento conta os dias até...', 'O Natal', 'O Carnaval', 'A Páscoa', 'As férias'],
  ['Natal também é a capital de qual estado?', 'Rio Grande do Norte', 'Bahia', 'Paraná', 'Acre'],
  ['O Forte dos Reis Magos fica em qual cidade?', 'Natal', 'Curitiba', 'Cuiabá', 'Goiânia'],
  ['Quantas pontas costuma ter um floco de neve?', '6', '2', '15', '20'],
  ['Qual ave é um clássico da ceia de Natal?', 'Peru', 'Pinguim', 'Papagaio', 'Coruja'],
  ['A farofa da ceia é feita principalmente com...', 'Farinha', 'Macarrão', 'Gelatina', 'Pipoca'],
  ['Onde a guirlanda de Natal costuma ficar?', 'Na porta', 'No fogão', 'No tapete', 'Na geladeira'],
  ['Na Itália, quem leva doces na noite de Reis?', 'A Befana', 'A Cuca', 'A Iara', 'O Saci'],
  ['No Japão, virou costume comer o quê no Natal?', 'Frango frito', 'Feijoada', 'Tapioca', 'Pamonha'],
  ['No Ano-Novo, qual grão dizem que traz sorte?', 'Lentilha', 'Café', 'Amendoim', 'Pipoca'],
  ['Em qual país é tradição comer 12 uvas na virada do ano?', 'Espanha', 'China', 'Canadá', 'Egito'],
  ['Qual festa popular lembra a visita dos Reis Magos?', 'Folia de Reis', 'Festa Junina', 'Carnaval', 'Oktoberfest'],
  ['O bolo-rei é um doce de Natal típico de qual país?', 'Portugal', 'Japão', 'Egito', 'Canadá'],
  ['Onde dizem que o Papai Noel mora?', 'No Polo Norte', 'No deserto', 'No fundo do mar', 'Na Lua'],
  ['A rena é parente próxima de qual animal?', 'Cervo', 'Canguru', 'Urso', 'Elefante'],
  ['Em que mês é comemorado o Natal no Brasil?', 'Dezembro', 'Junho', 'Março', 'Agosto'],
  ['Qual peixe é tradição na ceia de muitas famílias?', 'Bacalhau', 'Tubarão', 'Baiacu', 'Peixe-palhaço'],
  ['No presépio, quem é a mãe do Menino Jesus?', 'Maria', 'Marta', 'Isabel', 'Ana'],
  ['No presépio, onde o Menino Jesus fica deitado?', 'Na manjedoura', 'Na rede', 'No sofá', 'No trenó'],
  ['O Natal Luz é uma festa famosa em qual cidade?', 'Gramado', 'Manaus', 'Recife', 'Brasília'],
  ['Em qual cidade fica o Rockefeller Center e sua grande árvore?', 'Nova York', 'Lisboa', 'Tóquio', 'Roma'],
];

let vistas = []; // evita repetir pergunta na mesma festa

export default {
  id: 'quiz-da-ceia', name: 'Quiz da Ceia', emoji: '🧠',
  desc: 'Acerte a resposta. Quem é rápido ganha mais!', howto: 'Toque na resposta certa',
  category: 'mente', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'choice', prompt: 'Qual é a resposta?', options: ['A', 'B', 'C', 'D'].map((label) => ({ label })) },
  create(ctx) {
    const { art } = ctx;
    if (vistas.length > BANCO.length - 10) vistas = vistas.slice(-20);
    const sorteio = ctx.shuffle(BANCO.filter((b) => !vistas.includes(b))).slice(0, 5);
    vistas.push(...sorteio);
    const palco = criaPalco(ctx, {
      rodadas: 5, suspense: 1.4, revela: 1.9, cartas: { y: 400, h: 230, maxW: 430 },
      proxima(i) {
        const [titulo, certa, ...erradas] = sorteio[i]; const ops = ctx.shuffle([certa, ...erradas]);
        return { titulo, options: ops.map((label) => ({ label })), certa: ops.indexOf(certa), pensa: 8.4, chanceBot: 0.5 };
      },
      julga(q, atores) { for (const a of atores) { a.ok = a.pick === q.certa; if (a.ok) palco.pontos(a, 100, 50); } },
    });
    return {
      update: palco.update, bot: palco.bot,
      draw(g) { art.background(g, 'sala', ctx.time); palco.desenhaPergunta(g); palco.desenhaCartas(g); palco.desenhaAtores(g); },
    };
  },
};
