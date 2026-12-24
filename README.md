# 🎄 Farra do Noel

Party game em 2D para a família: o computador é a TV, cada celular é um controle. 50 minijogos para até 10 pessoas e bingo para até 30.

**👉 Baixe pronto para Windows e Mac: https://leoomartinelli.github.io/farra-do-noel/** (não precisa instalar nada)

![Bingo da Farra do Noel](site/img/bingo-tv.jpg)

## Como jogar pelo código
1. Ligue o computador na TV (opcional) e conecte-o ao Wi-Fi da casa.
2. Baixe o projeto (botão verde **Code → Download ZIP** no GitHub), descompacte e dê dois cliques em **Jogar no Mac.command** (ou **Jogar no Windows.bat**). Também funciona com `npm start`. Precisa do [Node.js](https://nodejs.org) 18 ou mais novo.
3. O navegador abre sozinho. Clique uma vez na tela para ligar o som e aperte **F** para tela cheia.
4. Cada pessoa conecta o celular **no mesmo Wi-Fi**, aponta a câmera para o QR code, escolhe nome e personagem.
5. Ajuste rodadas, pessoas, robôs e tipos de jogo, e aperte **JOGAR**. O primeiro jogador (coroa) também comanda pelo celular.

Teclas na TV: **Enter** começa/pula, **P** ou **Esc** pausa, **F** tela cheia.

## Bingo
Até 30 pessoas. Na tela inicial, clique na aba **Bingo**. O Papai Noel entrega uma folha para cada um; no celular dá para trocar quantas vezes quiser até achar a folha da sorte e tocar em **É essa!**. Os números são segredo: na TV as folhas ficam viradas e só os bichinhos aparecem, reagindo a cada bola (às vezes eles disfarçam!) e tremendo quando falta pouco. A folha campeã é mostrada no fim. O locutor canta os números e cada um marca a sua folha no celular. Quando a folha fecha, aparece um botão gigante **BINGO!** no celular: é só apertar para o jogo dar o grito. O sorteio não espera: se demorar, outra pessoa pode gritar antes!
- Prêmio: linha, cartela cheia ou as duas. Ritmo: calmo, normal ou rápido. Locutor: vovô, moça ou sem voz.
- Quem fecha com a mesma bola e aperta em até 4 segundos depois do primeiro grito empata. Número esquecido brilha no celular (dá para desligar).
- O sorteio usa o gerador criptográfico do navegador, e a ordem das bolas só é sorteada depois que todas as folhas estão travadas.

## Pontuação dos minijogos
Até 6 pessoas: 10, 7, 5, 3, 2, 1. De 7 a 10 pessoas: 12, 10, 8, 7, 6, 5, 4, 3, 2, 1. Bônus por vitórias seguidas (+1, +2) e de virada para quem está em último (+3). A última rodada vale o dobro. Nenhum jogo repete até todos saírem.

## Se der problema
- **O celular não abre a página:** confirme que está no mesmo Wi-Fi (nem 4G/5G, nem rede de visitantes, que costuma isolar aparelhos). Se o computador perguntar se permite conexões do Node, clique em **Permitir**.
- **Alguém caiu:** um robô assume; ao reabrir a página, a pessoa volta com os mesmos pontos.
- **A página da TV fechou:** abra de novo e use **Continuar campeonato**.
- **Computador lento:** a resolução baixa sozinha. Feche outras abas e ligue o carregador.

## Para mexer no código
`docs/CONTRATO.md` explica a estrutura. Para criar um minijogo, adicione um arquivo em `public/js/games/`. `npm test` joga todos com robôs. A página de download fica em `site/`; os programas são montados pelo GitHub Actions (`tools/exe/`) quando uma tag `v*` é enviada.

## Autor
Criado por Léo Martinelli. Instagram [@leomartinellil](https://instagram.com/leomartinellil) · GitHub [@leoomartinelli](https://github.com/leoomartinelli)
